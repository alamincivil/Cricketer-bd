import confetti from 'canvas-confetti';
import { playGameSound } from './cricketMiniGames';

const TIGER_CONFETTI_COLORS = ['#006a4e', '#10b981', '#facc15', '#f42a41'];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Fires a subtle Bangladesh-cricket-themed confetti burst for 3+ day streaks.
 * Respects `prefers-reduced-motion`.
 */
export function fireStreakConfetti(streak: number): void {
  if (streak < 3 || typeof window === 'undefined' || prefersReducedMotion()) {
    return;
  }

  const isMajorMilestone = streak >= 7;

  void confetti({
    particleCount: isMajorMilestone ? 56 : 38,
    spread: 62,
    startVelocity: 28,
    gravity: 0.95,
    ticks: 160,
    scalar: 0.9,
    origin: { y: 0.65 },
    colors: TIGER_CONFETTI_COLORS,
    disableForReducedMotion: true,
  });

  if (isMajorMilestone) {
    window.setTimeout(() => {
      void confetti({
        particleCount: 28,
        angle: 60,
        spread: 52,
        startVelocity: 26,
        origin: { x: 0.08, y: 0.72 },
        colors: TIGER_CONFETTI_COLORS,
        disableForReducedMotion: true,
      });
      void confetti({
        particleCount: 28,
        angle: 120,
        spread: 52,
        startVelocity: 26,
        origin: { x: 0.92, y: 0.72 },
        colors: TIGER_CONFETTI_COLORS,
        disableForReducedMotion: true,
      });
    }, 180);
  }
}

/**
 * Plays subtle celebratory audio feedback when maintaining a 3+ day streak.
 */
export function celebrateStreak(streak: number, soundEnabled: boolean): void {
  if (streak < 3) return;
  fireStreakConfetti(streak);
  if (soundEnabled) {
    const intensity = Math.min(1, (streak - 2) / 10);
    playGameSound(streak >= 7 ? 'podium' : 'win', true, {
      volume: 0.42,
      intensity,
    });
  }
}
