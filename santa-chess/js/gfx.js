import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rng = (s = 1) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const ease = {
  io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t, lin: t => t,
  sine: t => .5 - .5 * Math.cos(Math.PI * t),
  back: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2),
  bounce: t => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + .75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + .9375 : n * (t -= 2.625 / d) * t + .984375; },
};
export const U = { rim: { value: new THREE.Color(0xa8c0ff) }, rimK: { value: .16 }, time: { value: 0 }, snow: { value: 0 } };

// 재질 종류. 정점 속성 aM = (금속, 거칠기, 발광, 나뭇결 또는 -종류)
export const KIND = { cloth: 1, fur: 2, skin: 3, leather: 4, stone: 5, snow: 6, bark: 7, wall: 8, hair: 9, knit: 10, maple: 11, walnut: 12, turnM: 13, turnW: 14, frame: 15 };
export const WOOD = { tW: { value: null }, tRf: { value: null }, mRf: { value: new THREE.Matrix4() }, kRf: { value: 0 } }; // 4K 나무결(R 단풍나무, G 호두나무, B 무늬목)과 체스판에 비친 그림
export const NOISE = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.55+n3(p*2.1+7.)*.3+n3(p*4.3+3.)*.15;}`;
export function patch(m, { rim = 1, snow = 0, lm = false, wood = false, board = false, paint = false } = {}) {
  m.onBeforeCompile = s => {
    s.uniforms.uRim = U.rim; s.uniforms.uRimK = U.rimK; s.uniforms.uSnow = U.snow; m.userData.s = s; if (wood) Object.assign(s.uniforms, WOOD); if (lm) { s.uniforms.uLM = m.userData.lm; s.uniforms.uLK = m.userData.lk; }
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aM;varying vec4 vM;varying vec3 vO,vWN,vWQ;${lm ? 'attribute vec2 aL;varying vec2 vL;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvM=aM;vO=position;vec4 wq=vec4(position,1.);vec3 wn=normal;
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;
#endif
vWQ=(modelMatrix*wq).xyz;vWN=mat3(modelMatrix)*wn;${lm ? 'vL=aL;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vM;varying vec3 vO,vWN,vWQ;uniform vec3 uRim;uniform float uRimK,uSnow;${lm ? 'uniform sampler2D uLM;uniform float uLK;varying vec2 vL;' : ''}
${wood ? `uniform sampler2D tW;uniform sampler2D tRf;uniform mat4 mRf;uniform float kRf;
vec3 gr(vec2 u,vec2 a,vec2 b){return textureGrad(tW,u,a,b).rgb;}` : ''}
${NOISE}
vec3 bmp(vec3 P,vec3 N,float h,float k){vec3 a=dFdx(P),b=dFdy(P);vec3 r1=cross(b,N),r2=cross(N,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(max(abs(d),1e-9)*N-k*g);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float kd=vM.w<-.5?floor(.5-vM.w):0.,kH=0.,kR=0.,kSh=0.,pw=length(fwidth(vO));float sn=0.;
#define FD(f) clamp(1.6-pw*(f)*1.3,0.,1.)
if(vM.w>.01){float w=vM.w;vec3 q=vO*vec3(1.,7.,7.)*w;float g=n3(q*1.3);float r=.5+.5*sin((vO.y*1.3+vO.z+g*.55/w)*26.*w);float fi=n3(vO*vec3(3.,60.,60.)*w);float po=smoothstep(.62,.9,n3(vO*vec3(5.,90.,90.)*w));float kn=fb(vO*2.*w);
diffuseColor.rgb*=.66+.26*r+.24*g+.16*fi;diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.5,.42),po*.7*FD(90.*w));diffuseColor.rgb*=.8+.4*kn;kH=(fi*.6-po*.9+r*.25)*FD(60.*w)*.006/w;kR=.12*fi-.1*r;}
else if(kd==1.){float a=fb(vO*3.),b=n3(vO*46.)*FD(46.)+n3(vO*110.)*.6*FD(110.);diffuseColor.rgb*=.78+.3*a+.16*b;kH=b*.006+a*.02;kSh=.85;}
else if(kd==2.){float b=n3(vO*vec3(34.,12.,34.))*FD(34.);diffuseColor.rgb*=.72+.36*b;kH=b*.02;kSh=.35;}
else if(kd==3.){float a=fb(vO*4.),b=n3(vO*90.)*FD(90.);diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.93,.9),a*.6);kH=b*.0012;kR=.1*a;kSh=.12;}
else if(kd==4.){float a=fb(vO*2.),b=abs(n3(vO*22.)-.5)*2.;b=smoothstep(.0,.35,b);diffuseColor.rgb*=.75+.3*a+.1*b;kH=b*.008*FD(22.)+a*.03;kR=.16*(1.-b);}
else if(kd==5.){float a=fb(vO*1.7),b=fb(vO*9.);diffuseColor.rgb*=.55+.55*a+.4*b;kH=(a*.05+b*.03)*FD(9.);}
else if(kd==6.){float a=fb(vWQ*.7),b=fb(vWQ*5.);diffuseColor.rgb*=.9+.14*a;kH=a*.09+b*.02*FD(9.);sn=1.;}
else if(kd==7.){float a=n3(vO*vec3(2.2,9.,9.)),b=n3(vO*vec3(7.,46.,46.)),c=smoothstep(.55,.75,n3(vO*vec3(1.2,15.,15.)));diffuseColor.rgb*=(.55+.55*a+.3*b)*(1.-.55*c);kH=(a*.05+b*.016-c*.05)*FD(20.);kR=.1*b;}
else if(kd==8.){float a=fb(vO*1.1),b=fb(vO*14.);diffuseColor.rgb*=.9+.14*a+.06*b;kH=b*.006*FD(16.);}
else if(kd==9.){float a=n3(vO*vec3(60.,5.,60.))*FD(60.),b=n3(vO*vec3(16.,2.5,16.));diffuseColor.rgb*=.6+.5*a+.4*b;kH=(a*.012+b*.03);kR=-.12*a;}
else if(kd==10.){vec3 q=vO*vec3(22.);float b=abs(sin(q.x+q.z+sin(q.y*2.)*.7))*abs(sin(q.y*2.));diffuseColor.rgb*=.72+.42*b*FD(22.)+.1*fb(vO*3.);kH=b*.012*FD(22.);kSh=.5;}
${wood ? `else if(kd==11.||kd==12.){vec2 c=floor(vO.xz+4.),q=fract(vO.xz)-.5;float a=h3(vec3(c,3.1)),b=h3(vec3(c.yx,7.7));if(b>.5)q=-q;vec2 of=vec2(a,h3(vec3(c,9.3)));vec2 dx=dFdx(vO.xz),dy=dFdy(vO.xz);vec3 t=gr(q*.21+of,dx*.21,dy*.21),f=gr(q.xy*.9+of.yx,dx*.9,dy*.9);float g=kd==11.?t.r:t.g,h=kd==11.?f.r:f.g;
diffuseColor.rgb*=clamp(1.+(g-.5)*(kd==11.?.95:1.7)+(h-.5)*.34,.25,1.9)*(.93+.14*b);diffuseColor.rgb*=mix(vec3(1.05,.97,.88),vec3(1.),smoothstep(.2,.6,g));kH=((g-.5)*(kd==11.?.003:.0018)+(h-.5)*.0009);kR=(.5-g)*.16;float ed=max(abs(q.x),abs(q.y));diffuseColor.rgb*=1.-.35*smoothstep(.475,.495,ed);}
else if(kd==13.||kd==14.){vec3 p=vO;float w=smoothstep(.38,.62,p.x*p.x/(p.x*p.x+p.z*p.z+1e-5));vec2 u1=vec2(p.y*.3+.13,p.x*.42+.31),u2=vec2(p.y*.3+.57,p.z*.42+.77);vec3 t=mix(gr(u1,dFdx(u1),dFdy(u1)),gr(u2,dFdx(u2),dFdy(u2)),w);u1*=4.;u2*=4.;vec3 f=mix(gr(u1,dFdx(u1),dFdy(u1)),gr(u2,dFdx(u2),dFdy(u2)),w);float g=kd==13.?mix(t.r,t.b,.35):mix(t.g,t.b,.4),h=kd==13.?f.r:f.g;diffuseColor.rgb*=clamp(1.+(g-.5)*(kd==13.?1.15:1.7)+(h-.5)*.4,.25,1.9);kH=(g-.5)*.003+(h-.5)*.001;kR=(.5-g)*.14;}
else if(kd==15.){vec2 u=abs(vO.x)>abs(vO.z)?vO.zx:vO.xz;u=u*vec2(.16,.34)+vec2(vO.y*.05,vO.y*.3);vec3 t=gr(u,dFdx(u),dFdy(u)),f=gr(u*4.,dFdx(u)*4.,dFdy(u)*4.);float g=mix(t.b,t.g,.35);diffuseColor.rgb*=clamp(1.+(g-.5)*1.7+(f.g-.5)*.35,.25,1.9);kH=(g-.5)*.004;kR=(.5-g)*.15;}
` : ''}else if(vM.x>.5){float a=fb(vO*3.),b=n3(vO*vec3(8.,130.,8.));kR=.16*(a-.35)+.06*b*FD(130.);diffuseColor.rgb*=.9+.18*a;kH=a*.004;}
${paint ? `else if(vM.z<.5){float a=fb(vO*2.3);vec3 e=vec3(abs(vO.x),abs(fract(vO.y*5.2+.31)-.5)/5.2,abs(vO.z));float w=.0032,px=max(pw*.8,.0004);float s=1.-smoothstep(w-px,w+px,min(e.y,min(e.x,e.z)));vec2 an=vec2(fract((atan(vO.x,vO.z)/6.28318)*18.)-.5,0.);float rr=length(vO.xz),rv=length(vec2(an.x/18.*6.28318*rr,e.y-.017));float r=1.-smoothstep(.0062-px,.0062+px,rv);r*=step(.06,rr)*FD(30.);s*=clamp(1.3-pw*70.,.0,1.);
diffuseColor.rgb*=(.95+.1*a)*(1.-.62*s)*(1.-.28*r);kH=-s*.003+r*.0022;kR=.05*(a-.45)+.3*s-.1*r;}
` : ''}else{float a=fb(vO*2.3);diffuseColor.rgb*=.93+.13*a;kR=.12*(a-.45);}
if(uSnow>0.&&vM.z<.5&&!(vM.w<-7.5&&vM.w>-8.5)&&${snow.toFixed(2)}>0.){float up=normalize(vWN).y;float e=fb(vWQ*1.6)*.75+n3(vWQ*7.)*.22;float s=smoothstep(.0,.16,up-1.06+${snow.toFixed(2)}*uSnow+(e-.5)*.7);sn=max(sn,s);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.86,.97)*(.88+.16*e),s);kH=mix(kH,e*.05+s*.05,s);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(clamp(vM.y+kR,.12,1.),.82,sn);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.x*(1.-sn);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(kH!=0.)normal=bmp(-vViewPosition,normal,kH,1.);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance+=diffuseColor.rgb*vM.z;
{float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.),f=pow(1.-nv,3.);totalEmissiveRadiance+=uRim*uRimK*f*${rim.toFixed(2)}*(.25+diffuseColor.rgb);
if(sn>.2){vec3 g=floor(vWQ*38.);float r=h3(g);vec3 gl=normalize(vec3(h3(g+3.1),h3(g+7.7),h3(g+1.3))-.5);float k=pow(max(dot(gl,normalize(cameraPosition-vWQ)),0.),60.)*step(.86,r);totalEmissiveRadiance+=k*sn*vec3(.9,.95,1.)*1.6*clamp(1.5-length(fwidth(vWQ))*30.,0.,1.);}}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);float am=dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.4))/max(dot(diffuseColor.rgb,vec3(.4)),.02);
if(kSh>0.)reflectedLight.directDiffuse+=(diffuseColor.rgb*.8+.12)*kSh*pow(1.-nv,2.6)*am;
if(kd==3.){float w=pow(1.-nv,1.8);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.55,.13,.07)*w*am*.55;reflectedLight.directDiffuse*=vec3(1.04,.99,.97);}
if(sn>0.)reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.84,.97,1.18),sn);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', (board ? 'if(kRf>0.&&vWN.y>.6){vec4 rp=mRf*vec4(vWQ,1.);vec2 ru=rp.xy/rp.w+(normal.xy-vNormal.xy)*.03;vec2 tx=1.4/vec2(textureSize(tRf,0));vec3 rc=texture2D(tRf,ru).rgb*.36+(texture2D(tRf,ru+tx).rgb+texture2D(tRf,ru-tx).rgb+texture2D(tRf,ru+vec2(tx.x,-tx.y)).rgb+texture2D(tRf,ru+vec2(-tx.x,tx.y)).rgb)*.16;float fv=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),4.);outgoingLight+=min(rc,vec3(4.))*kRf*(.11+.7*fv);}' : '') + 'outgoingLight=min(outgoingLight,vec3(60.));if(!(outgoingLight.x+outgoingLight.y+outgoingLight.z<200.))outgoingLight=vec3(0.);\n#include <opaque_fragment>');
    if (lm) { // 미리 계산한 실내 빛: 점광원은 빼고 구운 빛을 더한다
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('( NUM_POINT_LIGHTS > 0 )', '( 0 > 1 )').replace('#if defined( RE_IndirectDiffuse )', '#if defined( RE_IndirectDiffuse )\n').replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', 'vec3 lt=texture2D(uLM,vL).rgb;vec3 irradiance=lt*lt*uLK;').replace(/irradiance \+= getHemisphereLightIrradiance[^;]*;/, ''));
    }
  };
  m.customProgramCacheKey = () => 'pt' + rim + '_' + snow + lm + wood + board + paint; return m;
}
const SM = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
export const MAT = patch(SM());
export const MATS = patch(SM(), { snow: .42 }); // 바깥에 있는 사람과 썰매: 살짝 앉은 눈
export const MATR = patch(SM(), { rim: .12, snow: 1 }); // 방/배경용
const PM = (o = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, ...o });
export const MATW = patch(PM({ clearcoat: .55, clearcoatRoughness: .16 }), { rim: .6, wood: true }); // 체스 말: 광택을 입힌 진짜 나무결
export const MATT = patch(PM({ clearcoat: .8, clearcoatRoughness: .07 }), { paint: true }); // 로봇: 자동차처럼 반짝이는 도장
export const MATB = patch(SM(), { rim: .1, wood: true, board: true }); // 체스판: 옻칠 위에 말이 비친다
export const MATG = patch(SM({ transparent: true, opacity: .4, depthWrite: false }));
export const lightmapped = (tex, k) => { const m = SM(); m.userData.lm = { value: tex }; m.userData.lk = { value: k }; return patch(m, { rim: .05, lm: true }); };

const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export const G = {
  box: (x, y, z, r = .06, s = 2) => { r = Math.min(r, x / 2.01, y / 2.01, z / 2.01); return new RoundedBoxGeometry(x, y, z, s, r); },
  cube: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  sph: (r, w = 20, h = 14, ...a) => new THREE.SphereGeometry(r, w, h, ...a),
  cyl: (a, b, h, n = 24, ...r) => new THREE.CylinderGeometry(a, b, h, n, ...r),
  cone: (r, h, n = 20) => new THREE.ConeGeometry(r, h, n),
  tor: (R, r, a = 10, b = 32, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, a, b, arc),
  cap: (r, h, a = 6, b = 14) => new THREE.CapsuleGeometry(r, h, a, b),
  ico: (r, d = 0) => new THREE.IcosahedronGeometry(r, d),
  lathe: (pts, n = 36) => { // [r,y] 점들을 부드럽게 회전. 세 번째 값이 있으면 모서리를 각지게
    const v = pts.map(p => new THREE.Vector2(Math.max(p[0], 0), p[1])); return new THREE.LatheGeometry(v, n);
  },
  ext: (shape, d, b = .03, seg = 2) => { const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: seg, curveSegments: 10 }); g.translate(0, 0, -d / 2); return g; },
  tube: (pts, r, n = 32, k = 8, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), closed), n, r, k, closed),
  plane: (x, y, a = 1, b = 1) => new THREE.PlaneGeometry(x, y, a, b),
};
export const shape = (pts, holes = []) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return s; };

// 여러 조각을 한 메시로 합치는 조립기
export class Part {
  constructor() { this.P = []; this.N = []; this.C = []; this.M = []; this.I = []; this.n = 0; }
  // o: p[x,y,z] r[x,y,z] s 크기, m 금속 q 거칠기 e 발광 w 나뭇결, fn 정점별 색 함수
  add(g, col, o = {}) {
    const p = o.p || [0, 0, 0], r = o.r || [0, 0, 0], s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    _m.compose(V3(...p), _q.setFromEuler(_e.set(r[0], r[1], r[2], o.ord || 'XYZ')), V3(...s)); if (o.mx) _m.premultiply(o.mx);
    g = g.clone(); g.applyMatrix4(_m);
    const flip = _m.determinant() < 0, pos = g.attributes.position, nor = g.attributes.normal, L = pos.count;
    _c.set(col); const M = [o.m ?? 0, o.q ?? .6, o.e ?? 0, o.k ? -KIND[o.k] : o.w ?? 0];
    for (let i = 0; i < L; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      this.P.push(x, y, z); this.N.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      if (o.fn) { const c = o.fn(x, y, z, _c.clone()); this.C.push(c.r, c.g, c.b); } else this.C.push(_c.r, _c.g, _c.b);
      this.M.push(...M);
    }
    const ix = g.index, k = ix ? ix.count : L;
    for (let i = 0; i < k; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2; flip ? this.I.push(a + this.n, c + this.n, b + this.n) : this.I.push(a + this.n, b + this.n, c + this.n); }
    this.n += L; g.dispose(); return this;
  }
  mir(g, col, o = {}) { // 좌우 대칭으로 두 개
    this.add(g, col, o); return this.add(g, col, { ...o, mx: new THREE.Matrix4().makeScale(-1, 1, 1) });
  }
  geo() {
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', F(this.P, 3)); g.setAttribute('normal', F(this.N, 3)); g.setAttribute('color', F(this.C, 3)); g.setAttribute('aM', F(this.M, 4));
    g.setIndex(this.n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.I), 1) : new THREE.BufferAttribute(new Uint16Array(this.I), 1)); return g;
  }
  mesh(mat = MAT, sh = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = sh; m.receiveShadow = true; return m; }
}

// 조각한 캐릭터 모델 읽기
export const MODELS = {};
export function loadModels(buf, H) {
  for (const k in H) {
    const h = H[k], q = new Uint16Array(buf, h.o, h.n * 4), n = new Int8Array(buf, h.o + h.n * 8, h.n * 4), c = new Uint8Array(buf, h.o + h.n * 12, h.n * 4), ix = new Uint16Array(buf, h.o + h.n * 16, h.t * 3);
    const P = new Float32Array(h.n * 3), N = new Float32Array(h.n * 3), C = new Float32Array(h.n * 3), M = new Float32Array(h.n * 4);
    for (let i = 0; i < h.n; i++) {
      for (let j = 0; j < 3; j++) { P[i * 3 + j] = q[i * 4 + j] / 65535 * h.s + h.lo[j]; N[i * 3 + j] = n[i * 4 + j] / 127; C[i * 3 + j] = Math.pow(c[i * 4 + j] / 255, 2.2); }
      M[i * 4 + 1] = q[i * 4 + 3] / 65535; M[i * 4 + 3] = -n[i * 4 + 3];
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aM', new THREE.BufferAttribute(M, 4)); g.setIndex(new THREE.BufferAttribute(ix.slice(), 1)); MODELS[k] = g;
  }
}
export const HOOK = {};
export const model = (k, mat = MAT) => { const m = new THREE.Mesh(MODELS[k], mat); m.castShadow = m.receiveShadow = true; HOOK.fur?.(m, k); return m; };
export const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };

// 빛 알갱이 (별가루, 눈, 폭발, 연기)
const PV = `attribute float aS;attribute vec4 aC;varying vec4 vC;uniform float uH;void main(){vC=aC;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(aS*uH*projectionMatrix[1][1]/-m.z,220.);}`;
export const pSize = { value: 400 };
export class Particles {
  constructor(max, { add = true, shape: sh = 'soft' } = {}) {
    this.max = max; this.L = []; const g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(max), 1)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(max * 4), 4));
    const f = { soft: 'float a=smoothstep(.5,.0,d);a*=a;', star: 'float x=abs(q.x),y=abs(q.y);float a=smoothstep(.5,0.,d)*.6+clamp(.018/(x*y*14.+.018),0.,1.)*smoothstep(.5,.1,d);', disc: 'float a=smoothstep(.5,.38,d);' }[sh];
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uH: pSize }, vertexShader: PV, fragmentShader: `varying vec4 vC;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);${f}gl_FragColor=vec4(vC.rgb,vC.a*a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
    this.o.frustumCulled = false; g.setDrawRange(0, 0);
  }
  emit(p, v, { life = 1, size = .2, col = 0xffffff, g = 0, drag = 0, grow = 0, a = 1, tw = 0 } = {}) {
    if (this.L.length >= this.max) this.L.shift(); const c = new THREE.Color(col);
    this.L.push({ x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, t: 0, life, size, r: c.r, gg: c.g, b: c.b, g, drag, grow, a, tw, ph: Math.random() * 9 });
  }
  burst(p, n, sp, o = {}) { for (let i = 0; i < n; i++) { const v = V3(Math.random() - .5, Math.random() - .5 + (o.up || 0), Math.random() - .5).normalize().multiplyScalar(sp * (.35 + Math.random() * .8)); this.emit(p, v, { ...o, col: Array.isArray(o.col) ? o.col[i % o.col.length] : o.col, life: (o.life || 1) * (.6 + Math.random() * .7), size: (o.size || .2) * (.5 + Math.random()) }); } }
  update(dt) {
    const P = this.g.attributes.position.array, S = this.g.attributes.aS.array, C = this.g.attributes.aC.array; let n = 0;
    this.L = this.L.filter(q => (q.t += dt) < q.life);
    for (const q of this.L) {
      const k = Math.exp(-q.drag * dt); q.vx *= k; q.vy = q.vy * k - q.g * dt; q.vz *= k; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      const u = q.t / q.life; P[n * 3] = q.x; P[n * 3 + 1] = q.y; P[n * 3 + 2] = q.z; S[n] = q.size * (1 + q.grow * u);
      C[n * 4] = q.r; C[n * 4 + 1] = q.gg; C[n * 4 + 2] = q.b; C[n * 4 + 3] = q.a * Math.min(1, u * 12) * (1 - u) * (q.tw ? .55 + .45 * Math.sin(q.t * q.tw + q.ph) : 1); n++;
    }
    this.g.setDrawRange(0, n); for (const k of ['position', 'aS', 'aC']) this.g.attributes[k].needsUpdate = true;
  }
}
// 부드러운 빛 번짐 스프라이트
let _gt; export function glow(col, size, op = 1) {
  if (!_gt) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(.6, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); _gt = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: _gt, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s;
}
export function canvasTex(w, h, fn, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));
