import { CONFIG } from './config.js';
import { TOTAL_BLOCKS } from './stages.js';

export function createGameState() {
  return {
    drops: 0, placed: 0, score: 0,
    streak: 0, multiplier: 1, speedFactor: 1,
    missStreak: 0, lostStreak: 0, warning: false,
    collapsed: false, finished: false,
    stageIndex: 0, ropeFactor: 1,
  };
}

export function classifyDrop(offset, blockWidth) {
  const d = Math.abs(offset);
  if (d <= CONFIG.PERFECT_TOLERANCE * blockWidth) return 'perfect';
  if (d >= blockWidth) return 'lost';
  return 'offset';
}

export function applyDrop(prev, kind) {
  const s = { ...prev };
  const events = [kind];
  s.drops++;
  if (kind !== 'lost') s.placed++;
  s.lostStreak = kind === 'lost' ? s.lostStreak + 1 : 0;

  if (kind === 'perfect') {
    s.streak++;
    s.missStreak = 0;
    s.warning = false;
    if (s.streak >= CONFIG.STREAK_FOR_MULT) {
      const m = Math.min(s.streak - 1, CONFIG.MAX_MULT);
      if (m > s.multiplier) {
        s.multiplier = m;
        s.speedFactor = Math.min(s.speedFactor * CONFIG.SPEED_STEP, CONFIG.SPEED_CAP);
        events.push('multiplier');
      }
    }
    s.score += (CONFIG.BASE_POINTS + CONFIG.PERFECT_BONUS) * s.multiplier;
  } else {
    s.streak = 0;
    s.multiplier = 1;
    s.missStreak++;
    if (kind === 'offset') s.score += CONFIG.BASE_POINTS;
    if (s.missStreak >= CONFIG.WARN_MISSES) {
      if (!s.warning) events.push('warning');
      s.warning = true;
    }
    if (s.missStreak >= CONFIG.COLLAPSE_MISSES || s.lostStreak >= CONFIG.COLLAPSE_LOST) {
      s.collapsed = true;
      events.push('collapse');
      return { state: s, events };
    }
  }

  s.ropeFactor *= CONFIG.ROPE_STEP;

  if (s.drops % CONFIG.BLOCKS_PER_STAGE === 0) {
    if (s.drops >= TOTAL_BLOCKS) {
      s.finished = true;
      events.push('finish');
    } else {
      s.stageIndex++;
      s.ropeFactor = 1;
      events.push('stage');
    }
  }
  return { state: s, events };
}
