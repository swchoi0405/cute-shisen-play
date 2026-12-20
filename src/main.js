import {
  findPath, generateBoard, reshuffle, findAnyMove, tilesLeft, makeRng, cloneGrid, applyGravity,
  SCORE, scoreMatch, clearBonus, formatTime, STAGES, dayKey, dailyConfig, shareText,
  ROCK, CAVE, generateHardBoard, reshuffleHard, feedCaves, cloneCaves, caveLeft,
} from './logic.js';
import { rockSvg, caveSvg, sceneSvg, SCENE_IDS } from './nature.js';
import { titleHtml } from './title.js';
import { animal, ANIMALS } from './skins.js';
import { sfx, setMuted, isMuted } from './sound.js';
import { buzz, setHaptics, hapticsOn, canVibrate } from './haptics.js';
import { setMusic, musicOn, setMusicMuted, unlockMusic, isPlaying } from './music.js';

const $ = id => document.getElementById(id);

// 자연 배경 (햇살 들판)
function applyScene(id) {
  if (!SCENE_IDS.includes(id)) id = SCENE_IDS[0];
  let el = document.getElementById('scene');
  if (!el) { el = document.createElement('div'); el.id = 'scene'; el.setAttribute('aria-hidden', 'true'); document.body.prepend(el); }
  el.innerHTML = sceneSvg(id);
  document.body.dataset.bg = id;
}
applyScene('a');
const boardEl = $('board'), linesEl = $('lines');
const params = new URLSearchParams(location.search);

const store = {
  get(k, d) { try { const v = localStorage.getItem('cuteShisen.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cuteShisen.' + k, JSON.stringify(v)); } catch {} },
};

// 같은 종류는 같은 SVG 문자열(그라데이션 id 공유)
const FACES = ANIMALS.map((_, k) => animal(k, 'jelly', 'k' + k));
const FREE = { id: 'free', name: '자유 플레이', rows: 10, cols: 7, kinds: 20, hints: 3, shuffles: 2, gravity: null };

// 게임 상태 (JSON으로 저장 가능)
let S = null;
let tileEls = new Map(), selected = null, T = 40, hintTimer = 0, finishTimer = 0;

function freshState(mode, cfg, seed) {
  const rng = makeRng(seed);
  // 오늘의 퍼즐은 날짜 seed로 판 고정. 동물 종류도 seed로 섞어서 매일 다른 얼굴들
  const kinds = Array.from({ length: ANIMALS.length }, (_, i) => i);
  for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  // 하드모드(바위·동굴)는 동굴에서 나올 패까지 포함해 풀 수 있게 만든다
  const hard = cfg.rocks || cfg.caves ? generateHardBoard(cfg, rng) : null;
  return {
    mode, cfg, seed, skin: kinds.slice(0, cfg.kinds),
    grid: hard ? hard.grid : generateBoard(cfg.rows, cfg.cols, cfg.kinds, rng, cfg.gravity),
    caves: hard ? hard.caves : [],
    score: 0, combo: 0, lastMatchAt: null,
    hints: cfg.hints, shuffles: cfg.shuffles, hintsUsed: 0, shufflesUsed: 0, undos: 0,
    elapsed: 0, started: false, cleared: false, history: [],
  };
}
let rng = makeRng(Date.now());

// ---------- 배치 ----------
const R = () => S.cfg.rows, C = () => S.cfg.cols;
// 판 바깥 테두리(선이 돌아가는 길) 폭. 좁힐수록 패가 커짐
const EDGE = 0.3;
const E = () => Math.round(T * EDGE);
const px = c => c === 0 ? E() / 2 : c === C() + 1 ? E() + C() * T + E() / 2 : E() + (c - 1) * T + T / 2;
const py = r => r === 0 ? E() / 2 : r === R() + 1 ? E() + R() * T + E() / 2 : E() + (r - 1) * T + T / 2;

function layout() {
  if (!S) return;
  const stage = $('stage').getBoundingClientRect();
  T = Math.floor(Math.min(stage.width / (C() + 2 * EDGE), stage.height / (R() + 2 * EDGE), 72));
  document.documentElement.style.setProperty('--t', T + 'px');
  boardEl.style.width = C() * T + 2 * E() + 'px';
  boardEl.style.height = R() * T + 2 * E() + 'px';
  for (const el of tileEls.values()) place(el);
}
function place(el) {
  el.style.left = px(+el.dataset.c) - (T - 2) / 2 + 'px';
  el.style.top = py(+el.dataset.r) - (T - 2) / 2 + 'px';
}
const key = p => p.r + ',' + p.c;

// ---------- 그리기 ----------
function render() {
  boardEl.querySelectorAll('.tile:not(.gone), .block').forEach(e => e.remove());
  linesEl.querySelectorAll('path:not(.match)').forEach(e => e.remove());
  tileEls = new Map();
  selected = null;
  layout();
  for (let r = 1; r <= R(); r++) for (let c = 1; c <= C(); c++) {
    const v = S.grid[r][c];
    if (v == null) continue;
    if (v === ROCK || v === CAVE) { boardEl.appendChild(blockEl(r, c, v)); continue; }
    const el = document.createElement('div');
    el.className = 'tile';
    el.dataset.r = r; el.dataset.c = c;
    el.innerHTML = FACES[S.skin[v]];
    el.setAttribute('aria-label', ANIMALS[S.skin[v]].name);
    place(el);
    boardEl.appendChild(el);
    tileEls.set(r + ',' + c, el);
  }
  updateHud();
}

// 바위·동굴 칸 (패가 아님: 눌러도 선택되지 않음)
function blockEl(r, c, v) {
  const el = document.createElement('div');
  el.dataset.r = r; el.dataset.c = c;
  if (v === ROCK) {
    el.className = 'block rock';
    el.innerHTML = rockSvg((r * 7 + c * 3) % 3);
    el.setAttribute('aria-label', '바위');
  } else {
    const cv = S.caves.find(x => x.r === r && x.c === c);
    const side = cv.dc === 1 ? 'left' : cv.dc === -1 ? 'right' : cv.dr === 1 ? 'top' : 'bottom';
    el.className = 'block cave side-' + side;
    el.innerHTML = caveSvg() + '<b class="cave-n"></b>';
    el.setAttribute('aria-label', '동굴');
  }
  place(el);
  return el;
}
const caveEl = cv => boardEl.querySelector(`.cave[data-r="${cv.r}"][data-c="${cv.c}"]`);
function updateCaves() {
  for (const cv of S.caves) {
    const el = caveEl(cv); if (!el) continue;
    el.querySelector('.cave-n').textContent = cv.queue.length || '';
    el.classList.toggle('empty', !cv.queue.length);
  }
}
const totalLeft = () => tilesLeft(S.grid) + caveLeft(S.caves);

function updateHud() {
  $('modeName').textContent = S.cfg.name;
  $('left').textContent = totalLeft();
  updateCaves();
  $('score').textContent = S.score;
  $('time').textContent = formatTime(S.elapsed);
  $('hintN').textContent = S.hints;
  $('shuffleN').textContent = S.shuffles;
  $('hint').disabled = S.hints <= 0 || S.cleared;
  $('shuffle').disabled = S.shuffles <= 0 || S.cleared;
  $('undo').disabled = S.history.length === 0 || S.cleared;
}

function toast(msg, ms = 1500) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), ms);
}
function drawPath(path, cls = '') {
  const d = path.map((p, i) => (i ? 'L' : 'M') + px(p.c) + ' ' + py(p.r)).join(' ');
  linesEl.innerHTML = `<path class="${cls}" d="${d}"/>`;
}
function clearHint() {
  clearTimeout(hintTimer);
  boardEl.querySelectorAll('.tile.hint').forEach(e => e.classList.remove('hint'));
  linesEl.querySelectorAll('.hint').forEach(e => e.remove());
}
// 짝 맞춘 선: 여러 짝을 빠르게 맞혀도 선이 각각 잠깐 보였다 사라짐
function flashMatchLine(path) {
  const d = path.map((p, i) => (i ? 'L' : 'M') + px(p.c) + ' ' + py(p.r)).join(' ');
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  el.setAttribute('class', 'match'); el.setAttribute('d', d);
  linesEl.appendChild(el);
  setTimeout(() => el.remove(), 260);
}
function showCombo(n) {
  const el = $('combo');
  el.textContent = n + ' 콤보!';
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}

// ---------- 살아있는 패: 깜빡임, 졸음 ----------
let lastInput = Date.now();
const randomTiles = n => {
  const all = [...tileEls.values()].filter(e => !e.classList.contains('gone') && !e.classList.contains('sel'));
  const out = [];
  while (out.length < n && all.length) out.push(all.splice(Math.floor(Math.random() * all.length), 1)[0]);
  return out;
};
setInterval(() => {
  if (!S || document.hidden || screenOpen()) return;
  for (const el of randomTiles(2)) {
    if (el.classList.contains('sleepy')) continue;
    el.classList.add('blink');
    setTimeout(() => el.classList.remove('blink'), 160);
  }
  if (Date.now() - lastInput > 10000 && !S.cleared && !boardEl.querySelector('.sleepy')) {
    for (const el of randomTiles(Math.min(8, tileEls.size))) el.classList.add('sleepy');
  }
}, 900);
function wakeUp() {
  lastInput = Date.now();
  const sleepers = boardEl.querySelectorAll('.tile.sleepy');
  sleepers.forEach(el => { el.classList.remove('sleepy'); el.classList.add('wake'); setTimeout(() => el.classList.remove('wake'), 320); });
}

// ---------- 타이머 ----------
let lastTick = performance.now();
const screenOpen = () => ['tutorial', 'confirm', 'menu', 'title'].some(id => !$(id).classList.contains('hidden'));
setInterval(() => {
  const now = performance.now();
  if (S && S.started && !S.cleared && !document.hidden && !screenOpen()) {
    S.elapsed += (now - lastTick) / 1000;
    $('time').textContent = formatTime(S.elapsed);
  }
  lastTick = now;
}, 250);

// ---------- 조작 ----------
function pushHistory() {
  S.history.push({ grid: cloneGrid(S.grid), caves: cloneCaves(S.caves), score: S.score });
  if (S.history.length > 50) S.history.shift();
}

function tap(el) {
  wakeUp();
  if (S.cleared) return;
  S.started = true;
  clearHint();
  const pos = { r: +el.dataset.r, c: +el.dataset.c };
  if (!selected) { selected = pos; el.classList.add('sel'); sfx('select'); buzz('select'); return; }
  const selEl = tileEls.get(key(selected));
  if (selected.r === pos.r && selected.c === pos.c) { selEl.classList.remove('sel'); selected = null; buzz('select'); return; }
  const path = findPath(S.grid, selected, pos);
  if (!path) {
    if (S.grid[selected.r][selected.c] === S.grid[pos.r][pos.c]) {
      for (const e of [selEl, el]) { e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); }
      sfx('nope'); buzz('nope');
      toast('길이 막혔어요 · 꺾임은 두 번까지');
    } else { sfx('select'); buzz('select'); }
    selEl.classList.remove('sel');
    selected = pos; el.classList.add('sel');
    return;
  }
  // 짝 맞춤: 판(로직)에서는 바로 지우고, 사라지는 애니메이션은 따로 돈다.
  // 그래서 애니메이션이 끝나기 전에도 다음 패를 바로 고를 수 있다.
  const a = selected; selected = null;
  pushHistory();
  const now = Date.now();
  const m = scoreMatch(S.combo, S.lastMatchAt == null ? null : now - S.lastMatchAt);
  S.combo = m.combo; S.lastMatchAt = now; S.score += m.points;
  sfx('match', m.combo); buzz('match', m.combo);
  if (m.combo >= 2) showCombo(m.combo);
  flashMatchLine(path);
  S.grid[a.r][a.c] = null; S.grid[pos.r][pos.c] = null;
  tileEls.delete(key(a)); tileEls.delete(key(pos));
  for (const e of [selEl, el]) {
    e.classList.add('sel', 'leaving'); // 눌림 불가, 잠깐 선택 모양 유지 후 폴짝
    setTimeout(() => { e.classList.remove('sel'); e.classList.add('gone'); }, 200);
    setTimeout(() => e.remove(), 200 + 460);
  }
  if (S.cfg.gravity) {
    const moves = applyGravity(S.grid, S.cfg.gravity);
    const moved = moves.map(mv => [tileEls.get(key(mv.from)), mv.to]);
    for (const mv of moves) tileEls.delete(key(mv.from));
    for (const [e, to] of moved) {
      e.dataset.r = to.r; e.dataset.c = to.c; tileEls.set(key(to), e);
      // 사라지는 패가 폴짝 뛴 뒤에 미끄러지도록 보이는 위치만 살짝 늦게 옮김
      setTimeout(() => { if (e.dataset.r == to.r && e.dataset.c == to.c) place(e); }, 200);
    }
    if (moves.length) setTimeout(() => sfx('slide'), 200);
  }
  // 동굴: 입구 앞이 비면 동굴에서 새 패가 나온다
  for (const f of feedCaves(S.grid, S.caves)) emerge(f);
  updateHud();
  afterMove();
}

// 동굴에서 패가 나오는 모습: 동굴 칸에서 작게 시작해 입구 앞 칸으로 폴짝
function emerge(f) {
  const el = document.createElement('div');
  el.className = 'tile emerging';
  el.dataset.r = f.cave.r; el.dataset.c = f.cave.c;
  el.innerHTML = FACES[S.skin[f.v]];
  el.setAttribute('aria-label', ANIMALS[S.skin[f.v]].name);
  place(el);
  boardEl.appendChild(el);
  el.dataset.r = f.to.r; el.dataset.c = f.to.c;
  tileEls.set(key(f.to), el);
  const cave = caveEl(f.cave);
  cave?.classList.remove('rumble'); void cave?.offsetWidth; cave?.classList.add('rumble');
  setTimeout(() => {
    if (el.dataset.r == f.to.r && el.dataset.c == f.to.c) place(el);
    el.classList.remove('emerging'); el.classList.add('popout');
    sfx('select');
    setTimeout(() => el.classList.remove('popout'), 400);
  }, 230);
}

function afterMove() {
  if (totalLeft() === 0) {
    S.cleared = true; // 바로 입력 막고, 마지막 패가 사라지는 걸 보여준 뒤 결과 화면
    clearTimeout(finishTimer);
    finishTimer = setTimeout(finish, 650);
    return;
  }
  if (!findAnyMove(S.grid)) {
    reshuffleNow();
    render();
    toast('짝이 없어서 섞었어요 (무료)');
  }
}

function useHint() {
  wakeUp();
  if (S.cleared || S.hints <= 0) return;
  const m = findAnyMove(S.grid);
  if (!m) return;
  S.started = true;
  S.hints--; S.hintsUsed++; S.score = Math.max(0, S.score + SCORE.hint); S.combo = 0;
  clearHint();
  for (const p of [m.a, m.b]) tileEls.get(key(p))?.classList.add('hint');
  drawPath(m.path, 'hint');
  hintTimer = setTimeout(clearHint, 3000);
  sfx('hint');
  updateHud();
}

// 하드모드는 동굴 속 패까지 함께, 항상 풀 수 있게 섞는다
function reshuffleNow() {
  if (S.caves.length || S.cfg.rocks) {
    const out = reshuffleHard(S.grid, S.caves, rng);
    S.grid = out.grid; S.caves = out.caves;
  } else S.grid = reshuffle(S.grid, rng, S.cfg.gravity);
}

function useShuffle() {
  wakeUp();
  if (S.cleared || S.shuffles <= 0) return;
  S.started = true;
  pushHistory();
  S.shuffles--; S.shufflesUsed++; S.score = Math.max(0, S.score + SCORE.shuffle); S.combo = 0;
  reshuffleNow();
  render();
  sfx('slide');
  toast('패를 섞었어요');
}

function undo() {
  wakeUp();
  if (S.cleared || !S.history.length) return;
  const h = S.history.pop();
  S.grid = h.grid; S.caves = h.caves || []; S.score = h.score; S.combo = 0; S.lastMatchAt = null; S.undos++;
  render();
}

// ---------- 끝 ----------
function finish() {
  S.cleared = true;
  const bonus = clearBonus(S.elapsed);
  const base = S.score;
  S.score += bonus;
  sfx('clear'); buzz('clear');
  const bestKey = 'best.' + S.cfg.id;
  const best = store.get(bestKey, null);
  const isBest = !best || S.score > best.score;
  if (isBest) store.set(bestKey, { score: S.score, time: Math.floor(S.elapsed) });
  $('rTime').textContent = formatTime(S.elapsed);
  $('rBase').textContent = base;
  $('rBonus').textContent = '+' + bonus;
  $('rTotal').textContent = S.score;
  $('rBest').textContent = isBest ? '🏆 최고 기록이에요!' : `최고 기록 ${best.score}점 (${formatTime(best.time)})`;
  const share = $('shareBox');
  share.classList.add('hidden');
  let againLabel = '한 판 더';
  if (S.mode === 'stage') {
    const cleared = store.get('stages', {});
    cleared[S.cfg.id] = Math.max(cleared[S.cfg.id] || 0, S.score);
    store.set('stages', cleared);
    const next = nextStage(S.cfg);
    againLabel = next ? `다음: ${next.name}` : '다시 하기';
  } else if (S.mode === 'daily') {
    const rec = { time: Math.floor(S.elapsed), score: S.score, hintsUsed: S.hintsUsed, shufflesUsed: S.shufflesUsed, undos: S.undos };
    const dk = 'daily.' + S.seed;
    if (!store.get(dk, null)) store.set(dk, rec);
    share.textContent = shareText(S.seed, store.get(dk, rec)) + '\n' + streakText();
    share.classList.remove('hidden');
    againLabel = '결과 복사';
  }
  $('again').textContent = againLabel;
  updateHud();
  $('clear').classList.remove('hidden');
}

function nextStage(cfg) {
  return STAGES[STAGES.findIndex(s => s.id === cfg.id) + 1] || null;
}

function streakText() {
  let n = 0, d = new Date();
  while (store.get('daily.' + dayKey(d), null)) { n++; d.setDate(d.getDate() - 1); }
  return n >= 2 ? `🔥 ${n}일 연속` : '';
}

async function onAgain() {
  if (S.mode === 'daily') {
    const text = $('shareBox').textContent.trim();
    try { await navigator.clipboard.writeText(text); toast('결과를 복사했어요'); }
    catch { toast('복사가 막혔어요. 글자를 길게 눌러 복사해요'); }
    return;
  }
  if (S.mode === 'stage') {
    const next = nextStage(S.cfg);
    return startStage(next || S.cfg);
  }
  startFree();
}

// ---------- 시작 ----------
function begin(state) {
  clearTimeout(finishTimer);
  S = state;
  S.caves ||= [];
  for (const id of ['clear', 'menu', 'confirm']) $(id).classList.add('hidden');
  lastInput = Date.now();
  render();
  if (S.cfg.rocks || S.cfg.caves) toast(S.cfg.desc, 2600);
}
const startFree = () => begin(freshState('free', FREE, params.has('seed') ? Number(params.get('seed')) : Date.now()));
const startStage = st => begin(freshState('stage', st, params.has('seed') ? Number(params.get('seed')) : Date.now()));
const startDaily = () => { const k = dayKey(); begin(freshState('daily', dailyConfig(k), k)); };

// ---------- 메뉴 ----------
function showMenu() {
  const k = dayKey(), rec = store.get('daily.' + k, null);
  $('dailySub').textContent = rec
    ? `오늘 완료 ✓ ${formatTime(rec.time)} · ${rec.score}점 ${streakText()}`
    : `${Math.floor(k / 100) % 100}월 ${k % 100}일 · 모두 같은 판에 도전해요`;
  const cleared = store.get('stages', {});
  $('stages').innerHTML = STAGES.map(st => {
    const open = st.id === 1 || cleared[st.id - 1];
    const obst = st.rocks?.length || st.caves?.length;
    const tag = { down: '↓', up: '↑', left: '←' }[st.gravity] || (st.rocks?.length ? '바위' : st.caves?.length ? '동굴' : '');
    return `<button class="stage${obst ? ' obst' : ''}" data-id="${st.id}" ${open ? '' : 'disabled'} aria-label="${st.name}">${open ? st.id : '🔒'}${open && tag ? `<span class="tag">${tag}</span>` : ''}${cleared[st.id] ? '<small>★</small>' : ''}</button>`;
  }).join('') + '<p class="stage-info" id="stageInfo" style="grid-column:1/-1"></p>';
  const lastOpen = [...STAGES].reverse().find(st => st.id === 1 || cleared[st.id - 1]);
  $('stageInfo').textContent = `${lastOpen.id}. ${lastOpen.name}: ${lastOpen.desc}`;
  $('menu').classList.remove('hidden');
}
$('mascots').innerHTML = [2, 0, 1, 7].map(k => `<div>${animal(k, 'jelly', 'm' + k)}</div>`).join('');
$('stages').addEventListener('click', e => {
  const b = e.target.closest('.stage'); if (!b || b.disabled) return;
  startStage(STAGES.find(s => s.id === +b.dataset.id));
});
$('dailyBtn').addEventListener('click', () => {
  if (S && S.mode === 'daily' && S.seed === dayKey() && !S.cleared) return $('menu').classList.add('hidden');
  startDaily();
});
$('freeBtn').addEventListener('click', startFree);

// ---------- 튜토리얼 ----------
function demoSvg(tiles, path, ok) {
  const cell = 24, off = 12;
  const x = c => off + c * cell, y = r => off + r * cell;
  const t = tiles.map(([r, c, k]) => `<rect x="${x(c) - 11}" y="${y(r) - 11}" width="22" height="22" rx="6" fill="#fff" stroke="#f2cfd9"/><svg x="${x(c) - 10}" y="${y(r) - 10}" width="20" height="20">${animal(k, 'jelly', 't' + k).replace(/^<svg[^>]*>/, '<svg viewBox="0 0 100 100">')}</svg>`).join('');
  const d = path.map(([r, c], i) => (i ? 'L' : 'M') + x(c) + ' ' + y(r)).join(' ');
  return `<svg viewBox="0 0 96 96"><path d="${d}" fill="none" stroke="${ok ? '#ff8fb1' : '#e0566f'}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" ${ok ? '' : 'stroke-dasharray="4 4"'}/>${t}</svg>`;
}
const TUT = [
  {
    title: '같은 그림 두 개를 톡톡',
    text: '같은 동물 패를 하나씩 눌러요. 둘이 선으로 이어지면 폴짝 뛰고 사라져요. 판을 다 비우면 클리어!',
    demos: [[demoSvg([[1, 0, 2], [1, 2, 2]], [[1, 0], [1, 2]], true), '<span class="ok">바로 연결 ✓</span>']],
  },
  {
    title: '선은 두 번까지만 꺾여요',
    text: '두 패를 잇는 선이 다른 패에 막히면 안 되고, 꺾이는 곳은 두 번까지예요. 판 바깥 테두리로 돌아가도 돼요.',
    demos: [
      [demoSvg([[0, 0, 7], [2, 2, 7]], [[0, 0], [0, 2], [2, 2]], true), '<span class="ok">1번 꺾임 ✓</span>'],
      [demoSvg([[1, 0, 1], [1, 1, 0], [1, 2, 1]], [[1, 0], [0, 0], [0, 2], [1, 2]], true), '<span class="ok">2번 꺾임 ✓</span>'],
      [demoSvg([[0, 0, 5], [3, 3, 5], [1, 0, 6], [3, 2, 6]], [[0, 0], [0, 1], [2, 1], [2, 3], [3, 3]], false), '<span class="no">3번 꺾임 ✗</span>'],
    ],
  },
  {
    title: '막히면 도구를 써요',
    text: `💡 힌트 (${SCORE.hint}점) · 🔀 섞기 (${SCORE.shuffle}점) · ↩ 되돌리기는 무제한. 3초 안에 연달아 맞히면 콤보! 매일 바뀌는 오늘의 퍼즐은 모두 같은 판이라 친구와 기록을 비교할 수 있어요.`,
    demos: [],
  },
];
let tutStep = 0;
function showTutorial(step = 0) {
  tutStep = step;
  const s = TUT[step];
  $('tutBody').innerHTML = `<h2>${s.title}</h2><div class="demos">${s.demos.map(([svg, cap]) => `<figure>${svg}<figcaption>${cap}</figcaption></figure>`).join('')}</div><p>${s.text}</p>`;
  $('tutDots').innerHTML = TUT.map((_, i) => `<span class="${i === step ? 'on' : ''}"></span>`).join('');
  $('tutNext').textContent = step === TUT.length - 1 ? '시작!' : '다음';
  $('tutorial').classList.remove('hidden');
}
function closeTutorial() { $('tutorial').classList.add('hidden'); store.set('tutorialSeen', true); }

// ---------- 이벤트 ----------
// 패 사이 틈이나 가장자리를 눌러도 그 칸의 패로 인식 (손가락이 굵어도 덜 빗나가게)
function tileAt(e) {
  const hit = e.target.closest('.tile');
  if (hit && !hit.classList.contains('gone') && !hit.classList.contains('leaving')) return hit;
  const b = boardEl.getBoundingClientRect();
  const c = Math.floor((e.clientX - b.left - E()) / T) + 1, r = Math.floor((e.clientY - b.top - E()) / T) + 1;
  return tileEls.get(r + ',' + c) || null;
}
boardEl.addEventListener('pointerdown', e => {
  const block = e.target.closest('.block');
  if (block) {
    wakeUp();
    block.classList.remove('nope'); void block.offsetWidth; block.classList.add('nope');
    buzz('nope');
    toast(block.classList.contains('rock') ? '바위는 고를 수도 깰 수도 없어요' : `동굴 속에 패가 ${S.caves.find(x => x.r == block.dataset.r && x.c == block.dataset.c)?.queue.length || 0}장 있어요`);
    return;
  }
  const el = tileAt(e);
  if (el) tap(el); else wakeUp();
});
// 아래 버튼은 손가락이 닿는 순간 바로 실행 (떼기를 기다리지 않음). 키보드는 click으로
function onPress(id, fn) {
  const b = $(id);
  b.addEventListener('pointerdown', e => {
    if (e.button !== 0 || b.disabled) return;
    e.preventDefault();
    b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 120);
    buzz('select');
    fn();
  });
  b.addEventListener('click', e => { if (e.detail === 0) fn(); });
}
onPress('hint', useHint);
onPress('shuffle', useShuffle);
onPress('undo', undo);
onPress('newGame', () => {
  if (!S.started || S.cleared) return begin(freshState(S.mode, S.cfg, S.mode === 'daily' ? S.seed : Date.now()));
  $('confirmTitle').textContent = S.mode === 'daily' ? '오늘의 퍼즐을 처음부터 할까요?' : '새 판을 시작할까요?';
  $('confirm').classList.remove('hidden');
});
$('confirmNo').addEventListener('click', () => $('confirm').classList.add('hidden'));
$('confirmYes').addEventListener('click', () => begin(freshState(S.mode, S.cfg, S.mode === 'daily' ? S.seed : Date.now())));
$('again').addEventListener('click', onAgain);
$('toMenu').addEventListener('click', () => { $('clear').classList.add('hidden'); showMenu(); });
$('menuBtn').addEventListener('click', showMenu);
$('help').addEventListener('click', () => showTutorial(0));
$('tutSkip').addEventListener('click', closeTutorial);
$('tutNext').addEventListener('click', () => tutStep < TUT.length - 1 ? showTutorial(tutStep + 1) : closeTutorial());
$('stages').addEventListener('pointerover', e => {
  const b = e.target.closest('.stage'); const info = $('stageInfo');
  if (b && info) { const st = STAGES.find(s => s.id === +b.dataset.id); info.textContent = `${st.id}. ${st.name}: ${st.desc}`; }
});
// 스피커 버튼은 효과음·배경음악 모두, 음표 버튼은 배경음악만
function syncSound() {
  document.body.classList.toggle('muted', isMuted());
  document.body.classList.toggle('no-music', !musicOn());
  $('music').setAttribute('aria-pressed', String(musicOn()));
  setMusicMuted(isMuted());
}
$('sound').addEventListener('click', () => { setMuted(!isMuted()); syncSound(); store.set('muted', isMuted()); });
$('music').addEventListener('click', () => {
  setMusic(!musicOn()); syncSound(); store.set('music', musicOn());
  toast(musicOn() ? (isMuted() ? '음악 켰어요 (소리가 꺼져 있어요)' : '음악 켰어요') : '음악 껐어요');
});
setMuted(store.get('muted', false)); setMusic(store.get('music', true)); syncSound();
document.addEventListener('pointerdown', unlockMusic, { capture: true });
// 진동: 지원 안 하는 기기(iPhone 등)에서는 버튼 자체를 숨김
function syncHaptics() { document.body.classList.toggle('no-haptics', !hapticsOn()); $('haptics').setAttribute('aria-pressed', String(hapticsOn())); }
$('haptics').hidden = !canVibrate();
$('haptics').addEventListener('click', () => {
  setHaptics(!hapticsOn()); syncHaptics(); store.set('haptics', hapticsOn());
  if (hapticsOn()) buzz('match');
  toast(hapticsOn() ? '진동 켰어요' : '진동 껐어요');
});
setHaptics(store.get('haptics', true)); syncHaptics();

// 더블탭·핀치 확대 방지
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
let lastTouchEnd = 0;
document.addEventListener('touchend', e => {
  const now = Date.now();
  if (now - lastTouchEnd < 350 && !e.target.closest('button')) e.preventDefault();
  lastTouchEnd = now;
}, { passive: false });
window.addEventListener('resize', layout);

// Claude 미리보기에서 새 버전이 올라와도 판 유지
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
const start = d => {
  const play = params.get('play');
  if (d?.grid && d.cfg && !d.cleared) begin(d);
  else if (play === 'free') startFree();
  else if (play === 'daily') startDaily();
  else if (play?.startsWith('stage')) startStage(STAGES.find(s => s.id === +play.slice(5)) || STAGES[0]);
  else { startFree(); showMenu(); if (!params.has('notitle')) return showTitle(); }
  maybeTutorial();
};
const maybeTutorial = () => { if (!store.get('tutorialSeen', false) && !params.has('notut')) showTutorial(0); };

// ---------- 시작 화면 ----------
function showTitle() {
  const el = $('title');
  el.innerHTML = titleHtml();
  el.classList.remove('hidden', 'leaving');
  const go = () => {
    if (el.classList.contains('leaving')) return;
    el.classList.add('leaving');
    sfx('select'); buzz('select');
    setTimeout(() => { el.classList.add('hidden'); el.innerHTML = ''; maybeTutorial(); }, 340);
  };
  el.addEventListener('pointerdown', go, { once: true });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(); });
}
hot?.ready ? hot.ready(start) : start(null);
window.__game = { get grid() { return S.grid; }, get state() { return S; }, findAnyMove, findPath, musicPlaying: isPlaying };

// 홈 화면 설치(PWA)용 서비스 워커. 테스트·미리보기 환경에서는 조용히 넘어감
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
