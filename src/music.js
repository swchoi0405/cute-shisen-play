// 배경음악: 이 게임을 위해 직접 작곡한 8마디 오르골풍 곡을 Web Audio로 실시간 합성.
// 음원 파일·샘플을 쓰지 않으므로 외부 저작권 문제가 없음.
let ctx = null, master = null, timer = 0, nextTime = 0, step = 0;
let wanted = true, allowed = false, muted = false;

const BPM = 100, EIGHTH = 60 / BPM / 2;
// 8분음표 단위 멜로디(MIDI 번호, null = 쉼). 코드 진행 C | Am | F | G | C | Am | Dm G | C
export const MELODY = [
  76, 79, 84, 79, 76, null, 74, 76,
  72, 76, 81, 76, 72, null, 71, 72,
  69, 72, 77, 81, 79, 77, 76, 77,
  79, null, 74, null, 71, 74, 79, null,
  76, 79, 84, 86, 88, null, 86, 84,
  81, null, 76, null, 84, 83, 81, null,
  77, 81, 86, null, 86, 84, 83, 79,
  84, null, 79, 76, 72, null, null, null,
];
// 4분음표마다 베이스(근음·5음 번갈아)
export const BASS = [
  48, 55, 48, 55,  45, 52, 45, 52,  41, 48, 41, 48,  43, 50, 43, 50,
  48, 55, 48, 55,  45, 52, 45, 52,  50, 57, 43, 50,  48, 55, 48, 43,
];
const hz = m => 440 * 2 ** ((m - 69) / 12);

function note(freq, t, dur, type, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}

function schedule() {
  while (nextTime < ctx.currentTime + 0.35) {
    const i = step % MELODY.length, m = MELODY[i];
    if (m != null) {
      note(hz(m), nextTime, 0.7, 'sine', 0.5);          // 오르골 몸통
      note(hz(m + 12), nextTime, 0.25, 'triangle', 0.08); // 반짝이는 배음
    }
    if (i % 2 === 0) note(hz(BASS[i / 2]), nextTime, EIGHTH * 1.8, 'triangle', 0.32);
    nextTime += EIGHTH; step++;
  }
}

function sync() {
  const play = wanted && allowed && !muted && !document.hidden;
  if (play) {
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain(); master.gain.value = 0.07; master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      if (!timer) { nextTime = ctx.currentTime + 0.1; timer = setInterval(schedule, 100); schedule(); }
    } catch {}
  } else if (timer) {
    clearInterval(timer); timer = 0;
    ctx?.suspend?.();
  }
}

export const isPlaying = () => !!timer;
export const musicOn = () => wanted;
export function setMusic(v) { wanted = !!v; sync(); }
export function setMusicMuted(v) { muted = !!v; sync(); }
// 브라우저는 사용자가 한 번 터치한 뒤에만 소리를 낼 수 있음
export function unlockMusic() { if (!allowed) { allowed = true; sync(); } }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', sync);
