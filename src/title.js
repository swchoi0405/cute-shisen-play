// 시작 화면 (직접 그린 SVG 동물 + CSS 애니메이션)
import { animal } from './skins.js';

const face = (k, id) => animal(k, 'jelly', 'tt' + id + k);
const logo = () => `<h1 class="t-logo" aria-label="말랑 사천성">${[...'말랑 사천성'].map((ch, i) => ch === ' ' ? '<i class="sp"></i>' : `<span style="--i:${i}">${ch}</span>`).join('')}</h1>`;
const go = `<button class="t-go" id="titleGo">톡 눌러서 시작</button>`;

// 동굴 행진 (사용자 선택 C): 로고 → 가운데 시작 버튼 → 동굴에서 동물들이 하나씩 폴짝 나와 들판을 지나감
const VARIANTS = {
  c: () => `
    <div class="t-top">${logo()}<p class="t-sub">동굴 속 친구들이 기다려요</p></div>
    ${go}
    <div class="t-parade">
      <div class="t-walkers">${[0, 2, 7, 11, 1, 5].map((k, i) => `<div class="t-walk" style="--i:${i}">${face(k, 'c')}</div>`).join('')}</div>
      <div class="t-cave"><svg viewBox="0 0 120 100"><path d="M4 100 C0 50 20 8 60 6 C100 4 118 40 118 100Z" fill="#b5aca4" stroke="#7d756f" stroke-width="3"/><path d="M84 100 C84 64 72 46 58 46 C44 46 34 64 34 100Z" fill="#3a3040"/><path d="M14 46 C24 14 52 4 74 8 C96 12 110 28 114 44 C96 30 72 24 50 28 C34 32 22 40 14 46Z" fill="#8cc66a"/><circle cx="30" cy="24" r="7" fill="#a5d97f"/><path d="M18 74 l10 -4 M22 86 l8 2" stroke="#958d86" stroke-width="3" stroke-linecap="round"/></svg></div>
    </div>`,
};
export const TITLE_IDS = Object.keys(VARIANTS);
export const titleHtml = () => VARIANTS.c();
