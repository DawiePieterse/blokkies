// Blokkies: everything you see. Renderer, lights, the four worlds, brick drawing, confetti, small pictures.
const THEMES = {
  veld: { n: 'Weiveld', plate: '#58a83f', ground: '#86c25a', top: '#3f9fe8', low: '#cfeeff', hill: '#6bb04a', g: 1 },
  strand: { n: 'Strand', plate: '#d3a55c', ground: '#dfbf80', top: '#1f9ad6', low: '#d5f5f3', hill: '#b9a27c', sea: '#2bb6c4', g: 1 },
  sneeu: { n: 'Sneeu', plate: '#b9cfe0', ground: '#dbe6ee', top: '#6fa9dc', low: '#fbe9e4', hill: '#e6eff6', g: 1 },
  maan: { n: 'Maan', plate: '#8d8f9b', ground: '#a4a5b0', top: '#0b0c1c', low: '#2b2550', hill: '#84858f', dark: 1, g: .38 },
};
const Scene = (() => {
  const V = THREE, canvas = document.getElementById('c');
  const ren = new V.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  ren.shadowMap.enabled = true; ren.shadowMap.type = V.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
  let dpr = Math.min(devicePixelRatio || 1, 2); ren.setPixelRatio(dpr);
  const scene = new V.Scene(), cam = new V.PerspectiveCamera(38, 1, .3, 700);
  scene.fog = new V.Fog('#fff', 90, 330);
  { // soft studio reflections: this is what makes the bricks look like shiny plastic
    const s = new V.Scene(), box = (c, i, w, h, d, x, y, z) => { const m = new V.Mesh(new V.BoxGeometry(w, h, d), new V.MeshBasicMaterial({ color: new V.Color(c).multiplyScalar(i), side: V.BackSide })); if (x !== undefined) { m.material.side = V.FrontSide; m.position.set(x, y, z); } s.add(m); };
    box('#8fa3b8', .75, 40, 40, 40); box('#fff', 7, 14, .5, 10, 0, 19, 0); box('#fff', 4, .5, 12, 8, 19, 6, 4); box('#ffe9c8', 3, 8, 9, .5, -6, 7, 19); box('#6b5a48', .5, 40, .5, 40, 0, -19, 0);
    const pm = new V.PMREMGenerator(ren); scene.environment = pm.fromScene(s, .04).texture; pm.dispose();
  }
  const hemi = new V.HemisphereLight('#fff', '#b9a98c', 1), sun = new V.DirectionalLight('#fff', 2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
  Object.assign(sun.shadow.camera, { left: -31, right: 31, top: 34, bottom: -30, near: 10, far: 170 });
  sun.target.position.set(N / 2, 0, N / 2); scene.add(hemi, sun, sun.target);
  const lamps = [0, 1, 2, 3].map(() => { const l = new V.PointLight('#ffc46b', 0, 11, 1.4); scene.add(l); return l; });

  // ---------- materials ----------
  const std = o => new V.MeshStandardMaterial({ roughness: .34, metalness: 0, envMapIntensity: .55, ...o });
  const M = { solid: std({}), glass: std({ transparent: true, opacity: .5, roughness: .08, envMapIntensity: 1.1 }), glow: std({}), fix: std({ vertexColors: true, roughness: .5 }), win: std({ color: '#a9dcf5', roughness: .12, emissive: '#ffb84a', emissiveIntensity: 0 }) };
  const glowU = { value: .35 };
  M.glow.onBeforeCompile = s => { s.uniforms.uG = glowU; s.fragmentShader = 'uniform float uG;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * uG;'); };
  const colorOf = COLORS.map(c => new V.Color(c.h));

  // ---------- bricks: one InstancedMesh per shape and material ----------
  const root = new V.Group(); scene.add(root);
  const batches = new Map(), dirty = new Set(), mt = new V.Matrix4(), q0 = new V.Quaternion(), v0 = new V.Vector3(), s0 = new V.Vector3(), UP = new V.Vector3(0, 1, 0);
  const turn = [0, 1, 2, 3].map(r => new V.Quaternion().setFromAxisAngle(UP, r * Math.PI / 2));
  const bKey = p => p.t + '|' + (COLORS[p.c].k || TYPES[p.t].mat || 'solid');
  const tint = (p, c) => { for (const m of p._b?.ms || []) if (m.userData.tint) { m.setColorAt(p._i, colorOf[c]); m.instanceColor.needsUpdate = true; } };
  const center = (p, o = v0) => { const [w, d] = sizeOf(p.t, p.r); return o.set(p.x + w / 2, p.y * PLATE, p.z + d / 2); };
  function addPiece(p) { const k = bKey(p); let b = batches.get(k); if (!b) batches.set(k, b = { t: p.t, k: k.split('|')[1], list: new Set(), cap: 0, ms: [] }); b.list.add(p); p._b = b; dirty.add(b); }
  function dropPiece(p) { p._b?.list.delete(p); dirty.add(p._b); p._b = null; }
  function rebuild(b) {
    const n = b.list.size;
    if (n > b.cap) {
      b.ms.forEach(m => { root.remove(m); m.dispose(); }); b.cap = Math.max(16, n * 2); const g = Shapes.get(b.t); b.ms = [];
      for (const [part, mat] of [['tint', M[b.k]], ['fix', M.fix], ['glow', M.win]]) if (g[part]) {
        const m = new V.InstancedMesh(g[part], mat, b.cap); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = !(part === 'tint' && b.k === 'glass'); m.userData.tint = part === 'tint'; if (part === 'tint') m.setColorAt(0, colorOf[0]); root.add(m); b.ms.push(m);
      }
    }
    let i = 0; for (const p of b.list) { p._i = i++; for (const m of b.ms) if (m.userData.tint) m.setColorAt(p._i, colorOf[p.c]); pose(p); }
    for (const m of b.ms) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  function put(p, pos, quat, sc) { if (!p._b || p._b.cap <= p._i) return; mt.compose(pos, quat, sc); for (const m of p._b.ms) { m.setMatrixAt(p._i, mt); m.instanceMatrix.needsUpdate = true; } }
  // normal place, optionally lifted / squashed / wiggled
  function pose(p, up = 0, sx = 1, sy = 1, rot = 0) { center(p); v0.y += up; q0.copy(turn[p.r]); if (rot) q0.multiply(new V.Quaternion().setFromAxisAngle(UP, rot)); put(p, v0, q0, s0.set(sx, sy, sx)); }
  const flush = () => { if (dirty.size) { dirty.forEach(rebuild); dirty.clear(); shade(); return true; } };
  const shade = () => { ren.shadowMap.needsUpdate = true; };

  // ---------- one loose piece (ghost, flying piece, character) ----------
  function loose(t, c, ghost) {
    const g = new V.Group(), geo = Shapes.get(t), mk = (part, mat) => { if (!geo[part]) return; const m = new V.Mesh(geo[part], mat); m.castShadow = !ghost; g.add(m); };
    const k = COLORS[c].k, base = { transparent: !!ghost || k === 'glass', opacity: ghost ? .62 : k === 'glass' ? .5 : 1 };
    mk('tint', std({ color: COLORS[c].h, emissive: k === 'glow' || ghost ? COLORS[c].h : '#000', emissiveIntensity: k === 'glow' ? .5 : .18, ...base })); mk('fix', ghost ? std({ vertexColors: true, ...base }) : M.fix); mk('glow', M.win); scene.add(g); return g;
  }
  const poseLoose = (g, s) => { center(s, g.position); g.quaternion.copy(turn[s.r]); };

  // ---------- the worlds ----------
  const plateMat = std({ roughness: .5 }), groundMat = new V.MeshStandardMaterial({ roughness: 1, envMapIntensity: .2 });
  const plate = new V.Mesh(new V.BoxGeometry(N + .3, .7, N + .3), plateMat); plate.position.set(N / 2, -.35, N / 2); plate.receiveShadow = true;
  const ps = new V.InstancedMesh(Shapes.stud(0, 0, 0, .3, 10), plateMat, N * N); for (let i = 0; i < N * N; i++) ps.setMatrixAt(i, mt.makeTranslation(i % N + .5, 0, Math.floor(i / N) + .5)); ps.receiveShadow = true; ps.frustumCulled = false;
  const ground = new V.Mesh(new V.CircleGeometry(400, 48).rotateX(-Math.PI / 2), groundMat); ground.position.set(N / 2, -.7, N / 2); ground.receiveShadow = true;
  const sky = new V.Mesh(new V.SphereGeometry(500, 24, 16), new V.ShaderMaterial({ side: V.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new V.Color() }, b: { value: new V.Color() } }, vertexShader: 'varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a;uniform vec3 b;varying float y;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.02,.55,y)),1.);\n#include <colorspace_fragment>\n}' }));
  const stars = new V.Points(new V.BufferGeometry(), new V.PointsMaterial({ color: '#fff', size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
  { const a = []; for (let i = 0; i < 420; i++) { const t = Math.random() * 6.28, u = Math.random() * .95 + .04, r = Math.sqrt(1 - u * u); a.push(Math.cos(t) * r * 450, u * 450, Math.sin(t) * r * 450); } stars.geometry.setAttribute('position', new V.Float32BufferAttribute(a, 3)); }
  const orb = new V.Mesh(new V.SphereGeometry(1, 28, 20), new V.MeshBasicMaterial({ fog: false }));
  scene.add(sky, stars, orb, ground, plate, ps);
  let decor = null, look = { theme: 'veld', night: 0 }, clouds = null;
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function buildDecor(th) {
    if (decor) { scene.remove(decor); decor.traverse(o => o.geometry?.dispose()); }
    decor = new V.Group(); const T = THEMES[th], r = rnd(77), mat = c => new V.MeshStandardMaterial({ color: c, roughness: 1, envMapIntensity: .25 }), hm = mat(T.hill), sp = new V.SphereGeometry(1, 22, 14);
    const at = (g, m, x, y, z, sx, sy, sz) => { const o = new V.Mesh(g, m); o.position.set(x + N / 2, y - .7, z + N / 2); o.scale.set(sx, sy ?? sx, sz ?? sx); decor.add(o); return o; };
    const ring = (n, a, b, f) => { for (let i = 0; i < n; i++) { const t = (i + r() * .7) / n * 6.283, d = a + r() * (b - a); f(Math.cos(t) * d, Math.sin(t) * d, r()); } };
    if (th === 'strand') { const s = new V.Mesh(new V.RingGeometry(62, 420, 60).rotateX(-Math.PI / 2), new V.MeshStandardMaterial({ color: T.sea, roughness: .18, envMapIntensity: .7 })); s.position.set(N / 2, -.6, N / 2); decor.add(s); ring(7, 170, 230, (x, z, k) => at(sp, hm, x, -3, z, 26 + k * 26, 9 + k * 11, 20)); }
    else ring(20, 125, 190, (x, z, k) => at(sp, hm, x, -6, z, 32 + k * 26, 15 + k * 20, 32));
    if (th === 'veld' || th === 'sneeu') {
      const trunk = new V.CylinderGeometry(.4, .55, 3, 7), tm = mat('#7b4a2c'), lm = [mat(th === 'veld' ? '#3f9440' : '#4d8a72'), mat(th === 'veld' ? '#5aac45' : '#6da28b')], cone = new V.ConeGeometry(1, 1, 9), ico = new V.IcosahedronGeometry(1, 1);
      ring(34, 40, 92, (x, z, k) => { const s = 1 + k; at(trunk, tm, x, 1.5 * s, z, s); if (th === 'veld') at(ico, lm[k > .5 ? 1 : 0], x, 4.6 * s, z, 2.5 * s, 2.3 * s, 2.5 * s); else [0, 1, 2].forEach(i => at(cone, i === 2 ? mat('#fff') : lm[i], x, (3 + i * 1.7) * s, z, (2.5 - i * .6) * s, 3 * s, (2.5 - i * .6) * s)); });
    }
    if (th === 'strand') { const tr = new V.CylinderGeometry(.25, .4, 1, 7), tm = mat('#a07a4c'), lf = new V.SphereGeometry(1, 8, 5), lm = mat('#3aa35a'); ring(9, 34, 54, (x, z, k) => { const h = 7 + k * 3; at(tr, tm, x, h / 2, z, 1, h, 1); for (let i = 0; i < 7; i++) { const o = at(lf, lm, x + Math.cos(i * .9) * 1.9, h - .3, z + Math.sin(i * .9) * 1.9, 2.1, .16, .55); o.rotation.set(0, -i * .9, -.32, 'YXZ'); } }); }
    if (th === 'maan') { const t = new V.TorusGeometry(1, .22, 8, 26).rotateX(Math.PI / 2), m = mat('#94959f'); ring(18, 36, 110, (x, z, k) => at(t, m, x, 0, z, 3 + k * 8, 3, 3 + k * 8)); }
    clouds = new V.Group(); if (!T.dark) { const cm = new V.MeshStandardMaterial({ color: '#fff', roughness: 1, emissive: '#fff', emissiveIntensity: .25, fog: false }); ring(8, 120, 190, (x, z, k) => { for (let i = 0; i < 4; i++) { const o = new V.Mesh(sp, cm); o.position.set(x + N / 2 + i * 9 - 13, 52 + k * 40 + (i % 2) * 2.5, z + N / 2); o.scale.set(9, 5.5 + (i % 3), 7); clouds.add(o); } }); } decor.add(clouds);
    scene.add(decor);
  }
  const cA = new V.Color(), mix = (c, a, b, t) => c.set(a).lerp(cA.set(b), t);
  function setLook(theme, night, now) {
    if (!decor || look.theme !== theme) buildDecor(theme); look.theme = theme; look.night = night ? 1 : 0; if (now) nt = look.night; paint();
  }
  let nt = 0;
  function paint() {
    const T = THEMES[look.theme], n = nt, sky1 = T.dark ? T.top : '#0c1440', sky2 = T.dark ? T.low : '#3b3a78';
    mix(sky.material.uniforms.a.value, T.top, sky1, n); mix(sky.material.uniforms.b.value, T.low, sky2, n); mix(scene.fog.color, T.low, sky2, n);
    mix(plateMat.color, T.plate, '#26304f', n * .35); mix(groundMat.color, T.ground, '#1a2145', n * .6); groundMat.envMapIntensity = .2 * (1 - n);
    decor?.traverse(o => { const m = o.material; if (m && m.roughness !== undefined) { m.userData.e ??= m.envMapIntensity; m.userData.c ??= m.color.getHex(); m.envMapIntensity = m.userData.e * (1 - n * .92); mix(m.color, m.userData.c, '#1a2145', n * .6); } });
    hemi.intensity = 1.5 - n * 1.02; hemi.color.set(n > .5 ? '#93a4ff' : '#fff'); sun.intensity = 2.3 - n * 1.75; sun.color.set(n > .5 ? '#a9b8ff' : T.dark ? '#fff' : '#fff3dc');
    sun.position.set(N / 2 - 34 + n * 60, 74, N / 2 + 38); orb.position.set(N / 2 + (T.dark ? -150 : -210), T.dark ? 130 : 190, N / 2 - 330); orb.scale.setScalar(T.dark ? 34 : n > .5 ? 22 : 20); orb.material.color.set(T.dark ? '#3f8fe0' : n > .5 ? '#fdf6d8' : '#fff3b8');
    for (const k of ['solid', 'glow', 'fix', 'glass', 'win']) M[k].envMapIntensity = (k === 'glass' ? 1.1 : .55) * (1 - n * .72);
    plateMat.envMapIntensity = .45 * (1 - n * .8); M.win.emissiveIntensity = n * 1.5; glowU.value = .3 + n * .75; stars.material.opacity = T.dark ? 1 : n; stars.visible = stars.material.opacity > .02; if (clouds) clouds.visible = n < .7; shade();
  }
  // the four lamps nearest to the camera's target really shine
  function lightLamps(world, tx, tz) {
    const on = []; if (look.night) for (const p of world.pieces) if (p.t === 'lamp' || p.t === 'venster' || COLORS[p.c].k === 'glow') on.push(p);
    on.sort((a, b) => (a.t === 'lamp' ? 0 : 500) + (a.x - tx) ** 2 + (a.z - tz) ** 2 - (b.t === 'lamp' ? 0 : 500) - (b.x - tx) ** 2 - (b.z - tz) ** 2);
    lamps.forEach((l, i) => { const p = on[i]; l.intensity = p ? 26 : 0; if (p) { center(p, l.position); l.position.y += TYPES[p.t].h * PLATE * .8; l.color.set(COLORS[p.c].k === 'glow' ? COLORS[p.c].h : '#ffc46b'); } });
  }

  // ---------- confetti ----------
  const BITS = 170, bits = new V.InstancedMesh(new V.BoxGeometry(.3, .3, .06), new V.MeshBasicMaterial(), BITS), bs = []; bits.frustumCulled = false; bits.count = 0; bits.setColorAt(0, colorOf[0]); scene.add(bits);
  function burst(pos, n = 60, power = 9) { for (let i = 0; i < n; i++) { if (bs.length >= BITS) bs.shift(); const a = Math.random() * 6.28; bs.push({ p: new V.Vector3(pos.x, pos.y, pos.z), v: new V.Vector3(Math.cos(a) * power * .5 * Math.random(), power * (.5 + Math.random() * .7), Math.sin(a) * power * .5 * Math.random()), c: Math.floor(Math.random() * 11), r: Math.random() * 6, l: 1.6 + Math.random() }); } }
  function tickBits(dt) {
    if (!bs.length) { bits.count = 0; return false; }
    for (let i = bs.length - 1; i >= 0; i--) { const b = bs[i]; b.l -= dt; if (b.l <= 0) { bs.splice(i, 1); continue; } b.v.y -= 13 * dt; b.v.multiplyScalar(1 - dt * .8); b.p.addScaledVector(b.v, dt); b.r += dt * 7; }
    bs.forEach((b, i) => { q0.setFromEuler(new V.Euler(b.r, b.r * .7, 0)); mt.compose(b.p, q0, s0.setScalar(Math.min(1, b.l * 2))); bits.setMatrixAt(i, mt); bits.setColorAt(i, colorOf[b.c]); });
    bits.count = bs.length; bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true; return true;
  }

  // ---------- small pictures for buttons ----------
  let tr, ts, tc, tg;
  function thumb(parts, cv, theta = .62) {
    if (!tr) { tr = new V.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); tr.setPixelRatio(1); ts = new V.Scene(); ts.add(new V.HemisphereLight('#fff', '#cdbfae', 2.1)); const l = new V.DirectionalLight('#fff', 2.6); l.position.set(-3, 7, 6); ts.add(l); tc = new V.PerspectiveCamera(20, 1, .1, 400); }
    tg = new V.Group(); const mats = {}, own = [];
    const mat = (k, f) => mats[k] || (own.push(mats[k] = f()), mats[k]);
    for (const [t, x, y, z, r, c] of parts) {
      const g = Shapes.get(t), C = COLORS[c], o = new V.Group(), add = (geo, m) => geo && o.add(new V.Mesh(geo, m));
      add(g.tint, mat('c' + c, () => std({ color: C.h, transparent: C.k === 'glass', opacity: C.k === 'glass' ? .62 : 1, emissive: C.k === 'glow' ? C.h : '#000', emissiveIntensity: .45 }))); add(g.fix, mat('f', () => std({ vertexColors: true }))); add(g.glow, mat('w', () => std({ color: '#a9dcf5' })));
      center({ t, x, y, z, r }, o.position); o.quaternion.copy(turn[r]); tg.add(o);
    }
    ts.add(tg); const box = new V.Box3().setFromObject(tg), sph = box.getBoundingSphere(new V.Sphere()), w = cv.width, h = cv.height; if (tr.domElement.width !== w || tr.domElement.height !== h) tr.setSize(w, h, false);
    const D = sph.radius / Math.sin(10 * Math.PI / 180) * (w < h ? h / w : 1) * .93; tc.aspect = w / h; tc.updateProjectionMatrix(); tc.position.set(sph.center.x + Math.sin(theta) * .86 * D, sph.center.y + .5 * D, sph.center.z + Math.cos(theta) * .86 * D); tc.lookAt(sph.center); tr.render(ts, tc);
    const x = cv.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(tr.domElement, 0, 0); ts.remove(tg); own.forEach(m => m.dispose());
  }

  let W = 1, H = 1, shift = 0;
  function resize(bottom = shift) { shift = bottom; W = innerWidth; H = innerHeight; ren.setSize(W, H, false); cam.aspect = W / H; cam.setViewOffset(W, H, 0, bottom / 2, W, H); cam.updateProjectionMatrix(); }
  // if the iPad can't keep up, draw a little less sharply
  let slow = 0; function pace(ms) { slow = ms > 30 ? slow + 1 : Math.max(0, slow - .5); if (slow > 45 && dpr > 1) { dpr = Math.max(1, dpr - .34); ren.setPixelRatio(dpr); resize(); slow = 0; } }
  function render(dt) {
    let busy = flush(); if (Math.abs(nt - look.night) > .001) { nt += Math.sign(look.night - nt) * Math.min(dt * 1.3, Math.abs(look.night - nt)); paint(); busy = true; }
    sky.position.copy(cam.position); stars.position.copy(cam.position); ren.render(scene, cam); return busy;
  }
  function snap(w, h, q = .82) { const c = document.createElement('canvas'); c.width = w; c.height = h; ren.render(scene, cam); const s = ren.domElement, k = Math.max(w / s.width, h / s.height); c.getContext('2d').drawImage(s, (w - s.width * k) / 2, (h - s.height * k) / 2, s.width * k, s.height * k); return c.toDataURL('image/jpeg', q); }
  return { cam, scene, canvas, addPiece, dropPiece, put, pose, tint, center, turn, flush, shade, loose, poseLoose, setLook, look, lightLamps, burst, tickBits, thumb, resize, render, pace, snap, get W() { return W; }, get H() { return H; } };
})();
