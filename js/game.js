// Blokkies: the game itself. Building, plans, play mode, kaboom, film, saving, stickers.
{
const $ = id => document.getElementById(id), S = Scene, V = THREE, cam = S.cam;
const pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => 1 - (1 - t) ** 3;
const ICON = {
  home: '<path d="M3 11 12 3l9 8M5 10v10h5v-6h4v6h5V10"/>', undo: '<path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3"/>', redo: '<path d="m16 5 5 5-5 5M21 10H10a6 6 0 0 0 0 12h3"/>',
  bou: '<path d="M3 10h18v10H3zM6 10V6h4v4M14 10V6h4v4"/>', skuif: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>', verf: '<path d="M4 4h13v6H4zM17 7h4v6h-9v3M10 16h4v5h-4z"/>', vee: '<path d="m4 15 9-10 7 6-8 9H8zM9 10l7 6"/>', kyk: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  speel: '<path d="M6 4v16l14-8z" fill="currentColor"/>', idee: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 1 4 10.500c-1 1-1 2-1 2H9s0-1-1-2A6 6 0 0 1 12 3z"/>', spie: '<path d="M12 3v18M9 7 3 18h6zM15 7l6 11h-6z"/>', nag: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>', wer: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/>', film: '<path d="M3 6h12v12H3zM15 11l6-4v10l-6-4z"/>', foto: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>', boem: '<path d="m12 2 2 5 5-3-2 5 5 2-5 3 3 5-5-2-2 5-3-5-5 3 2-5-5-2 5-3-3-5 5 3z"/>',
  turn: '<path d="M20 8a9 9 0 1 0 1 6M21 3v6h-6"/>', x: '<path d="M5 5l14 14M19 5 5 19"/>', pen: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>', star: '<path d="m12 3 2.800 5.800 6.200.800-4.500 4.400 1 6.200L12 17.200 6.500 20.200l1-6.200L3 9.600l6.200-.800z"/>', son: '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>', soff: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>', plus: '<path d="M12 4v16M4 12h16"/>', plan: '<path d="M4 3h12l4 4v14H4zM8 9h8M8 13h8M8 17h5"/>', pal: '<path d="M12 3a9 9 0 1 0 0 18c2 0 1-3 3-4s6 0 6-5-4-9-9-9z"/><circle cx="8" cy="10" r="1"/><circle cx="13" cy="7.500" r="1"/>', tower: '<path d="M8 21V7h8v14M6 7h12M9 7V3h6v4M8 12h8M8 16h8"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`, esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);

// ---------- storage ----------
const KEY = 'blokkies.v1'; let store = { saves: [], stickers: {}, plans: {}, sound: true };
try { Object.assign(store, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
let storeOk = true;
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); storeOk = true; } catch { if (storeOk) toast('Die iPad se stoorplek is vol. Vee ’n ou bouwerk uit.'); storeOk = false; } };
Sound.on = store.sound;

// ---------- state ----------
const world = new World(); let mode = 'home', tool = 'bou', cur = { t: 'b42', c: 0, r: 0 }, tab = 'stene', mirror = false, doc = null, look = { theme: 'veld', night: false };
let past = [], future = [], anims = [], hot = 0; // hot: seconds that we must keep drawing
const draw = (s = .3) => { hot = Math.max(hot, s); };
const anim = (dur, f, end) => { anims.push({ t: 0, dur, f, end }); draw(dur + .1); };

// ---------- camera: circles around a point ----------
const eye = { x: 20, y: 2, z: 20, th: .55, ph: .95, d: 40 }, want = { ...eye };
const setView = (o, now) => { Object.assign(want, o); if (now) Object.assign(eye, want); draw(1); };
function moveCam(dt) {
  want.ph = clamp(want.ph, .12, 1.5); want.d = clamp(want.d, 6, 95); want.x = clamp(want.x, 0, N); want.z = clamp(want.z, 0, N); want.y = clamp(want.y, 0, 44);
  const k = 1 - Math.exp(-dt * 13); let m = 0; for (const a in eye) { const d = want[a] - eye[a]; eye[a] += d * k; m += Math.abs(d); }
  const s = Math.sin(eye.ph); cam.position.set(eye.x + Math.sin(eye.th) * s * eye.d, Math.max(.4, eye.y + Math.cos(eye.ph) * eye.d), eye.z + Math.cos(eye.th) * s * eye.d); cam.lookAt(eye.x, eye.y, eye.z); cam.updateMatrixWorld(); return m > .002;
}
const rc = new V.Raycaster(), v2 = new V.Vector2();
const rayAt = (x, y) => { rc.setFromCamera(v2.set(x / S.W * 2 - 1, 1 - y / S.H * 2), cam); return world.ray(rc.ray.origin, rc.ray.direction); };

// ---------- pieces in and out, with undo ----------
const put = p => { world.add(p); S.addPiece(p); }, take = p => { world.remove(p); S.dropPiece(p); };
function apply(op) { op.del.forEach(take); op.add.forEach(put); changed(); }
function act(add, del = []) { const op = { add, del }; past.push(op); if (past.length > 200) past.shift(); future = []; apply(op); }
function undo() { Arrows.hide(); const o = past.pop(); if (!o) return Sound.no(); future.push(o); apply({ add: o.del, del: o.add }); Sound.pop(); }
function redo() { Arrows.hide(); const o = future.pop(); if (!o) return Sound.no(); past.push(o); apply(o); Sound.click(); }
let saveT; function changed() { $('undo').disabled = !past.length; $('redo').disabled = !future.length; draw(); lamps(); if (mode === 'build') { clearTimeout(saveT); saveT = setTimeout(save, 900); checkStickers(); } }
const lamps = () => S.lightLamps(world, want.x, want.z);
function wipe() { for (const p of [...world.pieces]) S.dropPiece(p); world.clear(); anims = []; past = []; future = []; S.shade(); }
const pack = () => [...world.pieces].map(p => [p.t, p.x, p.y, p.z, p.r, p.c]);
const unpack = (a, dx = 0, dz = 0) => a.filter(e => TYPES[e[0]] && COLORS[e[5]]).map(([t, x, y, z, r, c]) => ({ t, x: x + dx, y, z: z + dz, r, c }));
const thud = (p, up = 1.1) => anim(.24, t => t < .45 ? S.pose(p, up * (1 - t / .45) ** 2) : S.pose(p, 0, 1 + Math.sin((t - .45) / .55 * Math.PI) * .07, 1 - Math.sin((t - .45) / .55 * Math.PI) * .13), () => { S.pose(p); S.shade(); });

// ---------- saving ----------
const NAMES = ['Dassiehuis', 'Wonderstad', 'Reënboogplek', 'Supertoring', 'Geheime basis', 'Kleurkasteel', 'Droomplaas', 'Avontuurland'];
function save() {
  clearTimeout(saveT); if (mode !== 'build' || !doc) return; if (!world.pieces.size && !store.saves.includes(doc)) return;
  if (!store.saves.includes(doc)) store.saves.push(doc);
  g.visible(false); doc.parts = pack(); doc.theme = look.theme; doc.night = look.night; doc.ts = Date.now(); doc.img = portrait(doc); g.visible(true); write();
}
// gallery picture: a close-up of the build on its own world's colours (very big builds: simply what is on screen)
function portrait(d) {
  if (!d.parts.length || d.parts.length > 250) return S.snap(320, 240, .7);
  const a = document.createElement('canvas'), b = document.createElement('canvas'), T = THEMES[d.theme]; a.width = b.width = 320; a.height = b.height = 240; S.thumb(d.parts, a);
  const x = b.getContext('2d'), k = x.createLinearGradient(0, 0, 0, 240); k.addColorStop(0, d.night ? '#0c1440' : T.top); k.addColorStop(.62, d.night ? '#3b3a78' : T.low); k.addColorStop(.63, T.ground); k.addColorStop(1, T.plate); x.fillStyle = k; x.fillRect(0, 0, 320, 240); x.drawImage(a, 0, 0); return b.toDataURL('image/jpeg', .8);
}
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => document.hidden && save());
const newest = () => store.saves.reduce((a, b) => !a || b.ts > a.ts ? b : a, null);

// ---------- ghost: shows where the brick will land ----------
const g = { m: null, k: '', s: null, m2: null, visible(v) { if (this.m) this.m.visible = v && !!this.s; if (this.m2) this.m2.visible = v && !!this.s && !!this.s2; } };
function ghost(s, c = cur.c) {
  const k = s ? s.t + c : g.k; if (k !== g.k) { for (const m of [g.m, g.m2]) m && S.scene.remove(m); g.m = S.loose(s.t, c, true); g.m2 = S.loose(s.t, c, true); g.k = k; }
  g.s = s; g.s2 = s && mirror && mode === 'build' ? twin(s) : null; if (s) S.poseLoose(g.m, s); if (g.s2) S.poseLoose(g.m2, g.s2); g.visible(true); draw();
}
// ---------- turn arrows at the two ends of the block that was placed last ----------
const Arrows = {
  p: null, left: 0, same: ['box', 'round', 'cone', 'dome', 'lamp', 'flower', 'tree', 'tramp'],
  show(p) { const T = TYPES[p.t]; if (T.w === T.d && this.same.includes(T.shape)) return this.hide(); this.p = p; this.left = 6; $('tnL').hidden = $('tnR').hidden = false; draw(); }, // round and square blocks look the same turned
  hide() { this.p = null; $('tnL').hidden = $('tnR').hidden = true; },
  turn(dir) {
    const p = this.p; if (!p || !world.pieces.has(p)) return this.hide();
    const m = mirror && twin(p), q = m && [...world.pieces].find(o => o !== p && o.t === m.t && o.x === m.x && o.y === m.y && o.z === m.z);
    world.remove(p); if (q) world.remove(q); const s = world.turned(p, dir), n = s && { ...s, c: p.c }, add = n ? [n] : []; if (n && q) { world.add(n); const t = twin(n); if (t && world.fits(t.t, t.x, t.y, t.z, t.r)) add.push({ ...t, c: q.c }); world.remove(n); }
    world.add(p); if (q) world.add(q); if (!n) { Sound.no(); return toast('Hier is nie plek om te draai nie'); }
    act(add, q && add.length > 1 ? [p, q] : [p]); add.forEach(a => thud(a, .5)); Sound.tap(); this.show(n);
  },
  tick(dt) {
    const p = this.p; if (!p) return; if ((this.left -= dt) <= 0 || !world.pieces.has(p)) return this.hide(); draw(.2);
    const [w, d] = sizeOf(p.t, p.r), c = S.center(p).clone(), h = TYPES[p.t].h * PLATE, e = [-1, 1].map(k => { const v = c.clone(); if (w >= d) v.x += k * (w / 2 + 1.3); else v.z += k * (d / 2 + 1.3); v.y += h * .6; v.project(cam); return [(v.x + 1) / 2 * S.W, (1 - v.y) / 2 * S.H]; }).sort((a, b) => a[0] - b[0]);
    const gap = 130 - (e[1][0] - e[0][0]); if (gap > 0) { e[0][0] -= gap / 2; e[1][0] += gap / 2; }
    const low = S.H - $('tray').offsetHeight - 34; [$('tnL'), $('tnR')].forEach((b, i) => { b.style.transform = `translate(${clamp(e[i][0], 32, S.W - 32) - 26}px,${clamp(e[i][1], 32, low) - 26}px)`; });
  }
};
const twin = s => { const w = sizeOf(s.t, s.r)[0], x = N - s.x - w; return x === s.x ? null : { ...s, x, r: s.r % 2 ? 4 - s.r : s.r }; };
function place(s, c = cur.c) {
  if (!s || !world.fits(s.t, s.x, s.y, s.z, s.r)) return Sound.no();
  if (world.pieces.size > 2500) return toast('Sjoe! Die bord is vol.');
  const add = [{ ...s, c }], m = mirror && twin(s); act(add); if (m && world.fits(m.t, m.x, m.y, m.z, m.r)) { const p = { ...m, c }; add.push(p); put(p); }
  add.forEach(p => thud(p)); Sound.click(s.y); if (s.t === 'musiek') Sound.note(c); Arrows.show(add[0]);
}

// ---------- fingers ----------
const pts = new Map(); let gest = null;
const cv = S.canvas, isMouse = e => e.pointerType === 'mouse';
cv.addEventListener('pointerdown', e => {
  try { cv.setPointerCapture(e.pointerId); } catch { } pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); draw();
  if (mode === 'play') return Play.down(e);
  if (mode === 'home' || mode === 'boom' || mode === 'film') return;
  if (pts.size === 2) { if (gest?.held) cancelHold(); if (gest?.op) gest.op = null; ghostOff(); const [a, b] = [...pts.values()]; gest = { k: 'two', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, l: Math.hypot(a.x - b.x, a.y - b.y) }; return; }
  if (pts.size > 2) return;
  const hit = rayAt(e.clientX, e.clientY), b = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, touch: !isMouse(e) };
  if (mode === 'plan') { gest = { k: 'orbit', tap: true, ...b }; return; }
  if (tool === 'kyk' || !hit || e.button === 2 || e.button === 1) { gest = { k: 'orbit', ...b }; return; }
  if (tool === 'bou') { gest = { k: 'bou', grab: hit.p, ...b }; aim(e); }
  if (tool === 'skuif') { if (!hit.p) { gest = { k: 'orbit', ...b }; return; } const p = hit.p; take(p); draw(); Sound.pop(); gest = { k: 'skuif', held: p, ...b }; grip(p); ghost({ t: p.t, x: p.x, y: p.y, z: p.z, r: p.r }, p.c); }
  if (tool === 'verf') { gest = { k: 'verf', ...b }; paint(hit); }
  if (tool === 'vee') { gest = { k: 'vee', ...b }; if (hit.p) erase(hit.p); }
});
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId);
  if (!p) { if (isMouse(e) && mode === 'build' && tool === 'bou') { gest = null; aim(e); } return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (mode === 'play') return Play.move(e, dx, dy);
  if (!gest) return; draw();
  if (gest.k === 'two' && pts.size >= 2) {
    const [a, b] = [...pts.values()], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, l = Math.hypot(a.x - b.x, a.y - b.y), f = gest.l / Math.max(l, 1);
    if (tool === 'kyk' && mode === 'build') pan(x - gest.x, y - gest.y); else orbit(x - gest.x, y - gest.y); zoom(f, x, y); Object.assign(gest, { x, y, l });
  } else if (gest.k === 'orbit') orbit(dx, dy);
  else if (gest.k === 'bou' || gest.k === 'skuif') {
    const far = Math.hypot(e.clientX - gest.sx, e.clientY - gest.sy);
    if (gest.k === 'bou' && gest.grab && far >= 16) { gest.k = 'skuif'; gest.held = gest.grab; Arrows.hide(); grip(gest.held); take(gest.held); Sound.pop(); } // building, but the finger drags a placed block: pick it up
    if (far >= 12) gest.moved = true; if (gest.k === 'bou' || gest.moved) aim(e);
  }
  else if (gest.k === 'verf') paint(rayAt(e.clientX, e.clientY));
  else if (gest.k === 'vee' && Math.hypot(e.clientX - gest.sx, e.clientY - gest.sy) > 44) { gest.sx = e.clientX; gest.sy = e.clientY; const h = rayAt(e.clientX, e.clientY); if (h?.p) erase(h.p); }
});
function up(e) {
  if (!pts.delete(e.pointerId)) return; if (mode === 'play') return Play.up(e); if (!gest) return;
  if (gest.k === 'two') { if (!pts.size) gest = null; return; }
  if (e.type === 'pointercancel') { if (gest.held) cancelHold(); }
  else if (gest.k === 'bou') { aim(e); if (g.s) place(g.s); }
  else if (gest.k === 'skuif') { const p = gest.held, tap = !gest.moved && Math.hypot(e.clientX - gest.sx, e.clientY - gest.sy) < 12; if (!tap) aim(e); const s = tap ? world.turned(p) : g.s; if (tap && !s) toast('Hier is nie plek om te draai nie'); if (s) { put(p); act([{ ...s, c: p.c }], [p]); const n = past.at(-1).add[0]; thud(n); Sound.click(s.y); Arrows.show(n); } else { put(p); Sound.no(); changed(); } }
  else if (gest.k === 'verf' && gest.op) gest.op = null;
  else if (gest.tap && Math.hypot(e.clientX - gest.sx, e.clientY - gest.sy) < 12) Plan.tapped();
  gest = null; if (!isMouse(e) || tool !== 'bou') ghostOff();
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'build' || mode === 'plan') zoom(Math.exp(clamp(e.deltaY, -80, 80) * .003), e.clientX, e.clientY); }, { passive: false });
for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
const ghostOff = () => { if (mode !== 'plan') ghost(null); }, cancelHold = () => { put(gest.held); gest.held = null; changed(); };
// a dragging finger hides the brick, so the brick floats a little above it; a quick tap lands exactly where you tapped
// remember where on the block the finger took hold, so that it doesn't jump
function grip(p) { const v = S.center(p).clone().project(cam); gest.ox = (v.x + 1) / 2 * S.W - gest.sx; gest.oy = (1 - v.y) / 2 * S.H - gest.sy; }
function aim(e) {
  let y = e.clientY + (gest?.oy || 0); if (gest?.touch) y -= Math.min(64, Math.max(0, Math.hypot(e.clientX - gest.sx, e.clientY - gest.sy) - 10));
  const h = rayAt(e.clientX + (gest?.ox || 0), y), held = gest?.held; ghost(world.spot(h, held ? held.t : cur.t, held ? held.r : cur.r), held ? held.c : cur.c);
}
function orbit(dx, dy) { want.th -= dx * .0065; want.ph -= dy * .005; draw(); }
function pan(dx, dy) { const k = eye.d * .0011, s = Math.sin(eye.th), c = Math.cos(eye.th); want.x += (-dx * c - dy * s) * k; want.z += (dx * s - dy * c) * k; draw(); }
function zoom(f, x, y) { const h = rayAt(x, y), d = clamp(want.d * f, 6, 95), k = 1 - d / want.d; if (h && k > 0) { want.x += (h.px - want.x) * k; want.z += (h.pz - want.z) * k; want.y += (Math.max(0, h.y) * PLATE - want.y) * k; } want.d = d; draw(); }
function paint(h) { const p = h?.p; if (!p || p.c === cur.c) return; const n = { ...p, c: cur.c, _b: null }; if (gest.op) { gest.op.del.push(p); gest.op.add.push(n); take(p); put(n); changed(); } else { act([n], [p]); gest.op = past.at(-1); } p.t === 'musiek' ? Sound.note(cur.c) : Sound.paint(); anim(.2, t => S.pose(n, 0, 1 + Math.sin(t * Math.PI) * .06, 1 + Math.sin(t * Math.PI) * .06), () => S.pose(n)); }
function erase(p) {
  act([], [p]); Sound.pop(); const m = S.loose(p.t, p.c), a = Math.random() * 6.28; S.poseLoose(m, p); const y = m.position.y, x = m.position.x, z = m.position.z;
  anim(.55, t => { m.position.set(x + Math.cos(a) * t * 3, y + t * 7 - t * t * 5, z + Math.sin(a) * t * 3); m.rotation.x += .16; m.rotation.z += .1; m.scale.setScalar(1 - t * t); }, () => S.scene.remove(m));
}
addEventListener('keydown', e => { if (e.target.id === 'nm') return; Play.keys[e.key.toLowerCase()] = 1; if (mode !== 'build') return; if (e.key === 'r') rotate(); if ((e.ctrlKey || e.metaKey) && e.key === 'z') e.shiftKey ? redo() : undo(); });
addEventListener('keyup', e => { delete Play.keys[e.key.toLowerCase()]; });

// ---------- build screen ----------
const TABS = { stene: 'Stene', plate: 'Plate', vorms: 'Vorms', dinge: 'Dinge', maats: 'Maats', tower: 'Towerstene' }, START = { stene: 'b42', plate: 'p44', vorms: 's22', dinge: 'boom', maats: 'dassie', tower: 'waaier' };
const TOOLS = [['bou', 'Bou', 'Tik om te bou, sleep ’n blokkie om dit te skuif'], ['skuif', 'Skuif', 'Sleep ’n blokkie om dit te skuif, tik daarop om dit te draai'], ['verf', 'Verf', 'Kies ’n kleur en vee oor die blokkies'], ['vee', 'Haal af', 'Tik op ’n blokkie om dit af te haal'], ['kyk', 'Kyk', 'Een vinger draai, twee vingers skuif die bord']];
$('tools').innerHTML = TOOLS.map(([k, n]) => `<button class="k" data-t="${k}" aria-label="${n}"><span>${ic(k)}</span><small>${n}</small></button>`).join('');
const SIDE = [['boem', 'Kaboem', kaboom], ['nag', 'Nag', () => { look.night = !look.night; applyLook(); mark(); changed(); }], ['idee', 'Idee', idea], ['spie', 'Spieël', () => { mirror = !mirror; mark(); toast(mirror ? 'Spieël aan: wat jy links bou, kom ook regs' : 'Spieël af'); }], ['wer', 'Wêreld', worlds], ['film', 'Film', film], ['foto', 'Foto', photo]];
$('side').innerHTML = SIDE.map(([k, n]) => `<button class="k" data-s="${k}"><span>${ic(k)}</span><small>${n}</small></button>`).join('');
$('tabs').innerHTML = Object.entries(TABS).map(([k, n]) => `<button data-k="${k}">${n}</button>`).join('');
$('cols').innerHTML = COLORS.map((c, i) => `<button data-c="${i}" class="${c.k || ''}" style="--c:${c.h};background-color:${c.h}" aria-label="${c.n}"></button>`).join('');
for (const [id, i] of [['bHome', 'home'], ['undo', 'undo'], ['redo', 'redo'], ['turn', 'turn'], ['sX', 'x'], ['pHome', 'home']]) $(id).innerHTML = ic(i);
$('play').innerHTML = ic('speel') + 'Speel'; $('turn').innerHTML = `<span>${ic('turn')}</span><small>Draai</small>`;
function mark() {
  document.querySelectorAll('#tools .k').forEach(b => b.classList.toggle('on', b.dataset.t === tool)); document.querySelectorAll('#cols button').forEach(b => b.classList.toggle('on', +b.dataset.c === cur.c));
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.k === tab)); document.querySelectorAll('#pcs button').forEach(b => b.classList.toggle('on', b.dataset.p === cur.t));
  document.querySelector('[data-s=nag]').classList.toggle('on', look.night); document.querySelector('[data-s=spie]').classList.toggle('on', mirror);
}
function shelf(redraw) {
  const list = Object.values(TYPES).filter(t => t.cat === tab);
  if (redraw) { $('pcs').innerHTML = list.map(t => `<button data-p="${t.id}" aria-label="${t.id}"><canvas width="168" height="168"></canvas></button>`).join(''); $('pcs').scrollLeft = 0; }
  document.querySelectorAll('#pcs canvas').forEach((c, i) => S.thumb([[list[i].id, 0, 0, 0, cur.r, cur.c]], c)); mark();
}
const on = (id, attr, f) => $(id).addEventListener('click', e => { const b = e.target.closest(`[data-${attr}]`); if (b) f(b.dataset[attr]); });
on('tools', 't', k => { tool = k; Arrows.hide(); Sound.tap(); ghostOff(); mark(); if (!seen[k]) { seen[k] = 1; toast(TOOLS.find(t => t[0] === k)[2]); } });
on('side', 's', k => { Sound.tap(); ghostOff(); SIDE.find(s => s[0] === k)[2](); });
on('cols', 'c', c => { cur.c = +c; if (tool === 'vee' || tool === 'kyk' || tool === 'skuif') tool = 'bou'; Sound.tap(); shelf(); });
on('tabs', 'k', k => { tab = k; cur.t = START[k]; tool = 'bou'; Sound.tap(); shelf(true); if (k === 'tower') toast('Bou met towerstene en druk dan Speel!', 4); });
on('pcs', 'p', t => { cur.t = t; tool = 'bou'; Sound.tap(); mark(); if (TYPES[t].tip) toast(TYPES[t].tip, 4); });
const seen = {}; function rotate() { cur.r = (cur.r + 1) % 4; Sound.tap(); shelf(); if (g.s) ghost(null); }
$('tnL').innerHTML = $('tnR').innerHTML = ic('turn'); $('tnL').onclick = () => Arrows.turn(-1); $('tnR').onclick = () => Arrows.turn(1); $('turn').onclick = rotate; $('undo').onclick = undo; $('redo').onclick = redo; $('play').onclick = () => { ghostOff(); save(); Play.start(); };
$('bHome').onclick = () => { save(); home(); }; $('pHome').onclick = () => home();
function applyLook(now) { S.setLook(look.theme, look.night, now); lamps(); draw(1.2); }

function screen(m) {
  mode = m; Arrows.hide(); $('home').hidden = m !== 'home'; $('build').hidden = m !== 'build'; $('planUi').hidden = m !== 'plan'; $('playUi').hidden = m !== 'play'; $('mid').innerHTML = ''; pts.clear(); gest = null;
  fit(); draw(1);
}
function fit() { S.resize(mode === 'build' ? $('tray').offsetHeight : mode === 'plan' ? 150 : mode === 'home' ? 60 : 0); if (mode === 'home') homeView(); draw(); }
addEventListener('resize', fit);
function openDoc(d) {
  wipe(); doc = d; look = { theme: d.theme, night: d.night }; applyLook(true); unpack(d.parts).forEach(put); mirror = false; tool = 'bou'; screen('build'); shelf(!$('pcs').children.length); changed(); clearTimeout(saveT);
  const h = world.height() * PLATE; setView({ x: 20, y: 1.5 + h * .22, z: 20, th: .5, ph: 1.02, d: (innerWidth < innerHeight ? 62 : 44) + h * .9 }, true); eye.d += 14;
  if (!store.hint) { store.hint = 1; write(); toast('Tik om te bou. Sleep ’n blokkie om dit te skuif. Twee vingers draai die bord.', 6); }
}
const newDoc = (parts = [], theme = pick(['veld', 'strand']), name) => ({ id: Date.now().toString(36), name: name || pick(NAMES), theme, night: false, parts, ts: Date.now() });

// ---------- welcome screen ----------
function home() {
  wipe(); ghost(null); doc = null; look = { theme: 'veld', night: false }; applyLook(true); const parts = unpack(wordParts('BLOKKIES', 5, 33, [0, 1, 2, 4, 5, 7, 8, 9]));
  const model = (id, x, z) => { const o = unpack(PLANS.find(p => p.id === id).parts, x, z); return o.filter(p => world.fits(p.t, p.x, p.y, p.z, p.r)); };
  const back = [model('kasteel', 14, 8), model('vuurtoring', 1, 12), model('vuurpyl', 31, 10), model('kameelperd', 28, 23), model('huis', 5, 21)].flat().concat(unpack([['dassie', 20, 0, 25, 0, 0], ['pikkewyn', 24, 0, 26, 0, 7], ['boom', 25, 0, 21, 0, 4], ['skaap', 36, 0, 25, 3, 9], ['boom', 1, 0, 24, 0, 3], ['boom', 11, 0, 17, 0, 9], ['robot', 35, 0, 32, 3, 1]]));
  back.forEach(p => world.fits(p.t, p.x, p.y, p.z, p.r) && put(p)); parts.forEach(put); S.flush();
  parts.forEach((p, i) => { S.pose(p, 40); setTimeout(() => mode === 'home' && world.pieces.has(p) && (thud(p, 14), i % 3 || Sound.tap()), 250 + i * 22); });
  $('sound').innerHTML = ic(store.sound ? 'son' : 'soff'); const n = newest(); $('hGo').hidden = !n; if (n) $('hGo').innerHTML = ic('speel') + 'Bou verder'; $('hNew').className = 'big ' + (n ? 'sea' : 'red'); $('hNew').textContent = n ? 'Bou nuut' : 'Bou!';
  screen('home');
}
function homeView() { const a = innerWidth / innerHeight; setView({ x: 19.700, y: a < 1 ? 3 : 4.500, z: 26, th: .04, ph: 1.200, d: a < .8 ? 70 / a : Math.max(42, 66 / a) }, true); }
$('hNew').onclick = () => { Sound.click(); openDoc(newDoc()); }; $('hGo').onclick = () => { Sound.click(); openDoc(newest()); }; $('hPlan').onclick = plansSheet; $('hMine').onclick = mineSheet; $('hStick').onclick = stickSheet;
$('sound').onclick = () => { Sound.on = store.sound = !store.sound; write(); $('sound').innerHTML = ic(store.sound ? 'son' : 'soff'); Sound.click(); };

// ---------- sheets ----------
let toastT; function toast(t, s = 3) { clearTimeout(toastT); const d = document.createElement('div'); d.textContent = t; $('toast').replaceChildren(d); toastT = setTimeout(() => $('toast').replaceChildren(), s * 1000); }
function sheet(title, html) { $('sT').textContent = title; $('body').innerHTML = html; $('sheet').hidden = false; $('body').scrollTop = 0; return $('body'); }
const closeSheet = () => { $('sheet').hidden = true; $('body').innerHTML = ''; }; $('sX').onclick = () => { Sound.tap(); closeSheet(); }; $('sheet').addEventListener('click', e => e.target === $('sheet') && closeSheet());
function plansSheet() {
  Sound.tap(); const b = sheet('Bouplanne', `<div class="grid">${PLANS.map((p, i) => `<button class="card ${store.plans[p.id] ? 'done' : ''}" data-i="${i}"><canvas width="320" height="240"></canvas><b>${p.name}</b><span>${p.parts.length} blokkies · ${['maklik', 'lekker', 'moeilik'][p.stars - 1]}${store.plans[p.id] ? ' · klaar!' : ''}</span></button>`).join('')}</div>`);
  const cs = [...b.querySelectorAll('canvas')]; let i = 0; (function next() { if (i < cs.length && cs[i].isConnected) { S.thumb(PLANS[i].parts, cs[i]); i++; requestAnimationFrame(next); } })();
  b.querySelectorAll('[data-i]').forEach(e => e.onclick = () => { closeSheet(); Plan.start(PLANS[e.dataset.i]); });
}
function mineSheet() {
  Sound.tap(); const l = [...store.saves].sort((a, b) => b.ts - a.ts);
  const b = sheet('My bouwerke', l.length ? `<div class="grid">${l.map(d => `<div class="card"><button data-open="${esc(d.id)}" style="width:100%"><img src="${esc(d.img || '')}" alt=""><b>${esc(d.name)}</b><span>${d.parts.length} blokkies</span></button><div class="acts"><button data-ren="${esc(d.id)}" aria-label="Verander naam">${ic('pen')}</button><button data-del="${esc(d.id)}" aria-label="Vee uit">${ic('trash')}</button></div></div>`).join('')}</div>` : '<p>Hier is nog niks nie. Tik op Bou! en jou eerste bouwerk word vanself hier gestoor.</p>');
  const find = id => store.saves.find(d => d.id === id);
  b.onclick = e => {
    const t = e.target.closest('button'); if (!t) return; const { open, ren, del } = t.dataset; Sound.tap();
    if (open) { b.onclick = null; closeSheet(); openDoc(find(open)); }
    if (ren) { const d = find(ren); b.onclick = null; sheet('Gee dit ’n naam', '<p><input id="nm" maxlength="24" autocomplete="off" aria-label="Naam"></p><button class="big sun" id="ok">Klaar</button>'); $('nm').value = d.name; $('nm').focus(); const ok = () => { d.name = $('nm').value.trim() || d.name; write(); mineSheet(); }; $('ok').onclick = ok; $('nm').onkeydown = e => e.key === 'Enter' && ok(); }
    if (del) { const d = find(del); b.onclick = null; sheet('Vee ' + d.name + ' uit?', '<p>Dit kan nie teruggebring word nie.</p><div class="row"><button class="big sea" id="no">Hou dit</button><button class="big red" id="yes">Vee uit</button></div>'); $('no').onclick = mineSheet; $('yes').onclick = () => { store.saves = store.saves.filter(s => s !== d); write(); mineSheet(); if (mode === 'home') { const n = newest(); $('hGo').hidden = !n; if (!n) { $('hNew').className = 'big red'; $('hNew').textContent = 'Bou!'; } } }; }
  };
}
function worlds() {
  const b = sheet('Kies ’n wêreld', `<div class="grid">${Object.entries(THEMES).map(([k, t]) => `<button class="card ${look.theme === k ? 'done' : ''}" data-w="${k}"><canvas width="240" height="180" style="background:linear-gradient(${t.top},${t.low} 62%,${t.ground} 62%)"></canvas><b>${t.n}</b><span>${k === 'maan' ? 'Spring baie hoog!' : '&nbsp;'}</span></button>`).join('')}</div><p></p><button class="big k" id="clr">${ic('trash')} Maak die bord skoon</button>`);
  const demo = { veld: [['boom', 0, 0, 0, 0, 4], ['skaap', 2, 0, 1, 0, 0]], strand: [['pikkewyn', 0, 0, 0, 0, 7], ['c22', 2, 0, 0, 0, 15]], sneeu: [['boom', 0, 0, 0, 0, 10], ['pikkewyn', 2, 0, 1, 0, 0]], maan: [['robot', 0, 0, 0, 0, 1], ['vlag', 3, 0, 0, 0, 0]] };
  b.querySelectorAll('[data-w]').forEach(e => { S.thumb(demo[e.dataset.w], e.querySelector('canvas'), .3); e.onclick = () => { look.theme = e.dataset.w; closeSheet(); applyLook(); changed(); Sound.click(); }; });
  $('clr').onclick = () => { closeSheet(); if (world.pieces.size) { act([], [...world.pieces]); Sound.pop(); toast('Skoon! Jammer? Druk die terugpyl.'); } };
}
const IDEAS = ['Bou ’n brug waaroor die dassie kan stap', 'Bou ’n toring van tien blokkies hoog', 'Bou jou eie huis met ’n deur en vensters', 'Bou ’n kasteel met die spieël aan', 'Bou ’n doolhof en stap daardeur', 'Bou ’n trap tot by ’n geheime skat', 'Bou ’n ruimteskip op die maan', 'Bou jou naam met blokkies', 'Bou ’n boomhuis vir die pikkewyn', 'Bou ’n stad met straatligte en maak dit nag', 'Bou ’n plaas met ’n kraal vir die skape', 'Bou ’n baan met springmatte van toring tot toring', 'Bou die langste trein wat jy kan', 'Bou ’n robot met glasoë', 'Bou ’n reënboog', 'Bou ’n dier wat nog nooit bestaan het nie', 'Bou ’n boot vol vis', 'Bou ’n toring, en KABOEM!'];
let lastIdea; function idea() { let i; do i = pick(IDEAS); while (i === lastIdea); lastIdea = i; toast(i + '!', 6); }
function photo() {
  ghostOff(); const u = S.snap(1600, 1200, .9); draw(); sheet('Klik!', `<img id="photo" src="${u}" alt="Foto van jou bouwerk"><p></p><p>Hou jou vinger op die foto om dit te stoor.</p>`);
  fetch(u).then(r => r.blob()).then(b => { const f = new File([b], 'blokkies.jpg', { type: 'image/jpeg' }); if (self === top && navigator.canShare?.({ files: [f] }) && $('photo')) { const k = document.createElement('button'); k.className = 'big sun'; k.textContent = 'Deel die foto'; k.onclick = () => navigator.share({ files: [f] }).catch(() => { }); $('body').append(k); } }).catch(() => { });
}

// ---------- stickers ----------
const STICK = [['s1', 'Eerste steen', 'Sit een blokkie neer', 'bou', '#e2312a'], ['s50', 'Bouer', 'Gebruik 50 blokkies', 'bou', '#f57f1f'], ['s200', 'Meesterbouer', 'Gebruik 200 blokkies', 'bou', '#7a3ea9'], ['t10', 'Hoog!', 'Bou tien stene hoog', 'tower', '#1b60ca'], ['t25', 'Wolkekrabber', 'Bou 25 stene hoog', 'tower', '#16a5a0'], ['kleur', 'Reënboog', 'Gebruik tien kleure', 'pal', '#d63f8c'], ['nag', 'Naguil', 'Sit ’n lamp aan in die nag', 'nag', '#33336b'], ['spie', 'Spieëltjie', 'Bou met die spieël', 'spie', '#2b9a45'], ['boem', 'KABOEM!', 'Blaas iets met 30 blokkies op', 'boem', '#c43a10'], ['ster', 'Stervanger', 'Vang al die sterre', 'star', '#c98f00'], ['magie', 'Towenaar', 'Gebruik vyf soorte towerstene', 'star', '#7a3ea9'], ['p1', 'Planleser', 'Voltooi ’n bouplan', 'plan', '#1f8ac0'], ['p9', 'Ingenieur', 'Voltooi al die bouplanne', 'plan', '#7b4627']];
function earn(id) { if (store.stickers[id]) return; store.stickers[id] = 1; write(); const s = STICK.find(s => s[0] === id); setTimeout(() => { toast('Nuwe plakker: ' + s[1], 4); Sound.win(); }, 500); }
function checkStickers() {
  const n = world.pieces.size, s = store.stickers; if (n >= 1) earn('s1'); if (n >= 50) earn('s50'); if (n >= 200) earn('s200'); if (!s.t25) { const h = world.height(); if (h >= 30) earn('t10'); if (h >= 75) earn('t25'); }
  if (!s.magie && new Set([...world.pieces].filter(p => TYPES[p.t].cat === 'tower').map(p => p.t)).size >= 5) earn('magie');
  if (!s.kleur && n >= 10 && new Set([...world.pieces].map(p => p.c)).size >= 10) earn('kleur'); if (!s.nag && look.night && [...world.pieces].some(p => p.t === 'lamp')) earn('nag'); if (!s.spie && mirror && n >= 10) earn('spie');
}
function stickSheet() { Sound.tap(); sheet(`Plakkers: ${STICK.filter(s => store.stickers[s[0]]).length} van ${STICK.length}`, `<div class="grid">${STICK.map(([id, n, d, i, c]) => `<div class="card stick ${store.stickers[id] ? '' : 'no'}" style="--c:${c}"><i>${ic(i)}</i><b>${n}</b><span>${d}</span></div>`).join('')}</div>`); }

// ---------- building from a plan ----------
const Plan = {
  start(pl) {
    wipe(); ghost(null); doc = null; look = { theme: pl.id === 'boot' || pl.id === 'vuurtoring' || pl.id === 'huis' ? 'strand' : pl.id === 'vuurpyl' ? 'maan' : 'veld', night: false }; applyLook(true); this.pl = pl; this.i = 0; this.last = '';
    let w = 0, d = 0, h = 0; for (const [t, x, y, z, r] of pl.parts) { const s = sizeOf(t, r); w = Math.max(w, x + s[0]); d = Math.max(d, z + s[1]); h = Math.max(h, y + TYPES[t].h); } this.dx = Math.round((N - w) / 2); this.dz = Math.round((N - d) / 2); this.parts = unpack(pl.parts, this.dx, this.dz);
    $('pName').textContent = pl.name; screen('plan'); const R = Math.max(w, d, h * PLATE); setView({ x: 20, y: h * PLATE * .42, z: 20, th: .6, ph: 1.080, d: Math.max(17, R * 2.500) * (innerWidth < innerHeight ? 1.5 : 1) }, true); this.show();
  },
  show() {
    const p = this.parts[this.i]; document.querySelector('#bar i').style.width = this.i / this.parts.length * 100 + '%'; if (!p) return this.done(); ghost({ t: p.t, x: p.x, y: p.y, z: p.z, r: p.r }, p.c);
    const k = p.t + '|' + p.c; if (k === this.last) return; this.last = k;
    const all = [...new Set(this.parts.map(q => q.t + '|' + q.c))].filter(q => q !== k).sort(() => Math.random() - .5), opts = [k, ...all.slice(0, 2)].sort(() => Math.random() - .5);
    $('cands').innerHTML = opts.map(o => `<button class="k" data-o="${o}"><canvas width="240" height="240"></canvas></button>`).join(''); [...$('cands').children].forEach((b, i) => { const [t, c] = opts[i].split('|'); S.thumb([[t, 0, 0, 0, 0, +c]], b.firstChild); });
  },
  choose(o, b) {
    const p = this.parts[this.i]; if (!p || mode !== 'plan') return;
    if (o !== p.t + '|' + p.c) { Sound.no(); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; }
    $('pAsk').hidden = this.i >= 2; put(p); lamps(); thud(p, 3); Sound.click(p.y); this.i++; this.show();
  },
  tapped() { document.querySelectorAll('#cands .k').forEach(b => { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }); toast('Kies die regte blokkie hier onder', 2); },
  done() {
    ghost(null); $('cands').innerHTML = ''; $('pAsk').hidden = true; store.plans[this.pl.id] = 1; write(); Sound.win(); for (let i = 0; i < 3; i++) setTimeout(() => { S.burst({ x: 14 + i * 6, y: 4, z: 22 }, 50, 13); draw(3); }, i * 260);
    earn('p1'); if (PLANS.every(p => store.plans[p.id])) earn('p9'); this.spin = 1; draw(4);
    $('mid').innerHTML = `<button class="big red" id="mP">${ic('speel')}Speel hier</button><button class="big sun" id="mB">Bou verder</button>`;
    const go = then => { const d = newDoc(pack(), look.theme, this.pl.name); this.spin = 0; openDoc(d); save(); then?.(); }; $('mB').onclick = () => go(); $('mP').onclick = () => go(() => Play.start());
  }
};
on('cands', 'o', o => Plan.choose(o, document.querySelector(`#cands [data-o="${o}"]`)));

// ---------- magic bricks in play mode ----------
const Magic = {
  start() { this.all = [...world.pieces].filter(p => TYPES[p.t].cat === 'tower'); this.gone = new Map(); this.rest = new Map(); this.found = new Set(); this.disco = 0; this.puff = 0; this.on = this.from = null; Play.boost = 0; Play.fly = false; },
  solid(p, yes) { for (const c of cellsOf(p.t, p.r)) { const e = world.map.get(world.key(p.x + c[0], p.y + c[1], p.z + c[2])); if (e) e.s = yes && c[3]; } },
  stop() { for (const p of this.gone.keys()) this.solid(p, true); this.gone.clear(); this.all.forEach(p => { S.tint(p, p.c); S.pose(p); }); },
  top: p => p.y * PLATE + TYPES[p.t].h * PLATE,
  bounce: p => anim(.3, t => S.pose(p, 0, 1, 1 - Math.sin(t * Math.PI) * .4), () => S.pose(p)),
  // the feet have just come down on brick p
  step(p) {
    const P = Play, v = P.v; if (p !== this.from) this.from = null; if (!p) return;
    if (p.t === 'musiek') { Sound.note(p.c); this.bounce(p); }
    if (p.t === 'turbo') { P.boost = 1.6; Sound.whoosh(); this.bounce(p); }
    if (p.t === 'katapult') { const a = p.r * Math.PI / 2; v.set(Math.sin(a) * 13, 14, Math.cos(a) * 13); P.face = a + Math.PI; P.ground = false; P.fly = true; P.air = 1; Sound.boing(); this.bounce(p); }
    if (p.t === 'verdwyn' && !this.gone.has(p)) this.gone.set(p, 0);
    if (p.t === 'poort' && p !== this.from) {
      const o = world.partner(p); if (!o) return toast('Bou nog ’n poort in dieselfde kleur');
      if (P.hits(o.x + 1, this.top(o), o.z + 1)) return toast('Die ander poort is toegebou'); S.burst(P.p, 22, 6); P.p.set(o.x + 1, this.top(o), o.z + 1); P.y = P.p.y; v.set(0, 0, 0); this.from = o; S.burst(P.p, 22, 6); Sound.zap();
    }
  },
  // a fan somewhere below: how high may we float? (null = no wind here)
  wind() { const p = Play.p, x = Math.floor(p.x), z = Math.floor(p.z); let y = Math.floor(p.y / PLATE + .03) - 1; for (let i = 0; i < 21 && y >= 0; i++, y--) if (world.walkSolid(x, y, z)) { const b = world.at(x, y, z); return b.t === 'waaier' ? this.top(b) + 7.6 : null; } return null; },
  tick(dt) {
    const p = Play.p; for (const [b, t] of this.gone) {
      const n = t + dt; this.gone.set(b, n); if (n < .65) S.pose(b, 0, 1, 1, Math.sin(n * 60) * .05);
      else if (t < .65) { this.solid(b, false); S.pose(b, 0, 0, 0); S.burst({ x: b.x + 1, y: this.top(b), z: b.z + 1 }, 10, 4); Sound.puff(); }
      else if (n > 3.6 && !(Math.abs(p.x - b.x - 1) < 1.5 && Math.abs(p.z - b.z - 1) < 1.5 && p.y < this.top(b) && p.y + 1.5 > b.y * PLATE)) { this.solid(b, true); this.gone.delete(b); thud(b, .3); }
    }
    if ((this.disco -= dt) <= 0) { this.disco = .34; this.all.forEach(b => b.t === 'disco' && S.tint(b, Math.floor(Math.random() * 10))); }
    for (const b of this.all) {
      const w = sizeOf(b.t, b.r), cx = b.x + w[0] / 2, cz = b.z + w[1] / 2, d = Math.hypot(cx - p.x, cz - p.z), dy = Math.abs(b.y * PLATE - p.y);
      if (b.t === 'waaier' && d < 14 && Math.random() < dt * 5) S.burst({ x: cx + Math.random() - .5, y: this.top(b), z: cz + Math.random() - .5 }, 1, 11);
      if (b.t === 'skatkis' && d < 1.9 && dy < 1.7 && !this.found.has(b)) { this.found.add(b); Play.got++; Play.count(); Sound.win(); S.burst({ x: cx, y: this.top(b), z: cz }, 60, 11); this.bounce(b); toast('Jy het die skat gevind!'); }
      if (b.t === 'vuurwerk' && d < 2.6 && dy < 3 && !((this.rest.get(b) || 0) > Play.t)) { this.rest.set(b, Play.t + 4); Sound.whistle(); setTimeout(() => { if (mode !== 'play') return; Sound.bang(); S.burst({ x: cx, y: b.y * PLATE + 9, z: cz }, 85, 8); }, 600); anim(.6, t => S.pose(b, t * t * 9, 1 - t * .5, 1 - t * .5), () => { S.pose(b, 0, 0, 0); anim(1.5, () => { }, () => thud(b)); }); }
    }
  }
};

// ---------- play: walk through your own build ----------
const Play = {
  keys: {}, who: 'dassie', p: new V.Vector3(), v: new V.Vector3(), yaw: 0, look: 0, tilt: .42, stick: { id: null, x: 0, y: 0 }, cam: new V.Vector3(), stars: [],
  start() {
    this.back = { ...want }; const free = []; for (let r = 0; r < 20 && !free.length; r++) for (let x = 0; x < N; x++) for (let z = 20 + r; z < N; z++) if ([0, 1, 2, 3].every(y => !world.walkSolid(x, y, z)) && z > 28 - r) free.push([x, z]);
    if (!free.length) return toast('Maak eers plek op die bord'); free.sort((a, b) => Math.hypot(a[0] - 20, a[1] - 34) - Math.hypot(b[0] - 20, b[1] - 34)); const [sx, sz] = free[0];
    this.p.set(sx + .5, 0, sz + .5); this.v.set(0, 0, 0); this.ground = true; this.mid = { x: 20, z: 20 }; if (world.pieces.size) { this.mid.x = this.mid.z = 0; for (const p of world.pieces) { const w = sizeOf(p.t, p.r); this.mid.x += (p.x + w[0] / 2) / world.pieces.size; this.mid.z += (p.z + w[1] / 2) / world.pieces.size; } }
    this.head = this.toward(); this.yaw = this.head + Math.PI; this.off = 0; this.face = null; this.look = this.head; this.tilt = .34; this.stick.id = null; this.stick.x = this.stick.y = 0; this.t = 0; this.drag = null; this.y = 0; this.got = 0; this.done = false;
    screen('play'); Magic.start(); this.dress(); this.cam.set(this.p.x + Math.sin(this.head) * 16, 12, this.p.z + Math.cos(this.head) * 16);
    $('who').innerHTML = ['dassie', 'pikkewyn', 'skaap', 'robot'].map(w => `<button class="k" data-w="${w}" aria-label="${w}"><canvas width="104" height="104"></canvas></button>`).join(''); [...$('who').children].forEach(b => S.thumb([[b.dataset.w, 0, 0, 0, 0, 0]], b.firstChild, .25)); this.markWho();
    // stars: on roofs and towers first, but only where the character can really get to
    const r = world.reachable(sx, sz).filter(c => Math.hypot(c[0] - sx, c[2] - sz) > 3), hi = r.filter(c => c[1] > 0).sort(() => Math.random() - .5).sort((a, b) => b[1] - a[1] + (Math.random() - .5) * 14), lo = r.filter(c => !c[1]).sort(() => Math.random() - .5), out = [];
    for (const c of [...hi, null, ...lo]) { if (!c) { if (out.length > 7) out.length = 7; continue; } if (out.length >= 10) break; if (out.every(o => Math.abs(o[0] - c[0]) + Math.abs(o[2] - c[2]) > 2)) out.push(c); }
    this.stars = out.map(c => { const m = new V.Mesh(starGeo, starMat); m.position.set(c[0] + .5, c[1] * PLATE + .85, c[2] + .5); m.castShadow = true; S.scene.add(m); return m; }); this.count(); this.pals = [...world.pieces].filter(p => TYPES[p.t].cat === 'maats');
    toast('Vang al die sterre!', 3);
  },
  dress() { if (this.m) S.scene.remove(this.m); this.m = S.loose(this.who, 0); this.m.scale.setScalar(.6); },
  markWho() { [...$('who').children].forEach(b => b.classList.toggle('on', b.dataset.w === this.who)); },
  count() { $('starN').innerHTML = `<svg class="i" viewBox="0 0 24 24">${ICON.star}</svg>${this.got} / ${this.got + this.stars.length}`; },
  stop() { S.scene.remove(this.m); this.m = null; this.stars.forEach(s => S.scene.remove(s)); this.stars = []; anims = []; Magic.stop(); this.pals.forEach(p => S.pose(p)); S.shade(); screen('build'); setView(this.back, true); changed(); },
  down(e) { if (e.clientX < S.W * .45 && this.stick.id === null) { Object.assign(this.stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY }); const s = $('stick').style; s.left = clamp(e.clientX - 75, 6, S.W) + 'px'; s.top = clamp(e.clientY - 75, 6, S.H - 156) + 'px'; s.bottom = 'auto'; } else this.drag = e.pointerId; },
  move(e, dx, dy) { if (e.pointerId === this.stick.id) { let x = (e.clientX - this.stick.ox) / 56, y = (e.clientY - this.stick.oy) / 56; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.stick.x = x; this.stick.y = y; $('stick').firstElementChild.style.transform = `translate(${x * 46}px,${y * 46}px)`; } else if (e.pointerId === this.drag) { this.off -= dx * .007; this.tilt = clamp(this.tilt + dy * .005, .08, 1.25); this.idle = 0; } },
  up(e) { if (e.pointerId === this.stick.id) { this.stick.id = null; this.stick.x = this.stick.y = 0; $('stick').firstElementChild.style.transform = ''; $('stick').style = ''; } if (e.pointerId === this.drag) this.drag = null; },
  toward() { return Math.atan2(this.p.x - this.mid.x, this.p.z - this.mid.z); }, // camera angle that puts the build in front of the player
  jump() { this.want = .15; },
  hits(x, y, z) { const a = Math.floor(y / PLATE + .03), b = Math.floor((y + 1.45) / PLATE), r = .33; for (let k = a; k <= b; k++) for (const [i, j] of [[-r, -r], [r, -r], [-r, r], [r, r]]) if (world.walkSolid(Math.floor(x + i), k, Math.floor(z + j))) return true; return false; },
  step(dt) {
    const K = this.keys, p = this.p, v = this.v, G = 24 * THEMES[look.theme].g; let sx = this.stick.x + ((K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0)), sy = this.stick.y + ((K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0)); const l = Math.min(1, Math.hypot(sx, sy)); if (K[' ']) this.want = .1;
    // The camera always hangs behind the player: left/right steers, up walks, down steps back. head = where the camera hangs, so the player looks the other way.
    const go = l > .12, ice = this.ground && Magic.on?.t === 'ys', max = this.boost > 0 ? 16 : 7, sp = !go ? 0 : sy > .35 ? -sy * max * .55 : Math.max(-sy, Math.abs(sx) * .5) * max;
    if (this.face !== null) { const d = Math.atan2(Math.sin(this.face - this.head), Math.cos(this.face - this.head)); this.head += clamp(d, -5.5 * dt, 5.5 * dt); if (Math.abs(d) < .05) this.face = null; }
    else if (go) this.head -= Math.sign(sx) * Math.abs(sx) ** 1.5 * 2.7 * dt;
    if (go && this.drag === null) this.off *= Math.exp(-dt * 3); // looked around? swing back behind the player while walking
    const fx = -Math.sin(this.head), fz = -Math.cos(this.head), k = 1 - Math.exp(-dt * (this.fly ? .5 : ice ? 1.1 : this.ground ? 14 : 5)); this.boost = Math.max(0, this.boost - dt);
    v.x += (fx * sp - v.x) * k; v.z += (fz * sp - v.z) * k; { const d = Math.atan2(fx, fz) - this.yaw; this.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 14); }
    // walked up to the edge of the board: turn back to the world
    if (sp > 0 && this.face === null && ((p.x < .45 && fx < -.35) || (p.x > N - .45 && fx > .35) || (p.z < .45 && fz < -.35) || (p.z > N - .45 && fz > .35))) this.face = this.toward();
    for (const ax of ['x', 'z']) { const n = clamp(p[ax] + v[ax] * dt, .4, N - .4), q = p.clone(); q[ax] = n; if (!this.hits(q.x, p.y, q.z)) p[ax] = n; else { let ok = false; if (this.ground) for (let u = 1; u <= 2 && !ok; u++) if (!this.hits(q.x, p.y + u * PLATE, q.z)) { p[ax] = n; p.y += u * PLATE; ok = true; } if (!ok) v[ax] = 0; } }
    this.want = Math.max(0, (this.want || 0) - dt); this.air = this.ground ? 0 : (this.air || 0) + dt; if (this.want > 0 && this.air < .1 && v.y <= 0) { v.y = 10.9; this.want = 0; this.ground = false; this.air = 1; Sound.jump(); }
    const lift = Magic.wind(); if (lift !== null) { this.ground = false; this.air = 1; this.fly = false; v.y += (clamp((lift - p.y) * 4, -3, 8) - v.y) * Math.min(1, dt * 7); } else v.y = Math.max(-24, v.y - G * dt);
    const ny = p.y + v.y * dt;
    if (ny <= 0 || this.hits(p.x, ny, p.z)) { if (v.y <= 0) { let y = ny <= 0 ? 0 : (Math.floor(ny / PLATE + .03) + 1) * PLATE; p.y = Math.max(0, y); const b = world.at(Math.floor(p.x), Math.round(p.y / PLATE) - 1, Math.floor(p.z)); if (b?.t === 'spring' ) { v.y = 18; this.ground = false; this.air = 1; Sound.boing(); anim(.35, t => S.pose(b, 0, 1, 1 - Math.sin(t * Math.PI * 2) * .5), () => S.pose(b)); } else { if (!this.ground && v.y < -6) this.squash = .18; v.y = 0; this.ground = true; this.fly = false; } } else v.y = 0; } else { p.y = ny; if (v.y < -2.500) this.ground = false; }
    const on = this.ground ? world.at(Math.floor(p.x), Math.round(p.y / PLATE) - 1, Math.floor(p.z)) || null : null; if (on !== Magic.on) { Magic.on = on; Magic.step(on); }
  },
  tick(dt) {
    this.t += dt; const n = Math.ceil(dt / .008); for (let i = 0; i < n; i++) this.step(dt / n); Magic.tick(dt); this.look = this.head + this.off; const p = this.p, v = this.v, m = this.m, sp = Math.hypot(v.x, v.z);
    this.y += (p.y - this.y) * Math.min(1, dt * (this.ground ? 18 : 60)); this.walk = (this.walk || 0) + sp * dt * 2.2; this.squash = Math.max(0, (this.squash || 0) - dt); const hop = this.ground ? Math.abs(Math.sin(this.walk)) * Math.min(1, sp / 4) * .16 : 0, sq = this.squash * 1.6;
    m.position.set(p.x, this.y + hop, p.z); m.rotation.set(0, this.yaw, this.ground ? Math.sin(this.walk) * .1 * Math.min(1, sp / 4) : 0); m.scale.set(.6 * (1 + sq * .5), .6 * (1 - sq + (this.ground ? 0 : .08)), .6 * (1 + sq * .5));
    for (let i = this.stars.length - 1; i >= 0; i--) { const s = this.stars[i]; s.rotation.y = this.t * 2.5 + i; if (Math.hypot(s.position.x - p.x, s.position.y - p.y - .7, s.position.z - p.z) < 1.15) { S.scene.remove(s); this.stars.splice(i, 1); Sound.star(this.got++); S.burst(s.position, 14, 6); this.count(); if (!this.stars.length) { earn('ster'); Sound.win(); S.burst(p, 90, 13); toast('Jy het hulle almal! Tik Speel vir nuwe sterre.', 4); } } }
    this.pals.forEach((q, i) => { const w = this.t * 3 + i * 1.7, near = Math.hypot(q.x + 1 - p.x, q.z + 1 - p.z) < 5; S.pose(q, near ? Math.abs(Math.sin(w * 2)) * .5 : 0, 1, 1 + Math.sin(w) * .03, Math.sin(w * .5) * .15); });
    const h = new V.Vector3(p.x, this.y + 1.3, p.z), D = 10, dir = new V.Vector3(Math.sin(this.look) * Math.cos(this.tilt), Math.sin(this.tilt), Math.cos(this.look) * Math.cos(this.tilt)), hit = world.ray(h, dir, D + .5), d = hit ? Math.max(1.800, hit.dist - .4) : D; this.cd = hit && d < (this.cd ?? D) ? d : (this.cd ?? D) + (d - (this.cd ?? D)) * Math.min(1, dt * 3);
    this.cam.lerp(h.clone().addScaledVector(dir, this.cd), Math.min(1, dt * 16)); cam.position.copy(this.cam); cam.position.y = Math.max(.4, cam.position.y); cam.lookAt(h.x, h.y + 1.6, h.z); S.shade(); if (look.night) S.lightLamps(world, p.x, p.z);
  }
};
const starMat = new V.MeshStandardMaterial({ color: '#ffc800', emissive: '#ff9d00', emissiveIntensity: .45, roughness: .3 }), starGeo = (() => { const s = new V.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .23 : .5, a = i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath(); return new V.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .05, bevelThickness: .06, bevelSegments: 2 }).translate(0, 0, -.05); })();
$('stop').onclick = () => { Sound.tap(); Play.stop(); }; on('who', 'w', w => { Play.who = w; Play.dress(); Play.markWho(); Sound.pop(); });
$('jump').firstElementChild.addEventListener('pointerdown', e => { e.preventDefault(); Play.jump(); });

// ---------- kaboom ----------
let sim = null;
function kaboom() {
  if (!world.pieces.size) return toast('Bou eers iets om op te blaas!'); save(); if (world.pieces.size >= 30) earn('boem'); screen('boom'); S.flush();
  const c = new V.Vector3(); sim = [...world.pieces].map(p => ({ p, x: S.center(p).clone(), q: S.turn[p.r].clone(), v: new V.Vector3(), w: new V.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(13), h: Math.min(...sizeOf(p.t, 0), TYPES[p.t].h * PLATE) * .3 })); sim.forEach(s => c.add(s.x)); c.divideScalar(sim.length); c.y = 0;
  sim.forEach(s => { s.v.copy(s.x).sub(c); const d = Math.max(1, s.v.length()); s.v.multiplyScalar(1 / d).multiplyScalar(6 + 16 * Math.random() * Math.min(1, 6 / d)); s.v.y = 9 + Math.random() * 13; }); sim.g = 24 * THEMES[look.theme].g; sim.t = 0; sim.shake = 1; Sound.boom(); S.burst({ x: c.x, y: 2, z: c.z }, 160, 19);
  setTimeout(() => { if (mode === 'boom') { $('mid').innerHTML = `<button class="big sun" id="fixit">${ic('undo')}Bou alles weer op</button>`; $('fixit').onclick = rebuild; } }, 1300);
}
const ONE = new V.Vector3(1, 1, 1), dq = new V.Quaternion(), ax = new V.Vector3();
function simTick(dt) {
  if (sim.back) return; sim.t += dt; let live = false;
  for (const s of sim) { if (s.rest) continue; live = true; s.v.y -= sim.g * dt; s.x.addScaledVector(s.v, dt); const a = s.w.length(); if (a > .01) { dq.setFromAxisAngle(ax.copy(s.w).divideScalar(a), a * dt); s.q.premultiply(dq); } const in_ = s.x.x > 0 && s.x.x < N && s.x.z > 0 && s.x.z < N, f = (in_ ? 0 : -.7) + s.h; if (s.x.y < f && s.v.y < 0) { s.x.y = f; s.v.y *= -.38; s.v.x *= .66; s.v.z *= .66; s.w.multiplyScalar(.6); if (Math.abs(s.v.y) < 1.1 && sim.t > .6) s.rest = true; } S.put(s.p, s.x, s.q, ONE); }
  if (live) { S.shade(); draw(); }
}
function rebuild() {
  $('mid').innerHTML = ''; sim.back = true; const L = [...sim].sort((a, b) => a.p.y - b.p.y), T = clamp(L.length * .03, .8, 3.500); let last = 0;
  L.forEach((s, i) => { s.at = i / L.length * T; s.fx = s.x.clone(); s.fq = s.q.clone(); }); const home = new V.Vector3();
  anim(T + .5, k => { const t = k * (T + .5); for (const s of L) { const u = clamp((t - s.at) / .5, 0, 1); if (u <= 0 || s.ok) continue; const e = ease(u); S.center(s.p, home); s.x.lerpVectors(s.fx, home, e); s.x.y += Math.sin(u * Math.PI) * 2.5; s.q.slerpQuaternions(s.fq, S.turn[s.p.r], e); S.put(s.p, s.x, s.q, ONE); if (u === 1) { s.ok = true; if (t - last > .05) { last = t; Sound.click(s.p.y); } } } S.shade(); }, () => { L.forEach(s => S.pose(s.p)); sim = null; screen('build'); changed(); });
}

// ---------- film: see your build grow ----------
function film() {
  const L = [...world.pieces]; if (L.length < 3) return toast('Bou eers iets, dan maak ons ’n film'); save(); screen('film'); S.flush(); const T = clamp(L.length * .11, 3, 16), v = { ...want }, h = world.height() * PLATE; let n = 0; L.forEach(p => S.pose(p, 0, 0, 0));
  let mx = 0, mz = 0; L.forEach(p => { mx += p.x + 1; mz += p.z + 1; }); setView({ x: mx / L.length, z: mz / L.length, y: h * .4, ph: 1.050, d: Math.max(24, h * 2.4) }); const end = () => { if (mode !== 'film') return; L.forEach(p => S.pose(p)); $('mid').innerHTML = ''; screen('build'); setView(v); changed(); };
  $('mid').innerHTML = '<button class="big k" id="endf">Stop</button>'; $('endf').onclick = () => { anims = []; end(); };
  anim(T + 2, k => { const t = k * (T + 2); want.th = v.th + t * .42; while (n < L.length && t > n / L.length * T) { const p = L[n++]; thud(p, 3); if (n % Math.ceil(L.length / 90) === 0) Sound.click(p.y); if (n === L.length) { S.burst({ x: want.x, y: h, z: want.z }, 80, 10); Sound.win(); } } S.shade(); }, end);
}

// ---------- the clock ----------
let lastT = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const raw = now - lastT, dt = Math.min(.05, raw / 1000); lastT = now; if (document.hidden) return;
  if (mode === 'play') hot = .2; if (mode === 'home') { want.th = .04 + Math.sin(now / 5200) * .16; hot = .2; } if (mode === 'plan') { if (Plan.spin && !Plan.pl.stop && Plan.i >= Plan.parts.length) want.th += dt * .5; else if (g.m && g.s) g.m.children.forEach(c => { c.material.opacity = .5 + Math.sin(now / 170) * .28; }); hot = .2; }
  if (hot <= 0) return; hot -= dt; S.pace(raw); S.flush();
  for (let i = 0, l = anims.slice(); i < l.length; i++) { const a = l[i]; a.t += dt; const k = Math.min(1, a.t / a.dur); a.f(k); if (k >= 1) { const j = anims.indexOf(a); if (j >= 0) anims.splice(j, 1); a.end?.(); } } if (anims.length) draw(.2);
  if (sim) simTick(dt); if (S.tickBits(dt)) draw(.2); if (mode === 'play') Play.tick(dt); else { if (moveCam(dt)) draw(.1); Arrows.tick(dt); }
  if (sim?.shake > 0) { sim.shake -= dt * 1.6; cam.position.x += (Math.random() - .5) * sim.shake; cam.position.y += (Math.random() - .5) * sim.shake; }
  if (S.render(dt)) draw(.1);
}
home(); requestAnimationFrame(frame);
if (self === top && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('sw.js').catch(() => { });
window.__b = { world, Magic, Play, Plan, get mode() { return mode; }, eye, want, openDoc, newDoc, store, get cur() { return cur; }, S, get past() { return past; } }; // for tools/play.py
}
