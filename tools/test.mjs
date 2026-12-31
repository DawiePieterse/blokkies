// node tools/test.mjs : checks the stacking rules and that every building plan can really be built.
import { createRequire } from 'module';
const q = createRequire(import.meta.url), W = q('../js/world.js'), P = q('../js/plans.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('BROKEN', m); } };
for (const pl of P.PLANS) {
  const w = new W.World(); let loose = 0;
  pl.parts.forEach(([t, x, y, z, r, c], i) => {
    if (!W.TYPES[t]) return ok(0, pl.id + ' unknown piece ' + t);
    ok(w.fits(t, x + 5, y, z + 5, r), `${pl.id} step ${i} ${t}@${x},${y},${z} overlaps`);
    if (!w.rests(t, x + 5, y, z + 5, r)) { loose++; console.log('  floats:', pl.id, i, t, x, y, z); }
    w.add({ t, x: x + 5, y, z: z + 5, r, c });
  });
  console.log(pl.id.padEnd(12), pl.parts.length, 'pieces', loose ? loose + ' floating' : '');
}
{ // snapping
  const w = new W.World(), down = { x: 0, y: -1, z: 0 }, hit = (x, z) => w.ray({ x, y: 40, z }, down);
  let s = w.spot(hit(10, 10), 'b42', 0); ok(s.x === 8 && s.y === 0 && s.z === 9, 'ground ' + JSON.stringify(s)); w.add({ ...s, c: 0 });
  s = w.spot(hit(8.2, 9.2), 'b22', 0); ok(s.y === 3, 'on top ' + JSON.stringify(s)); w.add({ ...s, c: 0 });
  s = w.spot(w.ray({ x: 30, y: .6, z: 10 }, { x: -1, y: 0, z: 0 }), 'b22', 0); ok(s.x === 12 && s.y === 0, 'beside ' + JSON.stringify(s));
  s = w.spot(hit(39.9, 39.9), 'p66', 0); ok(s.x === 34 && s.z === 34, 'edge ' + JSON.stringify(s));
  ok(w.ray({ x: 50, y: 10, z: 50 }, { x: 1, y: 0, z: 0 }) === null, 'miss');
  for (const t in W.TYPES) for (let r = 0; r < 4; r++) { const [a, b] = W.sizeOf(t, r); ok(W.cellsOf(t, r).every(c => c[0] >= 0 && c[2] >= 0 && c[0] < a && c[2] < b), 'turn ' + t + r); }
  w.clear(); w.add({ t: 'b22', x: 20, y: 0, z: 20, r: 0 }); w.add({ t: 'b22', x: 22, y: 0, z: 20, r: 0 }); w.add({ t: 'b22', x: 22, y: 3, z: 20, r: 0 });
  const re = w.reachable(5, 5); ok(re.some(c => c[1] === 3) && re.some(c => c[1] === 6), 'stairs reachable');
  w.clear(); for (let i = 0; i < 4; i++) w.add({ t: 'b22', x: 20, y: i * 3, z: 20, r: 0 }); ok(!w.reachable(5, 5).some(c => c[1] === 12), 'tower not reachable');
}
{ // turning a placed piece: four taps bring it back, and a boxed-in piece stays put
  const w = new W.World(); for (const t of ['b42', 'b41', 's12', 'b61']) { let p = { t, x: 10, y: 0, z: 10, r: 0 }; for (let i = 0; i < 4; i++) { p = w.turned(p); ok(p && p.r === (i + 1) % 4, 'turn ' + t); } ok(p.x === 10 && p.z === 10, t + ' drifts'); }
  for (const z of [9, 11]) w.add({ t: 'b61', x: 9, y: 0, z, r: 0 }); const h = w.turned({ t: 'b41', x: 10, y: 0, z: 10, r: 0 }); ok(h && h.r === 2 && h.x === 10, 'boxed in');
}
console.log(bad ? bad + ' BROKEN' : 'all good'); process.exit(bad ? 1 : 0);
