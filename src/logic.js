// 사천성 핵심 규칙 (DOM 없음, 테스트 가능)
// grid: (rows+2) x (cols+2) 배열. 바깥 한 줄은 항상 빈칸(null) = 경로용 테두리.

export const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];

// 두 패를 잇는 경로(꺾임 2번 이하)를 찾는다.
// 반환: 꼭짓점 배열 [a, (corner...), b] 또는 null
export function findPath(grid, a, b) {
  if (a.r === b.r && a.c === b.c) return null;
  const va = grid[a.r][a.c];
  if (va == null || va !== grid[b.r][b.c]) return null;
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
  for (const row of grid) for (const v of row) if (v != null) n++;
  return n;
}

// 지금 가능한 짝 하나 (힌트/막힘 판정용)
export function findAnyMove(grid, rng = null) {
  const byType = new Map();
  for (let r = 0; r < grid.length; r++)
    for (let c = 0; c < grid[0].length; c++) {
      const v = grid[r][c];
      if (v == null) continue;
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
export function isSolvable(grid, rng, tries = 20, gravity = null) {
  for (let t = 0; t < tries; t++) {
    let g = cloneGrid(grid);
    for (;;) {
      if (tilesLeft(g) === 0) return true;
      const m = findAnyMove(g, rng);
      if (!m) break;
      g[m.a.r][m.a.c] = null;
      g[m.b.r][m.b.c] = null;
      if (gravity) applyGravity(g, gravity);
    }
  }
  return false;
}

// 중력: 'down'이면 각 열의 패가 아래로, 'left'면 각 행의 패가 왼쪽으로 붙는다.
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
export function reshuffle(grid, rng, gravity = null) {
  const cells = [], vals = [];
  for (let r = 0; r < grid.length; r++)
    for (let c = 0; c < grid[0].length; c++)
      if (grid[r][c] != null) { cells.push({ r, c }); vals.push(grid[r][c]); }
  let best = null;
  for (let attempt = 0; attempt < 200; attempt++) {
    shuffleArray(vals, rng);
    const g = cloneGrid(grid);
    cells.forEach((p, i) => { g[p.r][p.c] = vals[i]; });
    if (isSolvable(g, rng, 6, gravity)) return g;
    if (!best && findAnyMove(g)) best = g;
  }
  return best || grid;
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
export const STAGES = [
  { id: 1, name: '아기 판', rows: 8, cols: 6, kinds: 12, hints: 3, shuffles: 2, gravity: null, desc: '작은 판으로 연습' },
  { id: 2, name: '보통 판', rows: 10, cols: 7, kinds: 20, hints: 3, shuffles: 2, gravity: null, desc: '동물 20종이 다 나와요' },
  { id: 3, name: '폴짝 판', rows: 10, cols: 7, kinds: 20, hints: 3, shuffles: 2, gravity: 'down', desc: '패가 사라지면 위의 패가 아래로 떨어져요' },
  { id: 4, name: '데굴 판', rows: 12, cols: 8, kinds: 20, hints: 2, shuffles: 1, gravity: 'left', desc: '큰 판! 패가 사라지면 왼쪽으로 굴러가요' },
  { id: 5, name: '고수 판', rows: 12, cols: 8, kinds: 20, hints: 1, shuffles: 0, gravity: 'down', desc: '큰 판, 힌트 1번, 섞기 없음' },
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
