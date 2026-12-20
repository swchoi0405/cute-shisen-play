// 사천성 핵심 규칙 (DOM 없음, 테스트 가능)
// grid: (rows+2) x (cols+2) 배열. 바깥 한 줄은 항상 빈칸(null) = 경로용 테두리.

export const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];

// 하드모드 칸: 바위(선택·제거 불가, 길도 막음), 동굴(바위처럼 막고, 입구 앞이 비면 새 패가 나옴)
// 패는 숫자, 빈칸은 null, 바위·동굴은 문자열.
export const ROCK = 'rock', CAVE = 'cave';
export const isTile = v => v != null && v !== ROCK && v !== CAVE;

// 두 패를 잇는 경로(꺾임 2번 이하)를 찾는다.
// 반환: 꼭짓점 배열 [a, (corner...), b] 또는 null
export function findPath(grid, a, b) {
  if (a.r === b.r && a.c === b.c) return null;
  const va = grid[a.r][a.c];
  if (!isTile(va) || va !== grid[b.r][b.c]) return null;
  const R = grid.length, C = grid[0].length;
  const seen = new Array(R * C).fill(99);
  let frontier = [{ r: a.r, c: a.c, path: [{ r: a.r, c: a.c }] }];
  seen[a.r * C + a.c] = 0;
  for (let seg = 1; seg <= 3; seg++) {
    const next = [];
    for (const node of frontier) {
      for (const [dr, dc] of DIRS) {
        let r = node.r, c = node.c;
        for (;;) {
          r += dr; c += dc;
          if (r < 0 || c < 0 || r >= R || c >= C) break;
          if (r === b.r && c === b.c) return node.path.concat({ r, c });
          if (grid[r][c] != null) break;
          const k = r * C + c;
          if (seen[k] <= seg) continue;
          seen[k] = seg;
          next.push({ r, c, path: node.path.concat({ r, c }) });
        }
      }
    }
    frontier = next;
  }
  return null;
}

export function makeRng(seed = Date.now()) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function shuffleArray(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function emptyGrid(rows, cols) {
  return Array.from({ length: rows + 2 }, () => new Array(cols + 2).fill(null));
}

export function cloneGrid(g) { return g.map(row => row.slice()); }

export function tilesLeft(grid) {
  let n = 0;
  for (const row of grid) for (const v of row) if (isTile(v)) n++;
  return n;
}

// 지금 가능한 짝 하나 (힌트/막힘 판정용)
export function findAnyMove(grid, rng = null) {
  const byType = new Map();
  for (let r = 0; r < grid.length; r++)
    for (let c = 0; c < grid[0].length; c++) {
      const v = grid[r][c];
      if (!isTile(v)) continue;
      if (!byType.has(v)) byType.set(v, []);
      byType.get(v).push({ r, c });
    }
  const moves = [];
  for (const cells of byType.values())
    for (let i = 0; i < cells.length; i++)
      for (let j = i + 1; j < cells.length; j++) {
        const p = findPath(grid, cells[i], cells[j]);
        if (p) {
          if (!rng) return { a: cells[i], b: cells[j], path: p };
          moves.push({ a: cells[i], b: cells[j], path: p });
        }
      }
  if (!moves.length) return null;
  return moves[Math.floor(rng() * moves.length)];
}

// 무작위 탐욕 풀이로 끝까지 풀 수 있는지 확인
export function isSolvable(grid, rng, tries = 20, gravity = null, caves = null) {
  for (let t = 0; t < tries; t++) {
    let g = cloneGrid(grid);
    const cv = caves ? cloneCaves(caves) : null;
    for (;;) {
      if (tilesLeft(g) === 0 && caveLeft(cv) === 0) return true;
      const m = findAnyMove(g, rng);
      if (!m) break;
      g[m.a.r][m.a.c] = null;
      g[m.b.r][m.b.c] = null;
      if (gravity) applyGravity(g, gravity);
      if (cv) feedCaves(g, cv);
    }
  }
  return false;
}

// ---- 동굴 ----
// cave = { r, c, dr, dc, queue: [종류...] }. 동굴 칸 (r,c), 입구 앞 칸 (r+dr, c+dc).
export const cloneCaves = caves => caves.map(cv => ({ ...cv, queue: cv.queue.slice() }));
export const caveLeft = caves => caves ? caves.reduce((n, cv) => n + cv.queue.length, 0) : 0;
export const caveMouth = cv => ({ r: cv.r + cv.dr, c: cv.c + cv.dc });

// 입구 앞이 비어 있고 동굴에 패가 남았으면 하나씩 꺼낸다. grid·caves를 직접 바꾸고 나온 패 목록을 돌려준다.
export function feedCaves(grid, caves) {
  const out = [];
  for (const cv of caves) {
    const m = caveMouth(cv);
    if (grid[m.r][m.c] == null && cv.queue.length) {
      const v = cv.queue.shift();
      grid[m.r][m.c] = v;
      out.push({ cave: cv, to: m, v });
    }
  }
  return out;
}

// 동굴 방향: 판 가장자리에서 안쪽을 본다
const CAVE_DIR = { left: [0, 1], right: [0, -1], top: [1, 0], bottom: [-1, 0] };

// 거꾸로 채우기: 빈 판에서 시작해 '지금 이어지는 두 칸'에 짝을 하나씩 놓는다.
// 놓은 순서를 뒤집으면 그대로 풀이가 되므로 항상 풀 수 있다.
// 동굴은 거꾸로 '들여보내기': 입구 앞 패를 동굴 맨 앞으로 넣고, 그 칸에 바로 새 짝을 놓는다
// (앞으로 진행하면: 입구 앞 짝을 깨면 → 동굴에서 그 패가 나옴).
// base: 바위·동굴만 있는 판(채울 칸은 null), cells: 채울 칸, caves: [{r,c,dr,dc,len}], pairVals: 짝마다 종류
function reverseFill(base, cells, caves, pairVals, rng, tries = 300) {
  const R = base.length, C = base[0].length, k = p => p.r * C + p.c;
  // 안쪽 칸부터 채워야 마지막에 바깥 길로 이어진다. 깊이 + 약간의 무작위로 정렬
  const depth = p => Math.min(p.r, p.c, R - 1 - p.r, C - 1 - p.c);
  // 동굴 입구 앞 칸은 먼저 채워야 그 뒤로 동굴에 패를 들여보낼 수 있다
  const mouths = new Set(caves.map(cv => k(caveMouth(cv))));
  const order = list => list.map(p => [depth(p) + rng() * 2.2 + (mouths.has(k(p)) ? 20 : 0), p]).sort((x, y) => y[0] - x[0]).map(x => x[1]);
  for (let attempt = 0; attempt < tries; attempt++) {
    const g = cloneGrid(base);
    const empty = new Map(cells.map(p => [k(p), p]));
    const need = caves.map(cv => cv.len), queues = caves.map(() => []);
    let id = 0, ok = true;
    const linked = (a, b) => {
      g[a.r][a.c] = -1; g[b.r][b.c] = -1;
      const hit = findPath(g, a, b);
      g[a.r][a.c] = null; g[b.r][b.c] = null;
      return !!hit;
    };
    const connect = (a, cands) => {
      for (const b of order(cands)) {
        if (b.r === a.r && b.c === a.c) continue;
        if (linked(a, b)) return b;
      }
      return null;
    };
    while (empty.size || need.some(n => n > 0)) {
      const elig = caves.map((cv, i) => i).filter(i => need[i] > 0 && !empty.has(k(caveMouth(caves[i]))));
      let a = null;
      // 판이 비어 있을 때(=실제 게임의 끝 무렵) 들여보내야 입구 앞 짝이 항상 이어진다
      if (elig.length && empty.size > 24) {
        const i = elig[Math.floor(rng() * elig.length)], m = caveMouth(caves[i]);
        queues[i].unshift(g[m.r][m.c]); need[i]--;
        g[m.r][m.c] = null;
        a = m;
      } else if (!empty.size) { ok = false; break; }
      let b = null;
      if (a) b = connect(a, [...empty.values()]);
      else if (empty.size > 24) {
        const list = order([...empty.values()]);
        for (const x of list.slice(0, 12)) { b = connect(x, list); if (b) { a = x; break; } }
      } else {
        // 막판: 이어질 짝이 가장 적은 칸부터(외톨이 칸이 생기지 않게)
        const list = [...empty.values()];
        const partners = list.map(p => list.filter(q => q !== p && linked(p, q)));
        let best = -1;
        list.forEach((p, i) => { if (partners[i].length && (best < 0 || partners[i].length + rng() < partners[best].length)) best = i; });
        if (best >= 0 && !partners.some(x => !x.length)) {
          a = list[best];
          const cnt = q => partners[list.indexOf(q)].length;
          b = partners[best].map(q => [cnt(q) + rng(), q]).sort((x, y) => x[0] - y[0])[0][1];
        }
      }
      if (!b) { ok = false; break; }
      empty.delete(k(a)); empty.delete(k(b));
      g[a.r][a.c] = id; g[b.r][b.c] = id; id++;
    }
    if (!ok) continue;
    const vals = shuffleArray(pairVals.slice(), rng);
    for (const p of cells) g[p.r][p.c] = vals[g[p.r][p.c]];
    return { grid: g, caves: caves.map((cv, i) => ({ r: cv.r, c: cv.c, dr: cv.dr, dc: cv.dc, queue: queues[i].map(x => vals[x]) })) };
  }
  return null;
}

// 하드모드 판. cfg.rocks = [[r,c]...], cfg.caves = [{ r, c, side, len }]
// 판 위 패 + 동굴 속 패는 짝수 장. 종류마다 짝 수가 고르게 나뉜다.
export function generateHardBoard(cfg, rng) {
  const { rows, cols, kinds } = cfg;
  const base = emptyGrid(rows, cols);
  for (const [r, c] of cfg.rocks || []) base[r][c] = ROCK;
  const caves = (cfg.caves || []).map(d => {
    const [dr, dc] = CAVE_DIR[d.side];
    base[d.r][d.c] = CAVE;
    return { r: d.r, c: d.c, dr, dc, len: d.len };
  });
  const cells = [];
  for (let r = 1; r <= rows; r++) for (let c = 1; c <= cols; c++) if (base[r][c] == null) cells.push({ r, c });
  for (const cv of caves) {
    const m = caveMouth(cv);
    if (m.r < 1 || m.c < 1 || m.r > rows || m.c > cols || base[m.r][m.c] !== null) throw new Error('cave mouth must be a tile cell');
  }
  const total = cells.length + caves.reduce((n, cv) => n + cv.len, 0);
  if (total % 2 || total < kinds * 2) throw new Error(`tile count ${total} must be even and >= kinds*2`);
  const pairVals = Array.from({ length: total / 2 }, (_, p) => p % kinds);
  const out = reverseFill(base, cells, caves, pairVals, rng);
  if (!out) throw new Error('could not generate solvable hard board');
  return out;
}

// 하드모드 섞기: 남은 패(판 + 동굴 속)를 위치·동굴 길이는 그대로 두고 다시 배치. 항상 풀 수 있는 배치.
export function reshuffleHard(grid, caves, rng) {
  const base = cloneGrid(grid), cells = [], vals = [];
  for (let r = 0; r < grid.length; r++)
    for (let c = 0; c < grid[0].length; c++)
      if (isTile(grid[r][c])) { cells.push({ r, c }); vals.push(grid[r][c]); base[r][c] = null; }
  for (const cv of caves) vals.push(...cv.queue);
  vals.sort((x, y) => x - y);
  const pairVals = [];
  for (let i = 0; i < vals.length; i += 2) pairVals.push(vals[i]);
  const out = reverseFill(base, cells, caves.map(cv => ({ ...cv, len: cv.queue.length })), pairVals, rng);
  return out || { grid, caves: cloneCaves(caves) };
}

// 중력: 'down'이면 각 열의 패가 아래로, 'up'이면 위로, 'left'면 각 행의 패가 왼쪽으로 붙는다.
// grid를 직접 바꾸고, 움직인 패 목록 [{from:{r,c}, to:{r,c}}]을 돌려준다.
export function applyGravity(grid, dir) {
  const R = grid.length - 2, C = grid[0].length - 2, moves = [];
  if (dir === 'down') {
    for (let c = 1; c <= C; c++) {
      let w = R;
      for (let r = R; r >= 1; r--) {
        if (grid[r][c] == null) continue;
        if (r !== w) { grid[w][c] = grid[r][c]; grid[r][c] = null; moves.push({ from: { r, c }, to: { r: w, c } }); }
        w--;
      }
    }
  } else if (dir === 'up') {
    for (let c = 1; c <= C; c++) {
      let w = 1;
      for (let r = 1; r <= R; r++) {
        if (grid[r][c] == null) continue;
        if (r !== w) { grid[w][c] = grid[r][c]; grid[r][c] = null; moves.push({ from: { r, c }, to: { r: w, c } }); }
        w++;
      }
    }
  } else if (dir === 'left') {
    for (let r = 1; r <= R; r++) {
      let w = 1;
      for (let c = 1; c <= C; c++) {
        if (grid[r][c] == null) continue;
        if (c !== w) { grid[r][w] = grid[r][c]; grid[r][c] = null; moves.push({ from: { r, c }, to: { r, c: w } }); }
        w++;
      }
    }
  }
  return moves;
}

// 풀 수 있는 새 판. 종류마다 짝(2장) 단위로 고르게 채움.
// rows*cols가 kinds*4면 모두 4장, 7x10(70장)·20종이면 15종 4장 + 5종 2장
export function generateBoard(rows, cols, kinds, rng, gravity = null) {
  if ((rows * cols) % 2) throw new Error('rows*cols must be even');
  for (let attempt = 0; attempt < 200; attempt++) {
    const tiles = [];
    for (let i = 0; tiles.length < rows * cols; i++) tiles.push(i % kinds, i % kinds);
    shuffleArray(tiles, rng);
    const g = emptyGrid(rows, cols);
    let i = 0;
    for (let r = 1; r <= rows; r++) for (let c = 1; c <= cols; c++) g[r][c] = tiles[i++];
    if (isSolvable(g, rng, 8, gravity)) return g;
  }
  throw new Error('could not generate solvable board');
}

// 남은 패 위치는 그대로, 종류만 섞는다. 풀 수 있는 배치가 나올 때까지.
// caves를 주면 동굴 속 패도 같이 섞고, 고른 배치의 동굴 내용을 caves에 직접 써 넣는다.
export function reshuffle(grid, rng, gravity = null, caves = null) {
  const cells = [], vals = [];
  for (let r = 0; r < grid.length; r++)
    for (let c = 0; c < grid[0].length; c++)
      if (isTile(grid[r][c])) { cells.push({ r, c }); vals.push(grid[r][c]); }
  const qn = caves ? caves.map(cv => cv.queue.length) : [];
  for (const cv of caves || []) vals.push(...cv.queue);
  const build = () => {
    const g = cloneGrid(grid);
    cells.forEach((p, i) => { g[p.r][p.c] = vals[i]; });
    let i = cells.length;
    const cv = caves ? caves.map((x, k) => ({ ...x, queue: vals.slice(i, i += qn[k]) })) : null;
    return { g, cv };
  };
  let best = null;
  for (let attempt = 0; attempt < 200; attempt++) {
    shuffleArray(vals, rng);
    const b = build();
    if (isSolvable(b.g, rng, 6, gravity, b.cv)) { best = b; break; }
    if (!best && findAnyMove(b.g)) best = b;
  }
  if (!best) return grid;
  if (caves) best.cv.forEach((x, k) => { caves[k].queue = x.queue; });
  return best.g;
}

// ---- 점수 규칙 ----
export const SCORE = {
  pair: 10,            // 짝 하나
  comboWindowMs: 3000, // 이 시간 안에 다음 짝을 찾으면 콤보
  maxCombo: 5,
  hint: -20,           // 힌트 사용
  shuffle: -30,        // 섞기 사용
  clearTimeLimit: 600, // 클리어 보너스: (600초 - 걸린 초), 최소 0
};

// 이번 짝의 점수와 새 콤보 단계
export function scoreMatch(prevCombo, msSinceLast) {
  const combo = msSinceLast != null && msSinceLast <= SCORE.comboWindowMs
    ? Math.min(prevCombo + 1, SCORE.maxCombo) : 1;
  return { combo, points: SCORE.pair * combo };
}

export function clearBonus(seconds) {
  return Math.max(0, SCORE.clearTimeLimit - Math.floor(seconds));
}

export function formatTime(sec) {
  sec = Math.floor(sec);
  return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
}

// ---- 스테이지·오늘의 퍼즐 ----
// 스테이지: 갈수록 판이 커지고 중력(아래·위·왼쪽)과 바위·동굴이 섞여 나온다.
// 바위·동굴이 있는 판에는 중력을 넣지 않는다(바위가 떨어지거나 동굴 입구가 밀리면 안 됨).
// 바깥 테두리(0, rows+1, cols+1)는 길이라 동굴은 판 안쪽 가장자리 칸에 둔다.
export const STAGES = [
  { id: 1, name: '아기 판', rows: 8, cols: 6, kinds: 12, hints: 3, shuffles: 2, gravity: null, desc: '작은 판으로 연습' },
  { id: 2, name: '보통 판', rows: 10, cols: 7, kinds: 20, hints: 3, shuffles: 2, gravity: null, desc: '동물 20종이 다 나와요' },
  { id: 3, name: '폴짝 판', rows: 10, cols: 7, kinds: 20, hints: 3, shuffles: 2, gravity: 'down', desc: '패가 사라지면 위의 패가 아래로 떨어져요' },
  {
    id: 4, name: '첫 동굴', rows: 10, cols: 7, kinds: 20, hints: 3, shuffles: 2, gravity: null,
    rocks: [], caves: [{ r: 5, c: 1, side: 'left', len: 3 }],
    desc: '동굴 앞 패를 깨면 동굴에서 새 패가 나와요',
  },
  { id: 5, name: '둥실 판', rows: 10, cols: 7, kinds: 20, hints: 3, shuffles: 2, gravity: 'up', desc: '패가 사라지면 아래 패가 위로 둥실 올라가요' },
  {
    id: 6, name: '바위 판', rows: 10, cols: 7, kinds: 20, hints: 2, shuffles: 2, gravity: null,
    rocks: [[4, 3], [4, 5], [7, 3], [7, 5]], caves: [],
    desc: '바위는 고를 수도 깰 수도 없고 길도 막아요',
  },
  { id: 7, name: '큰 폴짝 판', rows: 12, cols: 8, kinds: 20, hints: 2, shuffles: 1, gravity: 'down', desc: '큰 판! 패가 아래로 떨어져요' },
  {
    id: 8, name: '동굴 둘', rows: 12, cols: 8, kinds: 20, hints: 2, shuffles: 1, gravity: null,
    rocks: [], caves: [{ r: 4, c: 1, side: 'left', len: 4 }, { r: 9, c: 8, side: 'right', len: 4 }],
    desc: '양쪽 동굴에서 패가 나와요',
  },
  { id: 9, name: '데굴 판', rows: 12, cols: 8, kinds: 20, hints: 2, shuffles: 1, gravity: 'left', desc: '패가 사라지면 왼쪽으로 굴러가요' },
  {
    id: 10, name: '바위 동굴', rows: 12, cols: 8, kinds: 20, hints: 2, shuffles: 1, gravity: null,
    rocks: [[4, 3], [4, 6], [6, 4], [7, 5], [9, 3], [9, 6]],
    caves: [{ r: 1, c: 4, side: 'top', len: 3 }, { r: 12, c: 5, side: 'bottom', len: 3 }],
    desc: '바위 사이로 길을 찾아요',
  },
  { id: 11, name: '고수 둥실 판', rows: 12, cols: 8, kinds: 20, hints: 1, shuffles: 0, gravity: 'up', desc: '위로 올라가는 큰 판, 힌트 1번, 섞기 없음' },
  {
    id: 12, name: '마지막 숲', rows: 12, cols: 8, kinds: 20, hints: 1, shuffles: 1, gravity: null,
    rocks: [[3, 4], [5, 2], [5, 7], [6, 5], [7, 4], [8, 2], [8, 7], [10, 5]],
    caves: [{ r: 1, c: 2, side: 'top', len: 3 }, { r: 6, c: 1, side: 'left', len: 3 }, { r: 7, c: 8, side: 'right', len: 3 }, { r: 12, c: 7, side: 'bottom', len: 3 }],
    desc: '바위도 동굴도 잔뜩! 힌트 1번',
  },
];

// 로컬 날짜 → 20261219 같은 숫자
export function dayKey(d = new Date()) {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

// 날짜마다 정해진 판 설정. 같은 날이면 누구나 같은 판.
export function dailyConfig(key) {
  const rng = makeRng(key * 2654435761 % 4294967296 || 1);
  const gravity = [null, null, 'down', 'left'][Math.floor(rng() * 4)];
  return { id: 'daily-' + key, name: '오늘의 퍼즐', rows: 10, cols: 7, kinds: 20, hints: 2, shuffles: 1, gravity, seed: key, desc: '' };
}

export function shareText(key, r) {
  const y = Math.floor(key / 10000), m = Math.floor(key / 100) % 100, d = key % 100;
  const stars = r.hintsUsed === 0 && r.shufflesUsed === 0 ? '🌟🌟🌟' : r.hintsUsed + r.shufflesUsed <= 1 ? '🌟🌟' : '🌟';
  return `말랑 사천성 오늘의 퍼즐 ${y}.${m}.${d}\n${stars} ⏱${formatTime(r.time)} · ${r.score}점\n💡${r.hintsUsed} 🔀${r.shufflesUsed} ↩${r.undos}`;
}
