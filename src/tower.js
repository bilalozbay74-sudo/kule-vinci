import { CONFIG } from './config.js';

const MAX_LEAN = 0.25;

export function towerLean(offsets, blockWidth) {
  const n = Math.max(1, offsets.length);
  const sum = offsets.reduce((a, b) => a + b, 0);
  const lean = (sum / (blockWidth * n)) * 0.5;
  return Math.max(-MAX_LEAN, Math.min(MAX_LEAN, lean));
}

export function wobble(t, missStreak) {
  let amp = 0.005 + 0.004 * missStreak;
  if (missStreak >= CONFIG.WARN_MISSES) amp *= 2.5;
  return amp * Math.sin(2 * Math.PI * 2 * t);
}

export function warningShake(warning) {
  return warning ? 3 : 0;
}
