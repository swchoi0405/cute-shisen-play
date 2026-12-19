// 작은 효과음 (Web Audio로 직접 합성, 파일 없음)
let ctx = null, muted = false;
export const setMuted = m => { muted = !!m; };
export const isMuted = () => muted;

function tone(freq, start, dur, type = 'sine', vol = 0.15, slideTo = null) {
  const t0 = ctx.currentTime + start;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

export function sfx(name, combo = 1) {
  if (muted) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const up = 1 + (combo - 1) * 0.12; // 콤보일수록 높게
    switch (name) {
      case 'select': tone(740, 0, 0.07, 'sine', 0.12, 980); break;
      case 'match': tone(660 * up, 0, 0.09, 'triangle', 0.16); tone(990 * up, 0.07, 0.14, 'triangle', 0.16); break;
      case 'nope': tone(260, 0, 0.12, 'square', 0.05, 180); break;
      case 'hint': tone(1200, 0, 0.1, 'sine', 0.1); tone(1500, 0.08, 0.12, 'sine', 0.08); break;
      case 'slide': tone(500, 0, 0.12, 'sine', 0.07, 300); break;
      case 'clear': [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.22, 'triangle', 0.16)); break;
    }
  } catch {}
}
