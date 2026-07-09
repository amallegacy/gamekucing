export type GameState = 'START' | 'PLAYING' | 'GAMEOVER' | 'CALIBRATION';

export type ControlMode = 'VOLUME' | 'SPEECH';

export type Language = 'ms' | 'en';

export interface GameObstacle {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'rock' | 'dog' | 'puddle' | 'yarn';
  speedMultiplier: number;
  passed: boolean;
}

export interface GameCollectible {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'fish' | 'milk' | 'catnip';
  collected: boolean;
  pulseOffset: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  type: 'sparkle' | 'paw' | 'sweat';
}

export interface CalibrationSettings {
  walkThreshold: number; // 0-100
  jumpThreshold: number; // 0-100
  sensitivity: number;  // 1-10
}
