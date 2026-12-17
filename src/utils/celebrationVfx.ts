import confetti from 'canvas-confetti';
import type { AtmosphereId } from '../types/studio';

const CONFETTI_PALETTES: Record<AtmosphereId, string[]> = {
  aurora: ['#F4FBFF', '#A7D8FF', '#FFE9AA', '#6EA8E5'],
  cafe: ['#FFF7E4', '#E6B85C', '#D97B48', '#FCE3A6'],
  market: ['#FFF4DC', '#E6B85C', '#E04F45', '#68B37C'],
  velvet: ['#FFF3D6', '#E8C56E', '#C42834', '#F7DFA0'],
  newyear: ['#FFE596', '#F4B84A', '#E23A32', '#FFF4D2'],
  birthday: ['#F6A0B8', '#FFE49E', '#FCEAF0', '#D9A7E8'],
};

export function fireWaxSealConfetti(atmosphere: AtmosphereId): void {
  try {
    void confetti({
      particleCount: 42,
      spread: 68,
      startVelocity: 26,
      scalar: 0.72,
      ticks: 130,
      origin: { x: 0.5, y: 0.48 },
      colors: CONFETTI_PALETTES[atmosphere],
      disableForReducedMotion: true,
    });
  } catch {
    // Ignore safely
  }
}

export function fireUnboxConfetti(atmosphere: AtmosphereId): () => void {
  let waveTimer: number | null = null;
  try {
    const colors = CONFETTI_PALETTES[atmosphere];
    void confetti({
      particleCount: 48,
      spread: 95,
      startVelocity: 34,
      scalar: 0.78,
      origin: { x: 0.5, y: 0.48 },
      colors,
      disableForReducedMotion: true,
    });

    waveTimer = window.setTimeout(() => {
      try {
        void confetti({
          particleCount: 26,
          angle: 60,
          spread: 52,
          startVelocity: 30,
          scalar: 0.72,
          origin: { x: 0.12, y: 0.58 },
          colors,
          disableForReducedMotion: true,
        });
        void confetti({
          particleCount: 26,
          angle: 120,
          spread: 52,
          startVelocity: 30,
          scalar: 0.72,
          origin: { x: 0.88, y: 0.58 },
          colors,
          disableForReducedMotion: true,
        });
      } catch {
        // Ignore safely
      }
    }, 1250);
  } catch {
    // Ignore safely
  }

  return () => {
    if (waveTimer !== null) {
      window.clearTimeout(waveTimer);
      waveTimer = null;
    }
  };
}

export function fireVoucherRevealConfetti(atmosphere: AtmosphereId): void {
  try {
    void confetti({
      particleCount: 38,
      spread: 62,
      startVelocity: 24,
      scalar: 0.78,
      origin: { x: 0.5, y: 0.54 },
      colors: CONFETTI_PALETTES[atmosphere],
      disableForReducedMotion: true,
    });
  } catch {
    // Ignore safely
  }
}
