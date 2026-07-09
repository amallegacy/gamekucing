import { useEffect, useRef, useState, useCallback } from 'react';
import { GameState, ControlMode, Language, GameObstacle, GameCollectible, Particle, CalibrationSettings } from '../types';
import { playJumpSound, playCollectSound, playHitSound, playPowerupSound } from '../utils/sound';

interface GameCanvasProps {
  gameState: GameState;
  controlMode: ControlMode;
  volume: number;
  currentSpeechCommand: 'JUMP' | 'LEFT' | 'RIGHT' | 'STOP' | null;
  clearSpeechCommand: () => void;
  calibrationSettings: CalibrationSettings;
  catSkin: string;
  activeLanguage: Language;
  onScoreChange: (score: number) => void;
  onGameOver: (finalScore: number) => void;
}

export function GameCanvas({
  gameState,
  controlMode,
  volume,
  currentSpeechCommand,
  clearSpeechCommand,
  calibrationSettings,
  catSkin,
  activeLanguage,
  onScoreChange,
  onGameOver
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Game Loop and state references (to avoid React re-render lag)
  const stateRef = useRef({
    gameState,
    controlMode,
    volume,
    calibrationSettings,
    catSkin,
    score: 0,
    distance: 0,
    speed: 4,
    maxSpeed: 10,
    lastTime: 0,
    cat: {
      x: 150,
      y: 0, // Set dynamically on start
      width: 60,
      height: 48,
      vy: 0,
      isGrounded: true,
      runCycle: 0,
      tailCycle: 0,
      blinkTimer: 0,
      isBlinking: false,
      hurtTimer: 0,
      catnipTimer: 0, // power-up speed state
      facing: 'right' as 'left' | 'right',
      moveState: 'idle' as 'idle' | 'running' | 'jumping' | 'stopping'
    },
    obstacles: [] as GameObstacle[],
    collectibles: [] as GameCollectible[],
    particles: [] as Particle[],
    backgrounds: {
      clouds: [] as { x: number; y: number; size: number; speed: number }[],
      hills: [] as { x: number; width: number; height: number; color: string }[],
      grass: [] as { x: number; size: number; color: string }[]
    },
    obstacleIdCounter: 0,
    collectibleIdCounter: 0,
    lastObstacleTime: 0,
    lastCollectibleTime: 0,
    gameTime: 0
  });

  const [currentScore, setCurrentScore] = useState<number>(0);
  const [catnipActive, setCatnipActive] = useState<boolean>(false);

  // Sync state variables from props to avoid closures in loop
  useEffect(() => {
    stateRef.current.gameState = gameState;
    stateRef.current.controlMode = controlMode;
    stateRef.current.volume = volume;
    stateRef.current.calibrationSettings = calibrationSettings;
    stateRef.current.catSkin = catSkin;

    if (gameState === 'PLAYING') {
      // Keep state clean on restart
      stateRef.current.cat.hurtTimer = 0;
    }
  }, [gameState, controlMode, volume, calibrationSettings, catSkin]);

  // Handle Speech Commands
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    if (controlMode !== 'SPEECH' || !currentSpeechCommand) return;

    const cat = stateRef.current.cat;
    const { walkThreshold, jumpThreshold } = stateRef.current.calibrationSettings;

    switch (currentSpeechCommand) {
      case 'JUMP':
        if (cat.isGrounded) {
          cat.vy = -12.5;
          cat.isGrounded = false;
          playJumpSound();
          spawnParticles(cat.x + cat.width / 2, cat.y + cat.height, 'dust', 8);
        }
        break;
      case 'LEFT':
        cat.moveState = 'running';
        cat.facing = 'left';
        break;
      case 'RIGHT':
        cat.moveState = 'running';
        cat.facing = 'right';
        break;
      case 'STOP':
        cat.moveState = 'idle';
        break;
    }

    clearSpeechCommand();
  }, [currentSpeechCommand, gameState, controlMode, clearSpeechCommand]);

  // Helper to spawn particles
  const spawnParticles = (x: number, y: number, type: 'sparkle' | 'paw' | 'dust' | 'rainbow', count = 5) => {
    const colors = type === 'rainbow' 
      ? ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93']
      : type === 'sparkle' 
        ? ['#ffdf00', '#ffd700', '#fffacd', '#fff']
        : type === 'dust'
          ? ['#e2e8f0', '#cbd5e1', '#94a3b8']
          : ['#f87171', '#fca5a5', '#fee2e2'];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 3 + 1;
      stateRef.current.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed + (type === 'dust' ? -2 : 0),
        vy: Math.sin(angle) * speed - (type === 'dust' ? 1 : 2),
        color: colors[Math.floor(Math.random() * colors.length)],
        size: Math.random() * 4 + 2,
        alpha: 1,
        life: 0,
        maxLife: Math.random() * 20 + 15,
        type: type === 'rainbow' || type === 'sparkle' ? 'sparkle' : 'paw'
      });
    }
  };

  // Initialize Canvas background structures once
  const initBackgrounds = (width: number, height: number) => {
    const bg = stateRef.current.backgrounds;
    const groundY = height - 80;

    // Clouds
    bg.clouds = [];
    for (let i = 0; i < 5; i++) {
      bg.clouds.push({
        x: Math.random() * width,
        y: Math.random() * (groundY - 180) + 30,
        size: Math.random() * 40 + 20,
        speed: Math.random() * 0.2 + 0.1
      });
    }

    // Parallax Hills
    bg.hills = [];
    let xOffset = 0;
    while (xOffset < width + 300) {
      const hillWidth = Math.random() * 300 + 200;
      bg.hills.push({
        x: xOffset,
        width: hillWidth,
        height: Math.random() * 120 + 60,
        color: '#d1fae5' // very light emerald
      });
      xOffset += hillWidth - 50; // overlap
    }

    // Ground Grass Tufts
    bg.grass = [];
    for (let i = 0; i < 15; i++) {
      bg.grass.push({
        x: Math.random() * width,
        size: Math.random() * 10 + 5,
        color: '#86efac' // emerald green
      });
    }
  };

  // Reset Game variables
  const resetGame = (width: number, height: number) => {
    const state = stateRef.current;
    state.score = 0;
    state.distance = 0;
    state.speed = 4;
    state.lastObstacleTime = 0;
    state.lastCollectibleTime = 0;
    state.gameTime = 0;
    state.obstacles = [];
    state.collectibles = [];
    state.particles = [];

    // Reset Cat
    state.cat.x = 150;
    state.cat.y = height - 80 - state.cat.height;
    state.cat.vy = 0;
    state.cat.isGrounded = true;
    state.cat.hurtTimer = 0;
    state.cat.catnipTimer = 0;
    state.cat.facing = 'right';
    state.cat.moveState = 'idle';

    setCurrentScore(0);
    setCatnipActive(false);
    onScoreChange(0);
  };

  // Resize handler
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      canvas.width = container.clientWidth;
      canvas.height = 420; // fixed elegant height for perfect proportion

      const ctx = canvas.getContext('2d');
      if (ctx) {
        initBackgrounds(canvas.width, canvas.height);
        // Position cat on ground
        stateRef.current.cat.y = canvas.height - 80 - stateRef.current.cat.height;
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Main game loop
  useEffect(() => {
    let animFrameId: number;

    const gameLoop = (timestamp: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        animFrameId = requestAnimationFrame(gameLoop);
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        animFrameId = requestAnimationFrame(gameLoop);
        return;
      }

      const state = stateRef.current;
      if (!state.lastTime) state.lastTime = timestamp;
      const deltaTime = Math.min(50, timestamp - state.lastTime); // cap frame step
      state.lastTime = timestamp;

      update(canvas.width, canvas.height, deltaTime);
      draw(ctx, canvas.width, canvas.height);

      animFrameId = requestAnimationFrame(gameLoop);
    };

    animFrameId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animFrameId);
  }, [gameState]);

  // Game state updates
  const update = (width: number, height: number, dt: number) => {
    const state = stateRef.current;
    if (state.gameState !== 'PLAYING') {
      // Idle updates for beautiful start screen background
      updateIdleBackgrounds(width, height, dt);
      return;
    }

    state.gameTime += dt;

    // 1. UPDATE CAT PHYSICS
    const cat = state.cat;
    const groundY = height - 80;

    // Catnip (power-up) duration
    if (cat.catnipTimer > 0) {
      cat.catnipTimer -= dt;
      if (cat.catnipTimer <= 0) {
        setCatnipActive(false);
        state.speed = 4 + Math.floor(state.score / 150); // reset speed to current normal
      }
    }

    // Speed progression based on distance
    const currentMaxNormalSpeed = Math.min(state.maxSpeed, 4 + Math.floor(state.score / 150));
    if (cat.catnipTimer > 0) {
      state.speed = currentMaxNormalSpeed + 3; // speed burst!
    } else {
      state.speed = currentMaxNormalSpeed;
    }

    // Handle Volume Control logic
    if (state.controlMode === 'VOLUME') {
      const { walkThreshold, jumpThreshold } = state.calibrationSettings;
      const vol = state.volume;

      if (vol >= jumpThreshold && cat.isGrounded) {
        // JUMP!
        cat.vy = -13; // jump force
        cat.isGrounded = false;
        cat.moveState = 'jumping';
        playJumpSound();
        spawnParticles(cat.x + cat.width / 2, cat.y + cat.height, 'dust', 6);
      } else if (vol >= walkThreshold) {
        // Run forward
        cat.moveState = 'running';
        cat.facing = 'right';
        // Add horizontal drift in Volume Mode based on loudness
        const targetX = 120 + (vol - walkThreshold) * 2;
        cat.x += (targetX - cat.x) * 0.1;
      } else {
        // Silent: slow down/idle
        cat.moveState = 'idle';
        cat.x += (100 - cat.x) * 0.05; // slowly return to left anchor
      }
    } else {
      // SPEECH Control Mode - Horizontal boundaries
      if (cat.moveState === 'running') {
        if (cat.facing === 'right') {
          cat.x += (state.speed * 0.6);
          if (cat.x > width - 150) cat.x = width - 150;
        } else {
          cat.x -= (state.speed * 0.6);
          if (cat.x < 50) cat.x = 50;
        }
      } else if (cat.moveState === 'idle') {
        // standard rest drift
      }
    }

    // Apply Gravity
    cat.vy += 0.55; // gravity constant
    cat.y += cat.vy;

    // Ground Collision
    if (cat.y + cat.height >= groundY) {
      cat.y = groundY - cat.height;
      cat.vy = 0;
      if (!cat.isGrounded) {
        cat.isGrounded = true;
        cat.moveState = cat.moveState === 'jumping' ? (state.controlMode === 'VOLUME' ? 'running' : 'idle') : cat.moveState;
        spawnParticles(cat.x + cat.width / 2, cat.y + cat.height, 'dust', 4);
      }
    }

    // Hurt timer countdown
    if (cat.hurtTimer > 0) {
      cat.hurtTimer -= dt;
    }

    // Animation frames
    if (cat.moveState === 'running') {
      cat.runCycle += dt * 0.015 * (state.speed / 4);
      cat.tailCycle += dt * 0.02;
    } else {
      cat.tailCycle += dt * 0.005;
      cat.runCycle = 0;
    }

    // Blinking logic
    cat.blinkTimer += dt;
    if (cat.isBlinking && cat.blinkTimer > 150) {
      cat.isBlinking = false;
      cat.blinkTimer = 0;
    } else if (!cat.isBlinking && cat.blinkTimer > Math.random() * 4000 + 2000) {
      cat.isBlinking = true;
      cat.blinkTimer = 0;
    }

    // 2. SCROLL BACKGROUNDS
    const bgScrollSpeed = state.speed;
    
    // Clouds
    state.backgrounds.clouds.forEach(cloud => {
      cloud.x -= cloud.speed * (bgScrollSpeed * 0.15) * (dt / 16);
      if (cloud.x < -cloud.size * 2) {
        cloud.x = width + cloud.size;
        cloud.y = Math.random() * (groundY - 180) + 30;
      }
    });

    // Hills (scrolling with parallax)
    state.backgrounds.hills.forEach(hill => {
      hill.x -= (bgScrollSpeed * 0.1) * (dt / 16);
    });
    // Check if hills need wrapping
    state.backgrounds.hills.forEach((hill, idx) => {
      if (hill.x + hill.width < 0) {
        // Find rightmost hill
        let maxX = 0;
        state.backgrounds.hills.forEach(h => { if (h.x > maxX) maxX = h.x; });
        hill.x = maxX + hill.width - 50;
      }
    });

    // Grass (scrolling same speed as ground)
    state.backgrounds.grass.forEach(grass => {
      grass.x -= bgScrollSpeed * (dt / 16);
      if (grass.x < -20) {
        grass.x = width + Math.random() * 50;
      }
    });

    // 3. SPAWN OBSTACLES & COLLECTIBLES
    // Spawn obstacles
    const minObstacleInterval = 1800 - Math.min(1000, state.score * 1.5);
    if (state.gameTime - state.lastObstacleTime > Math.random() * 1500 + minObstacleInterval) {
      const types: ('rock' | 'dog' | 'puddle' | 'yarn')[] = ['rock', 'dog', 'puddle', 'yarn'];
      const chosenType = types[Math.floor(Math.random() * types.length)];
      
      let width = 35;
      let height = 30;
      if (chosenType === 'dog') { width = 45; height = 40; }
      else if (chosenType === 'puddle') { width = 50; height = 12; }
      else if (chosenType === 'yarn') { width = 32; height = 32; }

      state.obstacles.push({
        id: state.obstacleIdCounter++,
        x: canvasRef.current!.width + 50,
        y: groundY - height,
        width,
        height,
        type: chosenType,
        speedMultiplier: chosenType === 'yarn' ? 1.4 : 1.0,
        passed: false
      });
      state.lastObstacleTime = state.gameTime;
    }

    // Spawn collectibles (fish, milk, catnip)
    if (state.gameTime - state.lastCollectibleTime > Math.random() * 2000 + 1500) {
      const r = Math.random();
      const colType = r < 0.65 ? 'fish' : r < 0.9 ? 'milk' : 'catnip';
      const colY = groundY - 50 - Math.random() * 100; // spawn at different heights

      state.collectibles.push({
        id: state.collectibleIdCounter++,
        x: canvasRef.current!.width + 50,
        y: colY,
        width: 28,
        height: 28,
        type: colType,
        collected: false,
        pulseOffset: Math.random() * Math.PI * 2
      });
      state.lastCollectibleTime = state.gameTime;
    }

    // 4. UPDATE OBSTACLES & COLLISION DETECT
    state.obstacles.forEach(obs => {
      // Yarn obstacles move faster/roll
      const obstacleSpeed = state.speed * obs.speedMultiplier;
      obs.x -= obstacleSpeed * (dt / 16);

      // Collision with cat
      if (!obs.passed && checkCollision(cat, obs)) {
        if (cat.catnipTimer > 0) {
          // Invincible during Catnip high! Knock the obstacle away
          obs.passed = true;
          playHitSound();
          spawnParticles(obs.x + obs.width / 2, obs.y + obs.height / 2, 'sparkle', 10);
        } else if (cat.hurtTimer <= 0) {
          // Hurt cat!
          cat.hurtTimer = 1000; // 1 second immunity frames
          state.score = Math.max(0, state.score - 20); // penalty
          setCurrentScore(state.score);
          onScoreChange(state.score);
          playHitSound();
          spawnParticles(cat.x + cat.width / 2, cat.y + cat.height / 2, 'paw', 12);
          
          // Instantly game over if hit dog directly (unless we have high score buffer or just crash)
          if (obs.type === 'dog') {
            triggerGameOver();
          }
        }
      }

      // Check if safely passed
      if (!obs.passed && obs.x + obs.width < cat.x) {
        obs.passed = true;
        // Gain points for clearing obstacles
        state.score += 15;
        setCurrentScore(state.score);
        onScoreChange(state.score);
      }
    });

    // Remove offscreen obstacles
    state.obstacles = state.obstacles.filter(obs => obs.x > -100);

    // 5. UPDATE COLLECTIBLES & COLLISION DETECT
    state.collectibles.forEach(col => {
      col.x -= state.speed * (dt / 16);

      if (!col.collected && checkCollision(cat, col)) {
        col.collected = true;
        
        if (col.type === 'fish') {
          state.score += 10;
          playCollectSound();
          spawnParticles(col.x + col.width / 2, col.y + col.height / 2, 'sparkle', 6);
        } else if (col.type === 'milk') {
          state.score += 25;
          playPowerupSound();
          spawnParticles(col.x + col.width / 2, col.y + col.height / 2, 'sparkle', 10);
        } else if (col.type === 'catnip') {
          state.score += 40;
          cat.catnipTimer = 5000; // 5 seconds speed burst!
          setCatnipActive(true);
          playPowerupSound();
          spawnParticles(col.x + col.width / 2, col.y + col.height / 2, 'rainbow', 15);
        }

        setCurrentScore(state.score);
        onScoreChange(state.score);
      }
    });

    // Remove offscreen or collected
    state.collectibles = state.collectibles.filter(col => col.x > -100 && !col.collected);

    // 6. UPDATE PARTICLES
    state.particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life += dt / 16;
      p.alpha = 1 - (p.life / p.maxLife);
    });
    state.particles = state.particles.filter(p => p.life < p.maxLife);

    // Spawn rainbow trail if catnip is active
    if (cat.catnipTimer > 0 && Math.random() < 0.4) {
      spawnParticles(cat.x + cat.width / 2, cat.y + cat.height / 2, 'rainbow', 2);
    }

    // Increment base score slowly over distance
    state.distance += dt * 0.01;
    if (Math.floor(state.distance) % 100 === 0 && Math.floor(state.distance) > 0) {
      state.score += 1;
      setCurrentScore(state.score);
      onScoreChange(state.score);
    }
  };

  const updateIdleBackgrounds = (width: number, height: number, dt: number) => {
    const state = stateRef.current;
    const idleSpeed = 1.5;

    // Clouds
    state.backgrounds.clouds.forEach(cloud => {
      cloud.x -= cloud.speed * (idleSpeed * 0.15) * (dt / 16);
      if (cloud.x < -cloud.size * 2) {
        cloud.x = width + cloud.size;
      }
    });

    // Hills
    state.backgrounds.hills.forEach(hill => {
      hill.x -= (idleSpeed * 0.1) * (dt / 16);
    });
    state.backgrounds.hills.forEach((hill, idx) => {
      if (hill.x + hill.width < 0) {
        let maxX = 0;
        state.backgrounds.hills.forEach(h => { if (h.x > maxX) maxX = h.x; });
        hill.x = maxX + hill.width - 50;
      }
    });

    // Grass
    state.backgrounds.grass.forEach(grass => {
      grass.x -= idleSpeed * (dt / 16);
      if (grass.x < -20) {
        grass.x = width + Math.random() * 50;
      }
    });
  };

  const triggerGameOver = () => {
    const state = stateRef.current;
    state.gameState = 'GAMEOVER';
    onGameOver(state.score);
  };

  // Simple AABB Collision Detection with small tolerances
  const checkCollision = (cat: any, obj: any) => {
    const padding = 6; // make collisions feel forgiving
    return (
      cat.x + padding < obj.x + obj.width &&
      cat.x + cat.width - padding > obj.x &&
      cat.y + padding < obj.y + obj.height &&
      cat.y + cat.height - padding > obj.y
    );
  };

  // START/RESTART TRIGGERS called from buttons
  const handleStartGame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    resetGame(canvas.width, canvas.height);
  }, []);

  useEffect(() => {
    if (gameState === 'PLAYING') {
      handleStartGame();
    }
  }, [gameState, handleStartGame]);

  // DRAW CANVAS
  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const state = stateRef.current;
    const cat = state.cat;
    const groundY = height - 80;

    // 1. CLEAR & DRAW SKY GRADIENT
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    if (cat.catnipTimer > 0) {
      // Dreamy catnip sky
      skyGrad.addColorStop(0, '#fef08a'); // soft yellow
      skyGrad.addColorStop(0.5, '#fbcfe8'); // soft pink
      skyGrad.addColorStop(1, '#ddd6fe'); // soft purple
    } else {
      // Warm Cozy Day sky
      skyGrad.addColorStop(0, '#bae6fd'); // sky blue
      skyGrad.addColorStop(0.7, '#f0fdf4'); // fade to mint white
      skyGrad.addColorStop(1, '#f0fdf4');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Draw Sun
    ctx.beginPath();
    ctx.arc(width - 80, 80, 45, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.5)'; // radiant glow
    ctx.fill();
    ctx.beginPath();
    ctx.arc(width - 80, 80, 35, 0, Math.PI * 2);
    ctx.fillStyle = '#fde047';
    ctx.fill();

    // 2. DRAW CLOUDS
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    state.backgrounds.clouds.forEach(cloud => {
      ctx.beginPath();
      ctx.arc(cloud.x, cloud.y, cloud.size, 0, Math.PI * 2);
      ctx.arc(cloud.x + cloud.size * 0.6, cloud.y - cloud.size * 0.3, cloud.size * 0.8, 0, Math.PI * 2);
      ctx.arc(cloud.x + cloud.size * 1.2, cloud.y, cloud.size * 0.6, 0, Math.PI * 2);
      ctx.fill();
    });

    // 3. DRAW HILLS
    state.backgrounds.hills.forEach(hill => {
      ctx.beginPath();
      ctx.moveTo(hill.x, groundY);
      // Draw smooth curving hill
      ctx.quadraticCurveTo(
        hill.x + hill.width / 2,
        groundY - hill.height,
        hill.x + hill.width,
        groundY
      );
      ctx.fillStyle = hill.color;
      ctx.fill();
    });

    // 4. DRAW GROUND (GRASS + BASE)
    // Draw grassy tufts in background
    ctx.fillStyle = '#86efac';
    state.backgrounds.grass.forEach(g => {
      ctx.beginPath();
      ctx.moveTo(g.x, groundY);
      ctx.lineTo(g.x - 5, groundY - g.size);
      ctx.lineTo(g.x + 2, groundY - g.size * 1.3);
      ctx.lineTo(g.x + 8, groundY);
      ctx.fill();
    });

    // Draw Ground soil bed
    ctx.fillStyle = '#15803d'; // dark green grass layer
    ctx.fillRect(0, groundY, width, 12);

    const soilGrad = ctx.createLinearGradient(0, groundY + 12, 0, height);
    soilGrad.addColorStop(0, '#854d0e'); // rich soil brown
    soilGrad.addColorStop(1, '#451a03'); // deep dark earth
    ctx.fillStyle = soilGrad;
    ctx.fillRect(0, groundY + 12, width, height - groundY - 12);

    // Ground details (pebbles/texture)
    ctx.fillStyle = '#a16207';
    for (let i = 0; i < width; i += 80) {
      ctx.fillRect(i + 20, groundY + 25, 6, 4);
      ctx.fillRect(i + 50, groundY + 45, 8, 3);
    }

    // 5. DRAW COLLECTIBLES
    state.collectibles.forEach(col => {
      const pulse = Math.sin(state.gameTime * 0.007 + col.pulseOffset) * 4;
      drawCollectible(ctx, col.x, col.y + pulse, col.type);
    });

    // 6. DRAW OBSTACLES
    state.obstacles.forEach(obs => {
      drawObstacle(ctx, obs);
    });

    // 7. DRAW PARTICLES
    state.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      if (p.type === 'sparkle') {
        // Draw little star
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      } else {
        // Draw paw shape or circular puff
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.restore();
    });

    // 8. DRAW CAT CHARACTER
    if (state.gameState === 'PLAYING' || state.gameState === 'START' || state.gameState === 'GAMEOVER') {
      drawCat(ctx, cat);
    }

    // 9. DRAW MIC LEVEL INDICATOR (Small HUD overlay in bottom left)
    if (state.gameState === 'PLAYING' && state.controlMode === 'VOLUME') {
      drawVolumeHUD(ctx, 25, height - 55, state.volume);
    }
  };

  // Dedicated function to draw cute Cat
  const drawCat = (ctx: CanvasRenderingContext2D, cat: any) => {
    const skin = stateRef.current.catSkin;
    const isHurt = cat.hurtTimer > 0 && Math.floor(cat.hurtTimer / 100) % 2 === 0;

    // Set colors based on skin selection
    let mainColor = '#f97316';   // oyen orange
    let stripeColor = '#c2410c'; // darker orange
    let bellyColor = '#fff';     // white chest
    let eyeColor = '#10b981';    // emerald green eyes

    if (skin === 'tuxedo') {
      mainColor = '#1e293b';   // charcoal black
      stripeColor = '#0f172a'; // pure dark black
      bellyColor = '#ffffff';  // white tuxedo chest and socks
      eyeColor = '#fbbf24';    // golden eyes
    } else if (skin === 'calico') {
      mainColor = '#ffffff';   // mostly white
      stripeColor = '#ea580c'; // orange patches
      bellyColor = '#334155';  // black patches (drawn overlapping)
      eyeColor = '#38bdf8';    // blue eyes
    } else if (skin === 'grey') {
      mainColor = '#94a3b8';   // slate grey
      stripeColor = '#475569'; // dark grey stripes
      bellyColor = '#f1f5f9';  // light grey chest
      eyeColor = '#a855f7';    // purple eyes
    }

    if (isHurt) {
      ctx.save();
      ctx.globalAlpha = 0.4; // flash transparently when hurt
    }

    ctx.save();
    
    // Scale or flip context if cat is facing left
    ctx.translate(cat.x + cat.width / 2, cat.y + cat.height / 2);
    if (cat.facing === 'left') {
      ctx.scale(-1, 1);
    }

    // Offset coordinates since we translated to cat's center
    const cx = -cat.width / 2;
    const cy = -cat.height / 2;

    // High effect: rainbow trail / glow if catnip active
    if (cat.catnipTimer > 0) {
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#a855f7';
    }

    // 1. TAIL
    ctx.save();
    ctx.translate(cx + 8, cy + 24);
    // Wag tail using Math.sin
    const wagAngle = Math.sin(cat.tailCycle) * 0.4 - (cat.vy * 0.05);
    ctx.rotate(wagAngle);
    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-15, -12, -18, -3);
    ctx.stroke();

    // Tail tip (white or stripe)
    ctx.strokeStyle = skin === 'calico' ? '#ea580c' : bellyColor;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-12, -8);
    ctx.quadraticCurveTo(-15, -12, -18, -3);
    ctx.stroke();
    ctx.restore();

    // 2. BACK LEGS & FEET (animated runner sequence)
    ctx.fillStyle = mainColor;
    const legOffset1 = Math.sin(cat.runCycle) * 8;
    const legOffset2 = Math.cos(cat.runCycle) * 8;

    // Back leg left
    ctx.beginPath();
    if (cat.isGrounded) {
      ctx.ellipse(cx + 18 + legOffset1, cy + 42, 6, 8, 0, 0, Math.PI * 2);
    } else {
      // tucked in jump
      ctx.ellipse(cx + 15, cy + 36, 6, 8, Math.PI / 4, 0, Math.PI * 2);
    }
    ctx.fill();

    // Back leg right
    ctx.beginPath();
    if (cat.isGrounded) {
      ctx.ellipse(cx + 42 + legOffset2, cy + 42, 6, 8, 0, 0, Math.PI * 2);
    } else {
      ctx.ellipse(cx + 45, cy + 36, 6, 8, -Math.PI / 4, 0, Math.PI * 2);
    }
    ctx.fill();

    // White socks on paws
    ctx.fillStyle = bellyColor;
    if (cat.isGrounded) {
      ctx.beginPath();
      ctx.arc(cx + 18 + legOffset1, cy + 45, 6, 0, Math.PI, false);
      ctx.arc(cx + 42 + legOffset2, cy + 45, 6, 0, Math.PI, false);
      ctx.fill();
    }

    // 3. MAIN BODY (Oval)
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.ellipse(cx + 30, cy + 24, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Calico Patches
    if (skin === 'calico') {
      ctx.fillStyle = '#ea580c'; // Orange patch on back
      ctx.beginPath();
      ctx.ellipse(cx + 20, cy + 14, 10, 6, Math.PI/6, 0, Math.PI*2);
      ctx.fill();
      ctx.fillStyle = '#334155'; // Dark slate patch on belly
      ctx.beginPath();
      ctx.ellipse(cx + 38, cy + 28, 12, 8, -Math.PI/6, 0, Math.PI*2);
      ctx.fill();
    }

    // Oyen Tabby Stripes
    if (skin === 'oyen' || skin === 'grey') {
      ctx.strokeStyle = stripeColor;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      // Stripe 1 (vertical on back)
      ctx.beginPath();
      ctx.moveTo(cx + 20, cy + 10);
      ctx.lineTo(cx + 20, cy + 18);
      ctx.stroke();
      // Stripe 2
      ctx.beginPath();
      ctx.moveTo(cx + 28, cy + 8);
      ctx.lineTo(cx + 28, cy + 18);
      ctx.stroke();
      // Stripe 3
      ctx.beginPath();
      ctx.moveTo(cx + 36, cy + 10);
      ctx.lineTo(cx + 36, cy + 20);
      ctx.stroke();
    }

    // White Tuxedo Chest / Fluffy belly
    ctx.fillStyle = bellyColor;
    ctx.beginPath();
    ctx.ellipse(cx + 40, cy + 26, 12, 10, Math.PI / 12, 0, Math.PI * 2);
    ctx.fill();

    // 4. FRONT LEGS (runner cycle)
    ctx.fillStyle = mainColor;
    // Front leg left
    ctx.beginPath();
    if (cat.isGrounded) {
      ctx.ellipse(cx + 28 - legOffset2, cy + 42, 5, 8, 0, 0, Math.PI * 2);
    } else {
      ctx.ellipse(cx + 28, cy + 38, 5, 8, -Math.PI / 6, 0, Math.PI * 2);
    }
    ctx.fill();

    // Front leg right
    ctx.beginPath();
    if (cat.isGrounded) {
      ctx.ellipse(cx + 34 - legOffset1, cy + 42, 5, 8, 0, 0, Math.PI * 2);
    } else {
      ctx.ellipse(cx + 34, cy + 38, 5, 8, Math.PI / 6, 0, Math.PI * 2);
    }
    ctx.fill();

    // Front socks
    ctx.fillStyle = bellyColor;
    if (cat.isGrounded) {
      ctx.beginPath();
      ctx.arc(cx + 28 - legOffset2, cy + 45, 5, 0, Math.PI, false);
      ctx.arc(cx + 34 - legOffset1, cy + 45, 5, 0, Math.PI, false);
      ctx.fill();
    }

    // 5. HEAD
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.arc(cx + 46, cy + 15, 14, 0, Math.PI * 2);
    ctx.fill();

    // Face white overlay (snout)
    ctx.fillStyle = bellyColor;
    ctx.beginPath();
    ctx.ellipse(cx + 52, cy + 19, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tuxedo face mask (black ears and eyes area, white center split)
    if (skin === 'tuxedo') {
      ctx.fillStyle = mainColor;
      ctx.beginPath();
      // left cheek triangle
      ctx.moveTo(cx + 34, cy + 15);
      ctx.lineTo(cx + 46, cy + 6);
      ctx.lineTo(cx + 44, cy + 22);
      ctx.fill();
    }

    // 6. EARS
    // Ear Left
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.moveTo(cx + 36, cy + 8);
    ctx.lineTo(cx + 34, cy - 4);
    ctx.lineTo(cx + 44, cy + 4);
    ctx.closePath();
    ctx.fill();
    // Inner Ear Left
    ctx.fillStyle = '#fca5a5'; // light pink
    ctx.beginPath();
    ctx.moveTo(cx + 38, cy + 6);
    ctx.lineTo(cx + 36, cy - 1);
    ctx.lineTo(cx + 42, cy + 4);
    ctx.closePath();
    ctx.fill();

    // Ear Right
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.moveTo(cx + 44, cy + 4);
    ctx.lineTo(cx + 48, cy - 6);
    ctx.lineTo(cx + 52, cy + 6);
    ctx.closePath();
    ctx.fill();
    // Inner Ear Right
    ctx.fillStyle = '#fca5a5';
    ctx.beginPath();
    ctx.moveTo(cx + 46, cy + 3);
    ctx.lineTo(cx + 48, cy - 3);
    ctx.lineTo(cx + 50, cy + 5);
    ctx.closePath();
    ctx.fill();

    // 7. EYES & BLINK
    ctx.fillStyle = eyeColor;
    if (cat.isBlinking) {
      // Draw closed happy eyes (arcs)
      ctx.strokeStyle = stripeColor;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx + 44, cy + 12, 3, 0, Math.PI, true);
      ctx.arc(cx + 52, cy + 12, 3, 0, Math.PI, true);
      ctx.stroke();
    } else {
      // Left eye
      ctx.beginPath();
      ctx.arc(cx + 44, cy + 11, 4, 0, Math.PI * 2);
      ctx.fill();
      // Right eye
      ctx.beginPath();
      ctx.arc(cx + 52, cy + 11, 4, 0, Math.PI * 2);
      ctx.fill();

      // Slit pupils
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.ellipse(cx + 44, cy + 11, 1.2, 3.5, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 52, cy + 11, 1.2, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Highlights
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(cx + 42.5, cy + 9.5, 1.2, 0, Math.PI * 2);
      ctx.arc(cx + 50.5, cy + 9.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 8. NOSE & WHISKERS
    // Nose (pink triangle)
    ctx.fillStyle = '#f43f5e'; // solid pink
    ctx.beginPath();
    ctx.moveTo(cx + 53, cy + 16);
    ctx.lineTo(cx + 55, cy + 16);
    ctx.lineTo(cx + 54, cy + 18);
    ctx.closePath();
    ctx.fill();

    // Mouth lines
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx + 52, cy + 19, 2.5, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 55, cy + 19, 2.5, 0, Math.PI);
    ctx.stroke();

    // Whiskers (left/right lines)
    ctx.strokeStyle = skin === 'tuxedo' ? '#ffffff' : 'rgba(100, 116, 139, 0.7)';
    ctx.lineWidth = 1.5;
    // Right whiskers (since cat faces right)
    ctx.beginPath();
    ctx.moveTo(cx + 53, cy + 18); ctx.lineTo(cx + 64, cy + 16);
    ctx.moveTo(cx + 53, cy + 19); ctx.lineTo(cx + 65, cy + 20);
    ctx.moveTo(cx + 53, cy + 20); ctx.lineTo(cx + 63, cy + 24);
    // Left side cheek whispers
    ctx.moveTo(cx + 38, cy + 17); ctx.lineTo(cx + 31, cy + 16);
    ctx.moveTo(cx + 38, cy + 18); ctx.lineTo(cx + 30, cy + 20);
    ctx.stroke();

    ctx.restore();

    if (isHurt) {
      ctx.restore();
    }

    // Draw Sweat/Ouch drops if hurt
    if (cat.hurtTimer > 0) {
      ctx.fillStyle = '#38bdf8'; // bright water blue
      ctx.beginPath();
      ctx.arc(cat.x + cat.width + 5, cat.y - 10, 3, 0, Math.PI * 2);
      ctx.arc(cat.x - 10, cat.y + 10, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // Helper to draw Game Collectibles
  const drawCollectible = (ctx: CanvasRenderingContext2D, x: number, y: number, type: 'fish' | 'milk' | 'catnip') => {
    ctx.save();
    
    // Add light yellow backing glow
    ctx.shadowBlur = 8;
    ctx.shadowColor = type === 'catnip' ? '#c084fc' : '#fef08a';

    if (type === 'fish') {
      // Golden delicious whole fish!
      ctx.fillStyle = '#f59e0b'; // amber gold
      ctx.beginPath();
      ctx.ellipse(x + 14, y + 14, 14, 8, Math.PI / 12, 0, Math.PI * 2);
      ctx.fill();

      // Tail fin
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 14);
      ctx.lineTo(x - 4, y + 6);
      ctx.lineTo(x - 4, y + 22);
      ctx.closePath();
      ctx.fill();

      // Eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x + 22, y + 12, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(x + 22, y + 12, 1, 0, Math.PI * 2);
      ctx.fill();

      // Stripes on fish body
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 15, y + 8); ctx.lineTo(x + 13, y + 20);
      ctx.moveTo(x + 10, y + 8); ctx.lineTo(x + 8, y + 20);
      ctx.stroke();

    } else if (type === 'milk') {
      // White milk bottle
      ctx.fillStyle = '#f1f5f9'; // glass container white
      ctx.fillRect(x + 8, y + 6, 12, 20);
      ctx.beginPath();
      ctx.ellipse(x + 14, y + 26, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Milk blue label
      ctx.fillStyle = '#60a5fa'; // sweet blue
      ctx.fillRect(x + 8, y + 12, 12, 6);

      // Label print (tiny cow head or bone symbol)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 13, y + 14, 3, 3);

      // Bottle cap
      ctx.fillStyle = '#ef4444'; // red cap
      ctx.fillRect(x + 11, y + 2, 6, 4);

    } else if (type === 'catnip') {
      // Glowing green catnip leaf
      ctx.fillStyle = '#4ade80'; // soft leaf green
      ctx.beginPath();
      ctx.ellipse(x + 14, y + 14, 10, 14, Math.PI / 4, 0, Math.PI * 2);
      ctx.ellipse(x + 14, y + 14, 10, 14, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();

      // Leaf veins
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 24);
      ctx.lineTo(x + 24, y + 4);
      ctx.moveTo(x + 10, y + 18); ctx.lineTo(x + 10, y + 10);
      ctx.moveTo(x + 18, y + 18); ctx.lineTo(x + 18, y + 10);
      ctx.stroke();
    }

    ctx.restore();
  };

  // Helper to draw Obstacles
  const drawObstacle = (ctx: CanvasRenderingContext2D, obs: GameObstacle) => {
    ctx.save();

    if (obs.type === 'rock') {
      // Grey solid stone with cracks
      const rockGrad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.height);
      rockGrad.addColorStop(0, '#94a3b8');
      rockGrad.addColorStop(1, '#475569');
      ctx.fillStyle = rockGrad;

      ctx.beginPath();
      ctx.moveTo(obs.x, obs.y + obs.height);
      ctx.lineTo(obs.x + 5, obs.y + 10);
      ctx.lineTo(obs.x + 15, obs.y + 3);
      ctx.lineTo(obs.x + obs.width - 8, obs.y);
      ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
      ctx.closePath();
      ctx.fill();

      // Rock details (cracks)
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(obs.x + 10, obs.y + 12);
      ctx.lineTo(obs.x + 18, obs.y + 24);
      ctx.lineTo(obs.x + 22, obs.y + 28);
      ctx.stroke();

    } else if (obs.type === 'dog') {
      // Cute sleeping brown puppy
      const bx = obs.x;
      const by = obs.y;

      // Body (brown oval)
      ctx.fillStyle = '#854d0e'; // golden brown
      ctx.beginPath();
      ctx.ellipse(bx + 25, by + 24, 18, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Head
      ctx.beginPath();
      ctx.arc(bx + 16, by + 16, 11, 0, Math.PI * 2);
      ctx.fill();

      // Sleeping Eyes (ZZZ marks above / closed eyes arcs)
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx + 12, by + 16, 2.5, 0, Math.PI, false);
      ctx.arc(bx + 20, by + 16, 2.5, 0, Math.PI, false);
      ctx.stroke();

      // Nose (black)
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(bx + 16, by + 21, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Floppy ears
      ctx.fillStyle = '#451a03'; // dark brown
      ctx.beginPath();
      ctx.ellipse(bx + 8, by + 14, 4, 8, Math.PI / 6, 0, Math.PI * 2);
      ctx.ellipse(bx + 24, by + 14, 4, 8, -Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();

      // Sleeping ZZZ text indicators rotating slowly
      const zOffset = Math.floor(stateRef.current.gameTime / 500) % 3;
      ctx.fillStyle = '#38bdf8'; // celestial blue Z
      ctx.font = 'bold 11px sans-serif';
      if (zOffset === 0) ctx.fillText('z', bx + 28, by - 4);
      if (zOffset === 1) ctx.fillText('Z', bx + 34, by - 10);
      if (zOffset === 2) ctx.fillText('zZ', bx + 36, by - 6);

    } else if (obs.type === 'puddle') {
      // Blue water puddle on ground
      const px = obs.x;
      const py = obs.y;

      ctx.fillStyle = '#0284c7'; // clean puddle water
      ctx.beginPath();
      ctx.ellipse(px + 25, py + 8, 25, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Reflection highlight line
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(px + 22, py + 7, 18, 2, 0, 0, Math.PI * 2);
      ctx.stroke();

    } else if (obs.type === 'yarn') {
      // Rolling yarn ball (pink or purple)
      const yx = obs.x;
      const yy = obs.y;
      const radius = obs.width / 2;

      // Calculate roll rotation based on X coordinate
      const angle = (yx / radius) % (Math.PI * 2);

      ctx.translate(yx + radius, yy + radius);
      ctx.rotate(angle);

      // Base ball
      ctx.fillStyle = '#ec4899'; // bubblegum pink
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();

      // Wool textures wrapping around
      ctx.strokeStyle = '#be185d';
      ctx.lineWidth = 2.5;
      
      // Arc 1
      ctx.beginPath();
      ctx.arc(-radius * 0.3, 0, radius * 0.8, -Math.PI/3, Math.PI/3);
      ctx.stroke();

      // Arc 2
      ctx.beginPath();
      ctx.arc(radius * 0.3, 0, radius * 0.8, Math.PI * 0.7, Math.PI * 1.3);
      ctx.stroke();

      // Main diagonal wrap
      ctx.beginPath();
      ctx.moveTo(-radius * 0.7, -radius * 0.7);
      ctx.lineTo(radius * 0.7, radius * 0.7);
      ctx.stroke();
    }

    ctx.restore();
  };

  // Draw Microphone Level HUD Overlay
  const drawVolumeHUD = (ctx: CanvasRenderingContext2D, x: number, y: number, vol: number) => {
    const { walkThreshold, jumpThreshold } = stateRef.current.calibrationSettings;
    const isMalay = activeLanguage === 'ms';

    ctx.save();
    // Glassmorphic background box
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, 160, 42, 8);
    ctx.fill();
    ctx.stroke();

    // Volume progress bar background
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.beginPath();
    ctx.roundRect(x + 10, y + 25, 140, 8, 4);
    ctx.fill();

    // Fill current volume
    let fillGrad = ctx.createLinearGradient(x + 10, 0, x + 150, 0);
    fillGrad.addColorStop(0, '#4ade80'); // green
    fillGrad.addColorStop(0.6, '#facc15'); // yellow
    fillGrad.addColorStop(1, '#ef4444'); // red

    ctx.fillStyle = fillGrad;
    ctx.beginPath();
    ctx.roundRect(x + 10, y + 25, (vol / 100) * 140, 8, 4);
    ctx.fill();

    // Draw Threshold vertical lines
    // Walk marker
    const walkX = x + 10 + (walkThreshold / 100) * 140;
    ctx.strokeStyle = '#a855f7'; // purple
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(walkX, y + 22);
    ctx.lineTo(walkX, y + 36);
    ctx.stroke();

    // Jump marker
    const jumpX = x + 10 + (jumpThreshold / 100) * 140;
    ctx.strokeStyle = '#f43f5e'; // pink
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(jumpX, y + 22);
    ctx.lineTo(jumpX, y + 36);
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '10px monospace';
    ctx.fillText(`${isMalay ? 'SUARA' : 'MIC'}: ${vol}%`, x + 10, y + 16);

    ctx.font = '8px monospace';
    ctx.fillStyle = '#c084fc';
    ctx.fillText(isMalay ? 'LARI' : 'RUN', walkX - 8, y + 13);
    ctx.fillStyle = '#fda4af';
    ctx.fillText(isMalay ? 'LOMPAT' : 'JUMP', jumpX - 12, y + 13);

    ctx.restore();
  };

  return (
    <div id="game-stage-container" ref={containerRef} className="relative w-full overflow-hidden rounded-2xl shadow-xl bg-slate-900 border-4 border-slate-700">
      
      {/* Real-time score indicator inside game */}
      {gameState === 'PLAYING' && (
        <div className="absolute top-4 right-4 flex items-center gap-3 z-10 select-none">
          {catnipActive && (
            <span className="px-2 py-1 bg-amber-400 text-slate-900 font-bold text-xs rounded-full animate-bounce">
              🌈 CATNIP SPEED!
            </span>
          )}
          <div className="px-4 py-2 bg-slate-900/80 backdrop-blur-md rounded-xl border border-slate-700 flex flex-col items-end">
            <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">
              {activeLanguage === 'ms' ? 'SKOR' : 'SCORE'}
            </span>
            <span className="text-2xl font-black text-amber-400 font-mono">
              {currentScore}
            </span>
          </div>
        </div>
      )}

      {/* Primary HTML5 Canvas */}
      <canvas id="game-canvas" ref={canvasRef} className="block w-full" />
    </div>
  );
}
