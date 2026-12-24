import { THREE, V3, G, Part, MAT, MATR, U, rng, glow, canvasTex, shape, Particles, lerp, clamp } from './gfx.js';

// 별과 오로라가 있는 밤하늘
export function sky({ top = '#050a24', mid = '#12265c', low = '#3a5590', aurora = 1, stars = 1, day = 0 } = {}) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: U.time, a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(mid) }, c: { value: new THREE.Color(low) }, au: { value: aurora }, st: { value: stars } },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform float t,au,st;uniform vec3 a,b,c;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=normalize(d);float y=v.y;vec3 col=mix(c,b,smoothstep(-.05,.28,y));col=mix(col,a,smoothstep(.2,.85,y));
if(st>0.){vec2 q=vec2(atan(v.x,v.z)*14.,asin(clamp(y,-1.,1.))*16.);for(int k=0;k<2;k++){vec2 g=floor(q),f=fract(q)-.5;float r=h(g);vec2 o=(vec2(h(g+7.),h(g+13.))-.5)*.7;float s=smoothstep(.09*r*r+.02,.0,length((f-o)*vec2(max(.25,cos(asin(clamp(y,-1.,1.)))),1.)));col+=st*s*step(.45,r)*(.5+.5*sin(t*(1.+r*3.)+r*40.))*vec3(.9,.95,1.)*1.3;q*=1.9;}}
if(au>0.&&y>.02){float x=atan(v.x,v.z);vec2 e2=normalize(v.xz);for(int i=0;i<3;i++){float fi=float(i);float w=.24+fi*.13+.09*sin(x*2.+t*.09+fi*2.)+.08*n(e2*2.6+fi*9.+t*.1);float e=(y-w);float band=smoothstep(-.015,.02,e)*exp(-max(e,0.)*7.);float ray=.45+.55*n(e2*24.+fi*20.+t*.22);vec3 ac=mix(vec3(.12,.95,.55),vec3(.45,.25,.95),clamp(e*4.+fi*.18,0.,1.));col+=au*ac*band*ray*.42;}}
gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
}` });
  const s = new THREE.Mesh(G.sph(400, 40, 24), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}
export function moon(x, y, z, r = 9) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const t = canvasTex(256, 256, (c, w) => { const gr = c.createRadialGradient(110, 100, 10, 128, 128, 128); gr.addColorStop(0, '#fffbe6'); gr.addColorStop(1, '#ffe9b0'); c.fillStyle = gr; c.fillRect(0, 0, w, w); const R = rng(5); for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(200,170,110,${.12 + R() * .14})`; c.beginPath(); c.arc(R() * w, R() * w, 8 + R() * 26, 0, 7); c.fill(); } });
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ map: t, fog: false, toneMapped: false })); g.add(m); const h = glow(0xffe6b0, r * 5.5, .5); h.material.fog = false; g.add(h); g.onBeforeRender = () => { }; g.userData.face = c => g.lookAt(c.position); return g;
}
// 눈 덮인 전나무
export function pine(p, x, y, z, s = 1, R = Math.random, snow = true) {
  const tr = '#5b3a22', gr = ['#1f5a3c', '#25694a', '#1a4d38'][R() * 3 | 0]; p.add(G.cyl(.14 * s, .2 * s, .9 * s, 8), tr, { p: [x, y + .4 * s, z], q: .9 });
  for (let i = 0; i < 4; i++) { const r = (1.35 - i * .29) * s, h = 1.25 * s, yy = y + (.95 + i * .72) * s, a = R() * 6; p.add(G.cyl(.04 * s, r, h, 11, 1), gr, { p: [x, yy + .3 * s, z], r: [0, a, 0], q: .9, fn: snow ? (px, py, pz, c) => c.lerp(new THREE.Color('#eef4ff'), clamp((py - yy - .1 * s) / (h * .8)) * .9) : undefined }); }
}
export function snowGround(size, seg, amp, { flat = 9, seed = 1, col = '#e8eefb', low = '#a9bfe6' } = {}) { // 가운데는 평평하고 둘레는 언덕
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2); const P = g.attributes.position; const h = (x, z) => { const r = Math.hypot(x, z), k = clamp((r - flat) / 18); return k * k * amp * (1 + .6 * Math.sin(x * .13 + seed) * Math.cos(z * .11 + seed * 2) + .3 * Math.sin(x * .31 + z * .23)) + .06 * Math.sin(x * .8 + z * .5) * k; };
  for (let i = 0; i < P.count; i++) P.setY(i, h(P.getX(i), P.getZ(i))); g.computeVertexNormals(); const p = new Part(), A = new THREE.Color(low), B = new THREE.Color(col); p.add(g, col, { q: .95, fn: (x, y, z, c) => c.copy(A).lerp(B, clamp(.55 + y * .08 + .2 * Math.sin(x * .4) * Math.cos(z * .33))) }); const m = p.mesh(MATR, false); m.userData.h = h; return m;
}
export class Snow {
  constructor(n = 400, box = [40, 22, 40], sz = .16) {
    this.box = box; const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) P[i * 3 + j] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    const u = this.u = { t: U.time, b: { value: V3(...box) }, o: { value: V3() }, sz: { value: sz }, H: { value: 500 }, w: { value: V3(.3, -1, .1) } };
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: 'uniform float t,sz,H;uniform vec3 b,o,w;varying float a;void main(){vec3 p=position*b;p+=w*t*(1.+.4*fract(position.x*37.));p.x+=sin(t+position.y*40.)*.4;p=mod(p-o+b*.5,b)-b*.5+o;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(sz*(.5+fract(position.z*91.))*H*projectionMatrix[1][1]/-m.z,26.);a=smoothstep(.5,3.,-m.z);}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,1.,1.,a*.85*smoothstep(.5,.15,d));}' })); this.o.frustumCulled = false;
  }
}
// 전구 줄
export const BULB = ['#ff4a4a', '#ffd23f', '#4ad66d', '#4aa8ff', '#ff7ad9'];
export function lights(p, pts, n, r = .07, cols = BULB, e = 2.2) { const c = new THREE.CatmullRomCurve3(pts.map(q => V3(...q))); p.add(new THREE.TubeGeometry(c, n * 2, r * .22, 5), '#1c3a2a', { q: .8 }); for (let i = 0; i < n; i++) { const q = c.getPoint((i + .5) / n); p.add(G.sph(r, 8, 6), cols[i % cols.length], { p: [q.x, q.y - r, q.z], s: [1, 1.35, 1], e, q: .3 }); } }
export function cloud(R = Math.random) { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const s = glow(0xcfe0ff, 5 + R() * 6, .16); s.material.blending = THREE.NormalBlending; s.position.set((R() - .5) * 9, (R() - .5) * 1.6, (R() - .5) * 3); g.add(s); } return g; }
export function windowTex(w, h, cols, rows, R, lit = .35, base = '#0d1428') { return canvasTex(w, h, c => { c.fillStyle = base; c.fillRect(0, 0, w, h); const a = w / cols, b = h / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { if (R() > lit) { c.fillStyle = '#18233f'; } else c.fillStyle = ['#ffdf9a', '#ffd27a', '#fff0c8', '#cfe4ff'][R() * 4 | 0]; c.fillRect(i * a + a * .18, j * b + b * .22, a * .64, b * .5); } }); }
export function starMesh() { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .48 : 1; i ? s.lineTo(Math.sin(a) * r, Math.cos(a) * r) : s.moveTo(0, r); } s.closePath(); return G.ext(s, .22, .14, 4); }
