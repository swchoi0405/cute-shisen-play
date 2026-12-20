// 시작 화면 (직접 그린 SVG 풍경 + 동물 + CSS 애니메이션)
// 풍경은 viewBox 400x480 한 장: 먼 능선 → 가운데 언덕 → 동굴 언덕 → 앞 들판·흙길.
// 동물도 같은 SVG 안에서 움직여서 화면 크기가 달라도 동굴·길과 어긋나지 않고, 화면 끝에서만 자연스럽게 사라진다.
import { animal } from './skins.js';

const logo = () => `<h1 class="t-logo" aria-label="말랑 사천성">${[...'말랑 사천성'].map((ch, i) => ch === ' ' ? '<i class="sp"></i>' : `<span style="--i:${i}">${ch}</span>`).join('')}</h1>`;
const go = `<button class="t-go" id="titleGo">톡 눌러서 시작</button>`;

function rngOf(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const blade = (x, y, h, c, lean = 0) => `<path d="M${x - 1.6} ${y} Q${x + lean * .4} ${y - h * .6} ${x + lean} ${y - h} Q${x + lean * .2 + .8} ${y - h * .5} ${x + 1.6} ${y}Z" fill="${c}"/>`;
const tuft = (x, y, s, c) => blade(x - 4 * s, y, 9 * s, c, -3 * s) + blade(x, y, 13 * s, c, 1 * s) + blade(x + 4 * s, y, 8 * s, c, 4 * s);
const flower = (x, y, s, petal, mid = '#ffd75e') => {
  const p = [0, 72, 144, 216, 288].map(a => `<ellipse cx="${x + Math.cos(a * Math.PI / 180) * 3.6 * s}" cy="${y + Math.sin(a * Math.PI / 180) * 3.6 * s}" rx="${2.8 * s}" ry="${2.4 * s}" fill="${petal}"/>`).join('');
  return `<g><path d="M${x} ${y + 3 * s} q-1 ${6 * s} 1 ${10 * s}" stroke="#5f9d3f" stroke-width="${1.2 * s}" fill="none"/>${p}<circle cx="${x}" cy="${y}" r="${2 * s}" fill="${mid}"/><circle cx="${x - .6 * s}" cy="${y - .6 * s}" r="${.7 * s}" fill="#fff" opacity=".7"/></g>`;
};
const bush = (x, y, s, c1, c2) => `<g><ellipse cx="${x}" cy="${y + 2}" rx="${22 * s}" ry="${5 * s}" fill="#4f8a35" opacity=".25"/>
<circle cx="${x - 12 * s}" cy="${y - 8 * s}" r="${11 * s}" fill="${c1}"/><circle cx="${x + 12 * s}" cy="${y - 7 * s}" r="${10 * s}" fill="${c1}"/><circle cx="${x}" cy="${y - 14 * s}" r="${13 * s}" fill="${c2}"/>
<circle cx="${x - 4 * s}" cy="${y - 20 * s}" r="${4 * s}" fill="#fff" opacity=".3"/></g>`;
const tree = (x, y, s) => `<g><rect x="${x - 2.5 * s}" y="${y - 12 * s}" width="${5 * s}" height="${12 * s}" rx="${2 * s}" fill="#a77b55"/>
<circle cx="${x}" cy="${y - 22 * s}" r="${12 * s}" fill="#86c160"/><circle cx="${x - 7 * s}" cy="${y - 16 * s}" r="${8 * s}" fill="#78b552"/><circle cx="${x + 7 * s}" cy="${y - 17 * s}" r="${8 * s}" fill="#78b552"/>
<circle cx="${x - 3 * s}" cy="${y - 27 * s}" r="${4 * s}" fill="#fff" opacity=".28"/></g>`;
const stone = (x, y, w, h) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="#bdb3a8"/><ellipse cx="${x - w * .25}" cy="${y - h * .35}" rx="${w * .45}" ry="${h * .3}" fill="#fff" opacity=".35"/>`;

function landscape() {
  const r = rngOf(42);
  // 풀결: 언덕 위에 짧은 풀잎을 흩뿌려 질감
  const hatch = (n, x0, x1, yAt, c) => {
    let s = '';
    for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0); s += blade(x, yAt(x) + r() * 10, 4 + r() * 4, c, (r() - .5) * 3); }
    return s;
  };
  const ridgeY = x => x < 120 ? 170 - x * .73 : x < 235 ? 82 + (x - 120) * .5 : 138 - (x - 235) * .72;
  const midY = x => 215 + Math.sin(x / 60) * 12;
  let front = '';
  for (let i = 0; i < 22; i++) front += flower(i < 9 ? 170 + r() * 220 : i < 15 ? -400 + r() * 380 : 420 + r() * 380, 352 + r() * 14, .8 + r() * .4, ['#fff', '#ffc6d9', '#fff3a8'][i % 3]);
  let fg = '';
  for (let i = 0; i < 32; i++) fg += tuft(-410 + i * 38 + r() * 14, 474 - r() * 8, 1.2 + r() * .5, i % 2 ? '#6fb04f' : '#7cbd59');
  fg += flower(-200, 456, 1.3, '#ffc6d9') + flower(560, 452, 1.3, '#fff') + flower(36, 452, 1.4, '#fff') + flower(140, 462, 1.2, '#ffc6d9') + flower(262, 456, 1.3, '#fff3a8', '#ff9fb8') + flower(372, 450, 1.4, '#fff');
  return `<svg class="t-land" viewBox="0 0 400 480" preserveAspectRatio="xMidYMax meet" overflow="visible" aria-hidden="true">
<defs>
  <linearGradient id="tgFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6efbd"/><stop offset="1" stop-color="#b9e09a"/></linearGradient>
  <linearGradient id="tgMid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3e08f"/><stop offset="1" stop-color="#97d074"/></linearGradient>
  <linearGradient id="tgFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9bd477"/><stop offset="1" stop-color="#7ec25b"/></linearGradient>
  <linearGradient id="tgMound" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a9dc84"/><stop offset="1" stop-color="#84c461"/></linearGradient>
  <radialGradient id="tgHole" cx=".5" cy=".85" r=".8"><stop offset="0" stop-color="#2a2232"/><stop offset=".7" stop-color="#3b3044"/><stop offset="1" stop-color="#55485c"/></radialGradient>
  <linearGradient id="tgPath" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3e6bd"/><stop offset="1" stop-color="#e6d3a0"/></linearGradient>
</defs>
<!-- 먼 능선: 그려 주신 선처럼 왼쪽에서 올라가 봉우리, 살짝 꺼졌다가 오른쪽으로 높게 -->
<path d="M-420 120 C-330 90 -200 150 -100 170 C-50 180 -20 186 0 170 C40 138 80 90 120 82 C150 77 178 98 200 116 C214 128 224 144 238 136 C262 112 300 58 340 30 C362 18 386 14 400 18 C470 26 540 80 620 90 C700 100 760 70 820 60 V480 H-420Z" fill="url(#tgFar)"/>
<path d="M-420 120 C-330 90 -200 150 -100 170 C-50 180 -20 186 0 170 C40 138 80 90 120 82 C150 77 178 98 200 116 C214 128 224 144 238 136 C262 112 300 58 340 30 C362 18 386 14 400 18 C470 26 540 80 620 90 C700 100 760 70 820 60" fill="none" stroke="#f1fbe6" stroke-width="3" stroke-linecap="round" opacity=".9"/>
${tree(-300, 128, .9)}${tree(-250, 140, .8)}${tree(520, 66, .9)}${tree(690, 86, 1)}${tree(300, 78, .9)}${tree(330, 56, 1.05)}${tree(368, 42, .85)}${tree(96, 106, .8)}
${hatch(40, 0, 400, ridgeY, '#a6d488')}${hatch(30, -400, 0, () => 190, '#a6d488')}${hatch(30, 400, 800, () => 100, '#a6d488')}
<!-- 가운데 언덕 -->
<path d="M-420 236 C-300 214 -150 250 -60 238 C-30 234 -14 236 0 232 C60 205 120 196 190 214 C250 230 320 200 400 196 C500 192 620 232 820 214 V480 H-420Z" fill="url(#tgMid)"/>
<path d="M-420 236 C-300 214 -150 250 -60 238 C-30 234 -14 236 0 232 C60 205 120 196 190 214 C250 230 320 200 400 196 C500 192 620 232 820 214" fill="none" stroke="#d4f0bd" stroke-width="2.5" opacity=".8"/>
${bush(-200, 244, 1, '#7fbf5b', '#8fcc69')}${bush(560, 220, .9, '#7fbf5b', '#8fcc69')}${bush(250, 232, .9, '#7fbf5b', '#8fcc69')}${bush(360, 214, 1, '#7fbf5b', '#8fcc69')}
${hatch(46, -400, 800, midY, '#8cc669')}
<!-- 앞 들판 + 흙길 -->
<path d="M-420 336 C-200 330 -80 344 0 340 C90 330 170 344 260 338 C320 334 360 330 400 332 C560 336 680 326 820 334 V480 H-420Z" fill="url(#tgFront)"/>
<path d="M60 372 C130 368 190 384 260 384 C320 384 360 378 420 380 C560 384 680 376 820 380 L820 420 C680 416 560 426 420 420 C360 416 320 428 258 428 C186 428 120 408 54 404Z" fill="url(#tgPath)"/>
<path d="M70 378 C140 376 190 390 260 390 C320 390 360 384 420 386 C560 390 680 382 820 386" fill="none" stroke="#fff8e0" stroke-width="2" opacity=".7" stroke-dasharray="1 9" stroke-linecap="round"/>
${front}
<!-- 동굴 언덕: 크게 솟은 풀 언덕 속에 굴 입구 -->
<g class="t-mound">
  <ellipse cx="80" cy="378" rx="96" ry="10" fill="#4f8a35" opacity=".22"/>
  <path d="M-30 376 C-30 290 20 208 98 204 C152 201 172 250 170 316 C169 346 168 364 166 376Z" fill="url(#tgMound)"/>
  <path d="M-10 300 C10 240 50 210 98 206 C130 204 150 220 160 250" fill="none" stroke="#d4f0bd" stroke-width="4" stroke-linecap="round" opacity=".75"/>
  ${hatch(30, 0, 160, x => 230 + Math.abs(x - 90) * .7, '#78b552')}
  ${stone(14, 370, 12, 8)}${stone(28, 336, 10, 8)}${stone(42, 304, 10, 8)}${stone(66, 286, 11, 8)}${stone(94, 284, 11, 8)}${stone(118, 300, 10, 8)}${stone(132, 332, 10, 8)}${stone(140, 366, 12, 8)}
  <path d="M22 376 C22 330 48 294 78 294 C108 294 132 330 132 376Z" fill="url(#tgHole)"/>
  <path d="M36 376 C40 346 56 320 78 318 C70 330 60 350 56 376Z" fill="#fff" opacity=".05"/>
  ${tuft(70, 212, 1.3, '#78b552')}${tuft(112, 214, 1.1, '#6fb04f')}${flower(88, 208, 1.1, '#fff')}${flower(56, 222, .9, '#ffc6d9')}
  <g><path d="M152 372 q-2 -10 0 -14" stroke="#efe6d6" stroke-width="5" stroke-linecap="round"/><path d="M142 360 a10 7 0 0 1 20 0Z" fill="#ff8f8f"/><circle cx="148" cy="356" r="1.8" fill="#fff"/><circle cx="155" cy="357" r="1.5" fill="#fff"/></g>
</g>
<g class="t-walkers">${walkers()}</g>
${fg}
<g class="t-fly" style="--d:0s"><path d="M0 0 q-7 -8 -10 0 q3 6 10 0 q7 -8 10 0 q-3 6 -10 0Z" fill="#ffd0e0"/></g>
<g class="t-fly f2" style="--d:-3s"><path d="M0 0 q-6 -7 -9 0 q3 5 9 0 q6 -7 9 0 q-3 5 -9 0Z" fill="#fff2a8"/></g>
</svg>`;
}

// 동굴 입구(가로 78, 바닥 376)에서 하나씩 나와 흙길을 따라 오른쪽으로
function walkers() {
  return [0, 2, 7, 11, 1, 5].map((k, i) => {
    const svg = animal(k, 'jelly', 'tw' + k).replace(/^<svg[^>]*>/, '<svg x="-42" y="-84" width="84" height="84" viewBox="0 0 100 100" overflow="visible">');
    return `<g class="t-walk" style="--i:${i}"><ellipse class="t-shadow" cx="0" cy="2" rx="25" ry="6" fill="#3f6e2a" opacity=".22"/><g class="t-hop">${svg}</g></g>`;
  }).join('');
}

export const titleHtml = () => `
  ${landscape()}
  <div class="t-top">${logo()}<p class="t-sub">동굴 속 친구들이 기다려요</p></div>
  ${go}
  <div class="t-spacer"></div>`;
