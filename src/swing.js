export const BASE_OMEGA = 1.6;
export const SWING_AMPLITUDE = 0.6;

export function createCrane() {
  return { phase: 0 };
}

export function stepCrane(crane, dt, speedFactor) {
  crane.phase += BASE_OMEGA * speedFactor * dt;
}

function angle(crane) {
  return SWING_AMPLITUDE * Math.sin(crane.phase);
}

export function craneOffsetX(crane, ropeLength) {
  return ropeLength * Math.sin(angle(crane));
}

export function craneOffsetY(crane, ropeLength) {
  return ropeLength * Math.cos(angle(crane));
}

export function fallTime(height, gravity = 2400) {
  return Math.sqrt((2 * Math.max(0, height)) / gravity);
}
