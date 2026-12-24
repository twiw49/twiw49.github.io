import { THREE, V3, G, Part, MAT, model, grp, damp, lerp, clamp, glow } from './gfx.js'; import { eye, setEye } from './eyes.js';

const mouthMat = new THREE.MeshStandardMaterial({ color: 0x5a1418, roughness: .6 });
class Actor {
  constructor() { this.root = new THREE.Group(); this.t = Math.random() * 9; this.pose = 'idle'; this.J = {}; this.cur = {}; this.mouth = 0; this.blink = 2; this.happy = false; this.look = null; this.sleep = false; }
  set(p) { this.pose = p; return this; }
  snap() { this.update(0, 1e3); return this; }
  joint(k, target, l, dt) { this.cur[k] = this.cur[k] === undefined ? target : damp(this.cur[k], target, l, dt); return this.cur[k]; }
  apply(P, dt, l = 7) {
    const D = this.base; for (const k in D) { const [o, ax] = this.map[k]; o.rotation[ax] = this.joint(k, P[k] ?? D[k], l, dt); }
  }
  eyes(dt) { // 깜빡임, 눈웃음, 작은 시선 이동
    this.blink -= dt; if (this.blink < -.16) this.blink = 1.8 + Math.random() * 3.4; const bl = this.blink < 0 ? Math.abs(this.blink + .08) / .08 : 1, o = this.lid = damp(this.lid ?? 1, this.sleep ? 0 : 1, 9, dt); this.sm_ = damp(this.sm_ ?? 0, this.happy && !this.sleep ? 1 : .15, 6, dt);
    if ((this.sac = (this.sac ?? 0) - dt) < 0) { this.sac = .5 + Math.random() * 2.2; this.gz = Math.random() < .6 ? [0, 0] : [(Math.random() - .5) * .3, (Math.random() - .5) * .16]; } const g = this.gaze || this.gz; this.gx = damp(this.gx ?? 0, g[0], 26, dt); this.gy = damp(this.gy ?? 0, g[1], 26, dt);
    for (const e of this.E) setEye(e, Math.min(o, bl), this.sm_, this.gx, this.gy);
  }
}

export class Santa extends Actor {
  constructor() {
    super(); const R = this.root, hip = this.hip = grp(R, 0, 1.95, 0);
    const body = this.body = grp(hip); body.add(model('sBody'));
    const neck = this.neck = grp(body, 0, 3.35, .12), head = this.head = grp(neck, 0, .72, .08); head.add(model('sHead'));
    this.jaw = grp(head); this.jaw.add(model('sJaw'));
    const m = this.mo = new THREE.Mesh(G.sph(.2, 16, 12), mouthMat); m.position.set(0, -.575, .93); m.scale.set(1.15, .3, .5); head.add(m);
    this.hat = grp(head, 0, .6, -.03); const h = model('sHat'); h.position.y = -.5; this.hat.add(h); this.hat.rotation.z = -.05;
    this.E = [1, -1].map(s => eye(head, s * .325, .125, .715, .212, { a: '#3f78a8', b: '#9fd0ea', iris: .60, pupil: .27, lid: '#eeb08e', lash: '#8a5a48', open: .92, lw: .03, sy: 1.08 }));
    this.br = [1, -1].map(s => { const b = model('sBrow'); b.position.set(s * .35, .44, .82); b.scale.x = s; b.rotation.y = s * .32; head.add(b); return b; });
    // 동그란 안경
    const gl = new Part(); gl.mir(G.tor(.235, .022, 8, 28), '#d9a83a', { p: [.345, .05, 1.08], r: [-.12, .2, 0], s: [1.16, 1.02, 1], m: .9, q: .25 }); gl.add(G.tor(.1, .02, 8, 14, Math.PI), '#d9a83a', { p: [0, .07, 1.13], s: [.8, .8, 1], m: .9, q: .25 }); const gm = gl.mesh(); gm.position.y = -.05; head.add(gm); this.glasses = gm;
    const arm = s => { const u = grp(body, s * 1.38, 2.72, .05); const um = model('sArm'); u.add(um); const f = grp(u, 0, -1.25, 0); const fm = model('sFore'); fm.scale.x = s > 0 ? 1 : -1; f.add(fm); const hd = grp(f, 0, -1.55, .1); return [u, f, hd]; };
    [this.uR, this.fR, this.hR] = arm(-1); [this.uL, this.fL, this.hL] = arm(1);
    this.legs = [1, -1].map(s => { const l = grp(hip, s * .62, -.05, .05); l.add(model('sLeg')); return l; });
    for (const o of [this.uR, this.uL]) o.rotation.order = 'ZXY';
    this.map = { rz: [this.uR, 'z'], rx: [this.uR, 'x'], ry: [this.uR, 'y'], re: [this.fR, 'x'], lz: [this.uL, 'z'], lx: [this.uL, 'x'], ly: [this.uL, 'y'], le: [this.fL, 'x'], bx: [body, 'x'], bz: [body, 'z'], hx: [neck, 'x'], hy: [neck, 'y'], hz: [neck, 'z'], g1: [this.legs[0], 'x'], g2: [this.legs[1], 'x'] };
    this.base = { rz: -.42, rx: -.1, ry: 0, re: -.5, lz: .42, lx: -.1, ly: 0, le: -.5, bx: 0, bz: 0, hx: 0, hy: 0, hz: 0, g1: 0, g2: 0 };
  }
  update(t, dt) {
    this.t += dt; const T = this.t, s = Math.sin, P = {}, talk = this.mouth;
    P.hx = s(T * 1.1) * .03 - talk * .06; P.hz = s(T * .8) * .035; P.bx = s(T * 1.3) * .015; P.hy = s(T * .5) * .05;
    P.rx = -.1 + s(T * 1.3) * .04; P.lx = -.1 - s(T * 1.3) * .04;
    const p = this.pose; let y = 1.95 + s(T * 1.6) * .02;
    if (p === 'talk') { P.rx = -.55 + s(T * 2.1) * .2; P.re = -1.1 + s(T * 2.7) * .25; P.rz = -.35; P.lx = -.45 - s(T * 1.8) * .18; P.le = -1.15 + s(T * 2.3) * .25; P.lz = .35; }
    if (p === 'wave') { P.rz = -2.55 + s(T * 7) * .16; P.rx = 0; P.re = -.35; P.hz = .08; }
    if (p === 'laugh') { P.rx = P.lx = -.35; P.rz = -.55; P.lz = .55; P.re = P.le = -1.75; P.ry = .75; P.ly = -.75; P.bx = -.1 + Math.abs(s(T * 11)) * .05; P.hx = -.14 + s(T * 11) * .04; y += Math.abs(s(T * 11)) * .05; }
    if (p === 'point') { P.rx = -1.45; P.rz = -.15; P.re = -.1; }
    if (p === 'pointL') { P.lx = -1.35; P.lz = .55; P.le = -.1; P.hy = .35; }
    if (p === 'shh') { P.rx = -1.0; P.rz = -.05; P.ry = .75; P.re = -2.05; P.bx = .12; P.hx = .06; }
    if (p === 'hold') { P.rx = P.lx = -.95; P.rz = -.1; P.lz = .1; P.re = P.le = -.55; P.ry = .28; P.ly = -.28; }
    if (p === 'place') { P.rx = P.lx = -1.35; P.rz = -.1; P.lz = .1; P.re = P.le = -.2; P.bx = .55; P.hx = -.1; P.g1 = -.5; P.g2 = .35; y -= .35; }
    if (p === 'sit' || p === 'read' || p === 'reins') { P.g1 = P.g2 = -1.45; P.bx = -.04; }
    if (p === 'read') { P.rx = P.lx = -.85; P.rz = -.22; P.lz = .22; P.ry = .5; P.ly = -.5; P.re = P.le = -.95; P.hx = .22; }
    if (p === 'reins') { P.rx = P.lx = -1.0 + s(T * 3) * .06; P.rz = -.15; P.lz = .15; P.re = P.le = -.35; }
    if (p === 'orb') { P.rx = -1.05 + s(T * 1.7) * .1; P.lx = -1.05 - s(T * 1.7) * .1; P.rz = -.4; P.lz = .4; P.re = P.le = -.5; P.bx = .1; P.hx = .12; }
    if (p === 'cheer') { P.rz = -2.6 + s(T * 8) * .1; P.lz = 2.6 - s(T * 8) * .1; P.re = P.le = -.25; y += Math.abs(s(T * 6)) * .16; }
    if (p === 'think') { P.rx = -.9; P.ry = .7; P.rz = -.05; P.re = -2.0; P.hz = .16; P.hy = -.15; }
    if (p === 'walk') { P.rx = s(T * 6) * .5; P.lx = -s(T * 6) * .5; P.g1 = s(T * 6) * .5; P.g2 = -s(T * 6) * .5; y += Math.abs(s(T * 6)) * .06; P.bz = s(T * 6) * .04; }
    if (p === 'carry') { P.rx = P.lx = -.95; P.rz = -.1; P.lz = .1; P.re = P.le = -.55; P.ry = .28; P.ly = -.28; P.g1 = s(T * 5) * .4; P.g2 = -s(T * 5) * .4; y += Math.abs(s(T * 5)) * .05; P.bz = s(T * 5) * .04; }
    if (this.nod) P.hx += s(T * 5) * .12;
    if (this.look) { const v = this.neck.parent.worldToLocal(this.look.clone()).sub(this.neck.position); P.hy = clamp(Math.atan2(v.x, v.z), -1.1, 1.1); P.hx += clamp(-Math.atan2(v.y - .7, Math.hypot(v.x, v.z)), -.5, .55); }
    this.apply(P, dt); this.hip.position.y = this.joint('y', y, 9, dt);
    this.jaw.position.y = -talk * .13; this.jaw.rotation.x = talk * .1; this.mo.scale.y = .22 + talk * .75; this.mo.position.y = -.565 - talk * .06; this.mo.scale.x = 1.1 - talk * .15;
    this.br.forEach((b, i) => { b.position.y = .455 + talk * .03 + s(T * .9 + i * .1) * .012 + (this.happy ? .05 : 0); });
    this.hat.rotation.x = s(T * 1.7) * .02 + this.joint('hatx', this.neck.rotation.x * .4, 5, dt); this.eyes(dt);
  }
}

export class Deer extends Actor {
  constructor(rudolph = false) {
    super(); const b = this.body = grp(this.root, 0, 1.75, 0); b.add(model('dBody'));
    const h = this.head = grp(b, 0, 1.38, 1.42); h.scale.setScalar(1.12); h.add(model('dHead'));
    this.E = [1, -1].map(s => eye(h, s * .235, .15, .265, .125, { a: '#1c0e08', b: '#5a3418', iris: 1.0, pupil: .55, white: '#e8ddd0', lid: '#7a4a28', kind: 'fur', lash: '#1d100a', open: 1, toe: .55, lw: .06 }));
    const nose = this.nose = new THREE.Mesh(G.sph(.125, 18, 14), rudolph ? new THREE.MeshStandardMaterial({ color: 0xff2a1a, emissive: 0xff1808, emissiveIntensity: 1.6, roughness: .25 }) : new THREE.MeshStandardMaterial({ color: 0x2a1712, roughness: .3 })); nose.position.set(0, -.13, .88); h.add(nose);
    if (rudolph) { this.gl = glow(0xff4020, 1.5, .55); nose.add(this.gl); this.gl.scale.setScalar(1.7); }
    const k = new Part(); // 목줄과 방울
    k.add(G.tor(.41, .075, 8, 28), '#c81e28', { p: [0, .56, 1.07], r: [-1.056, 0, 0] }); for (let i = -2; i <= 2; i++) k.add(G.sph(.075, 10, 8), '#f2c14a', { p: [Math.sin(i * .5) * .47, .53 - Math.cos(i * .5) * .23, 1.09 + Math.cos(i * .5) * .41], m: .85, q: .25 });
    k.add(G.tor(.595, .05, 8, 32), '#c81e28', { p: [0, -.02, .25] }); this.harness = k.mesh(); b.add(this.harness);
    this.legs = [[.32, .62], [-.32, .62], [.32, -.85], [-.32, -.85]].map(([x, z]) => { const u = grp(b, x, -.25, z); u.add(model('dUp')); const l = grp(u, 0, -.7, 0); l.add(model('dLow')); return [u, l]; });
    this.gait = 'stand'; this.ph = Math.random() * 6;
  }
  update(t, dt) {
    this.t += dt; const T = this.t, s = Math.sin; const run = this.gait === 'run'; const w = run ? 8.5 : 0;
    const ph = T * w + this.ph;
    this.legs.forEach(([u, l], i) => { const f = i < 2, a = run ? s(ph + (i % 2) * .5 + (f ? 0 : 2.4)) : 0; u.rotation.x = damp(u.rotation.x, run ? (f ? -.35 : .25) + a * .75 : 0, 12, dt); l.rotation.x = damp(l.rotation.x, run ? .55 + Math.cos(ph + (i % 2) * .5 + (f ? 0 : 2.4)) * .6 : 0, 12, dt); });
    this.body.position.y = 1.75 + (run ? s(ph) * .09 : s(T * 1.5) * .015); this.body.rotation.x = run ? s(ph + .8) * .05 : 0;
    this.head.rotation.x = s(T * (run ? 8.5 : 1.2) + 1) * (run ? .07 : .04) + (this.nod || 0) - this.mouth * .1; this.head.rotation.y = run ? 0 : s(T * .7) * .18;
    if (this.gl) this.gl.material.opacity = .5 + s(T * 3) * .12; this.eyes(dt);
  }
}

export class Kid extends Actor { // 윤우 / 요정
  constructor(kind = 'k') {
    super(); this.kind = kind; const hip = this.hip = grp(this.root, 0, 1.02, 0), body = this.body = grp(hip); body.add(model(kind + 'Body'));
    const neck = this.neck = grp(body, 0, 1.5, 0), head = this.head = grp(neck, 0, .86, .02); head.add(model(kind + 'Head'));
    this.E = [1, -1].map(s => eye(head, s * .335, -.065, .765, .205, { a: '#2a160d', b: '#7a4a26', iris: .74, pupil: .40, lid: kind === 'k' ? '#f3c3a0' : '#eab48d', lash: '#1d1210', open: .97, lw: .05, toe: .26, sy: 1.12 }));
    const m = this.mo = new THREE.Mesh(G.sph(.15, 14, 10), mouthMat); m.position.set(0, -.42, .79); m.scale.set(1, .3, .4); head.add(m);
    const bp = new Part(); bp.mir(G.cap(.03, .17), kind === 'k' ? '#241a18' : '#7a3a16', { p: [.33, .19, .85], r: [0, .3, 1.45] }); this.brow = bp.mesh(); head.add(this.brow);
    const arm = s => { const u = grp(body, s * .6, 1.28, 0); const a = model(kind + 'Arm'); a.scale.x = s > 0 ? 1 : -1; u.add(a); const h = grp(u, 0, -1.05, .08); return [u, h]; };
    [this.uL, this.hL] = arm(1);[this.uR, this.hR] = arm(-1); for (const o of [this.uR, this.uL]) o.rotation.order = 'ZXY';
    this.legs = [1, -1].map(s => { const l = grp(hip, s * .3, 0, 0); l.add(model(kind + 'Leg')); return l; });
    this.map = { rz: [this.uR, 'z'], rx: [this.uR, 'x'], lz: [this.uL, 'z'], lx: [this.uL, 'x'], bx: [body, 'x'], hx: [neck, 'x'], hy: [neck, 'y'], hz: [neck, 'z'], g1: [this.legs[0], 'x'], g2: [this.legs[1], 'x'], g1z: [this.legs[0], 'z'], g2z: [this.legs[1], 'z'] };
    this.base = { rz: -.3, rx: 0, lz: .3, lx: 0, bx: 0, hx: 0, hy: 0, hz: 0, g1: 0, g2: 0, g1z: 0, g2z: 0 };
  }
  update(t, dt) {
    this.t += dt; const T = this.t, s = Math.sin, p = this.pose, P = { hz: s(T * 1.1) * .05, rx: s(T * 1.5) * .06, lx: -s(T * 1.5) * .06 }; let y = 1.02;
    if (p.startsWith('sit')) { P.g1 = P.g2 = -1.5; P.g1z = .3; P.g2z = -.3; y = .28; }
    if (p === 'sit') { P.rx = P.lx = -.7; P.rz = -.05; P.lz = .05; }
    if (p === 'sitOpen') { P.rx = P.lx = -1.15 + s(T * 13) * .16; P.rz = .12; P.lz = -.12; P.hx = .22; }
    if (p === 'sitCheer' || p === 'cheer') { P.rz = -2.7 + s(T * 10) * .15; P.lz = 2.7 - s(T * 10) * .15; P.hx = -.12; if (p === 'cheer') y += Math.abs(s(T * 7)) * .3; }
    if (p === 'work') { P.rx = -1.5 + Math.abs(s(T * 6 + this.t0)) * 1.0; P.lx = -.9; P.rz = .1; P.hx = .2; }
    if (p === 'wave') { P.rz = -2.6 + s(T * 9) * .25; }
    if (p === 'hop') { y += Math.abs(s(T * 6 + (this.t0 || 0))) * .22; P.rx = P.lx = -.5; }
    if (p === 'carry') { P.rx = P.lx = -1.35; P.g1 = s(T * 9) * .6; P.g2 = -s(T * 9) * .6; y += Math.abs(s(T * 9)) * .06; }
    if (this.look) { const v = this.neck.parent.worldToLocal(this.look.clone()).sub(this.neck.position); P.hy = clamp(Math.atan2(v.x, v.z), -1.1, 1.1); P.hx = (P.hx || 0) + clamp(-Math.atan2(v.y - .8, Math.hypot(v.x, v.z)), -.6, .55); }
    this.apply(P, dt, 9); this.hip.position.y = this.joint('y', y, 12, dt);
    const o = Math.max(this.mouth, this.wow || 0); this.mo.visible = o > .06; this.mo.scale.y = .2 + o * .9; this.mo.scale.x = 1.1 - o * .2; this.brow.position.y = o * .07; this.eyes(dt);
  }
}

// 썰매: 앞은 +z
export function sleigh() {
  const p = new Part(), g = new THREE.Group(), RD = '#b5121f', GD = '#f0bd45';
  const side = new THREE.Shape(); side.moveTo(-2.3, .1); side.bezierCurveTo(-2.75, 1.2, -2.75, 2.2, -2.55, 2.75); side.bezierCurveTo(-2.2, 2.9, -1.9, 2.4, -1.5, 1.75); side.bezierCurveTo(-.7, 1.0, .6, 1.05, 1.2, 1.35); side.bezierCurveTo(1.9, 1.75, 2.3, 1.6, 2.45, 1.05); side.bezierCurveTo(2.5, .5, 2.1, .12, 1.6, .05); side.lineTo(-2.3, .1);
  const e = G.ext(side, .16, .05, 3);
  for (const s of [-1, 1]) {
    p.add(e, RD, { p: [s * 1.5, 0, 0], r: [0, -Math.PI / 2, 0], q: .28, m: .1 });
    p.add(G.tube([[-2.55, 2.8, 0], [-2.2, 2.75, 0], [-1.5, 1.82, 0], [-.5, 1.18, 0], [.6, 1.18, 0], [1.3, 1.5, 0], [2.0, 1.72, 0], [2.4, 1.35, 0], [2.52, .9, 0]], .07, 50), GD, { p: [s * 1.5, 0, 0], r: [0, -Math.PI / 2, 0], m: .85, q: .25 });
    p.add(G.tube([[-2.6, -.75, 0], [-1, -.78, 0], [1.6, -.76, 0], [2.7, -.55, 0], [3.35, .05, 0], [3.3, .65, 0], [2.95, .75, 0], [2.85, .45, 0]], .08, 60), GD, { p: [s * 1.35, 0, 0], r: [0, -Math.PI / 2, 0], m: .85, q: .25 });
    for (const z of [-1.7, 0, 1.6]) p.add(G.tube([[0, -.75, 0], [0, -.3, .1], [0, .15, 0]], .06, 12), GD, { p: [s * 1.38, 0, z], m: .85, q: .25 });
    for (let i = 0; i < 3; i++) p.add(G.ico(.17, 0), '#ffe9a8', { p: [s * 1.64, .62, -1.3 + i * 1.2], s: [.35, 1, 1], m: .7, q: .15, e: .25 });
    p.add(G.tor(.3, .045, 8, 26, 5), GD, { p: [s * 1.62, 1.5, -2.05], r: [0, Math.PI / 2, 0], m: .85, q: .25 });
  }
  p.add(G.box(3, .16, 4.2, .05), '#7a0c16', { p: [0, .12, -.2] });
  p.add(G.box(2.9, 1.9, .2, .09), RD, { p: [0, 1.4, -2.3], r: [-.16, 0, 0], q: .3 }); p.add(G.box(2.9, 1.25, .18, .09), RD, { p: [0, .75, 1.95], r: [.25, 0, 0], q: .3 });
  p.add(G.box(2.8, .5, 1.25, .2, 3), '#5d2417', { p: [0, .85, -.55], q: .5 }); p.add(G.box(2.8, 1.15, .32, .15, 3), '#5d2417', { p: [0, 1.55, -1.2], r: [-.15, 0, 0], q: .5 });
  const m = p.mesh(); g.add(m);
  // 선물 자루
  const b = new Part(); b.add(G.sph(1, 24, 18), '#8a5a2c', { p: [0, 1.5, -1.75], s: [1.15, 1.0, .72], q: .9 }); b.add(G.cyl(.35, .5, .4, 20), '#8a5a2c', { p: [0, 2.5, -1.75], q: .9 }); b.add(G.tor(.38, .06), GD, { p: [0, 2.42, -1.75], r: [Math.PI / 2, 0, 0], m: .7, q: .3 }); b.add(G.sph(.45, 16, 12), '#9a6a38', { p: [0, 2.72, -1.75], s: [1.1, .5, .9], q: .9 });
  g.add(b.mesh()); g.userData.seat = V3(0, -.85, -.5); return g;
}

// 금빛 포일로 싼 선물 (사진 속 상자처럼 납작하고 긴 모양)
export function goldBox(w = 2.1, h = .5, d = 1.1) {
  const g = new THREE.Group(); const mat = new THREE.MeshPhysicalMaterial({ color: 0xf3dc7c, metalness: .8, roughness: .2, emissive: 0x8a6414, emissiveIntensity: .75 });
  const gg = G.box(w, h, d, .035, 3); const p = gg.attributes.position; // 포장지의 잔주름
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setY(i, y + Math.sin(x * 9 + z * 6) * .008); }
  gg.computeVertexNormals(); const m = new THREE.Mesh(gg, mat); m.castShadow = m.receiveShadow = true; g.add(m); g.userData = { mat, box: m };
  const r = new Part(); r.add(G.box(w + .02, h + .03, .14, .02), '#c81e28', { q: .35 }); r.add(G.box(.14, h + .03, d + .02, .02), '#c81e28', { q: .35 });
  for (const s of [-1, 1]) { r.add(G.tor(.17, .055, 8, 22), '#d8232f', { p: [s * .2, h / 2 + .13, 0], r: [.5, 0, s * .35], s: [1.25, .8, 1], q: .35 }); r.add(G.box(.12, .02, .4, .01), '#d8232f', { p: [s * .16, h / 2 + .04, .24], r: [.12, s * .5, 0], q: .35 }); }
  r.add(G.sph(.08), '#e8333f', { p: [0, h / 2 + .13, 0], q: .35 }); const rm = r.mesh(); g.add(rm); g.userData.rib = rm; return g;
}
