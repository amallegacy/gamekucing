// Sound synthesizer using Web Audio API to avoid requiring external assets

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function playJumpSound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    // A cute cat-like "Meow" jump sound
    // Two oscillators for a richer vocal tone
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';

    // Base pitch sweep for "m-e-o-w"
    // Starts low (m), shoots up (e-o), then curves down slightly (w)
    osc1.frequency.setValueAtTime(250, now);
    osc1.frequency.exponentialRampToValueAtTime(550, now + 0.12);
    osc1.frequency.exponentialRampToValueAtTime(450, now + 0.25);

    // Harmonics for a vocal quality
    osc2.frequency.setValueAtTime(500, now);
    osc2.frequency.exponentialRampToValueAtTime(1100, now + 0.12);
    osc2.frequency.exponentialRampToValueAtTime(900, now + 0.25);

    // Bandpass filter to create vocal formants ("meow" mouth shape change)
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(3.0, now);
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + 0.1);
    filter.frequency.exponentialRampToValueAtTime(800, now + 0.25);

    // Volume envelope
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.12, now + 0.05); // quick fade in
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.25); // fade out

    // Connections
    osc1.connect(filter);
    // Add osc2 slightly quieter
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.4, now);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);

    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.26);
    osc2.stop(now + 0.26);
  } catch (error) {
    console.warn('Failed to play jump sound:', error);
  }
}

export function playCollectSound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = 'sine';
    
    // Arpeggio: quick two-tone chime
    osc.frequency.setValueAtTime(880, now); // A5
    osc.frequency.setValueAtTime(1318.51, now + 0.07); // E6

    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.08, now + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.26);
  } catch (error) {
    console.warn('Failed to play collect sound:', error);
  }
}

export function playHitSound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const noise = ctx.createOscillator(); // Or a low frequency sweep for thump
    const gainNode = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(40, now + 0.15);

    gainNode.gain.setValueAtTime(0.15, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.2);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.2);
  } catch (error) {
    console.warn('Failed to play hit sound:', error);
  }
}

export function playPowerupSound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.3);

    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.1, now + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.36);
  } catch (error) {
    console.warn('Failed to play powerup sound:', error);
  }
}

export function playGameOverSound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    // Sad descending notes (minor triad arpeggio)
    const notes = [392.00, 311.13, 261.63, 196.00]; // G4, Eb4, C4, G3 (C minor)
    
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.15);

      gainNode.gain.setValueAtTime(0, now + idx * 0.15);
      gainNode.gain.linearRampToValueAtTime(0.06, now + idx * 0.15 + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.15 + 0.45);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now + idx * 0.15);
      osc.stop(now + idx * 0.15 + 0.5);
    });
  } catch (error) {
    console.warn('Failed to play game over sound:', error);
  }
}
