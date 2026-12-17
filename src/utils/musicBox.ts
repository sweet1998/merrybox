import type { MusicTrackId } from '../types/studio';

interface NoteStep {
  freq: number;
  beats: number;
}

const TRACKS: Record<Exclude<MusicTrackId, 'none'>, { tempoMs: number; notes: NoteStep[] }> = {
  wish: {
    tempoMs: 360,
    notes: [
      { freq: 392.0, beats: 1 },
      { freq: 523.25, beats: 1 },
      { freq: 523.25, beats: 0.5 },
      { freq: 587.33, beats: 0.5 },
      { freq: 523.25, beats: 0.5 },
      { freq: 493.88, beats: 0.5 },
      { freq: 440.0, beats: 1 },
      { freq: 440.0, beats: 1 },
      { freq: 440.0, beats: 1 },
      { freq: 587.33, beats: 1 },
      { freq: 587.33, beats: 0.5 },
      { freq: 659.25, beats: 0.5 },
      { freq: 587.33, beats: 0.5 },
      { freq: 523.25, beats: 0.5 },
      { freq: 493.88, beats: 1 },
      { freq: 392.0, beats: 1 },
      { freq: 392.0, beats: 1 },
      { freq: 659.25, beats: 1 },
      { freq: 659.25, beats: 0.5 },
      { freq: 698.46, beats: 0.5 },
      { freq: 659.25, beats: 0.5 },
      { freq: 587.33, beats: 0.5 },
      { freq: 523.25, beats: 1 },
      { freq: 440.0, beats: 1 },
      { freq: 392.0, beats: 0.5 },
      { freq: 392.0, beats: 0.5 },
      { freq: 440.0, beats: 1 },
      { freq: 587.33, beats: 1 },
      { freq: 493.88, beats: 1 },
      { freq: 523.25, beats: 2 },
    ],
  },
  jingle: {
    tempoMs: 280,
    notes: [
      { freq: 659.25, beats: 1 },
      { freq: 659.25, beats: 1 },
      { freq: 659.25, beats: 2 },
      { freq: 659.25, beats: 1 },
      { freq: 659.25, beats: 1 },
      { freq: 659.25, beats: 2 },
      { freq: 659.25, beats: 1 },
      { freq: 783.99, beats: 1 },
      { freq: 523.25, beats: 1.5 },
      { freq: 587.33, beats: 0.5 },
      { freq: 659.25, beats: 3 },
      { freq: 0, beats: 1 },
      { freq: 698.46, beats: 1 },
      { freq: 698.46, beats: 1 },
      { freq: 698.46, beats: 1.5 },
      { freq: 698.46, beats: 0.5 },
      { freq: 698.46, beats: 1 },
      { freq: 659.25, beats: 1 },
      { freq: 659.25, beats: 1 },
      { freq: 659.25, beats: 1 },
      { freq: 587.33, beats: 1 },
      { freq: 587.33, beats: 1 },
      { freq: 659.25, beats: 1 },
      { freq: 587.33, beats: 2 },
      { freq: 783.99, beats: 2 },
    ],
  },
  silent: {
    tempoMs: 420,
    notes: [
      { freq: 392.0, beats: 1.5 },
      { freq: 440.0, beats: 0.5 },
      { freq: 392.0, beats: 1 },
      { freq: 329.63, beats: 2.5 },
      { freq: 392.0, beats: 1.5 },
      { freq: 440.0, beats: 0.5 },
      { freq: 392.0, beats: 1 },
      { freq: 329.63, beats: 2.5 },
      { freq: 587.33, beats: 2 },
      { freq: 587.33, beats: 1 },
      { freq: 493.88, beats: 2.5 },
      { freq: 523.25, beats: 2 },
      { freq: 523.25, beats: 1 },
      { freq: 392.0, beats: 2.5 },
    ],
  },
  spring: {
    tempoMs: 250,
    notes: [
      { freq: 523.25, beats: 1 },
      { freq: 659.25, beats: 1 },
      { freq: 783.99, beats: 1 },
      { freq: 659.25, beats: 1 },
      { freq: 587.33, beats: 1 },
      { freq: 523.25, beats: 1 },
      { freq: 440.0, beats: 2 },
      { freq: 523.25, beats: 1 },
      { freq: 587.33, beats: 1 },
      { freq: 659.25, beats: 1 },
      { freq: 783.99, beats: 1 },
      { freq: 880.0, beats: 1.5 },
      { freq: 783.99, beats: 0.5 },
      { freq: 659.25, beats: 2 },
      { freq: 783.99, beats: 1 },
      { freq: 880.0, beats: 1 },
      { freq: 1046.5, beats: 1.5 },
      { freq: 880.0, beats: 0.5 },
      { freq: 783.99, beats: 1 },
      { freq: 659.25, beats: 1 },
      { freq: 587.33, beats: 2 },
      { freq: 659.25, beats: 1 },
      { freq: 587.33, beats: 1 },
      { freq: 523.25, beats: 1 },
      { freq: 440.0, beats: 1 },
      { freq: 392.0, beats: 1 },
      { freq: 523.25, beats: 3 },
    ],
  },
  newyear: {
    tempoMs: 360,
    notes: [
      { freq: 392.0, beats: 1 },
      { freq: 523.25, beats: 1.5 },
      { freq: 523.25, beats: 0.5 },
      { freq: 523.25, beats: 1 },
      { freq: 659.25, beats: 1 },
      { freq: 587.33, beats: 1.5 },
      { freq: 523.25, beats: 0.5 },
      { freq: 587.33, beats: 1 },
      { freq: 659.25, beats: 1 },
      { freq: 523.25, beats: 1.5 },
      { freq: 523.25, beats: 0.5 },
      { freq: 659.25, beats: 1 },
      { freq: 783.99, beats: 1 },
      { freq: 880.0, beats: 3 },
      { freq: 880.0, beats: 1 },
      { freq: 783.99, beats: 1.5 },
      { freq: 659.25, beats: 0.5 },
      { freq: 659.25, beats: 1 },
      { freq: 523.25, beats: 1 },
      { freq: 587.33, beats: 1.5 },
      { freq: 523.25, beats: 0.5 },
      { freq: 587.33, beats: 1 },
      { freq: 659.25, beats: 1 },
      { freq: 523.25, beats: 1.5 },
      { freq: 440.0, beats: 0.5 },
      { freq: 440.0, beats: 1 },
      { freq: 392.0, beats: 1 },
      { freq: 523.25, beats: 3 },
    ],
  },
  birthday: {
    tempoMs: 340,
    notes: [
      { freq: 392.0, beats: 0.75 },
      { freq: 392.0, beats: 0.25 },
      { freq: 440.0, beats: 1 },
      { freq: 392.0, beats: 1 },
      { freq: 523.25, beats: 1 },
      { freq: 493.88, beats: 2 },
      { freq: 392.0, beats: 0.75 },
      { freq: 392.0, beats: 0.25 },
      { freq: 440.0, beats: 1 },
      { freq: 392.0, beats: 1 },
      { freq: 587.33, beats: 1 },
      { freq: 523.25, beats: 2 },
      { freq: 392.0, beats: 0.75 },
      { freq: 392.0, beats: 0.25 },
      { freq: 783.99, beats: 1 },
      { freq: 659.25, beats: 1 },
      { freq: 523.25, beats: 1 },
      { freq: 493.88, beats: 1 },
      { freq: 440.0, beats: 2 },
      { freq: 698.46, beats: 0.75 },
      { freq: 698.46, beats: 0.25 },
      { freq: 659.25, beats: 1 },
      { freq: 523.25, beats: 1 },
      { freq: 587.33, beats: 1 },
      { freq: 523.25, beats: 2.5 },
    ],
  },
};

let sharedCtx: AudioContext | null = null;
let stepTimer: number | null = null;
let activePlayId = 0;
let lastSparkleAt = 0;
let audioUnlocked = false;
let wxBridgeBound = false;

function getAudioContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedCtx) {
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

/**
 * Unlocks iOS Safari & WeChat WKWebView Web Audio via a 1-sample silent buffer on user gesture.
 */
export function unlockMobileAudio(): void {
  if (typeof window === 'undefined') return;
  if (!wxBridgeBound) {
    wxBridgeBound = true;
    document.addEventListener(
      'WeixinJSBridgeReady',
      () => {
        audioUnlocked = false;
        unlockMobileAudio();
      },
      { once: true }
    );
  }
  const ctx = getAudioContext();
  if (!ctx || (audioUnlocked && ctx.state === 'running')) return;
  try {
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
    audioUnlocked = true;
  } catch {
    // Ignore audio context edge failures safely
  }
}

function playBellNote(ctx: AudioContext, freq: number, durationSec: number, volume = 0.08): void {
  if (freq <= 0) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();
    const harmonicGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.35, durationSec * 1.4));

    harmonicGain.gain.setValueAtTime(0.001, now);
    harmonicGain.gain.exponentialRampToValueAtTime(volume * 0.24, now + 0.015);
    harmonicGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.25);

    osc.connect(gain);
    harmonic.connect(harmonicGain);
    gain.connect(ctx.destination);
    harmonicGain.connect(ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + Math.max(0.4, durationSec * 1.45));
    harmonic.stop(now + 0.28);
  } catch {
    // Ignore audio context edge failures safely
  }
}

export function stopMusicBox(): void {
  activePlayId += 1;
  if (stepTimer !== null) {
    window.clearTimeout(stepTimer);
    stepTimer = null;
  }
}

export function startMusicBox(trackId: MusicTrackId): void {
  stopMusicBox();
  if (trackId === 'none') return;
  const track = TRACKS[trackId];
  if (!track) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const playId = activePlayId;
  let index = 0;

  const tick = () => {
    if (playId !== activePlayId) return;
    const step = track.notes[index % track.notes.length];
    const stepDurationMs = step.beats * track.tempoMs;
    playBellNote(ctx, step.freq, stepDurationMs / 1000);
    index += 1;
    stepTimer = window.setTimeout(tick, stepDurationMs);
  };

  tick();
}

export function playWaxSealSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  } catch {
    // Ignore safely
  }
}

export function playSnowChimeSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const chimeNotes = [1046.5, 1318.5, 1567.98, 2093.0];
    chimeNotes.forEach((freq, i) => {
      window.setTimeout(() => {
        playBellNote(ctx, freq, 0.45, 0.032);
      }, i * 70);
    });
  } catch {
    // Ignore safely
  }
}

export function playScratchSparkleSound(): void {
  const nowMs = Date.now();
  if (nowMs - lastSparkleAt < 180) return;
  lastSparkleAt = nowMs;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const freq = 1318.5 + Math.random() * 480;
    playBellNote(ctx, freq, 0.16, 0.022);
  } catch {
    // Ignore safely
  }
}

export function playPageTurnSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const durationSec = 0.34;
    const sampleCount = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      const env = Math.sin((i / sampleCount) * Math.PI);
      channel[i] = (Math.random() * 2 - 1) * env * 0.28;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(1950, ctx.currentTime + durationSec);
    filter.Q.value = 1.1;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    source.stop(ctx.currentTime + durationSec);
  } catch {
    // Ignore safely
  }
}

export function playEnvelopeSlideSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const durationSec = 0.38;
    const sampleCount = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      const env = Math.sin((i / sampleCount) * Math.PI);
      channel[i] = (Math.random() * 2 - 1) * env * 0.22;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(620, ctx.currentTime + durationSec);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    source.stop(ctx.currentTime + durationSec);
  } catch {
    // Ignore safely
  }
}

export function playHeavyWaxStampSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    // Tactile low brass thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(115, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    thudGain.gain.setValueAtTime(0.001, now);
    thudGain.gain.exponentialRampToValueAtTime(0.24, now + 0.015);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.28);

    // Shimmering crystalline seal chord
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => {
        playBellNote(ctx, freq, 0.55, 0.045);
      }, 45 + idx * 55);
    });
  } catch {
    // Ignore safely
  }
}

export function playLetterFlightSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const durationSec = 0.55;
    const sampleCount = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      const env = Math.sin((i / sampleCount) * Math.PI);
      channel[i] = (Math.random() * 2 - 1) * env * 0.2;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + durationSec);
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    source.stop(ctx.currentTime + durationSec);

    const arpeggio = [659.25, 783.99, 1046.5, 1318.5, 1567.98];
    arpeggio.forEach((freq, idx) => {
      window.setTimeout(() => {
        playBellNote(ctx, freq, 0.6, 0.026);
      }, idx * 85);
    });
  } catch {
    // Ignore safely
  }
}

export function playUnboxRevealSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;

    // Crisp wax-crack transient
    const snapSec = 0.11;
    const sampleCount = Math.floor(ctx.sampleRate * snapSec);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      const env = Math.pow(1 - i / sampleCount, 1.8);
      channel[i] = (Math.random() * 2 - 1) * env * 0.32;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.18, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + snapSec);
    noise.connect(hp);
    hp.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + snapSec);

    // Warm resonant impact thump
    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bass.type = 'triangle';
    bass.frequency.setValueAtTime(140, now);
    bass.frequency.exponentialRampToValueAtTime(48, now + 0.24);
    bassGain.gain.setValueAtTime(0.001, now);
    bassGain.gain.exponentialRampToValueAtTime(0.24, now + 0.015);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    bass.connect(bassGain);
    bassGain.connect(ctx.destination);
    bass.start(now);
    bass.stop(now + 0.26);

    // Lush ascending magical harp/bell shimmer
    const shimmer = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98];
    shimmer.forEach((freq, idx) => {
      window.setTimeout(() => {
        playBellNote(ctx, freq, 0.65, 0.036);
      }, 55 + idx * 55);
    });
  } catch {
    // Ignore safely
  }
}

export function playWaxChargeTick(step: 1 | 2 | 3): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const freqs = { 1: 523.25, 2: 659.25, 3: 783.99 } as const;
    playBellNote(ctx, freqs[step], 0.22, 0.024);
  } catch {
    // Ignore safely
  }
}

export function playVoucherWinSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const notes = [783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => {
        playBellNote(ctx, freq, 0.45, 0.036);
      }, idx * 65);
    });
  } catch {
    // Ignore safely
  }
}

