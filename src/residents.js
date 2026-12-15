// Kuleye uçarak gelen sakinler: tür seçimi ve uçuş hareketi (dünya koordinatları, y yukarı).
export const FLIGHT_TIME = 1.8;

export function residentKind(floor) {
  if (floor <= 50) return 'umbrella';
  if (floor <= 100) return 'parachute';
  return 'astronaut';
}

export function createFlight({ kind, from, to, delay = 0, outfit = 0, side = 1 }) {
  return { kind, from, to, t: -delay, outfit, side, fleeing: false };
}

// Süzülerek inme: başta hızlı, sona doğru yavaşlar
const ease = p => 1 - Math.pow(1 - p, 2.2);

export function flightPos(f) {
  const p = Math.max(0, Math.min(1, f.t / FLIGHT_TIME));
  const e = ease(p);
  const sway = f.kind === 'umbrella' ? 28 : f.kind === 'parachute' ? 16 : 6;
  const wobble = Math.sin(p * Math.PI * 3) * sway * (1 - p);
  return {
    x: f.from.x + (f.to.x - f.from.x) * e + wobble,
    y: f.from.y + (f.to.y - f.from.y) * e,
    p,
    tilt: Math.cos(p * Math.PI * 3) * (1 - p) * (f.kind === 'astronaut' ? 0.1 : 0.25),
  };
}

export function stepFlights(flights, dt) {
  const arrived = [];
  const rest = [];
  for (const f of flights) {
    if (f.fleeing) {
      f.t -= dt * 1.4;
      if (f.t > 0) rest.push(f);
      continue;
    }
    f.t += dt;
    if (f.t >= FLIGHT_TIME) arrived.push(f);
    else rest.push(f);
  }
  return { flights: rest, arrived };
}
