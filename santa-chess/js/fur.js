import { THREE, NOISE, MODELS, U, HOOK } from './gfx.js';
// 털: 겉껍질을 여러 겹 겹쳐서 한 올 한 올이 보이게 한다 (수염, 옷의 흰 털, 루돌프)
export const FUR = { q: 0, N: [22, 14, 8, 5], L: [],
  // 멀리 있거나 느린 기기에서는 겹 수를 줄인다
  lod(scene, cam) { const v = new THREE.Vector3(), k = 1 / Math.tan(cam.fov * Math.PI / 360); for (const f of this.L) { let o = f, on = f.visible; while (o.parent) { o = o.parent; on &&= o.visible; } if (o !== scene || !on) continue; const d = v.setFromMatrixPosition(f.matrixWorld).distanceTo(cam.position) / k; f.geometry = f.userData.g[Math.min(3, Math.max(this.q, d < 4.5 ? 0 : d < 9 ? 1 : d < 18 ? 2 : 3))]; } } };
const mats = {}, geos = {};
function mat(kind, len, den, comb, snow) {
  const key = [kind, len, den, comb, snow].join(); if (mats[key]) return mats[key];
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0, alphaToCoverage: true }), hair = kind === 9;
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.time; s.uniforms.uRim = U.rim;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aSh;uniform float uT;varying float vS,vB;varying vec3 vR;varying vec3 vWN;${NOISE}`)
      .replace('#include <begin_vertex>', `vec3 transformed=position;vS=aSh.x;vB=aSh.y;vR=position;vWN=mat3(modelMatrix)*normal;{float cl=.55+.75*n3(position*${hair ? '5.' : '7.'});vec3 cb=vec3(${comb.map(x => x.toFixed(3)).join()});vec3 sw=vec3(sin(position.y*${hair ? '9.' : '5.'}+position.x*4.)*.35,0.,cos(position.y*7.+position.z*5.)*.25)*${hair ? '1.' : '.7'};cb+=sw;cb-=normal*dot(cb,normal)*.6;transformed+=(normal*vS*(1.-.35*vS*length(cb))+cb*vS*vS*.9)*${len.toFixed(4)}*cl;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vS,vB;varying vec3 vR,vWN;uniform vec3 uRim;float gS;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec3 q=vR*vec3(${den.map(x => x.toFixed(2)).join()});float a=n3(q),b=n3(q*2.1+9.);float n=a*.6+b*.4;float pw=length(fwidth(q));float th=mix(.30,.68,pow(vS,.8));float w=max(fwidth(n)*.9,.05);
float al=smoothstep(th-w,th+w,n);al=mix(al,smoothstep(1.05,.55,vS),clamp(pw*.55-.5,0.,1.));if(vB>.5)al=1.;if(al<.06)discard;diffuseColor.a=al;gS=vS;
float cl=n3(vR*${hair ? 'vec3(26.,5.,26.)' : 'vec3(19.)'});diffuseColor.rgb*=mix(.46,1.13,pow(vS,.75))*(.8+.3*cl)*(.86+.28*b);}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);float am=dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.4))/max(dot(diffuseColor.rgb,vec3(.4)),.02);reflectedLight.directDiffuse+=diffuseColor.rgb*pow(1.-nv,2.)*gS*am*.7;}`)
      .replace('#include <opaque_fragment>', `outgoingLight+=uRim*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.)*.05*gS;\n#include <opaque_fragment>`);
    s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '').replace('#ifdef OPAQUE\ndiffuseColor.a = 1.0;\n#endif', '');
  };
  m.defines = { ...m.defines }; m.customProgramCacheKey = () => 'fur' + key; return mats[key] = m;
}
// 모델에서 털이 난 면만 골라낸다
function sub(k, kind) {
  const id = k + kind; if (id in geos) return geos[id]; const g = MODELS[k], M = g.attributes.aM, ix = g.index.array, o = [];
  for (let i = 0; i < ix.length; i += 3) if (M.getW(ix[i]) === -kind && M.getW(ix[i + 1]) === -kind && M.getW(ix[i + 2]) === -kind) o.push(ix[i], ix[i + 1], ix[i + 2]);
  if (o.length < 30) return geos[id] = null; const map = new Map(), P = [], N = [], C = [], I = [];
  for (const i of o) { let j = map.get(i); if (j === undefined) { j = map.size; map.set(i, j); P.push(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)); N.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i)); C.push(g.attributes.color.getX(i), g.attributes.color.getY(i), g.attributes.color.getZ(i)); } I.push(j); }
  const F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n), A = [F(P, 3), F(N, 3), F(C, 3)], IX = new THREE.BufferAttribute(P.length > 196605 ? new Uint32Array(I) : new Uint16Array(I), 1); let sp;
  return geos[id] = FUR.N.map(n => { const b = new THREE.InstancedBufferGeometry(); ['position', 'normal', 'color'].forEach((k, i) => b.setAttribute(k, A[i])); b.setIndex(IX); const s = new Float32Array(n * 2); for (let i = 0; i < n; i++) { s[i * 2] = (i + 1) / n; s[i * 2 + 1] = i ? 0 : 1; } b.setAttribute('aSh', new THREE.InstancedBufferAttribute(s, 2)); b.instanceCount = n; if (!sp) { b.computeBoundingSphere(); sp = b.boundingSphere; sp.radius *= 1.15; } b.boundingSphere = sp; return b; });
}
// 모델 이름 앞글자별 털 길이, 굵기, 빗은 방향
const SPEC = { s2: [.075, [38, 38, 38], [0, -.25, 0]], s9: [.14, [62, 7, 62], [0, -1.1, .12]], d2: [.05, [46, 20, 46], [0, -.7, -.55]], k9: [.06, [44, 9, 44], [0, -1, .1]], k2: [.05, [34, 34, 34], [0, -.2, 0]], e9: [.06, [44, 9, 44], [0, -1, .1]], e2: [.05, [34, 34, 34], [0, -.2, 0]] };
const ONE = { sBrow9: [.055, [60, 16, 60], [.4, -.1, .1]], sJaw9: [.19, [54, 5.5, 54], [0, -1.25, .1]] };
export function addFur(mesh, k) {
  for (const kind of [2, 9]) { const g = MODELS[k] && sub(k, kind); if (!g) continue; const [len, den, comb] = ONE[k + kind] || SPEC[k[0] + kind] || SPEC.s2; const f = new THREE.Mesh(g[1], mat(kind, len, den, comb)); f.userData.g = g; FUR.L.push(f); f.layers.set(1); f.receiveShadow = true; f.raycast = () => { }; mesh.add(f); }
}
HOOK.fur = addFur;
