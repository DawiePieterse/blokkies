// Blokkies: the building plans. Drawn as layers of letters (one letter = one stud), then cut into real bricks.
const PLANS = (() => {
  const C = { R: 0, O: 1, Y: 2, L: 3, G: 4, T: 5, b: 6, B: 7, P: 8, K: 9, W: 10, g: 11, D: 12, Z: 13, N: 14, S: 15, q: 16, r: 17, y: 18, e: 19 };
  const BR = [[4, 2], [3, 2], [6, 1], [2, 2], [4, 1], [3, 1], [2, 1], [1, 1]], PL = [[4, 4], [4, 2], [2, 2], [4, 1], [2, 1], [1, 1]];
  // cut one layer into bricks; `turn` swaps the favourite direction so that joints overlap
  function cut(rows, y, kind = 'b', turn = 0, x0 = 0, z0 = 0) {
    const g = rows.map(r => [...r]), out = [], sizes = kind === 'b' ? BR : PL;
    for (let z = 0; z < g.length; z++) for (let x = 0; x < g[z].length; x++) {
      const c = g[z][x]; if (c === '.') continue;
      search: for (const [a, b] of sizes) for (const r of turn ? [1, 0] : [0, 1]) {
        const [w, d] = r ? [b, a] : [a, b]; let ok = true;
        for (let i = 0; i < d && ok; i++) for (let j = 0; j < w && ok; j++) if (g[z + i]?.[x + j] !== c) ok = false;
        if (!ok) continue;
        for (let i = 0; i < d; i++) for (let j = 0; j < w; j++) g[z + i][x + j] = '.';
        out.push([kind + a + b, x + x0, y, z + z0, a === b ? 0 : r, C[c]]); break search;
      }
    }
    return out;
  }
  const stack = (layers, y = 0, x0 = 0, z0 = 0) => layers.flatMap((l, i) => cut(l, y + i * 3, 'b', i % 2, x0, z0));
  const rect = (w, d, c) => Array(d).fill(c.repeat(w));
  const p = (t, x, y, z, r, c) => [t, x, y, z, r, C[c]];
  const list = [];
  const gather = a => typeof a[0] === 'string' ? [a] : a.flatMap(gather); // lists of lists of pieces -> one list
  const plan = (id, name, stars, parts) => list.push({ id, name, stars, parts: gather(parts).sort((a, b) => a[2] - b[2]) }); // from the ground up

  plan('eend', 'Eendjie', 1, [
    stack([['.YYYY..', 'YYYYYY.', 'YYYYYY.', '.YYYY..'], ['.YYYY..', 'YYYYYYY', 'YYYYYYY', '.YYYY..'], ['.......', 'Y...YYO', 'Y...YYO', '.......'], ['.......', '....YZ.', '....YZ.', '.......'], ['.......', '....YY.', '....YY.', '.......']]),
  ]);
  plan('vuurpyl', 'Vuurpyl', 1, [
    cut(rect(8, 8, 'D'), 0, 'p'), p('r22', 3, 1, 3, 0, 'D'),
    p('s22', 3, 1, 5, 0, 'R'), p('s22', 5, 1, 3, 1, 'R'), p('s22', 3, 1, 1, 2, 'R'), p('s22', 1, 1, 3, 3, 'R'),
    ['W', 'W', 'R', 'W', 'q', 'W', 'R'].map((c, i) => p('r22', 3, 4 + i * 3, 3, 0, c)), p('c22', 3, 25, 3, 0, 'R'),
    [[1, 1], [6, 1], [1, 6], [6, 6]].flatMap(([x, z]) => [p('r11', x, 1, z, 0, 'g'), p('r11', x, 4, z, 0, 'Y'), p('c11', x, 7, z, 0, 'O')]),
  ]);
  plan('kameelperd', 'Kameelperd', 1, [
    stack([...Array(3).fill(['Y...Y', '.....', 'Y...Y']), rect(5, 3, 'Y'), ['YNYYN', 'NYYNY', 'YYNYY']]),
    stack([['YN'], ['NY'], ['YY'], ['YN'], ['NY']], 15, 3, 1),
    p('b31', 4, 30, 1, 0, 'Y'), p('b11', 4, 33, 1, 0, 'N'), p('b11', 6, 33, 1, 0, 'Z'), p('c11', 4, 36, 1, 0, 'N'), p('r11', 0, 15, 1, 0, 'N'),
  ]);
  plan('huis', 'Strandhuis', 2, [
    cut(['WWWWWWWW', 'W......W', 'W......W', 'W......W', 'W......W', 'WWW..WWW'], 0), p('deur', 3, 0, 5, 0, 'B'),
    cut(['WWWWWWWW', 'W......W', 'W......W', 'W......W', 'W......W', 'W......W'], 3, 'b', 1), p('venster', 1, 3, 5, 0, 'B'), p('venster', 5, 3, 5, 0, 'B'),
    cut(['WWWWWWWW', 'W......W', 'W......W', 'W......W', 'W......W', 'W..WW..W'], 6),
    p('s42', 0, 9, 4, 0, 'T'), p('s42', 4, 9, 4, 0, 'T'), p('s42', 0, 9, 0, 2, 'T'), p('s42', 4, 9, 0, 2, 'T'), cut(['TTTTTTTT', 'TTTTTTTT'], 9, 'b', 0, 0, 2),
    p('s42', 0, 12, 3, 0, 'T'), p('s42', 4, 12, 3, 0, 'T'), p('s42', 0, 12, 1, 2, 'T'), p('s42', 4, 12, 1, 2, 'T'), cut(['WWWWWWWW', 'WWWWWWWW'], 15, 'p', 0, 0, 2),
    p('blom', 1, 0, 6, 0, 'K'), p('blom', 6, 0, 6, 0, 'Y'), p('blom', 0, 0, 7, 0, 'R'),
  ]);
  plan('bakkie', 'Plaasbakkie', 2, [
    p('wiele', 0, 0, 1, 0, 'g'), p('wiele', 0, 0, 7, 0, 'g'), cut(rect(4, 10, 'D'), 3, 'p', 1),
    cut(['RRRR', 'R..R', 'R..R', 'R..R', 'RRRR', 'RRRR', 'RRRR', 'RRRR', 'RRRR', 'YWWY'], 4, 'b', 1),
    cut(rect(4, 2, 'q'), 7, 'b', 0, 0, 4), p('s42', 0, 7, 6, 0, 'q'), cut(rect(4, 3, 'R'), 10, 'p', 0, 0, 4),
    p('b22', 1, 4, 1, 0, 'Y'), p('b21', 1, 7, 1, 0, 'S'),
  ]);
  plan('boot', 'Vissersboot', 2, [
    stack([['..BBBBB...', '.BBBBBBBB.', '.BBBBBBBB.', '..BBBBB...'], ['.RRRRRRR..', '.RRRRRRRR.', '.RRRRRRRR.', '.RRRRRRR..'], ['.WWWWWWW..', '.WYYY..WW.', '.WYYY..WW.', '.WWWWWWW..']]),
    cut(['qqq', 'qqq'], 9, 'b', 0, 2, 1), cut(['OOOO', 'OOOO', 'OOOO', 'OOOO'], 12, 'p', 0, 1, 0),
    p('r11', 6, 6, 1, 0, 'N'), p('r11', 6, 9, 1, 0, 'N'), p('r11', 6, 12, 1, 0, 'N'), p('vlag', 6, 15, 1, 0, 'G'), p('r11', 2, 13, 1, 0, 'Z'),
  ]);
  plan('vuurtoring', 'Vuurtoring', 2, [
    cut(['..gggg..', '.gggggg.', 'gggggggg', 'gggggggg', 'gggggggg', 'gggggggg', '.gggggg.', '..gggg..'], 0),
    stack('WRWRWRWR'.split('').map(c => ['.' + c + c + '.', c.repeat(4), c.repeat(4), '.' + c + c + '.']), 3, 2, 2),
    p('p44', 2, 27, 2, 0, 'D'), p('r22', 3, 28, 3, 0, 'y'), p('r22', 3, 31, 3, 0, 'y'), p('p44', 2, 34, 2, 0, 'R'), p('c22', 3, 35, 3, 0, 'R'),
  ]);
  plan('windpomp', 'Windpomp', 3, [
    stack([['g..g', '....', '....', 'g..g'], ['D..D', '....', '....', 'D..D'], ['g..g', '....', '....', 'g..g'], ['D..D', '....', '....', 'D..D']], 0, 2, 2),
    p('p44', 2, 12, 2, 0, 'g'), p('b32', 3, 13, 3, 1, 'D'), // sticks out in front and carries the wheel
    [0, 1, 2, 3, 4, 5].map(i => i === 2 || i === 3 ? p('b42', 3, 16 + i * 3, 1, 1, 'R') : p('b22', 3, 16 + i * 3, 3, 0, 'g')), // the red ones are the tail
    p('b21', 3, 16, 5, 0, 'W'), p('b41', 2, 19, 5, 0, 'W'), cut(['WWRRWW'], 22, 'b', 0, 1, 5), cut(['WWRRWW'], 25, 'b', 0, 1, 5), p('b41', 2, 28, 5, 0, 'W'), p('b21', 3, 31, 5, 0, 'W'),
    stack([['.gggg.', 'g....g', 'g....g', 'g....g', 'g....g', '.gggg.'], ['.gggg.', 'g....g', 'g....g', 'g....g', 'g....g', '.gggg.']], 0, 9, 2), cut(rect(4, 4, 'q'), 0, 'b', 0, 10, 3),
    p('skaap', 10, 0, 9, 3, 'W'),
  ]);
  const wall = (y, t) => cut(['..SSSSSSSS..', '............', 'S..........S', ...Array(6).fill('S..........S'), 'S..........S', '............', y < 6 ? '..SS....SS..' : '..SSSSSSSS..'], y, 'b', t);
  plan('kasteel', 'Kasteel', 3, [
    wall(0, 0), wall(3, 1), wall(6, 0), p('boog', 4, 0, 11, 0, 'N'),
    cut(['..S.S..S.S..', '............', 'S..........S', '............', 'S..........S', 'S..........S', '............', 'S..........S', 'S..........S', '............', '............', '..S.S..S.S..'], 9),
    [[0, 0], [10, 0], [0, 10], [10, 10]].flatMap(([x, z], k) => [...[0, 1, 2, 3, 4].map(i => p('r22', x, i * 3, z, 0, i === 3 ? 'P' : 'S')), p('c22', x, 15, z, 0, 'P'), p('vlag', x + (k % 2), 21, z, 0, 'Y')].filter(q => q[0] !== 'vlag')),
    stack(Array(5).fill(rect(4, 4, 'W')).concat([['W.W.', '...W', 'W...', '.W.W']]), 0, 4, 3), p('vlag', 5, 15, 5, 0, 'R'),
  ]);
  const block = (x, z, a, b) => [0, 1, 2, 3, 4].map(i => i % 2 ? [p('b42', x, i * 3, z, 1, b), p('b42', x + 2, i * 3, z, 1, b)] : [p('b42', x, i * 3, z, 0, a), p('b42', x, i * 3, z + 2, 0, a)]);
  plan('towerbaan', 'Towerbaan', 3, [
    block(0, 2, 'P', 'K'), p('waaier', 1, 0, 6, 0, 'B'), p('ys', 0, 15, 2, 0, 'W'), // blow up to the icy tower ...
    ['T', 'W', 'T', 'W', 'T'].map((c, i) => p('r22', 5, i * 3, 3, 0, c)), p('verdwyn', 5, 15, 3, 0, 'O'), // ... run over the brick that falls away ...
    block(8, 2, 'B', 'T'), p('skatkis', 8, 15, 2, 0, 'R'), p('poort', 10, 15, 4, 0, 'L'), p('poort', 9, 0, 11, 0, 'L'), // ... find the treasure and take the gate down
    [...'ROYLG'].map((c, i) => p('musiek', i * 2, 0, 15, 0, c)), p('katapult', 5, 0, 11, 3, 'R'), p('turbo', 1, 0, 11, 0, 'B'), p('vuurwerk', 12, 0, 10, 0, 'R'), p('vuurwerk', 12, 0, 13, 0, 'B'), p('disco', 11, 0, 15, 0, 'K'),
  ]);
  return list;
})();

// The welcome screen writes BLOKKIES in bricks.
const FONT = { B: ['110', '101', '110', '101', '110'], L: ['100', '100', '100', '100', '111'], O: ['111', '101', '101', '101', '111'], K: ['101', '110', '100', '110', '101'], I: ['1', '1', '1', '1', '1'], E: ['111', '100', '110', '100', '111'], S: ['111', '100', '111', '001', '111'] };
function wordParts(word, x0, z, colors) {
  const out = []; let x = x0;
  [...word].forEach((ch, i) => {
    const g = FONT[ch];
    for (let row = 4; row >= 0; row--) for (let a = 0; a < g[row].length; a++) if (g[row][a] === '1') {
      let n = 1; while (g[row][a + n] === '1') n++;
      out.push(['b' + n + '1', x + a, (4 - row) * 3, z, 0, colors[i % colors.length]]); a += n;
    }
    x += g[0].length + 1;
  });
  return out;
}
if (typeof module !== 'undefined') module.exports = { PLANS, wordParts };
