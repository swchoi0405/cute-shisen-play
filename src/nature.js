// 하드모드 장애물 그림 (직접 그린 SVG). 바위: 이끼 낀 둥근 돌, 동굴: 풀 덮인 돌무더기에 어두운 굴
export function rockSvg(v = 0) {
  const shapes = [
    'M14 74 C8 52 22 26 46 20 C70 14 90 32 90 56 C92 76 78 88 52 88 C32 89 18 86 14 74Z',
    'M12 70 C10 46 30 22 54 22 C76 22 92 42 88 64 C86 82 70 90 48 88 C28 87 14 84 12 70Z',
    'M16 76 C10 56 18 30 40 22 C62 14 86 26 90 50 C94 74 80 90 54 89 C34 89 20 88 16 76Z',
  ];
  const d = shapes[v % 3];
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
<defs><linearGradient id="rk${v}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9c3bd"/><stop offset="1" stop-color="#9d958e"/></linearGradient></defs>
<ellipse cx="52" cy="90" rx="38" ry="6" fill="#4d6b3a" opacity=".25"/>
<path d="${d}" fill="url(#rk${v})" stroke="#7d756f" stroke-width="3"/>
<path d="M30 40 C36 32 46 30 54 32" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>
<path d="M58 60 l8 6 M64 66 l-4 8 M34 66 l6 -4" stroke="#857d76" stroke-width="3" stroke-linecap="round" fill="none"/>
<path d="M22 46 C26 30 44 20 60 22 C52 28 40 30 30 44 C27 48 24 50 22 46Z" fill="#8cc66a"/>
<circle cx="58" cy="23" r="5" fill="#a5d97f"/><circle cx="66" cy="26" r="4" fill="#8cc66a"/>
<circle cx="28" cy="36" r="3.4" fill="#fff"/><circle cx="28" cy="36" r="1.6" fill="#ffcf4a"/>
</svg>`;
}

// 동굴은 입구가 오른쪽(판 안쪽)을 보는 모양으로 그리고, CSS로 방향에 맞게 돌린다
export function caveSvg() {
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
<defs><radialGradient id="cvh" cx=".75" cy=".55" r=".6"><stop offset="0" stop-color="#2d2433"/><stop offset="1" stop-color="#4a3d4f"/></radialGradient></defs>
<path d="M8 92 C2 60 8 20 34 8 C60 0 90 10 96 30 L96 92Z" fill="#b5aca4" stroke="#7d756f" stroke-width="3"/>
<path d="M96 28 C70 26 56 40 56 58 C56 76 70 90 96 90Z" fill="url(#cvh)"/>
<path d="M96 28 C70 26 56 40 56 58 C56 76 70 90 96 90" fill="none" stroke="#6d655f" stroke-width="4"/>
<path d="M10 40 C14 18 36 4 60 6 C80 8 94 18 96 30 C80 20 60 18 44 24 C30 30 20 38 10 40Z" fill="#8cc66a"/>
<circle cx="24" cy="26" r="6" fill="#a5d97f"/><circle cx="74" cy="12" r="5" fill="#a5d97f"/>
<path d="M18 70 l10 -4 M24 80 l8 2" stroke="#958d86" stroke-width="3" stroke-linecap="round"/>
<circle cx="76" cy="62" r="3" fill="#ffe27a" opacity=".9"/><circle cx="86" cy="60" r="3" fill="#ffe27a" opacity=".9"/>
</svg>`;
}

// ---- 자연 배경: 햇살 들판 (직접 그린 SVG, 사용자 선택 2026-12-19). 화면 비율에 맞게 잘라 채움(slice) ----
const flower = (x, y, s, petal, mid = '#ffd75e') => {
  const p = [0, 72, 144, 216, 288].map(a => `<circle cx="${x + Math.cos(a * Math.PI / 180) * 4 * s}" cy="${y + Math.sin(a * Math.PI / 180) * 4 * s}" r="${3.2 * s}" fill="${petal}"/>`).join('');
  return `<g>${p}<circle cx="${x}" cy="${y}" r="${2.4 * s}" fill="${mid}"/></g>`;
};
const tuft = (x, y, s, c) => `<path d="M${x - 6 * s} ${y} q${2 * s} ${-10 * s} ${4 * s} ${-14 * s} q0 ${8 * s} ${2 * s} ${14 * s} q${2 * s} ${-12 * s} ${6 * s} ${-16 * s} q${-1 * s} ${10 * s} 0 ${16 * s} q${3 * s} ${-8 * s} ${7 * s} ${-10 * s} q${-3 * s} ${6 * s} ${-3 * s} ${10 * s}z" fill="${c}"/>`;
const cloud = (x, y, s, cls) => `<g class="${cls}" transform="translate(${x} ${y}) scale(${s})"><path d="M0 20 a14 14 0 0 1 14 -14 a18 18 0 0 1 32 -2 a14 14 0 0 1 22 12 a10 10 0 0 1 0 20 h-62 a8 8 0 0 1 -6 -16z" fill="#fff" opacity=".92"/></g>`;

function rngOf(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

const SCENES = {
  // A. 햇살 들판: 하늘, 구름, 겹친 언덕, 꽃
  a() {
    const r = rngOf(7);
    let fl = '';
    for (let i = 0; i < 26; i++) {
      const x = r() * 400, y = 700 + r() * 150;
      fl += r() < .5 ? flower(x, y, .8 + r() * .5, ['#fff', '#ffc6d9', '#fff3a8'][i % 3]) : tuft(x, y, .8 + r() * .5, '#6fb04f');
    }
    return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe8ff"/><stop offset=".55" stop-color="#e8f8f0"/><stop offset="1" stop-color="#f4fbe4"/></linearGradient>
<radialGradient id="sun"><stop offset="0" stop-color="#fff6c4"/><stop offset=".5" stop-color="#fff1a6" stop-opacity=".7"/><stop offset="1" stop-color="#fff1a6" stop-opacity="0"/></radialGradient></defs>
<rect width="400" height="860" fill="url(#sky)"/>
<circle cx="340" cy="70" r="90" fill="url(#sun)"/><circle cx="340" cy="70" r="30" fill="#ffe680"/>
${cloud(30, 90, 1.1, 'drift')}${cloud(220, 160, .8, 'drift slow')}${cloud(-20, 260, .7, 'drift slower')}
<path d="M0 640 C80 590 170 600 240 630 C300 655 350 610 400 600 V860 H0Z" fill="#c6e8a4"/>
<path d="M0 700 C90 660 200 690 260 710 C320 728 370 700 400 690 V860 H0Z" fill="#a8db84"/>
<path d="M0 770 C110 740 230 770 400 750 V860 H0Z" fill="#8fcd6c"/>
<g class="sway">${fl}</g>`;
  },
};
export const SCENE_IDS = Object.keys(SCENES);
export function sceneSvg(id) {
  return `<svg viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${(SCENES[id] || SCENES.a)()}</svg>`;
}
