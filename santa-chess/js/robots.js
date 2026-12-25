import { THREE, V3, G as G0, Part, MAT, MATW, MATT, MODELS, grp, damp, ease, clamp, glow, shape, lerp } from './gfx.js';
import { P, N, B, R, Q, K, type, color } from './chess.js';

// 초고화질: 곡면을 촘촘하게 나누고, 깎은 윤곽선을 부드럽게 다듬는다
const n2 = (n, k = 1.5) => n > 8 ? Math.round(n * k) : n;
const round = (P, it = 1) => { for (let k = 0; k < it; k++) { const o = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(a[0] - b[0], a[1] - b[1]), t = Math.min(.25, .012 / (L + 1e-6)), m = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; if (L < 1e-5) continue; if (i) o.push(m(t)); if (i < P.length - 2) o.push(m(1 - t)); } o.push(P.at(-1)); P = o; } return P; };
const G = { ...G0, box: (x, y, z, r, s = 2) => G0.box(x, y, z, r, s + 1), sph: (r, w = 20, h = 14, ...a) => G0.sph(r, n2(w), n2(h), ...a), cyl: (a, b, h, n = 24, ...r) => G0.cyl(a, b, h, n2(n, 1.9), ...r), tor: (R, r, a = 10, b = 32, ...c) => G0.tor(R, r, a, n2(b, 1.9), ...c), cap: (r, h, a = 6, b = 14) => G0.cap(r, h, a + 1, n2(b)), lathe: (p, n = 36) => G0.lathe(round(p), n2(n, 1.8)), ext: (s, d, b, g = 2) => G0.ext(s, d, b, g + 2) };
export const TEAM = [
  { a: '#fbeccb', b: '#2f74d8', d: '#6a4a34', g: '#f5b92e', eye: '#3fd8ff', wood: '#e0b06a', glow: 0x4fdcff, name: '밝은 편' },
  { a: '#5e3a2b', b: '#a3202c', d: '#1d1312', g: '#c9803e', eye: '#ff4a2a', wood: '#6a3820', glow: 0xff5a30, name: '어두운 편' },
];
// ---------- 나무 말 (선물 속 체스 말 모양) ----------
const PROF = {
  base: s => [[0, 0], [.33 * s, 0], [.345 * s, .03], [.345 * s, .08], [.32 * s, .115], [.27 * s, .13], [.275 * s, .165], [.23 * s, .2]],
  [P]: [[.15, .27], [.1, .42], [.088, .55], [.15, .565], [.155, .595], [.09, .62], [.12, .655], [.155, .72], [.16, .78], [.14, .85], [.08, .905], [0, .92]],
  [R]: [[.185, .3], [.16, .48], [.15, .66], [.2, .69], [.21, .73], [.215, .75], [.225, .93], [.225, .93], [.16, .93], [.16, .87], [0, .87]],
  [B]: [[.17, .3], [.115, .5], [.1, .72], [.18, .735], [.185, .765], [.11, .79], [.115, .82], [.155, .89], [.165, .97], [.13, 1.07], [.06, 1.16], [.035, 1.18], [.045, 1.215], [.03, 1.25], [0, 1.26]],
  [Q]: [[.19, .3], [.125, .55], [.11, .86], [.2, .88], [.205, .91], [.12, .94], [.125, .97], [.175, 1.1], [.2, 1.2], [.17, 1.2], [.13, 1.17], [.1, 1.22], [.045, 1.27], [.055, 1.3], [.035, 1.345], [0, 1.35]],
  [K]: [[.2, .3], [.14, .55], [.12, .92], [.215, .94], [.22, .975], [.13, 1.0], [.135, 1.04], [.18, 1.2], [.185, 1.26], [.12, 1.3], [.05, 1.33], [0, 1.34]],
};
const cacheW = {};
export function woodGeo(t, c) {
  const k = t + '_' + c; if (cacheW[k]) return cacheW[k];
  const p = new Part(), T = TEAM[c], col = T.wood, o = { q: .36, k: c ? 'turnW' : 'turnM' }, s = t === P ? .86 : t === K || t === Q ? 1.05 : 1;
  const body = t === N ? [[.2, .24], [.21, .27], [0, .27]] : PROF[t]; p.add(G.lathe([...PROF.base(s), ...body], 36), col, o);
  p.add(G.cyl(.32 * s, .32 * s, .02, 28), '#2f6b4a', { p: [0, -.004, 0], q: 1 });
  if (t === R) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; p.add(G.box(.13, .11, .075, .015), col, { p: [Math.sin(a) * .19, .97, Math.cos(a) * .19], r: [0, a, 0], ...o }); }
  if (t === Q) for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; p.add(G.sph(.034, 8, 6), col, { p: [Math.sin(a) * .185, 1.21, Math.cos(a) * .185], ...o }); }
  if (t === K) { p.add(G.box(.055, .2, .05, .012), col, { p: [0, 1.42, 0], ...o }); p.add(G.box(.15, .055, .05, .012), col, { p: [0, 1.43, 0], ...o }); }
  if (t === N) { const g = MODELS.hKnight.clone(); g.deleteAttribute('aM'); g.deleteAttribute('color'); p.add(g, col, { p: [0, .44, -.02], s: .5, ...o }); p.mir(G.sph(.022, 8, 6), '#1a0f0a', { p: [.13, .92, .13], q: .2 }); }
  return cacheW[k] = p.geo();
}
// ---------- 로봇 ----------
const cacheR = {};
function build(t, c) {
  const k = t + '_' + c; if (cacheR[k]) return cacheR[k];
  const T = TEAM[c], A = { m: .25, q: .32 }, D = { m: .6, q: .4 }, Y = { m: .9, q: .22 }, E = { e: 2.6, q: .4 };
  const parts = {}, mk = (n, x, y, z) => (parts[n] = { p: new Part(), at: [x, y, z] }).p;
  const S = { [P]: .88, [N]: 1, [B]: 1, [R]: 1, [Q]: 1.03, [K]: 1.06 }[t];
  const base = mk('base', 0, 0, 0); base.add(G.lathe([[0, 0], [.33 * S, 0], [.345 * S, .03], [.345 * S, .075], [.31 * S, .11], [0, .11]], 32), T.wood, { q: .36, k: c ? 'turnW' : 'turnM' }); base.add(G.tor(.3 * S, .014, 6, 32), T.eye, { p: [0, .112, 0], r: [Math.PI / 2, 0, 0], e: 1.8 });
  const legs = (p, y, w, h, r) => { p.mir(G.box(w, h, w * 1.1, .03), T.a, { p: [r, y + h / 2 + .06, .0], ...A }); p.mir(G.box(w * 1.15, .09, w * 1.7, .03), T.b, { p: [r, y + .05, .035], ...A }); p.mir(G.sph(w * .5, 12, 8), T.d, { p: [r, y + h + .06, 0], ...D }); };
  const eyes = (p, x, y, z, w = .05, h = .06) => p.mir(G.cap(w * .5, h * .4, 4, 10), T.eye, { p: [x, y, z], ...E });
  if (t === P) {
    const b = mk('body', 0, .11, 0); legs(b, 0, .1, .1, .1); b.add(G.lathe([[0, .2], [.13, .2], [.17, .26], [.165, .38], [.1, .47], [0, .48]], 24), T.a, A); b.add(G.tor(.155, .022, 8, 24), T.g, { p: [0, .29, 0], r: [Math.PI / 2, 0, 0], ...Y }); b.add(G.cyl(.045, .045, .03, 16), T.eye, { p: [0, .37, .158], r: [Math.PI / 2 - .15, 0, 0], ...E });
    const h = mk('head', 0, .6, 0); h.add(G.sph(.17, 26, 20), T.a, { p: [0, .13, 0], ...A }); h.add(G.sph(.175, 26, 12, 0, 7, 0, 1.25), T.b, { p: [0, .14, -.005], ...A }); h.add(G.tor(.168, .017, 8, 28), T.g, { p: [0, .19, 0], r: [Math.PI / 2, 0, 0], ...Y }); h.add(G.box(.23, .09, .06, .03), '#141a24', { p: [0, .115, .14], q: .15 }); eyes(h, .05, .118, .172); h.add(G.box(.03, .1, .16, .012), T.g, { p: [0, .315, -.01], ...Y });
    const l = mk('armL', .2, .45, 0); l.add(G.sph(.065, 14, 10), T.b, A); l.add(G.cap(.036, .09), T.d, { p: [.02, -.09, .03], r: [-.4, 0, 0], ...D }); l.add(G.cyl(.17, .17, .035, 26), T.b, { p: [.04, -.1, .15], r: [Math.PI / 2, 0, 0], ...A }); l.add(G.tor(.16, .022, 8, 26), T.g, { p: [.04, -.1, .165], ...Y }); l.add(G.ico(.055), T.eye, { p: [.04, -.1, .175], s: [1, 1, .5], e: 1.4 });
    const r = mk('armR', -.2, .45, 0); r.add(G.sph(.065, 14, 10), T.b, A); r.add(G.cap(.036, .09), T.d, { p: [-.02, -.09, .03], r: [-.4, 0, 0], ...D }); r.add(G.cyl(.016, .016, .62, 10), T.d, { p: [-.03, -.02, .09], ...D }); r.add(G.cone(.045, .15, 8), T.eye, { p: [-.03, .36, .09], e: 1.6, m: .4, q: .2 }); r.add(G.sph(.045, 12, 8), T.g, { p: [-.03, -.15, .09], ...Y });
  }
  if (t === R) {
    const b = mk('body', 0, .1, 0); b.mir(G.box(.15, .2, .56, .07, 3), T.d, { p: [.21, .12, 0], ...D }); for (let i = -2; i <= 2; i++) b.mir(G.cyl(.055, .055, .16, 14), T.g, { p: [.215, .11, i * .11], r: [0, 0, Math.PI / 2], ...Y });
    b.add(G.lathe([[0, .16], [.21, .16], [.225, .2], [.19, .28], [.18, .52], [.2, .56], [0, .56]], 28), T.a, A); for (let i = 0; i < 3; i++) b.add(G.box(.09, .055, .02, .008), T.b, { p: [(i % 2 ? .06 : -.05), .3 + i * .085, .185], ...A }); b.add(G.box(.11, .15, .03, .02), T.g, { p: [0, .3, .2], ...Y }); b.add(G.box(.06, .09, .03, .015), T.eye, { p: [0, .3, .212], ...E });
    const h = mk('head', 0, .66, 0); h.add(G.lathe([[0, 0], [.19, 0], [.235, .06], [.24, .22], [.2, .22], [.2, .17], [0, .17]], 30), T.a, A); for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * Math.PI * 2; h.add(G.box(.13, .11, .06, .014), T.b, { p: [Math.sin(a) * .21, .26, Math.cos(a) * .21], r: [0, a, 0], ...A }); } h.add(G.box(.26, .085, .06, .03), '#141a24', { p: [0, .115, .215], q: .15 }); eyes(h, .06, .117, .243, .055, .055); h.add(G.tor(.238, .014, 6, 30), T.g, { p: [0, .05, 0], r: [Math.PI / 2, 0, 0], ...Y });
    for (const [n, s] of [['armL', 1], ['armR', -1]]) { const a = mk(n, s * .26, .55, 0); a.add(G.sph(.1, 16, 12), T.b, A); a.add(G.cyl(.065, .075, .3, 18), T.a, { p: [s * .02, -.01, .16], r: [Math.PI / 2, 0, 0], ...A }); a.add(G.tor(.07, .02, 8, 20), T.g, { p: [s * .02, -.01, .31], ...Y }); a.add(G.cyl(.045, .045, .02, 16), T.eye, { p: [s * .02, -.01, .315], r: [Math.PI / 2, 0, 0], e: 1.6 }); }
  }
  if (t === N) {
    const b = mk('body', 0, .3, 0); b.add(G.box(.27, .25, .5, .1, 4), T.a, { p: [0, .12, -.02], ...A }); b.add(G.box(.29, .1, .24, .04), T.b, { p: [0, .22, -.05], ...A }); b.add(G.box(.12, .12, .1, .04), T.g, { p: [0, .13, .24], ...Y }); b.add(G.cyl(.03, .03, .02, 14), T.eye, { p: [0, .13, .295], r: [Math.PI / 2, 0, 0], ...E });
    b.mir(G.cyl(.05, .065, .2, 14), T.d, { p: [.1, .16, -.3], r: [1.2, 0, 0], ...D }); b.mir(G.cyl(.042, .05, .03, 14), T.eye, { p: [.1, .115, -.41], r: [1.2, 0, 0], e: 1.7 }); b.add(G.tube([[0, .2, -.26], [0, .3, -.36], [0, .22, -.46], [0, .06, -.48]], .035, 16, 6), T.g, Y);
    const h = mk('head', 0, .5, .17); h.add(G.box(.18, .42, .2, .06, 3), T.a, { p: [0, .14, .02], r: [.35, 0, 0], ...A }); h.add(G.box(.19, .2, .27, .06, 3), T.a, { p: [0, .37, .13], r: [.25, 0, 0], ...A }); h.add(G.box(.15, .14, .2, .05, 3), T.b, { p: [0, .3, .3], r: [.35, 0, 0], ...A }); h.mir(G.cone(.045, .15, 8), T.g, { p: [.065, .52, .05], ...Y }); h.mir(G.box(.02, .05, .085, .01), T.eye, { p: [.095, .4, .18], r: [.25, 0, 0], ...E }); h.mir(G.sph(.017, 8, 6), '#1a1210', { p: [.045, .3, .405] });
    for (let i = 0; i < 5; i++) h.add(G.box(.05, .11, .1, .02), T.g, { p: [0, .5 - i * .1, .02 - i * .045], r: [-.5 + i * .04, 0, 0], ...Y });
    for (const [n, x, z] of [['legA', .11, .17], ['legB', -.11, .17], ['legC', .11, -.18], ['legD', -.11, -.18]]) { const l = mk(n, x, .35, z); l.add(G.sph(.065, 12, 10), T.b, A); l.add(G.box(.075, .16, .085, .025), T.a, { p: [0, -.09, 0], ...A }); l.add(G.box(.095, .085, .12, .03), T.d, { p: [0, -.19, .01], ...D }); }
  }
  if (t === B) {
    const b = mk('body', 0, .16, 0); b.add(G.lathe([[0, .02], [.1, .02], [.24, .06], [.2, .2], [.13, .4], [.15, .5], [.1, .56], [0, .57]], 28), T.a, A); b.add(G.tor(.215, .02, 8, 30), T.g, { p: [0, .09, 0], r: [Math.PI / 2, 0, 0], ...Y }); b.add(G.cone(.09, .14, 16), T.eye, { p: [0, -.02, 0], r: [Math.PI, 0, 0], e: 1.1 }); b.add(G.box(.07, .32, .03, .012), T.b, { p: [0, .27, .165], r: [-.2, 0, 0], ...A }); b.add(G.ico(.045), T.eye, { p: [0, .45, .145], e: 1.8 }); b.add(G.lathe([[.1, .46], [.21, .55], [.2, .57], [.1, .52]], 24), T.b, A);
    const h = mk('head', 0, .74, 0); h.add(G.lathe([[0, 0], [.1, .0], [.155, .07], [.165, .16], [.135, .29], [.07, .42], [.03, .47], [0, .48]], 28), T.a, A); h.add(G.sph(.042, 14, 10), T.g, { p: [0, .5, 0], ...Y }); h.add(G.box(.2, .075, .06, .028), '#141a24', { p: [0, .12, .135], q: .15 }); eyes(h, .046, .122, .163, .045, .05); h.add(G.box(.035, .24, .05, .012), T.g, { p: [.05, .31, .1], r: [-.42, 0, -.6], ...Y }); h.add(G.tor(.162, .014, 6, 26), T.g, { p: [0, .19, 0], r: [Math.PI / 2, 0, 0], ...Y });
    const l = mk('armL', .19, .67, 0); l.add(G.sph(.062, 14, 10), T.b, A); l.add(G.cap(.034, .16), T.a, { p: [.04, -.12, .05], r: [-.45, 0, .2], ...A }); l.add(G.sph(.045, 12, 8), T.g, { p: [.06, -.21, .11], ...Y });
    const r = mk('armR', -.19, .67, 0); r.add(G.sph(.062, 14, 10), T.b, A); r.add(G.cap(.034, .16), T.a, { p: [-.04, -.12, .05], r: [-.45, 0, -.2], ...A }); r.add(G.cyl(.018, .018, .95, 10), T.d, { p: [-.07, -.06, .12], ...D }); r.add(G.tor(.075, .02, 8, 22), T.g, { p: [-.07, .47, .12], ...Y }); r.add(G.ico(.055, 1), T.eye, { p: [-.07, .47, .12], e: 2 });
  }
  if (t === Q) {
    const b = mk('body', 0, .14, 0); b.add(G.lathe([[0, 0], [.15, 0], [.27, .05], [.235, .2], [.14, .42], [.105, .52], [.15, .63], [.14, .72], [.07, .77], [0, .78]], 32), T.a, A); for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * Math.PI * 2; b.add(G.box(.07, .33, .025, .012), T.b, { p: [Math.sin(a) * .215, .2, Math.cos(a) * .215], r: [-.32, a, 0], ord: 'YXZ', ...A }); } b.add(G.tor(.255, .02, 8, 32), T.g, { p: [0, .06, 0], r: [Math.PI / 2, 0, 0], ...Y }); b.add(G.tor(.11, .022, 8, 26), T.g, { p: [0, .51, 0], r: [Math.PI / 2, 0, 0], ...Y }); b.add(G.ico(.05), T.eye, { p: [0, .64, .135], e: 2 });
    const h = mk('head', 0, .94, 0); h.add(G.sph(.135, 24, 18), T.a, { p: [0, .11, 0], ...A }); h.add(G.box(.2, .07, .06, .028), '#141a24', { p: [0, .11, .105], q: .15 }); eyes(h, .045, .112, .134, .045, .05); h.add(G.cyl(.15, .115, .08, 24, 1, true), T.g, { p: [0, .22, 0], ...Y }); h.add(G.cyl(.14, .108, .078, 24, 1, true), T.g, { p: [0, .22, 0], s: [-1, 1, 1], ...Y }); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; h.add(G.cone(.032, .13, 6), T.g, { p: [Math.sin(a) * .145, .31, Math.cos(a) * .145], ...Y }); h.add(G.sph(.021, 8, 6), T.eye, { p: [Math.sin(a) * .145, .385, Math.cos(a) * .145], e: 1.6 }); } h.add(G.ico(.05), '#ff5f8a', { p: [0, .25, .145], e: .7, q: .1 }); h.mir(G.box(.03, .11, .09, .015), T.g, { p: [.14, .11, 0], ...Y });
    for (const [n, s] of [['armL', 1], ['armR', -1]]) { const a = mk(n, s * .175, .84, 0); a.add(G.sph(.058, 14, 10), T.g, Y); a.add(G.cap(.031, .17), T.a, { p: [s * .035, -.13, .04], r: [-.4, 0, s * .2], ...A }); a.add(G.sph(.042, 12, 8), T.b, { p: [s * .055, -.24, .1], ...A }); if (s < 0) { a.add(G.box(.035, .5, .012, .006), T.eye, { p: [-.06, .02, .2], r: [.55, 0, 0], e: 1.5, m: .5, q: .1 }); a.add(G.box(.13, .025, .04, .01), T.g, { p: [-.06, -.21, .07], r: [.55, 0, 0], ...Y }); } }
    const wing = shape([[0, 0], [.16, .12], [.42, .42], [.36, .2], [.46, .18], [.32, .02], [.38, -.06], [.2, -.1], [.02, -.08]]);
    for (const [n, s] of [['wingL', 1], ['wingR', -1]]) { const w = mk(n, s * .06, .72, -.13); w.add(G.ext(wing, .02, .008, 1), T.b, { s: [s, 1, 1], ...A }); w.add(G.ext(wing, .024, .008, 1), T.eye, { p: [s * .04, .03, 0], s: [s * .6, .6, 1], e: .9 }); }
  }
  if (t === K) {
    const b = mk('body', 0, .11, 0); legs(b, 0, .14, .16, .125); b.add(G.box(.32, .12, .23, .05, 3), T.b, { p: [0, .31, 0], ...A }); b.add(G.box(.42, .33, .28, .09, 4), T.a, { p: [0, .52, 0], ...A }); b.add(G.box(.2, .2, .05, .03), T.g, { p: [0, .55, .135], ...Y }); b.add(G.ico(.06, 0), T.eye, { p: [0, .55, .17], s: [1, 1.2, .6], e: 2 }); b.add(G.box(.13, .06, .04, .015), T.g, { p: [0, .32, .115], ...Y });
    const cape = new Part(); const h = mk('head', 0, .8, 0); h.add(G.box(.25, .23, .23, .07, 4), T.a, { p: [0, .13, 0], ...A }); h.add(G.box(.21, .08, .06, .028), '#141a24', { p: [0, .14, .1], q: .15 }); eyes(h, .05, .142, .13, .05, .05); h.add(G.box(.09, .05, .04, .015), T.g, { p: [0, .055, .115], ...Y }); h.add(G.cyl(.165, .135, .1, 24, 1, true), T.g, { p: [0, .29, 0], ...Y }); h.add(G.cyl(.155, .128, .098, 24, 1, true), '#b01a2a', { p: [0, .29, 0], s: [-1, 1, 1] }); h.add(G.sph(.13, 20, 10, 0, 7, 0, 1.6), '#b01a2a', { p: [0, .3, 0], s: [1, .75, 1], q: .8 }); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; h.add(G.box(.05, .1, .025, .01), T.g, { p: [Math.sin(a) * .158, .36, Math.cos(a) * .158], r: [0, a, 0], ...Y }); } h.add(G.box(.045, .19, .045, .01), T.g, { p: [0, .48, 0], ...Y }); h.add(G.box(.14, .045, .045, .01), T.g, { p: [0, .5, 0], ...Y }); h.add(G.ico(.03), T.eye, { p: [0, .5, .025], e: 2 });
    for (const [n, s] of [['armL', 1], ['armR', -1]]) { const a = mk(n, s * .27, .74, 0); a.add(G.box(.17, .14, .2, .06, 3), T.b, { p: [s * .02, .02, 0], ...A }); a.add(G.tor(.075, .015, 6, 20), T.g, { p: [s * .03, .085, 0], r: [Math.PI / 2, 0, 0], ...Y }); a.add(G.box(.09, .2, .1, .035), T.a, { p: [s * .03, -.15, .02], r: [-.25, 0, 0], ...A }); a.add(G.box(.1, .09, .11, .03), T.d, { p: [s * .03, -.27, .06], ...D }); if (s < 0) { a.add(G.box(.06, .62, .018, .008), T.eye, { p: [-.03, .13, .09], e: 1.1, m: .5, q: .1 }); a.add(G.box(.2, .04, .05, .015), T.g, { p: [-.03, -.2, .09], ...Y }); a.add(G.cyl(.02, .02, .12, 10), T.d, { p: [-.03, -.27, .09], ...D }); a.add(G.cone(.04, .08, 4), T.eye, { p: [-.03, .47, .09], s: [1, 1, .3], e: 1.1 }); } }
    const cp = mk('cape', 0, .78, -.15); cp.add(G.plane(.5, .62, 8, 10), c ? '#8a2a18' : '#2158c4', { p: [0, -.31, -.03], q: .8, fn: (x, y, z, q) => q }); cp.add(G.plane(.5, .62, 8, 10), c ? '#8a2a18' : '#2158c4', { p: [0, -.31, -.035], r: [0, Math.PI, 0], q: .8 });
    for (const [n, i] of [['cape', 0]]) { const q = cp.P; for (let j = 0; j < q.length; j += 3) { const u = -q[j + 1] / .62; q[j] *= .75 + u * .45; q[j + 2] -= u * u * .12 + Math.sin(q[j] * 22) * .018 * u; } }
  }
  const out = {}; for (const n in parts) out[n] = { g: parts[n].p.geo(), at: parts[n].at }; return cacheR[k] = out;
}
export class Robot {
  constructor(code, wood = false) {
    this.code = code; this.t = type(code); this.c = color(code); this.root = new THREE.Group(); this.T = Math.random() * 9; this.act = null; this.k = 1; // k: 1 로봇, 0 나무
    this.w = new THREE.Mesh(woodGeo(this.t, this.c), MATW); this.w.castShadow = this.w.receiveShadow = true; this.root.add(this.w);
    this.r = grp(this.root); this.p = {}; const B0 = build(this.t, this.c);
    for (const n in B0) { const g = grp(this.r, ...B0[n].at), m = new THREE.Mesh(B0[n].g, n === 'base' ? MATW : MATT); m.castShadow = true; m.receiveShadow = n === 'base'; g.add(m); this.p[n] = g; g.userData.at = V3(...B0[n].at); }
    this.root.rotation.y = this.c ? 0 : Math.PI; this.mode(wood ? 0 : 1); this.happy = 0; this.run = 0;
  }
  mode(k) { this.k = k; this.w.visible = k < .02; this.r.visible = !this.w.visible; if (this.r.visible) this.fold(k); else this.w.scale.setScalar(1); return this; }
  fold(k) { // 부품이 차례로 펼쳐지는 변신
    const ks = Object.keys(this.p); ks.forEach((n, i) => { const u = clamp((k * 1.6 - i * .6 / ks.length)), e = u >= 1 ? 1 : Math.max(.001, ease.back(u)), g = this.p[n], a = g.userData.at; g.scale.setScalar(e); g.position.set(a.x * e, a.y * (.55 + .45 * e), a.z * e); g.userData.sp = (1 - u) * 4; });
  }
  update(dt) {
    this.T += dt; if (!this.r.visible) return; const T = this.T, s = Math.sin, p = this.p, t = this.t, run = this.run, hp = this.happy;
    if (this.k < 1) return; const y = n => p[n].userData.at.y; const at = this.act; // act: {n:'attack', u:0..1}
    const br = s(T * 2.2) * .008; const a = at ? at.u : 0, wind = at ? smoothstepUp(a) : 0;
    p.head.position.y = y('head') + br * 1.6 + hp * Math.abs(s(T * 9)) * .03; p.head.rotation.y = s(T * .7) * .22 * (1 - run); p.head.rotation.x = run * .12;
    if (p.body) p.body.position.y = y('body') + br + (t === B || t === Q ? .035 + s(T * 2) * .02 : 0) + run * Math.abs(s(T * 13)) * .04;
    if (t === B || t === Q) p.head.position.y += .035 + s(T * 2) * .02;
    const L = p.armL, Rr = p.armR;
    if (L) { L.position.y = y('armL') + br * 1.4; Rr.position.y = y('armR') + br * 1.4; L.rotation.x = s(T * 2.2) * .05 + run * s(T * 13) * .5 - hp * 2.4; Rr.rotation.x = -s(T * 2.2) * .05 - run * s(T * 13) * .5 - hp * 2.4; L.rotation.z = hp * .3; Rr.rotation.z = -hp * .3; }
    if (t === N) { p.legA.rotation.x = p.legD.rotation.x = run * s(T * 14) * .8; p.legB.rotation.x = p.legC.rotation.x = -run * s(T * 14) * .8; p.head.rotation.x = s(T * 1.8) * .05 + run * .1; if (at) { this.r.rotation.x = -wind * .55; } else this.r.rotation.x = 0; }
    if (t === Q) { const f = s(T * (run ? 16 : 2.5)) * (run ? .5 : .14); p.wingL.rotation.y = f + .25; p.wingR.rotation.y = -f - .25; p.wingL.position.y = p.wingR.position.y = y('wingL') + .035 + s(T * 2) * .02; }
    if (p.cape) p.cape.rotation.x = .08 + s(T * 2) * .05 + run * .5;
    if (t === R && at) { L.position.z = Rr.position.z = -wind * .12; } else if (t === R) { L.position.z = Rr.position.z = 0; L.rotation.x = Rr.rotation.x = -hp * 1.2; }
    if (at && t !== N && t !== R) { Rr.rotation.x = t === P ? lerp(-1.5, -1.45, wind) : -2.6 + wind * 2.4; if (t === P) Rr.position.z = wind * .28; else if (t === B) Rr.rotation.x = -.9; } else if (Rr && t !== R) Rr.position.z = 0;
  }
}
const smoothstepUp = a => a < .35 ? 0 : a < .55 ? (a - .35) / .2 : 1 - (a - .55) / .45;
