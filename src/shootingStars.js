// Uzay aşamalarında ara sıra kayan yıldızlar.
export function createShootingSky(rand = Math.random) {
  return { list: [], nextIn: 1.5 + rand() * 3 };
}

export function stepShootingSky(sky, dt, active, rand, W, H) {
  if (active) {
    sky.nextIn -= dt;
    if (sky.nextIn <= 0) {
      const fromLeft = rand() < 0.5;
      const speed = 700 + rand() * 500;
      const angle = (0.35 + rand() * 0.3) * (fromLeft ? 1 : -1);
      sky.list.push({
        x: fromLeft ? -20 + rand() * W * 0.5 : W * 0.5 + rand() * W * 0.5 + 20,
        y: rand() * H * 0.45,
        vx: Math.cos(angle) * speed * (fromLeft ? 1 : -1),
        vy: Math.abs(Math.sin(angle)) * speed,
        life: 1,
        len: 90 + rand() * 80,
      });
      sky.nextIn = 2.5 + rand() * 5;
    }
  }
  for (const s of sky.list) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt * 0.9;
  }
  sky.list = sky.list.filter(s => s.life > 0);
  return sky;
}
