export function clampDt(dt) {
  return Math.max(0, Math.min(0.05, dt));
}

export function canDrop(phase) {
  return phase === 'ready';
}

export function takeDue(list, t) {
  return { due: list.filter(e => e.at <= t), rest: list.filter(e => e.at > t) };
}

export function insideRect(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
