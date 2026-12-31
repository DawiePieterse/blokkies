// Blokkies: the 3D shape of every piece. A shape has up to three parts:
//   tint = takes the chosen colour, fix = always its own colours, glow = windows and lamps that light up at night.
const Shapes = (() => {
  const V = THREE, col = h => new V.Color(h);
  function merge(list, colored) {
    let n = 0; const gs = list.map(e => { const g = (colored ? e[0] : e), f = g.index ? g.toNonIndexed() : g; n += f.attributes.position.count; return f; });
    const P = new Float32Array(n * 3), M = new Float32Array(n * 3), C = colored ? new Float32Array(n * 3) : null; let o = 0;
    gs.forEach((g, i) => {
      P.set(g.attributes.position.array, o * 3); M.set(g.attributes.normal.array, o * 3);
      if (C) { const c = col(list[i][1]); for (let k = 0; k < g.attributes.position.count; k++) C.set([c.r, c.g, c.b], (o + k) * 3); }
      o += g.attributes.position.count;
    });
    const r = new V.BufferGeometry(); r.setAttribute('position', new V.BufferAttribute(P, 3)); r.setAttribute('normal', new V.BufferAttribute(M, 3)); if (C) r.setAttribute('color', new V.BufferAttribute(C, 3)); return r;
  }
  const ext = (shape, len, b, seg = 1, curve = 8) => new V.ExtrudeGeometry(shape, { depth: len - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: seg, curveSegments: curve }).translate(0, 0, b);
  const poly = pts => { const s = new V.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return s; };
  const G = .012; // hair gap between bricks, so that each one stays visible
  // box with bevelled edges; x, z = centre, y = bottom
  const bx = (w, h, d, x = 0, y = 0, z = 0, b = .055) => ext(poly([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]), h, Math.min(b, h / 3)).rotateX(-Math.PI / 2).translate(x, y, z);
  // a side profile [z, y] pulled out along x
  const prof = (pts, w, x = 0, b = .055) => ext(poly(pts.map(([z, y]) => [-z, y])), w, b).rotateY(Math.PI / 2).translate(x - w / 2, 0, 0);
  const cyl = (r1, r2, h, x = 0, y = 0, z = 0, s = 18) => new V.CylinderGeometry(r1, r2, h, s).translate(x, y + h / 2, z);
  const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, s = 14) => new V.SphereGeometry(r, s, Math.round(s * .7)).scale(sx, sy, sz).translate(x, y, z);
  const lathe = (pts, s = 22) => { const g = new V.LatheGeometry(pts.map(p => new V.Vector2(...p)), s); return g; };
  const stud = (x, y, z, r = .3, s = 14) => lathe([[r, 0], [r, .14], [r - .04, .18], [0, .18]], s).translate(x, y, z);
  const studs = (w, d, y, skip) => { const o = []; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if (!skip || !skip(i, j)) o.push(stud(i - w / 2 + .5, y, j - d / 2 + .5)); return o; };
  const tube = (R, r, y) => new V.TorusGeometry(R, r, 8, 20).rotateX(Math.PI / 2).translate(0, y, 0);

  const FUR = '#85684c', CREAM = '#ecd3a6', INK = '#17151a';
  const eyes = (x, y, z, r = .1) => [[ball(r, -x, y, z), INK], [ball(r, x, y, z), INK], [ball(r * .35, -x + r * .35, y + r * .4, z + r * .8), '#fff'], [ball(r * .35, x + r * .35, y + r * .4, z + r * .8), '#fff']];
  const make = {
    box: ({ w, d, h }) => ({ tint: [bx(w - G * 2, h * PLATE - G, d - G * 2), ...studs(w, d, h * PLATE - G)] }),
    slope: ({ w, d, h }) => { const H = h * PLATE - G, a = -d / 2 + G, b = d / 2 - G; return { tint: [prof([[a, 0], [b, 0], [b, .22], [a + 1, H], [a, H]], w - G * 2), ...studs(w, d, H, (i, j) => j > 0)] }; },
    round: ({ w, h }) => { const r = w / 2 - G * 2, H = h * PLATE - G; return { tint: [lathe([[r - .1, 0], [r - .1, .14], [r, .16], [r, H - .06], [r - .06, H], [0, H]]), ...studs(w, w, H, w > 1 ? null : null)] }; },
    cone: ({ w, h }) => { const r = w / 2 - G * 2, H = h * PLATE - G; return { tint: [lathe([[r - .06, 0], [r, .06], [r, .2], [.34, H - .04], [.3, H], [0, H]]), stud(0, H, 0, .26)] }; },
    dome: ({ w, h }) => { const r = w / 2 - G * 2, H = h * PLATE - G, p = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; p.push([Math.cos(a) * r, Math.sin(a) * H]); } return { tint: [lathe(p, 26)] }; },
    arch: ({ w, d, h }) => {
      const H = h * PLATE - G, s = new V.Shape(), W = w / 2 - G;
      s.moveTo(-W, 0); s.lineTo(-1, 0); s.lineTo(-1, .75); s.absarc(0, .75, 1, Math.PI, 0, true); s.lineTo(1, 0); s.lineTo(W, 0); s.lineTo(W, H); s.lineTo(-W, H); s.closePath();
      return { tint: [new V.ExtrudeGeometry(s, { depth: d - G * 2, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -d / 2 + G), ...studs(w, d, H)] };
    },
    window: ({ h }) => { const H = h * PLATE - G; return { tint: [bx(.16, H, .7, -.91), bx(.16, H, .7, .91), bx(1.7, .16, .7), bx(1.7, .16, .7, 0, H - .16), bx(.09, H - .2, .3, 0, .1), bx(1.7, .09, .3, 0, H / 2), ...studs(2, 1, H)], glow: [bx(1.68, H - .3, .1, 0, .15, 0, .01)] }; },
    door: ({ h }) => { const H = h * PLATE - G; return { tint: [bx(1.6, H - .16, .22, 0, 0, .06), bx(1.1, .75, .1, 0, .2, .17), ...studs(2, 1, H)], fix: [[bx(.18, H, .8, -.9), '#f5f5f1'], [bx(.18, H, .8, .9), '#f5f5f1'], [bx(1.98, .18, .8, 0, H - .18), '#f5f5f1'], [ball(.09, .6, 1.15, .24), '#ffcb14']], glow: [bx(1.1, .6, .1, 0, 1.35, .17, .02)] }; },
    fence: ({ h }) => { const H = h * PLATE - G; return { tint: [-1.75, -.6, .6, 1.75].map(x => bx(.24, H - .1, .24, x, 0, 0, .03)).concat([bx(3.9, .16, .16, 0, .35, 0, .03), bx(3.9, .2, .34, 0, H - .2), ...studs(4, 1, H)]) }; },
    wheels: ({ h }) => {
      const wh = s => [[new V.CylinderGeometry(.62, .62, .5, 22).rotateZ(Math.PI / 2).translate(s * 1.7, .6, 0), '#202126'], [new V.CylinderGeometry(.34, .34, .54, 6).rotateZ(Math.PI / 2).translate(s * 1.71, .6, 0), '#e9e9e4'], [new V.TorusGeometry(.5, .12, 6, 22).rotateY(Math.PI / 2).translate(s * 1.93, .6, 0), '#2c2d33']];
      return { tint: [bx(2.7, .5, 1.1, 0, .35), bx(3.96, .2, 1.96, 0, h * PLATE - G - .2, 0, .03), ...studs(4, 2, h * PLATE - G)], fix: [...wh(-1), ...wh(1)] };
    },
    lamp: ({ h }) => { const H = h * PLATE; return { tint: [lathe([[.42, 0], [.42, .15], [.14, .3], [.09, .5], [.09, H - .95], [.3, H - .8], [.3, H - .72], [0, H - .72]]), lathe([[.38, H - .22], [.38, H - .16], [.1, H - .02], [0, H]])], glow: [lathe([[.24, H - .74], [.33, H - .24], [0, H - .2]])] }; },
    flag: ({ h }) => {
      const H = h * PLATE, g = new V.BoxGeometry(1.5, .9, .05, 8, 1, 1).translate(.8, H - .55, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) + Math.sin(a.getX(i) * 3.4) * .13 * Math.min(1, a.getX(i))); g.computeVertexNormals();
      return { tint: [g], fix: [[cyl(.36, .4, .22), '#e9e9e4'], [cyl(.06, .06, H), '#e9e9e4'], [ball(.12, 0, H, 0), '#ffcb14']] };
    },
    flower: () => ({ tint: [0, 1, 2, 3, 4, 5].map(i => ball(.19, Math.cos(i * 1.047) * .25, .92, Math.sin(i * 1.047) * .25, 1, .55, 1, 8)), fix: [[cyl(.05, .06, .85, 0, 0, 0, 6), '#2b9a45'], [ball(.16, .2, .35, 0, 1.2, .3, .6, 8), '#2b9a45'], [ball(.16, -.2, .5, 0, 1.2, .3, .6, 8), '#2b9a45'], [ball(.17, 0, .97, 0, 1, .7, 1, 8), '#ffcb14']] }),
    tree: () => { const leaf = (r, x, y, z) => { const g = new V.IcosahedronGeometry(r, 1); g.translate(x, y, z); return g; }; return { tint: [leaf(.98, 0, 2.05, 0), leaf(.72, .28, 2.85, .1), leaf(.6, -.4, 2.7, -.2), leaf(.45, .05, 3.42, 0)], fix: [[lathe([[.42, 0], [.27, .35], [.22, 1.6], [0, 1.6]], 9), '#7b4627']] }; },
    tramp: () => ({ tint: [tube(.84, .13, .22)], fix: [[cyl(.8, .8, .1, 0, .2, 0, 24), '#202126'], [cyl(.34, .34, .02, 0, .3, 0, 20), '#ffcb14'], [cyl(.95, .95, .1, 0, 0, 0, 24), '#4b5059']] }),
    dassie: () => ({
      tint: [tube(.58, .15, 1.12), bx(.32, .5, .12, .34, .66, .66, .03), lathe([[.55, 2.02], [.56, 2.14], [.42, 2.3], [0, 2.34]]).translate(0, -.06, .02), bx(.8, .07, .5, 0, 1.98, .62, .03), stud(0, 2.26, 0, .26)],
      fix: [[ball(.88, 0, .7, -.16, 1, .82, 1.05), FUR], [ball(.6, 0, .62, .26, .9, .95, .85), CREAM], [ball(.7, 0, 1.52, .06, .98, .78, .98), FUR], [ball(.46, 0, 1.36, .56, .98, .72, 1), '#a07a58'], [ball(.1, 0, 1.52, .98, 1.4, .7, .8), INK],
        [bx(.14, .26, .08, -.08, .93, .93, .02), '#fff'], [bx(.14, .26, .08, .08, .93, .93, .02), '#fff'], [ball(.2, -.68, 1.62, -.1, .55, 1, .95), FUR], [ball(.2, .68, 1.62, -.1, .55, 1, .95), FUR], [ball(.12, -.76, 1.62, -.06, .5, 1, .95), '#c99a80'], [ball(.12, .76, 1.62, -.06, .5, 1, .95), '#c99a80'],
        [ball(.17, -.36, 1.74, .58, 1.1, .8, .6), CREAM], [ball(.17, .36, 1.74, .58, 1.1, .8, .6), CREAM], ...eyes(.36, 1.66, .68, .12), [ball(.24, -.42, .1, .5, 1, .45, 1.5), '#4b3a2e'], [ball(.24, .42, .1, .5, 1, .45, 1.5), '#4b3a2e'], [ball(.17, -.5, .72, .6, .8, 1.4, .9), FUR], [ball(.17, .5, .72, .6, .8, 1.4, .9), FUR]]
    }),
    pikkewyn: () => ({
      tint: [tube(.55, .14, 1.2), bx(.3, .5, .12, -.3, .76, .6, .03), lathe([[.42, 2.06], [.44, 2.16], [.3, 2.32], [0, 2.36]]).translate(0, -.04, 0), stud(0, 2.3, 0, .24)],
      fix: [[ball(.8, 0, .85, 0, .92, 1.02, .88), '#26272e'], [ball(.68, 0, .8, .22, .86, 1, .8), '#f7f5ee'], [ball(.58, 0, 1.65, 0, 1, .9, .95), '#26272e'], [ball(.36, -.2, 1.62, .3, 1, .95, .8), '#f7f5ee'], [ball(.36, .2, 1.62, .3, 1, .95, .8), '#f7f5ee'], [ball(.1, -.26, 1.92, .4, 1.3, .55, .8), '#f29aa8'], [ball(.1, .26, 1.92, .4, 1.3, .55, .8), '#f29aa8'],
        [new V.ConeGeometry(.15, .46, 10).rotateX(Math.PI / 2).translate(0, 1.56, .72), '#2f3037'], ...eyes(.22, 1.7, .57, .1), [ball(.3, -.34, .08, .42, 1, .3, 1.5), '#f57f1f'], [ball(.3, .34, .08, .42, 1, .3, 1.5), '#f57f1f'], [ball(.2, -.78, .9, .05, .5, 2.4, 1.2), '#26272e'], [ball(.2, .78, .9, .05, .5, 2.4, 1.2), '#26272e']]
    }),
    skaap: () => ({
      tint: [tube(.42, .12, 1.02).translate(0, 0, .42)],
      fix: [...[[0, .95, -.1, .72], [-.45, .95, -.35, .42], [.45, .95, -.35, .42], [-.45, .95, .15, .42], [.45, .95, .15, .42], [0, 1.4, -.35, .42], [0, 1.35, .15, .45], [0, .8, -.62, .4]].map(([x, y, z, r]) => [ball(r, x, y, z), '#f7f3e8']), [ball(.38, 0, 1.36, .66, .9, 1.05, .9), '#3a3036'], [ball(.25, 0, 1.8, .42, 1.2, .7, .9), '#f7f3e8'], [ball(.17, -.5, 1.42, .5, 1.4, .55, .7), '#3a3036'], [ball(.17, .5, 1.42, .5, 1.4, .55, .7), '#3a3036'],
        ...[-1, 1].flatMap(s => [[ball(.11, s * .16, 1.46, .95), '#fff'], [ball(.055, s * .15, 1.46, 1.05), INK]]), ...[[-.4, .3], [.4, .3], [-.4, -.5], [.4, -.5]].map(([x, z]) => [cyl(.13, .13, .5, x, 0, z, 10), '#3a3036'])]
    }),
    robot: () => ({
      tint: [bx(1.3, .9, .95, 0, .45, 0, .1), bx(1.05, .78, .85, 0, 1.45, 0, .1), bx(.26, .7, .34, -.8, .6, 0, .06), bx(.26, .7, .34, .8, .6, 0, .06), stud(-.25, 2.2, 0, .2), stud(.25, 2.2, 0, .2)],
      fix: [[cyl(.25, .25, .14, 0, 1.33, 0), '#4b5059'], [bx(.44, .46, .7, -.34, 0, .06), '#4b5059'], [bx(.44, .46, .7, .34, 0, .06), '#4b5059'], [bx(.84, .48, .08, 0, 1.6, .42, .02), '#202126'], [bx(.8, .5, .08, 0, .65, .48, .02), '#e9e9e4'], [ball(.08, -.22, .9, .56), '#e2312a'], [ball(.08, 0, .9, .56), '#ffcb14'], [ball(.08, .22, .9, .56), '#2b9a45'], [cyl(.03, .03, .3, 0, 2.2, 0, 6), '#a3a9b0'], [ball(.1, 0, 2.5, 0), '#e2312a']],
      glow: [ball(.12, -.2, 1.86, .5), ball(.12, .2, 1.86, .5), bx(.4, .06, .05, 0, 1.66, .49, .01)]
    }),
    // ---------- magic bricks ----------
    turbo: () => ({ tint: [pad()], fix: [[flat([[.15, .8], [-.55, -.1], [-.05, -.1], [-.2, -.8], [.55, .15], [.05, .15], [.4, .8]]), '#ffcb14']] }),
    katapult: () => ({ tint: [pad()], fix: [[flat([[0, -.85], [.7, -.1], [.28, -.1], [.28, .3], [-.28, .3], [-.28, -.1], [-.7, -.1]]), '#fff'], [bx(.56, .1, .16, 0, .3, -.45, .02), '#fff'], [bx(.56, .1, .16, 0, .3, -.72, .02), '#fff']] }),
    waaier: () => ({ tint: [prof([[-.98, 0], [.98, 0], [.98, .5], [-.98, .5]], 1.96), tube(.84, .12, .62)], fix: [[cyl(.8, .8, .06, 0, .5, 0, 24), '#202126'], ...[0, 1, 2, 3].map(i => [ball(.36, .4, 0, 0, 1, .12, .5, 10).rotateX(.35).rotateY(i * Math.PI / 2).translate(0, .62, 0), '#f5f5f1']), [ball(.15, 0, .66, 0), '#ffcb14']] }),
    poort: () => ({ tint: [tube(.76, .17, .2), tube(.42, .06, .26), ...[0, 1, 2, 3].map(i => ball(.13, Math.cos(i * Math.PI / 2 + .785) * 1.1 * .76, .36, Math.sin(i * Math.PI / 2 + .785) * 1.1 * .76))], fix: [[cyl(.96, .96, .1, 0, 0, 0, 26), '#33336b']], glow: [cyl(.7, .7, .14, 0, .08, 0, 26)] }),
    ys: () => ({ tint: [bx(3.96, .36, .14, 0, 0, -1.9, .02), bx(3.96, .36, .14, 0, 0, 1.9, .02), bx(.14, .36, 3.7, -1.9, 0, 0, .02), bx(.14, .36, 3.7, 1.9, 0, 0, .02)], fix: [[bx(3.7, .36, 3.7, 0, 0, 0, .02), '#a8e2f6'], ...[[-.8, -.6, 1.5, .5], [.7, .5, 1.7, .5], [.2, -1.2, .9, .5], [-1, 1.1, 1, .5]].map(([x, z, l, r]) => [new V.BoxGeometry(l, .02, .09).rotateY(r).translate(x, .37, z), '#f4fdff'])] }),
    verdwyn: () => ({ tint: [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]].map(([x, z], i) => bx(.86, .3, .86, x, .06, z, .08).rotateY((i % 2 ? 1 : -1) * .035)), fix: [[bx(1.5, .1, 1.5, 0, 0, 0, .02), '#4b5059']] }),
    musiek: () => ({ tint: [bx(1.86, .28, 1.86, 0, .1, 0, .08)], fix: [[bx(1.96, .16, 1.96, 0, 0, 0, .02), '#202126'], [ball(.24, -.2, .4, .4, 1.25, .25, .9), '#fff'], [bx(.09, .06, 1, .05, .38, -.06, .01), '#fff'], [bx(.42, .06, .16, .22, .38, -.5, .01).rotateY(0), '#fff']] }),
    disco: () => ({ tint: [[-.48, -.48], [.48, -.48], [-.48, .48], [.48, .48]].map(([x, z]) => bx(.86, .28, .86, x, .1, z, .04)), fix: [[bx(1.96, .26, 1.96, 0, 0, 0, .03), '#202126']] }),
    vuurwerk: ({ h }) => { const H = h * PLATE; return { tint: [cyl(.3, .3, 1.25, 0, .6, 0, 16)], fix: [[cyl(.05, .05, .7, .2, 0, -.2, 6), '#7b4627'], [cyl(.36, .42, .14), '#4b5059'], [cyl(.05, .05, .6), '#7b4627'], [cyl(.02, .42, .55, 0, 1.85, 0, 16), '#ffcb14'], [cyl(.315, .315, .16, 0, .85, 0, 16), '#fff'], [cyl(.315, .315, .16, 0, 1.4, 0, 16), '#fff']] }; },
    skatkis: () => { const lid = new V.CylinderGeometry(.68, .68, 1.8, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2); lid.computeBoundingBox(); if (lid.boundingBox.min.y < -.1) lid.rotateX(Math.PI); return { tint: [lid.translate(0, .86, 0), bx(1.8, .08, 1.36, 0, .8, 0, .01)], fix: [[bx(1.84, .82, 1.4, 0, 0, 0, .04), '#7b4627'], ...[-.6, .6].flatMap(x => [[bx(.18, .86, 1.48, x, 0, 0, .02), '#ffcb14'], [new V.CylinderGeometry(.72, .72, .18, 20).rotateZ(Math.PI / 2).translate(x, .86, 0), '#ffcb14']]), [bx(.34, .4, .12, 0, .62, .72, .03), '#ffcb14'], [ball(.07, 0, .82, .79), INK]] }; },
    oe: ({ w, d, h }) => ({ tint: make.box({ w, d, h }).tint, fix: [-.47, .47].flatMap(x => [[ball(.42, x, .62, .4, 1, 1, .5), '#fff'], [ball(.21, x * .82, .6, .58, 1, 1, .45), INK], [ball(.07, x * .82 + .07, .69, .68), '#fff']]) }),
    mond: ({ w, d, h }) => ({ tint: make.box({ w, d, h }).tint, fix: [[bx(1.6, .7, .1, 0, .24, .5, .03), INK], [ball(.36, 0, .36, .53, 1.3, .5, .2), '#e8505a'], ...[-.56, -.19, .19, .56].map(x => [bx(.3, .24, .08, x, .7, .55, .03), '#fff'])] }),
  };
  function pad() { return bx(1.96, .3, 1.96, 0, 0, 0, .06); }
  function flat(pts) { return ext(poly(pts), .1, .02).rotateX(-Math.PI / 2).translate(0, .3, 0); } // a sign lying on a pad; up in the drawing = back
  const cache = {};
  function get(id) {
    if (cache[id]) return cache[id];
    const m = make[TYPES[id].shape](TYPES[id]);
    return cache[id] = { tint: m.tint && merge(m.tint), fix: m.fix && merge(m.fix, true), glow: m.glow && merge(m.glow) };
  }
  return { get, stud, merge };
})();
