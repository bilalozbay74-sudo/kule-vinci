export function clampDt(dt) {
  return Math.max(0, Math.min(0.05, dt));
}

export function canDrop(phase) {
  return phase === 'ready';
}
