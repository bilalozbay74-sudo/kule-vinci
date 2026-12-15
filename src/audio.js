// Kodla üretilen basit sesler (WebAudio). Dosya yok.
const MUTE_KEY = 'kuleVinci.muted';

const SOUNDS = {
  drop:       [{ f: 320, to: 180, d: 0.12, type: 'triangle', v: 0.25 }],
  perfect:    [{ f: 660, d: 0.08, type: 'sine', v: 0.3 }, { f: 990, d: 0.14, type: 'sine', v: 0.3, at: 0.07 }],
  multiplier: [{ f: 523, d: 0.08, type: 'square', v: 0.12 }, { f: 784, d: 0.08, type: 'square', v: 0.12, at: 0.08 }, { f: 1046, d: 0.14, type: 'square', v: 0.12, at: 0.16 }],
  warning:    [{ f: 220, d: 0.18, type: 'sawtooth', v: 0.18 }, { f: 220, d: 0.18, type: 'sawtooth', v: 0.18, at: 0.25 }],
  collapse:   [{ f: 140, to: 40, d: 0.9, type: 'sawtooth', v: 0.3 }, { noise: true, d: 0.8, v: 0.35 }],
  stage:      [{ f: 392, d: 0.12, type: 'triangle', v: 0.3 }, { f: 523, d: 0.12, type: 'triangle', v: 0.3, at: 0.12 }, { f: 784, d: 0.3, type: 'triangle', v: 0.3, at: 0.24 }],
  finish:     [523, 659, 784, 1046, 1318].map((f, i) => ({ f, d: 0.35, type: 'triangle', v: 0.28, at: i * 0.15 })),
};

export function createAudio(storage) {
  let ac = null;
  let muted = false;
  try { muted = storage?.getItem(MUTE_KEY) === '1'; } catch { /* yok say */ }

  function unlock() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ac = new AC();
  }

  function tone(n, t0) {
    const t = t0 + (n.at || 0);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(n.v, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + n.d);
    gain.connect(ac.destination);
    let src;
    if (n.noise) {
      const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * n.d), ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      src = ac.createBufferSource();
      src.buffer = buf;
    } else {
      src = ac.createOscillator();
      src.type = n.type;
      src.frequency.setValueAtTime(n.f, t);
      if (n.to) src.frequency.exponentialRampToValueAtTime(n.to, t + n.d);
    }
    src.connect(gain);
    src.start(t);
    src.stop(t + n.d + 0.02);
  }

  return {
    get muted() { return muted; },
    unlock,
    setMuted(b) {
      muted = b;
      try { storage?.setItem(MUTE_KEY, b ? '1' : '0'); } catch { /* yok say */ }
    },
    play(name) {
      if (muted || !ac || !SOUNDS[name]) return;
      const t0 = ac.currentTime + 0.005;
      for (const n of SOUNDS[name]) tone(n, t0);
    },
  };
}
