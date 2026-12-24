import { THREE, G, grp, KIND, MAT, NOISE, U } from './gfx.js';
// 진짜 눈: 젖은 흰자, 결이 보이는 눈동자, 움직이는 눈꺼풀과 속눈썹
const mats = {}; const shine = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.7) });
function ball(c1, c2, iris, pupil, white) {
  const k = [c1, c2, iris, pupil, white].join(); if (mats[k]) return mats[k]; const m = new THREE.MeshPhysicalMaterial({ roughness: .22, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.3 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uA: { value: new THREE.Color(c1) }, uB: { value: new THREE.Color(c2) }, uWh: { value: new THREE.Color(white) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=normalize(position);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO;uniform vec3 uA,uB,uWh;${NOISE}`).replace('#include <color_fragment>', `
{vec3 d=normalize(vO);float a=acos(clamp(d.z,-1.,1.)),an=atan(d.y,d.x),I=${iris.toFixed(3)},P=${pupil.toFixed(3)};float t=clamp((a-P)/(I-P),0.,1.);
float f=n3(vec3(cos(an)*9.,sin(an)*9.,a*3.))*.6+n3(vec3(cos(an)*24.,sin(an)*24.,a*5.))*.4;vec3 ir=mix(uB,uA,smoothstep(.0,.75,t+f*.35-.2))*(.65+.8*f);ir*=1.-.75*smoothstep(.72,1.,t);ir+=uB*smoothstep(0.,1.,-d.y*1.6)*.5;
float w=fwidth(a)+.004;vec3 wh=uWh*(1.-.22*smoothstep(I,I+.9,a));wh=mix(wh,wh*vec3(1.,.82,.78),smoothstep(.9,1.35,a)*.8);
vec3 c=mix(ir,wh,smoothstep(I-w-.02,I+w+.02,a));c=mix(vec3(.008,.006,.007),c,smoothstep(P-w-.015,P+w+.015,a));diffuseColor.rgb=c;}`);
  }; m.customProgramCacheKey = () => 'eye' + k; return mats[k] = m;
}
const cache = {};
function lidGeo(r, col, up, kind) {
  const k = [r, col, up, kind].join(); if (cache[k]) return cache[k]; const g = new THREE.SphereGeometry(r * 1.075, 30, 14, 0, Math.PI * 2, up ? 0 : Math.PI / 2, Math.PI / 2), n = g.attributes.position.count, c = new THREE.Color(col), d = new THREE.Color(col).multiplyScalar(.72), C = [], M = []; const p = g.attributes.position;
  for (let i = 0; i < n; i++) { const e = THREE.MathUtils.smoothstep(Math.abs(p.getY(i)), 0, r * .35), q = d.clone().lerp(c, e); C.push(q.r, q.g, q.b); M.push(0, .5, 0, -(KIND[kind] || 3)); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(M, 4)); return cache[k] = g;
}
const lidMat = MAT.clone(); lidMat.side = THREE.DoubleSide; lidMat.onBeforeCompile = MAT.onBeforeCompile; lidMat.customProgramCacheKey = () => 'lid'; lidMat.userData = {};
// o: 눈동자 색 a b, iris/pupil 각도, lid 눈꺼풀 색, lash 속눈썹, open 기본 뜬 정도, toe 바깥으로 도는 정도
export function eye(parent, x, y, z, r, o) {
  o = { a: '#4a86b8', b: '#a9d8ee', iris: .56, pupil: .24, white: '#f3efe9', lid: '#f0b592', lash: '#5a3a2c', open: 1, toe: .22, ...o }; const s = Math.sign(x), g = grp(parent, x, y, z); g.rotation.set(0, s * o.toe, 0); if (o.sy) g.scale.set(1, o.sy, 1);
  const b = new THREE.Mesh(G.sph(r, 32, 24), ball(o.a, o.b, o.iris, o.pupil, o.white)); b.receiveShadow = true; g.add(b);
  const h = new THREE.Mesh(G.sph(r * .1, 10, 8), shine); h.position.set(r * (.28 - s * .1), r * .34, r * .9); h.scale.z = .4; g.add(h); const h2 = new THREE.Mesh(G.sph(r * .045, 8, 6), shine); h2.position.set(-r * .22, -r * .22, r * .95); g.add(h2);
  const u = new THREE.Mesh(lidGeo(r, o.lid, true, o.kind), lidMat), l = new THREE.Mesh(lidGeo(r, o.lid, false, o.kind), lidMat); u.receiveShadow = l.receiveShadow = true; g.add(u, l);
  const la = new THREE.Mesh(G.tor(r * 1.085, r * o.lw || r * .035, 6, 30, Math.PI * .86), new THREE.MeshStandardMaterial({ color: o.lash, roughness: .8 })); la.rotation.set(Math.PI / 2, 0, Math.PI * .07); u.add(la);
  g.userData = { b, h, h2, u, l, o, s }; setEye(g, 1, 0, 0, 0); return g;
}
// open 0~1, smile 0~1(아래 눈꺼풀이 올라온다), gx gy 시선
export function setEye(e, open, smile, gx, gy) {
  const { b, h, h2, u, l, o, s } = e.userData; b.rotation.set(-gy, gx - s * o.toe * .75, 0); const k = open * o.open * (1 - smile * .28);
  u.rotation.x = .30 - k * (.98 + gy * .5); // 닫히는 선은 아래쪽 0.3
  const lo = .72 - smile * .42; l.rotation.x = .30 + lo * open; h.visible = h2.visible = open > .45;
}
