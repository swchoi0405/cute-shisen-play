// 직접 그린 SVG 동물 패. 스타일 3종(jelly / sticker / cookie)
// animal(kind, style) → SVG 문자열 (viewBox 0 0 100 100)

export const ANIMALS = [
  { id: 'bear',    name: '곰',     body: '#c8946a', light: '#e7c3a0', ear: 'round',  face: 'muzzle' },
  { id: 'cat',     name: '고양이', body: '#ffb35c', light: '#ffd9a6', ear: 'pointy', face: 'cat' },
  { id: 'bunny',   name: '토끼',   body: '#fff4f6', light: '#ffffff', ear: 'long',   face: 'bunny', inner: '#ffb6c8' },
  { id: 'frog',    name: '개구리', body: '#8fd982', light: '#c4f0b8', ear: 'frog',   face: 'smile' },
  { id: 'penguin', name: '펭귄',   body: '#4b5878', light: '#7685a8', ear: 'none',   face: 'penguin' },
  { id: 'pig',     name: '돼지',   body: '#ffb9c9', light: '#ffdde5', ear: 'pointy', face: 'pig' },
  { id: 'chick',   name: '병아리', body: '#ffe066', light: '#fff2b0', ear: 'tuft',   face: 'beak' },
  { id: 'panda',   name: '판다',   body: '#ffffff', light: '#ffffff', ear: 'round',  face: 'panda', earColor: '#3a3340' },
  { id: 'fox',     name: '여우',   body: '#ff8a4c', light: '#ffc49e', ear: 'pointy', face: 'fox' },
  { id: 'koala',   name: '코알라', body: '#a9b1bd', light: '#d3d8e0', ear: 'fluffy', face: 'koala' },
  { id: 'mouse',   name: '생쥐',   body: '#c9c3cf', light: '#e6e1ea', ear: 'big',    face: 'muzzle', inner: '#ffc2d1' },
  { id: 'tiger',   name: '호랑이', body: '#ffa63d', light: '#ffd28f', ear: 'round',  face: 'tiger' },
  { id: 'sheep',   name: '양',     body: '#fffaf0', light: '#ffffff', ear: 'sheep',  face: 'sheep' },
  { id: 'monkey',  name: '원숭이', body: '#b07a55', light: '#f2d3b5', ear: 'side',   face: 'monkey' },
  { id: 'cow',     name: '젖소',   body: '#ffffff', light: '#ffffff', ear: 'side',   face: 'cow' },
  { id: 'owl',     name: '부엉이', body: '#9c7bd1', light: '#cbb6ef', ear: 'tuft2',  face: 'owl' },
  { id: 'seal',    name: '물범',   body: '#d8e6ef', light: '#f2f8fb', ear: 'none',   face: 'seal' },
  { id: 'hamster', name: '햄스터', body: '#f6c27c', light: '#fff1dc', ear: 'small',  face: 'hamster' },
  { id: 'whale',   name: '고래',   body: '#6fb6f0', light: '#b4dcfa', ear: 'spout',  face: 'smile' },
  { id: 'ladybug', name: '무당벌레', body: '#ff5d6c', light: '#ff9aa4', ear: 'antenna', face: 'ladybug' },
];

const INK = '#3b2a35';

const STYLES = {
  jelly:   { outline: 'rgba(91,74,94,.22)', sw: 1.6, eye: INK, blush: '#ff8fab', shine: true },
  sticker: { outline: INK, sw: 3.2, eye: INK, blush: '#ff7aa0', shine: false },
  cookie:  { outline: '#ffffff', sw: 2.6, eye: '#5a3520', blush: '#ff9fb5', shine: false, icing: true },
};

function fillFor(a, style, light = false, uid) {
  if (style === 'jelly') return `url(#g${uid}${light ? 'l' : ''})`;
  return light ? a.light : a.body;
}

export function animal(kind, style = 'jelly', uid = Math.random().toString(36).slice(2, 7)) {
  const a = ANIMALS[kind % ANIMALS.length];
  const s = STYLES[style];
  const o = s.outline ? `stroke="${s.outline}" stroke-width="${s.sw}" stroke-linejoin="round"` : '';
  const F = fillFor(a, style, false, uid), L = fillFor(a, style, true, uid);
  const earC = a.earColor || F;
  const inner = a.inner || a.light;
  const parts = [];
  const ear = {
    round:  `<circle cx="25" cy="30" r="12" fill="${earC}" ${o}/><circle cx="75" cy="30" r="12" fill="${earC}" ${o}/>`,
    pointy: `<path d="M20 46 L22 12 L46 30 Z" fill="${F}" ${o}/><path d="M80 46 L78 12 L54 30 Z" fill="${F}" ${o}/><path d="M25 36 L26 20 L38 30Z" fill="${inner}"/><path d="M75 36 L74 20 L62 30Z" fill="${inner}"/>`,
    long:   `<ellipse cx="36" cy="18" rx="8" ry="20" fill="${F}" ${o}/><ellipse cx="64" cy="18" rx="8" ry="20" fill="${F}" ${o}/><ellipse cx="36" cy="20" rx="3.5" ry="13" fill="${inner}"/><ellipse cx="64" cy="20" rx="3.5" ry="13" fill="${inner}"/>`,
    frog:   `<circle cx="31" cy="30" r="13" fill="${F}" ${o}/><circle cx="69" cy="30" r="13" fill="${F}" ${o}/>`,
    tuft:   `<path d="M46 24 Q48 10 52 22 Q56 12 56 26" fill="none" stroke="${s.outline || '#e0a800'}" stroke-width="3" stroke-linecap="round"/>`,
    tuft2:  `<path d="M22 34 L24 14 L40 28Z" fill="${F}" ${o}/><path d="M78 34 L76 14 L60 28Z" fill="${F}" ${o}/>`,
    fluffy: `<circle cx="22" cy="38" r="15" fill="${F}" ${o}/><circle cx="78" cy="38" r="15" fill="${F}" ${o}/><circle cx="22" cy="38" r="8" fill="#f3d6e0"/><circle cx="78" cy="38" r="8" fill="#f3d6e0"/>`,
    big:    `<circle cx="24" cy="30" r="16" fill="${F}" ${o}/><circle cx="76" cy="30" r="16" fill="${F}" ${o}/><circle cx="24" cy="30" r="9" fill="${inner}"/><circle cx="76" cy="30" r="9" fill="${inner}"/>`,
    sheep:  `<ellipse cx="18" cy="52" rx="10" ry="6" fill="#d9c6b0" ${o}/><ellipse cx="82" cy="52" rx="10" ry="6" fill="#d9c6b0" ${o}/>`,
    side:   `<ellipse cx="17" cy="50" rx="10" ry="8" fill="${a.id === 'cow' ? '#ffd0dc' : F}" ${o}/><ellipse cx="83" cy="50" rx="10" ry="8" fill="${a.id === 'cow' ? '#ffd0dc' : F}" ${o}/>`,
    small:  `<circle cx="28" cy="31" r="8" fill="${F}" ${o}/><circle cx="72" cy="31" r="8" fill="${F}" ${o}/><circle cx="28" cy="31" r="4" fill="#ffc2d1"/><circle cx="72" cy="31" r="4" fill="#ffc2d1"/>`,
    spout:  `<path d="M50 24 Q46 14 40 14 M50 24 Q54 14 60 14 M50 24 V14" fill="none" stroke="#6fb6f0" stroke-width="3.5" stroke-linecap="round"/>`,
    antenna:`<path d="M42 28 Q36 12 30 12 M58 28 Q64 12 70 12" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="30" cy="12" r="4" fill="${INK}"/><circle cx="70" cy="12" r="4" fill="${INK}"/>`,
    none: '',
  }[a.ear];
  parts.push(ear);
  // 머리
  const head = a.id === 'sheep'
    ? `<g fill="${F}" ${o}>${[[50,30],[34,36],[66,36],[28,52],[72,52],[34,70],[66,70],[50,78]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="13"/>`).join('')}</g><ellipse cx="50" cy="58" rx="22" ry="20" fill="#f6e2cf"/>`
    : `<ellipse cx="50" cy="57" rx="35" ry="31" fill="${F}" ${o}/>`;
  parts.push(head);
  const eyeY = 54;
  const eyes = (lx = 37, rx = 63, r = 4.2) =>
    [lx, rx].map(x => `<g class="eye"><ellipse cx="${x}" cy="${eyeY}" rx="${r}" ry="${r * 1.15}" fill="${s.eye}"/><circle cx="${x + 1.4}" cy="${eyeY - 1.6}" r="1.4" fill="#fff"/></g>`).join('');
  const blush = `<ellipse cx="27" cy="64" rx="6" ry="3.6" fill="${s.blush}" opacity=".55"/><ellipse cx="73" cy="64" rx="6" ry="3.6" fill="${s.blush}" opacity=".55"/>`;
  const mouth = (y = 66) => `<path d="M45 ${y} Q47.5 ${y + 3.5} 50 ${y} Q52.5 ${y + 3.5} 55 ${y}" fill="none" stroke="${s.eye}" stroke-width="2.2" stroke-linecap="round"/>`;
  const f = a.face;
  if (f === 'muzzle') parts.push(`<ellipse cx="50" cy="66" rx="12" ry="9" fill="${L}"/><ellipse cx="50" cy="62" rx="4" ry="3" fill="${s.eye}"/>`, eyes(), mouth(67), blush);
  else if (f === 'cat') parts.push(eyes(), `<path d="M48 61 L52 61 L50 63.5Z" fill="#ff7a9a"/>`, mouth(64), `<path d="M18 60 H30 M18 66 H30 M70 60 H82 M70 66 H82" stroke="${s.eye}" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>`, blush);
  else if (f === 'bunny') parts.push(eyes(), `<ellipse cx="50" cy="62" rx="3" ry="2.2" fill="#ff8fab"/>`, mouth(64), blush);
  else if (f === 'smile') parts.push(eyes(), `<path d="M40 64 Q50 74 60 64" fill="none" stroke="${s.eye}" stroke-width="2.4" stroke-linecap="round"/>`, blush);
  else if (f === 'penguin') parts.push(`<path d="M50 40 C30 40 24 56 26 70 C30 84 70 84 74 70 C76 56 70 40 50 40Z" fill="#fff"/>`, eyes(40, 60), `<path d="M45 61 L55 61 L50 67Z" fill="#ffb13b"/>`, blush);
  else if (f === 'pig') parts.push(eyes(), `<ellipse cx="50" cy="65" rx="11" ry="7.5" fill="${L}" ${o}/><ellipse cx="46" cy="65" rx="2" ry="3" fill="#c76a85"/><ellipse cx="54" cy="65" rx="2" ry="3" fill="#c76a85"/>`, blush);
  else if (f === 'beak') parts.push(eyes(), `<path d="M44 61 L56 61 L50 68Z" fill="#ff9a2e"/>`, blush);
  else if (f === 'panda') parts.push(`<ellipse cx="36" cy="55" rx="8" ry="10" fill="#3a3340" transform="rotate(-20 36 55)"/><ellipse cx="64" cy="55" rx="8" ry="10" fill="#3a3340" transform="rotate(20 64 55)"/>`, `<g class="eye"><circle cx="37" cy="54" r="3" fill="#fff"/></g><g class="eye"><circle cx="63" cy="54" r="3" fill="#fff"/></g>`, `<ellipse cx="50" cy="63" rx="4" ry="3" fill="#3a3340"/>`, mouth(67), blush);
  else if (f === 'fox') parts.push(`<path d="M50 56 C40 56 26 62 24 70 C34 84 66 84 76 70 C74 62 60 56 50 56Z" fill="#fff"/>`, eyes(), `<ellipse cx="50" cy="63" rx="3.5" ry="2.6" fill="${s.eye}"/>`, blush);
  else if (f === 'koala') parts.push(eyes(36, 64), `<ellipse cx="50" cy="63" rx="6.5" ry="8.5" fill="#4a4250"/>`, blush);
  else if (f === 'tiger') parts.push(`<path d="M50 27 V36 M42 28 L44 36 M58 28 L56 36 M16 52 H25 M16 60 H24 M84 52 H75 M84 60 H76" stroke="#6b3a1f" stroke-width="3" stroke-linecap="round"/>`, `<ellipse cx="50" cy="66" rx="12" ry="8" fill="#fff6e8"/>`, eyes(), `<ellipse cx="50" cy="62" rx="3.5" ry="2.6" fill="#ff7a9a"/>`, mouth(66), blush);
  else if (f === 'sheep') parts.push(eyes(42, 58, 3.6), `<ellipse cx="50" cy="63" rx="2.6" ry="2" fill="#c08a6a"/>`, mouth(65), blush);
  else if (f === 'monkey') parts.push(`<path d="M50 44 C40 36 26 44 30 58 C26 74 40 82 50 80 C60 82 74 74 70 58 C74 44 60 36 50 44Z" fill="${L}"/>`, eyes(41, 59), `<path d="M42 68 Q50 75 58 68" fill="none" stroke="${s.eye}" stroke-width="2.2" stroke-linecap="round"/>`, blush);
  else if (f === 'cow') parts.push(`<ellipse cx="32" cy="42" rx="9" ry="7" fill="#3a3340"/><ellipse cx="70" cy="70" rx="5" ry="4" fill="#3a3340" opacity=".9"/>`, `<path d="M30 30 Q28 20 34 22 M70 30 Q72 20 66 22" stroke="#e8c46a" stroke-width="5" stroke-linecap="round" fill="none"/>`, eyes(), `<ellipse cx="50" cy="69" rx="15" ry="9" fill="#ffc2d1" ${o}/><ellipse cx="45" cy="69" rx="2" ry="2.6" fill="#c76a85"/><ellipse cx="55" cy="69" rx="2" ry="2.6" fill="#c76a85"/>`);
  else if (f === 'owl') parts.push(`<circle cx="37" cy="54" r="10" fill="#fff"/><circle cx="63" cy="54" r="10" fill="#fff"/>`, eyes(37, 63, 4.6), `<path d="M46 62 L54 62 L50 68Z" fill="#ffb13b"/>`, `<path d="M38 74 l4 3 l4 -3 l4 3 l4 -3 l4 3" fill="none" stroke="${L}" stroke-width="2"/>`);
  else if (f === 'seal') parts.push(eyes(), `<ellipse cx="50" cy="63" rx="4" ry="2.8" fill="${s.eye}"/>`, `<circle cx="44" cy="67" r="4" fill="${L}"/><circle cx="56" cy="67" r="4" fill="${L}"/>`, `<path d="M30 65 H38 M62 65 H70" stroke="${s.eye}" stroke-width="1.5" opacity=".5"/>`, blush);
  else if (f === 'hamster') parts.push(`<ellipse cx="50" cy="66" rx="22" ry="16" fill="${L}"/>`, eyes(), `<ellipse cx="50" cy="61" rx="2.8" ry="2" fill="#ff8fab"/>`, mouth(64), blush);
  else if (f === 'ladybug') parts.push(`<path d="M50 27 V88" stroke="${INK}" stroke-width="2.4"/><circle cx="32" cy="72" r="5" fill="${INK}"/><circle cx="68" cy="72" r="5" fill="${INK}"/><circle cx="30" cy="42" r="4" fill="${INK}"/><circle cx="70" cy="42" r="4" fill="${INK}"/>`, `<ellipse cx="50" cy="56" rx="17" ry="13" fill="#fff6f0"/>`, eyes(43, 57, 3.4), mouth(61), blush);
  if (s.shine) parts.push(`<ellipse cx="36" cy="36" rx="10" ry="5" fill="#fff" opacity=".55" transform="rotate(-25 36 36)"/>`);
  const defs = style === 'jelly'
    ? `<defs><linearGradient id="g${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a.light}"/><stop offset="1" stop-color="${a.body}"/></linearGradient><linearGradient id="g${uid}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${a.light}"/></linearGradient></defs>`
    : '';
  // 스티커: 바깥에 흰 테두리 한 겹
  const body = parts.join('');
  const wrapped = style === 'sticker'
    ? `<g transform="rotate(${(kind % 3) * 4 - 4} 50 55)">${body}</g>`
    : style === 'cookie' ? `<g transform="translate(10 11) scale(.8)">${body}</g>` : body;
  const cookieBase = style === 'cookie'
    ? `<circle cx="50" cy="54" r="45" fill="#d99a5b"/><circle cx="50" cy="52" r="43" fill="#f0c486"/>${[[22,30,'#ff8fab'],[78,32,'#7fd3c3'],[18,70,'#ffd36b'],[82,72,'#b79cff'],[50,94,'#ff8fab']].map(([x,y,c])=>`<rect x="${x-3}" y="${y-1.2}" width="6" height="2.4" rx="1.2" fill="${c}" transform="rotate(${x} ${x} ${y})"/>`).join('')}`
    : '';
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${defs}${cookieBase}${wrapped}</svg>`;
}
