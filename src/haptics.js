// 패를 누를 때 짧은 진동 (Android Chrome 등 navigator.vibrate 지원 기기만, iOS Safari는 조용히 무시)
let on = true;
export const canVibrate = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
export const setHaptics = v => { on = !!v; };
export const hapticsOn = () => on;

// 종류별 세기: 선택은 아주 짧게, 짝 맞춤은 톡-톡, 막힘은 투박하게 두 번
export const PATTERNS = {
  select: 8,
  match: [14, 40, 22],
  nope: [35, 50, 35],
  clear: [30, 60, 30, 60, 80],
};

export function buzz(name, combo = 1) {
  if (!on || !canVibrate()) return false;
  let p = PATTERNS[name];
  if (p == null) return false;
  // 콤보일수록 마지막 진동을 조금 길게 (최대 +30ms)
  if (name === 'match' && combo > 1) p = [p[0], p[1], p[2] + Math.min(30, (combo - 1) * 6)];
  try { return navigator.vibrate(p); } catch { return false; }
}
