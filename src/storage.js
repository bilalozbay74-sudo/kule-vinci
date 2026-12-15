const KEY = 'kuleVinci.best';
const ZERO = () => ({ score: 0, stageIndex: 0, residents: 0 });

export function loadBest(storage) {
  try {
    const raw = storage?.getItem(KEY);
    if (!raw) return ZERO();
    const v = JSON.parse(raw);
    return {
      score: Number.isFinite(v?.score) ? v.score : 0,
      stageIndex: Number.isFinite(v?.stageIndex) ? v.stageIndex : 0,
      residents: Number.isFinite(v?.residents) ? v.residents : 0,
    };
  } catch {
    return ZERO();
  }
}

export function saveBest(storage, { score, stageIndex, residents = 0 }) {
  const old = loadBest(storage);
  const best = {
    score: Math.max(old.score, score),
    stageIndex: Math.max(old.stageIndex, stageIndex),
    residents: Math.max(old.residents, residents),
  };
  try {
    storage?.setItem(KEY, JSON.stringify(best));
  } catch {
    /* depolama kapalı: sessizce geç */
  }
  return best;
}

// Test kısayoluyla (?stage=N) başlayan oyunlar gerçek rekora sayılmaz.
export function recordBest(storage, result, isDebug) {
  return isDebug ? loadBest(storage) : saveBest(storage, result);
}
