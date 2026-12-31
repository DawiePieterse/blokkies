// Blokkies: pieces and stacking rules. Pure logic, no graphics (tested by tools/test.mjs).
// Units: 1 stud = 1 wide; heights count in "plates" (PLATE high). A normal brick is 3 plates.
const PLATE = 0.4, N = 40, MAXY = 110;

// cat: tray tab. walk(lx,ly,lz): is this cell solid for the walking character? Default: every filled cell.
// fill(lx,ly,lz): is this cell taken for stacking? Default: the whole box.
const TYPES = {};
const def = (id, cat, w, d, h, shape, more) => TYPES[id] = { id, cat, w, d, h, shape, ...more };
for (const [w, d] of [[1, 1], [2, 1], [3, 1], [4, 1], [6, 1], [2, 2], [3, 2], [4, 2], [6, 2]]) def('b' + w + d, 'stene', w, d, 3, 'box');
for (const [w, d] of [[1, 1], [2, 1], [4, 1], [2, 2], [4, 2], [4, 4], [6, 6], [8, 4]]) def('p' + w + d, 'plate', w, d, 1, 'box');
const slopeWalk = { walk: (x, y, z) => z === 0 || y < 2 };
def('s12', 'vorms', 1, 2, 3, 'slope', slopeWalk);
def('s22', 'vorms', 2, 2, 3, 'slope', slopeWalk);
def('s42', 'vorms', 4, 2, 3, 'slope', slopeWalk);
def('r11', 'vorms', 1, 1, 3, 'round');
def('r22', 'vorms', 2, 2, 3, 'round');
def('c11', 'vorms', 1, 1, 3, 'cone');
def('c22', 'vorms', 2, 2, 6, 'cone');
def('koepel', 'vorms', 2, 2, 3, 'dome');
def('boog', 'vorms', 4, 1, 6, 'arch', { fill: (x, y) => x === 0 || x === 3 || y > 3 });
def('venster', 'dinge', 2, 1, 6, 'window');
def('deur', 'dinge', 2, 1, 6, 'door', { walk: () => false });
def('heining', 'dinge', 4, 1, 3, 'fence');
def('wiele', 'dinge', 4, 2, 3, 'wheels');
def('lamp', 'dinge', 1, 1, 7, 'lamp');
def('vlag', 'dinge', 1, 1, 9, 'flag');
def('blom', 'dinge', 1, 1, 3, 'flower', { walk: () => false });
def('boom', 'dinge', 2, 2, 10, 'tree');
// magic bricks: what they do in play mode is in game.js (Magic). tip = shown when the player picks one
const magic = (id, w, d, h, tip, more) => def(id, 'tower', w, d, h, id === 'spring' ? 'tramp' : id, { tip, ...more });
magic('spring', 2, 2, 1, 'Springmat: wip jou hoog op');
magic('waaier', 2, 2, 2, 'Waaier: blaas jou op tot bo-op ’n toring');
magic('poort', 2, 2, 1, 'Towerpoort: bou twee in dieselfde kleur en spring van een na die ander');
magic('katapult', 2, 2, 1, 'Katapult: skiet jou in die rigting van die pyl');
magic('turbo', 2, 2, 1, 'Turbo: hardloop blitsvinnig');
magic('ys', 4, 4, 1, 'Ys: pasop, dis glad!');
magic('verdwyn', 2, 2, 1, 'Verdwynsteen: hardloop oor voor dit wegval');
magic('musiek', 2, 2, 1, 'Musieksteen: elke kleur speel ’n ander noot');
magic('disco', 2, 2, 1, 'Discosteen: flikker in al die kleure', { mat: 'glow' });
magic('vuurwerk', 1, 1, 6, 'Vuurwerk: stap naby en kyk op!');
magic('skatkis', 2, 2, 4, 'Skatkis: ’n ekstra ster vir wie dit vind');
magic('oe', 2, 1, 3, 'Oë: maak enigiets lewendig');
magic('mond', 2, 1, 3, 'Mond: gee jou monster tande');
def('dassie', 'maats', 2, 2, 6, 'dassie');
def('pikkewyn', 'maats', 2, 2, 6, 'pikkewyn');
def('skaap', 'maats', 2, 2, 5, 'skaap');
def('robot', 'maats', 2, 2, 6, 'robot');

const COLORS = [
  { n: 'Rooi', h: '#e2312a' }, { n: 'Oranje', h: '#f57f1f' }, { n: 'Geel', h: '#ffcb14' }, { n: 'Lemmetjie', h: '#9fce2b' },
  { n: 'Groen', h: '#2b9a45' }, { n: 'Turkoois', h: '#16b3ae' }, { n: 'Ligblou', h: '#66c1ee' }, { n: 'Blou', h: '#1b60ca' },
  { n: 'Pers', h: '#7a3ea9' }, { n: 'Pienk', h: '#f478b4' }, { n: 'Wit', h: '#f5f5f1' }, { n: 'Grys', h: '#a3a9b0' },
  { n: 'Donkergrys', h: '#4b5059' }, { n: 'Swart', h: '#202126' }, { n: 'Bruin', h: '#7b4627' }, { n: 'Sand', h: '#dfc08a' },
  { n: 'Glasblou', h: '#58b8f0', k: 'glass' }, { n: 'Glasrooi', h: '#ff4a4a', k: 'glass' }, { n: 'Glasgeel', h: '#ffd83d', k: 'glass' }, { n: 'Glasgroen', h: '#4fdc7c', k: 'glass' },
  { n: 'Gloei-groen', h: '#7dff3a', k: 'glow' }, { n: 'Gloei-pienk', h: '#ff4fc3', k: 'glow' }];

const cellCache = {};
// filled cells of a turned piece: [dx, dy, dz, solidForWalking]
function cellsOf(t, r) {
  const k = t + r; if (cellCache[k]) return cellCache[k];
  const { w, d, h, fill, walk } = TYPES[t], out = [];
  for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
    if (fill && !fill(x, y, z)) continue;
    const [nx, nz] = r === 0 ? [x, z] : r === 1 ? [z, w - 1 - x] : r === 2 ? [w - 1 - x, d - 1 - z] : [d - 1 - z, x];
    out.push([nx, y, nz, walk ? walk(x, y, z) : true]);
  }
  return cellCache[k] = out;
}
const sizeOf = (t, r) => r % 2 ? [TYPES[t].d, TYPES[t].w] : [TYPES[t].w, TYPES[t].d];

class World {
  constructor() { this.clear(); }
  clear() { this.pieces = new Set(); this.map = new Map(); }
  key(x, y, z) { return (y * N + z) * N + x; }
  at(x, y, z) { return x < 0 || z < 0 || y < 0 || x >= N || z >= N ? undefined : this.map.get(this.key(x, y, z))?.p; }
  walkSolid(x, y, z) { if (y < 0) return true; if (x < 0 || z < 0 || x >= N || z >= N) return false; const e = this.map.get(this.key(x, y, z)); return !!e && e.s; }
  fits(t, x, y, z, r) {
    const [w, d] = sizeOf(t, r);
    if (x < 0 || z < 0 || y < 0 || x + w > N || z + d > N || y + TYPES[t].h > MAXY) return false;
    return cellsOf(t, r).every(c => !this.map.has(this.key(x + c[0], y + c[1], z + c[2])));
  }
  rests(t, x, y, z, r) { return y === 0 || cellsOf(t, r).some(c => c[1] === 0 && this.map.has(this.key(x + c[0], y - 1, z + c[2]))); }
  add(p) { for (const c of cellsOf(p.t, p.r)) this.map.set(this.key(p.x + c[0], p.y + c[1], p.z + c[2]), { p, s: c[3] }); this.pieces.add(p); return p; }
  remove(p) { for (const c of cellsOf(p.t, p.r)) this.map.delete(this.key(p.x + c[0], p.y + c[1], p.z + c[2])); this.pieces.delete(p); }
  // Walk a ray through the grid. o, d in world units. Returns the first piece or the base plate.
  ray(o, d, max = 400) {
    const O = [o.x, o.y / PLATE, o.z], D = [d.x, d.y / PLATE, d.z], S = [N, MAXY, N];
    let t0 = 0, t1 = max, face = -1;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(D[i]) < 1e-9) { if (O[i] < 0 || O[i] >= S[i]) return null; continue; }
      let a = -O[i] / D[i], b = (S[i] - O[i]) / D[i]; if (a > b) [a, b] = [b, a];
      if (a > t0) { t0 = a; face = i; } t1 = Math.min(t1, b);
    }
    if (t0 >= t1) return null;
    const c = O.map((v, i) => Math.min(S[i] - 1, Math.max(0, Math.floor(v + D[i] * (t0 + 1e-6))))), st = D.map(v => v > 0 ? 1 : -1);
    const next = D.map((v, i) => Math.abs(v) < 1e-9 ? Infinity : ((c[i] + (v > 0 ? 1 : 0)) - O[i]) / v), dt = D.map(v => Math.abs(v) < 1e-9 ? Infinity : Math.abs(1 / v));
    let t = t0;
    for (let guard = 0; guard < 400; guard++) {
      const p = this.at(c[0], c[1], c[2]);
      if (p) { const n = [0, 0, 0]; if (face >= 0) n[face] = -st[face]; return { p, x: c[0], y: c[1], z: c[2], n, px: O[0] + D[0] * t, pz: O[2] + D[2] * t, dist: t }; }
      const i = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : (next[1] < next[2] ? 1 : 2);
      t = next[i]; next[i] += dt[i]; c[i] += st[i]; face = i;
      if (t > max) return null;
      if (c[1] < 0) return { p: null, x: c[0], y: -1, z: c[2], n: [0, 1, 0], px: O[0] + D[0] * t, pz: O[2] + D[2] * t, dist: t };
      if (c[i] < 0 || c[i] >= S[i]) return null;
    }
    return null;
  }
  // Where does a piece land when the player points at `hit`?
  spot(hit, t, r) {
    if (!hit) return null;
    const [w, d] = sizeOf(t, r), h = TYPES[t].h, lim = (v, a, b) => Math.max(a, Math.min(b, v));
    let x = Math.round(hit.px - w / 2), z = Math.round(hit.pz - d / 2), y;
    x = lim(x, hit.x - w + 1, hit.x); z = lim(z, hit.z - d + 1, hit.z);
    if (hit.n[0]) x = hit.n[0] > 0 ? hit.x + 1 : hit.x - w;
    if (hit.n[2]) z = hit.n[2] > 0 ? hit.z + 1 : hit.z - d;
    if (x < 0 || z < 0 || x + w > N || z + d > N) { if (hit.n[0] || hit.n[2]) return null; x = lim(x, 0, N - w); z = lim(z, 0, N - d); }
    if (hit.n[1] < 0) { y = hit.y - h; return y >= 0 && this.fits(t, x, y, z, r) ? { t, x, y, z, r } : null; }
    if (hit.n[1] > 0 || !(hit.n[0] || hit.n[2])) y = hit.y + 1;
    else { y = hit.y; if (this.fits(t, x, y, z, r)) while (y > 0 && !this.rests(t, x, y, z, r) && this.fits(t, x, y - 1, z, r)) y--; }
    while (!this.fits(t, x, y, z, r)) if (++y + h > MAXY) return null;
    return { t, x, y, z, r };
  }
  // Turn a piece (already lifted out) on its own spot: a quarter turn, or a half turn if there is no room. null = stuck.
  turned(p, dir = 1) {
    const [w, d] = sizeOf(p.t, p.r);
    for (const k of dir > 0 ? [1, 3, 2] : [3, 1, 2]) {
      const r = (p.r + k) % 4, [a, b] = sizeOf(p.t, r), i = w - a, j = d - b;
      for (const [x, z] of [[Math.trunc(i / 2), Math.trunc(j / 2)], [0, 0], [i, 0], [0, j], [i, j]]) if (this.fits(p.t, p.x + x, p.y, p.z + z, r)) return { t: p.t, x: p.x + x, y: p.y, z: p.z + z, r };
    }
    return null;
  }
  height() { let m = 0; for (const p of this.pieces) m = Math.max(m, p.y + TYPES[p.t].h); return m; }
  // the next gate of the same colour
  partner(p) { const l = [...this.pieces].filter(o => o.t === 'poort' && o.c === p.c), i = l.indexOf(p); return l.length > 1 ? l[(i + 1) % l.length] : null; }
  // Every place the character can walk or jump to from (sx, sz) on the ground: used to put stars where they can be reached.
  reachable(sx, sz, jump = 5) {
    const free = (x, y, z) => { for (let i = 0; i < 4; i++) if (this.walkSolid(x, y + i, z)) return false; return true; };
    const tops = {}, stands = (x, z) => tops[x + ',' + z] ??= (() => { const o = []; for (let y = 0; y < MAXY - 5; y++) if (this.walkSolid(x, y - 1, z) && free(x, y, z)) o.push(y); return o; })();
    const seen = new Set([sx + ',0,' + sz]), q = [[sx, 0, sz]];
    for (let i = 0; i < q.length && i < 9000; i++) {
      const [x, y, z] = q[i], on = this.at(x, y - 1, z), j = on?.t === 'spring' ? 15 : on?.t === 'waaier' ? 18 : jump;
      if (on?.t === 'poort') { const o = this.partner(on), k = o && [o.x, o.y + 1, o.z]; if (o && !seen.has(k + '')) { seen.add(k + ''); q.push(k); } }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = x + dx, b = z + dz; if (a < 0 || b < 0 || a >= N || b >= N) continue;
        for (const ny of stands(a, b)) {
          if (ny > y + j || seen.has(a + ',' + ny + ',' + b)) continue;
          let ok = true; for (let k = Math.min(y, ny); k < Math.max(y, ny) + 4 && ok; k++) if (this.walkSolid(ny > y ? x : a, k, ny > y ? z : b)) ok = false;
          if (ok) { seen.add(a + ',' + ny + ',' + b); q.push([a, ny, b]); }
        }
      }
    }
    return q;
  }
}
if (typeof module !== 'undefined') module.exports = { PLATE, N, MAXY, TYPES, COLORS, World, cellsOf, sizeOf };
