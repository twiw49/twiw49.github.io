import { THREE, V3, G, Part, MATR, U, rng, NOISE, clamp, canvasTex } from './gfx.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
// 자연: 하늘과 오로라, 눈 덮인 숲, 얼음 호수, 끝없이 흘러가는 땅과 바다
export const tex = {}; // main에서 채운다: fir, firN, land, city
const N2 = `float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float f2(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=mat2(.8,.6,-.6,.8)*p*2.03+7.1;a*=.5;}return s;}`;

// ---------- 하늘 ----------
const SKYF = `varying vec3 d;uniform float t,au,st,mk;uniform vec3 a,b,c,sd,sc;uniform vec2 lp;${N2}
vec3 aur(vec3 v){if(v.y<.03)return vec3(0.);vec3 o=vec3(0.);float j=h2(gl_FragCoord.xy+fract(t)*17.);
for(int i=0;i<26;i++){float k=(float(i)+j)/26.,H=.9+k*1.5;vec2 p=v.xz/(v.y+.12)*H;float w=n2(p*.55+vec2(t*.021,3.))*2.2;vec2 q=p+vec2(w,w*.6)*.8;float r=abs(n2(q*.62+vec2(-t*.013,t*.018))-.5)*2.;float cur=pow(max(1.-r*2.6,0.),3.);r=abs(n2(q*.95+vec2(9.,t*.02))-.5)*2.;cur+=.5*pow(max(1.-r*3.2,0.),3.);
cur*=.45+.9*n2(q*vec2(7.,7.)+t*.09);vec3 h=mix(vec3(.08,1.,.42),vec3(.12,.75,.85),smoothstep(.15,.55,k));h=mix(h,vec3(.62,.18,.85),smoothstep(.45,1.,k));o+=h*cur*exp(-k*2.3)*smoothstep(0.,.09,k+.03);}
return o/26.*smoothstep(.03,.26,v.y)*(.35+.65*smoothstep(-.75,.5,dot(normalize(v.xz),normalize(lp))));}
void main(){vec3 v=normalize(d);float y=v.y;vec3 col=mix(c,b,smoothstep(-.02,.24,y));col=mix(col,a,smoothstep(.15,.8,y));
if(st>0.&&y>-.02){vec3 av=abs(v);vec2 uv=av.y>.5?v.xz/av.y:(av.x>av.z?vec2(v.z/v.x,v.y/av.x):vec2(v.x/v.z,v.y/av.z));uv+=av.y>.5?0.:av.x>av.z?5.*sign(v.x):11.*sign(v.z);vec2 q=uv*62.;for(int k=0;k<3;k++){vec2 g=floor(q),f=fract(q)-.5;float r=h2(g+float(k)*31.);vec2 o=(vec2(h2(g+7.),h2(g+13.))-.5)*.7;float m=pow(h2(g+3.),7.),w=min(fwidth(q.x)*.75,.12);float s=smoothstep(w+.035+.07*m,0.,length(f-o));col+=st*s*step(.72,r)*(.16+3.6*m)*(.75+.25*sin(t*(1.+r*4.)+r*90.))*mix(vec3(1.,.86,.7),vec3(.72,.85,1.),h2(g+21.))*smoothstep(-.02,.18,y);q*=1.83;}
float mw=exp(-pow(dot(v,normalize(vec3(.55,.45,-.7)))*3.2,2.));col+=st*mw*vec3(.05,.06,.12)*(.3+1.2*f2(uv*4.))*smoothstep(0.,.3,y);}
if(au>0.)col+=au*aur(v)*vec3(1.,1.,1.)*5.;
float m=max(dot(v,sd),0.);col+=sc*(pow(m,900.)*.6+pow(m,60.)*.12+pow(m,8.)*.05);
if(mk>0.){vec3 x=normalize(cross(vec3(0,1,0),sd)),z=cross(sd,x);vec2 q=vec2(dot(v,x),dot(v,z))/mk;float r=length(q);if(r<1.05&&dot(v,sd)>0.){float n=sqrt(max(1.-r*r,0.));float cr=f2(q*2.2+4.)*.65+f2(q*7.)*.35;vec3 mc=vec3(1.,.96,.86)*(.62+.62*smoothstep(.3,.7,cr))*(.55+.45*n)*3.2;col=mix(col,mc,smoothstep(1.,.97,r));}}
gl_FragColor=vec4(col,1.);}`;
export function heaven({ top = '#030818', mid = '#0b1c46', low = '#27457e', aurora = 1, stars = 1, sun = [-.4, .5, -.7], sunC = '#bcd0ff', moon = .055, look = [0, -1] } = {}) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: U.time, a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(mid) }, c: { value: new THREE.Color(low) }, au: { value: aurora }, st: { value: stars }, sd: { value: V3(...sun).normalize() }, sc: { value: new THREE.Color(sunC) }, mk: { value: moon }, lp: { value: new THREE.Vector2(...look) } }, vertexShader: 'varying vec3 d;void main(){d=(modelMatrix*vec4(position,0.)).xyz;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(d,1.);gl_Position=p.xyww;}', fragmentShader: SKYF });
  const s = new THREE.Mesh(G.sph(400, 32, 20), m); s.frustumCulled = false; s.renderOrder = 10; s.u = m.uniforms; return s;
}

// ---------- 숲: 블렌더로 미리 그린 실사 전나무 ----------
// 여섯 칸 중 [칸, 나무 전체 높이 비율, 잎이 시작하는 높이]
const TV = [[2, 1, .30], [3, 1, .30], [4, 1.05, .32], [5, 1.05, .32], [0, 1, .5], [1, 1, .5]];
const FV = shadow => `attribute vec4 iP;attribute vec4 iS;uniform vec3 L,wrap,cp0;uniform float t;varying vec2 u;varying float sh,vh;varying vec3 vx,vz,wp;${N2}HGT
void main(){vec3 o=iP.xyz;float s=iP.w;WRAP
vec3 f=${shadow ? 'L' : 'cp0-o'};f.y=0.;f=normalize(f);vec3 r=vec3(f.z,0.,-f.x);float fl=iS.z;vec2 q=position.xy;float W=s*.4*(1.-iS.y);vec3 p=o+r*(q.x-.5)*s*.4*fl+vec3(0.,1.,0.)*q.y*s*(1.-iS.y);p.xz+=vec2(sin(t*.9+o.x),cos(t*.7+o.z))*.012*s*q.y*q.y;
u=vec2((iS.x+.004+q.x*.992)/6.,iS.y+q.y*(1.-iS.y));sh=iS.w;vh=q.y;vx=r*fl;vz=f;wp=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);SCALE}`;
export class Forest {
  // L: 빛 방향, trees: [x,y,z,높이,종류?,잎부터?] 목록
  constructor(trees, { sun = [-.4, .5, -.7], sunC = '#bcd0ff', sunI = 1.4, sky = '#4a69a8', gnd = '#8fa6d8', skyI = .8, hgt = '', wrap = '', shadow = true, R = rng(3), warm } = {}) {
    const n = trees.length, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = new Float32Array(n * 4), B = new Float32Array(n * 4);
    trees.forEach((q, i) => { const v = TV[q[4] ?? (R() * 4.6 | 0)], cut = q[5] ?? 1; A.set([q[0], q[1], q[2], q[3] / (1 - v[2] * cut)], i * 4); B.set([v[0], v[2] * cut, R() < .5 ? -1 : 1, .72 + R() * .4], i * 4); });
    g.setAttribute('iP', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iS', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = n;
    const u = this.u = { t: U.time, L: { value: V3(...sun).normalize() }, sc: { value: new THREE.Color(sunC).multiplyScalar(sunI) }, sk: { value: new THREE.Color(sky).multiplyScalar(skyI) }, gn: { value: new THREE.Color(gnd).multiplyScalar(skyI) }, m: { value: tex.fir }, nm: { value: tex.firN }, wrap: { value: V3() }, cp0: { value: V3() }, wl: { value: new THREE.Vector4(...(warm?.p || [0, 0, 0]), warm?.r || 1) }, wc: { value: new THREE.Color(warm?.c || 0).multiplyScalar(warm?.i || 0) }, hu: { value: 1 } };
    const vs = (s, sc) => FV(s).replace('HGT', hgt).replace('WRAP', wrap).replace('SCALE', sc);
    const m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, alphaToCoverage: true, vertexShader: vs(false, ''), fragmentShader: `varying vec2 u;varying float sh,vh;varying vec3 vx,vz,wp;uniform sampler2D m,nm;uniform vec3 L,sc,sk,gn,wc;uniform vec4 wl;
void main(){vec4 c=texture2D(m,u);vec2 px=fwidth(u*vec2(3072.,1280.));float lod=max(0.,log2(max(px.x,px.y)));float a=c.a*(1.+lod*.32);a=smoothstep(.28,.72,a);if(a<.08)discard;vec3 n=texture2D(nm,u).xyz*2.-1.;n=normalize(vx*n.x+vec3(0.,1.,0.)*n.y+vz*n.z);
float d=max(dot(n,L),0.),bk=pow(max(dot(-vz,L),0.),2.)*.35*(1.-vh*.3);vec3 al=c.rgb;al=mix(vec3(dot(al,vec3(.33))),al,1.15);vec3 lt=sc*(d*.95+bk)+mix(gn,sk,n.y*.5+.5)*(.32+.55*vh);vec3 wv=wl.xyz-wp;float wd=length(wv);lt+=wc*max(dot(n,wv/wd)*.7+.3,0.)/(1.+wd*wd/(wl.w*wl.w));gl_FragColor=vec4(al*lt*sh,a);}` });
    const o = this.o = new THREE.Mesh(g, m); o.frustumCulled = false; o.onBeforeRender = (r, s, c) => u.cp0.value.setFromMatrixPosition(c.matrixWorld);
    if (shadow) { o.castShadow = true; o.customDepthMaterial = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: vs(true, ''), fragmentShader: 'varying vec2 u;uniform sampler2D m;void main(){if(texture2D(m,u).a<.45)discard;gl_FragColor=vec4(1.);}' }); }
  }
}

// ---------- 얼음 호수: 주변이 그대로 비친다 ----------
export function ice(w, h, { res = 900, shore = 'float edge(vec2 p){return 1.;}', tint = '#0d2a4a', sun = [-.4, .5, -.7], sunC = '#bcd0ff', snowC = '#aebfe6', k = 1 } = {}) {
  const r = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: res * 1.6 | 0, textureHeight: res, multisample: 0, clipBias: .002, shader: { name: 'ice', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, t: { value: 0 }, L: { value: V3() }, sc: { value: new THREE.Color() }, tn: { value: new THREE.Color() }, sn: { value: new THREE.Color() }, k: { value: 1 } }, vertexShader: 'uniform mat4 textureMatrix;varying vec4 uv4;varying vec3 w;void main(){uv4=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `uniform sampler2D tDiffuse;uniform vec3 color,L,sc,tn,sn;uniform float k;varying vec4 uv4;varying vec3 w;${N2}
vec2 vo(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(h2(i+g),h2(i+g+19.));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}
${shore}
void main(){vec2 p=w.xz;float e=edge(p);if(e<.01)discard;vec3 V=normalize(cameraPosition-w);float dist=length(cameraPosition-w);
vec2 q=p+vec2(n2(p*.7),n2(p*.7+5.))*1.1;vec2 v=vo(q*.16);float w1=fwidth(q.x)*.16+.004;float cr=smoothstep(w1+.022,w1*.3,v.y-v.x);vec2 v3=vo(q*.55+3.);cr+=.4*smoothstep(w1*3.4+.03,0.,v3.y-v3.x)*smoothstep(.45,.6,n2(p*.13));cr*=.35+.65*n2(p*2.);
float dp=f2(p*.35+2.),bb=smoothstep(.72,.8,n2(p*6.))*smoothstep(.5,.7,n2(p*.5+9.));
vec3 N=normalize(vec3((n2(p*1.4)-.5)*.05+(n2(p*9.)-.5)*.018,1.,(n2(p*1.4+7.)-.5)*.05+(n2(p*9.+3.)-.5)*.018));
float sm=smoothstep(.46,.68,f2(p*vec2(.16,.24)+4.)+.35*(1.-e)+.14*(n2(p*1.7)-.5));sm=max(sm,smoothstep(.75,.35,e));
vec2 uv=uv4.xy/uv4.w+N.xz*vec2(.35,.55);vec3 rf=vec3(0.);float ro=.0016+.004*n2(p*.8);for(int i=0;i<7;i++){float f=float(i)-3.;rf+=texture2D(tDiffuse,uv+vec2(f*ro*.25,f*ro*1.4)).rgb;}rf/=7.;
float fr=.05+.95*pow(1.-max(dot(V,N),0.),4.);fr=mix(fr,1.,.18);
vec3 body=mix(tn*.35,tn*1.5+vec3(.02,.05,.07),dp);body+=vec3(.5,.62,.8)*(cr*.5+bb*.25)*(.25+sc*.35);vec3 c=mix(body*(.35+dot(sc,vec3(.3))),rf,clamp(fr*k,0.,.96));
vec3 H=normalize(L+V);c+=sc*pow(max(dot(N,H),0.),420.)*4.;
float un=f2(p*.9)*.5+n2(p*5.)*.15;vec3 sw=sn*(.62+.5*un)*(.45+max(L.y,0.)*1.1*sc);vec3 g=floor(vec3(p*34.,3.));float sp=step(.985,h2(g.xy))*pow(h2(g.xy+floor(cameraPosition.xz*2.)),6.);sw+=sp*1.2*step(dist,30.);c=mix(c,sw,sm);gl_FragColor=vec4(c,1.);}` } });
  const u = r.material.uniforms; u.L.value.set(...sun).normalize(); u.sc.value.set(sunC); u.tn.value.set(tint); u.sn.value.set(snowC); u.k.value = k; r.rotation.x = -Math.PI / 2; const old = r.onBeforeRender, rc = r.getReflectionCamera ?? null; r.forceUpdate = false;
  r.onBeforeRender = function (R, s, c) { if (rc) rc.call(r, c).layers.set(0); old.call(r, R, s, c); }; r.u = u; return r;
}

// ---------- 눈 덮인 땅 ----------
const nz = (() => { const f = (x, y) => { let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }; return (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (f(i, j) * (1 - u) + f(i + 1, j) * u) * (1 - v) + (f(i, j + 1) * (1 - u) + f(i + 1, j + 1) * u) * v; }; })();
export const noise2 = nz; export const fbm2 = (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * nz(x, y); const t = x * .8 - y * .6; y = (x * .6 + y * .8) * 2.03 + 7.1; x = t * 2.03 + 7.1; a *= .5; } return s; };
export function snowLand(size, seg, h, { col = '#dfe8fb', mat = MATR, strip } = {}) { // 가운데로 갈수록 촘촘한 격자
  const g = new THREE.PlaneGeometry(size, strip ? 2 : size, seg, strip ? strip.seg : seg); g.rotateX(-Math.PI / 2); const P = g.attributes.position, S = size / 2; for (let i = 0; i < P.count; i++) { if (strip) { const x = P.getX(i) + strip.x, z = strip.z0 - strip.d * Math.pow((1 - P.getZ(i)) / 2, 1.7); P.setXYZ(i, x, h(x, z), z); continue; } let x = P.getX(i) / S, z = P.getZ(i) / S; x = Math.sign(x) * Math.pow(Math.abs(x), 1.9) * S; z = Math.sign(z) * Math.pow(Math.abs(z), 1.9) * S; P.setXYZ(i, x, h(x, z), z); } g.computeVertexNormals(); const p = new Part(); p.add(g, col, { q: .9, k: 'snow' }); const m = p.mesh(mat, false); m.userData.h = h; return m;
}
export const warmLight = (x, y, z, i = 60, d = 22, c = 0xffb060) => { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); return l; };
export { N2 };

// ---------- 끝없이 흘러가는 땅 ----------
// 높이 함수 하나를 땅, 나무가 함께 쓴다. bi=(언덕, 산, 바닥 높이, 호수 높이) sp=흘러간 거리
export const HGT = `uniform vec4 bi;uniform float sp,gy;
float hgt(vec2 p){float a=f2(p*.011+3.),b=f2(p*.034+9.);float side=smoothstep(14.,120.,abs(p.x+22.*sin(p.y*.012)));float r=f2(p*.0085+20.);r=1.-abs(2.*r-1.);r=r*r*r;float r2=1.-abs(2.*f2(p*.026+5.)-1.);float m=(r*.85+r2*r2*r*.45)*bi.y*(.12+.88*side);float h=bi.z+(a-.42)*bi.x*(.5+side)+(b-.5)*bi.x*.28+m;return h>bi.w?h:bi.w;}`;
export function scrollLand(u, { size = 760, seg = 330 } = {}) {
  const c = size / seg, g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: `varying vec3 w;varying vec2 P;${N2}${HGT}void main(){vec3 p=position;float o=mod(sp,${c.toFixed(5)});p.z+=${(size * .24).toFixed(1)}-o;P=vec2(p.x,p.z+sp);p.y=hgt(P)+gy;w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `varying vec3 w;varying vec2 P;uniform vec3 L,sc,sk,gn;uniform float rk;${N2}${HGT}
void main(){float d=length(w-cameraPosition);float e=max(.6,d*.006);float h=hgt(P);vec3 n=normalize(vec3(h-hgt(P+vec2(e,0.)),e,h-hgt(P+vec2(0.,e))));float ice=step(h,bi.w+.02);vec2 q=P*.5;float nb=clamp(1.4-d*.012,0.,1.);vec3 nn=normalize(n+vec3(n2(q*3.)-.5,0.,n2(q*3.+7.)-.5)*.35*nb+vec3(f2(P*.12)-.5,0.,f2(P*.12+4.)-.5)*.5*(1.-ice));
float st=smoothstep(.80,.62,n.y+(f2(P*.09)-.5)*.35)*rk*(1.-ice);float ft=f2(vec2(P.x*.2+h*.5,h*.35+P.y*.2));vec3 rock=mix(vec3(.075,.08,.10),vec3(.20,.20,.23),ft);vec3 snow=vec3(.80,.86,.97)*(.86+.2*f2(P*.05));vec3 al=mix(snow,rock,st);
al=mix(al,mix(vec3(.05,.13,.22),vec3(.62,.72,.88),smoothstep(.42,.66,f2(P*.07+2.))),ice);
float df=max(dot(nn,L),0.),wr=max(dot(nn,L)*.6+.4,0.);float ao=.62+.38*smoothstep(-.05,.10,f2(P*.03+9.)-.42);vec3 c=al*(sc*mix(wr,df,.7)+mix(gn,sk,nn.y)*ao);vec3 V=normalize(cameraPosition-w),H=normalize(L+V);c+=ice*sc*pow(max(dot(normalize(mix(vec3(0.,1.,0.),nn,.1)),H),0.),90.)*1.6;c+=ice*sk*pow(1.-max(V.y,0.),4.)*1.2;
vec2 g=floor(P*7.);c+=(1.-st)*step(.985,h2(g))*pow(max(dot(normalize(vec3(h2(g+3.),1.2,h2(g+5.))-vec3(.5,0.,.5)),H),0.),40.)*sc*2.*nb;gl_FragColor=vec4(c,1.);}` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
export function scrollForest(u, n, R = rng(5), { wide = 330, len = 480 } = {}) {
  const T = []; for (let i = 0; i < n; i++) { const x = (R() < .5 ? -1 : 1) * Math.pow(R(), 1.35) * wide, z = R() * len; T.push([x, 0, z, 6.5 + R() * 8, undefined, 1]); }
  const f = new Forest(T, { shadow: false, R, hgt: HGT + 'uniform vec2 fr;', wrap: `o.z=mod(o.z-sp,${len}.)-120.;{vec2 P=vec2(o.x,o.z+sp);float h=hgt(P);float k=n2(P*.035+4.);if(h<bi.w+.6||h>fr.y+bi.z||k<fr.x||h2(floor(P*.7))>1.2)s=0.;o.y=h+gy-.3;}` }); for (const k of ['bi', 'sp', 'gy', 'fr']) f.u[k] = u[k]; f.u.L = u.L; f.u.sc = u.sc; f.u.sk = u.sk; f.u.gn = u.gn; f.o.material.uniforms = f.u; return f;
}
// ---------- 밤바다: 달빛과 도시 불빛이 물결에 흔들린다 ----------
export function sea(w, h, { res = 720, sun = [-.4, .5, -.7], sunC = '#bcd0ff', wave = 1, deep = '#04101f' } = {}) {
  const r = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: res * 1.6 | 0, textureHeight: res, multisample: 0, clipBias: .002, shader: { name: 'sea', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, t: U.time, sp: { value: 0 }, L: { value: V3() }, sc: { value: new THREE.Color() }, dp: { value: new THREE.Color() }, wv: { value: 1 } }, vertexShader: 'uniform mat4 textureMatrix;varying vec4 uv4;varying vec3 w;void main(){uv4=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `uniform sampler2D tDiffuse;uniform vec3 color,L,sc,dp;uniform float t,sp,wv;varying vec4 uv4;varying vec3 w;${N2}
float H(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){p=mat2(.8,.6,-.6,.8)*p*1.93;s+=a*abs(n2(p+vec2(t*(.5+.2*float(i)),t*.4))*2.-1.);a*=.52;}return max(1.-s,0.);}
void main(){vec2 p=(w.xz+vec2(0.,sp))*.11;float d=length(cameraPosition-w);vec3 V=(cameraPosition-w)/d;float e=.02+d*.0006,h=H(p);float k=wv*1.1/(1.+d*.006);vec3 N=normalize(vec3((h-H(p+vec2(e,0.)))*k,e*4.,(h-H(p+vec2(0.,e)))*k));
vec2 uv=uv4.xy/uv4.w;vec2 of=N.xz*vec2(.10,.26);vec3 rf=vec3(0.);for(int i=0;i<5;i++){float f=float(i)-2.;rf+=texture2D(tDiffuse,uv+of*(1.+f*.22)+vec2(0.,f*.006)).rgb;}rf/=5.;
float fr=.03+.97*pow(1.-max(dot(V,N),0.),4.);vec3 c=mix(dp*(.6+.9*h)+vec3(.0,.03,.05)*pow(h,3.),rf,clamp(fr,0.,1.));vec3 Hv=normalize(L+V);c+=sc*pow(max(dot(N,Hv),0.),160.)*3.2;c+=vec3(.5,.6,.75)*smoothstep(.80,.95,h)*.22*(1.-smoothstep(40.,190.,d));gl_FragColor=vec4(c,1.);}` } });
  const u = r.material.uniforms; u.t = U.time; u.L.value.set(...sun).normalize(); u.sc.value.set(sunC); u.dp.value.set(deep); u.wv.value = wave; r.rotation.x = -Math.PI / 2; const old = r.onBeforeRender, rc = r.getReflectionCamera; r.onBeforeRender = function (R, s, c) { rc.call(r, c).layers.set(0); old.call(r, R, s, c); }; r.u = u; return r;
}
// 부드러운 구름 덩어리
export function puff(n, R, { size = 22, col = '#9fb6e6', a = .5 } = {}) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = new Float32Array(n * 4); g.setAttribute('iP', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = n;
  const u = { t: U.time, c: { value: new THREE.Color(col) }, a: { value: a }, L: { value: V3(-.4, .5, -.7).normalize() } };
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 iP;varying vec2 q;varying float s,z;void main(){vec4 m=viewMatrix*vec4(iP.xyz,1.);q=position.xy;s=iP.w;m.xy+=position.xy*iP.w*vec2(1.5,.8);z=-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 q;varying float s,z;uniform float t,a;uniform vec3 c;${N2}void main(){float r=dot(q,q);if(r>1.)discard;float n=f2(q*2.3+s*7.+t*.02),k=smoothstep(.18,.75,n*(1.15-r)+.12*(1.-r));k*=smoothstep(2.,16.,z);gl_FragColor=vec4(c*(.55+.75*smoothstep(-.8,.9,q.y+n*.8-.4)),k*a);}` })); o.frustumCulled = false; o.A = A; o.u = u; o.at = g.attributes.iP; return o;
}

// ---------- 집 안의 크리스마스트리: 잔가지마다 바늘잎이 달린 진짜 같은 전나무 ----------
let twig; const twigTex = () => twig ||= canvasTex(256, 512, (c, w, h) => {
  const R = rng(4); c.clearRect(0, 0, w, h); c.lineCap = 'round'; const G2 = ['#2f6a3c', '#3c7d47', '#265a35', '#4a8c50', '#1f4d2e'];
  const sprig = (x, y, a, L, n) => { const ex = x + Math.sin(a) * L, ey = y - Math.cos(a) * L; c.strokeStyle = '#4a3a24'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); for (let i = 0; i < n; i++) { const u = i / n, px = x + (ex - x) * u, py = y + (ey - y) * u, s = i % 2 ? 1 : -1, b = a + s * (.85 - u * .45 + (R() - .5) * .3), l = (20 + R() * 9) * (1 - u * .45); c.strokeStyle = G2[R() * 5 | 0]; c.lineWidth = 2.6; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.sin(b) * l, py - Math.cos(b) * l); c.stroke(); } };
  sprig(128, 505, 0, 460, 190); for (let k = 0; k < 9; k++) { const y = 470 - k * 44, L = 118 * (1 - k * .075); sprig(128, y, .95, L, 58); sprig(128, y - 16, -.95, L, 58); }
});
export function xmasTree(x, y, z, H, r0, { R = rng(9), y0 = .14, dark = 1 } = {}) {
  const tip = (u, a, k = 1) => { const r = ((1 - u) * r0 + .06 * r0) * k; return [x + Math.sin(a) * r, y + H * (y0 + u * (1 - y0)) - r * .22, z + Math.cos(a) * r]; }; const M = [], C = [], o = new THREE.Object3D(), col = new THREE.Color(), dir = V3(), up = V3();
  const tiers = Math.round(H * 4.4); for (let l = 0; l < tiers; l++) { const u = l / (tiers - 1) * .97, n = Math.round(7 + (1 - u) * 13), rr = (1 - u) * r0 + .07 * r0; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + l * 2.4 + R() * .3, q = rr * (.84 + R() * .26), yy = y + H * (y0 + u * (1 - y0)); const seg = Math.max(1, Math.round(q / (H * .085))); for (let k = 0; k < seg; k++) { const s = k / seg, d = q * s, L = Math.min(q, H * .125) * (1.25 - s * .15); for (const t of k === seg - 1 ? [0, 1.57] : [.5]) { dir.set(Math.sin(a), -.2 - s * .16 + u * .5, Math.cos(a)).normalize(); up.set(Math.sin(t + a), 1.3, Math.cos(t + a)).cross(dir).normalize(); const nn = up.clone().cross(dir); o.matrix.makeBasis(up, dir, nn); o.matrix.scale(V3(L * .62, L, L)); o.matrix.setPosition(x + Math.sin(a) * d, yy - d * (.2 + s * .08), z + Math.cos(a) * d); M.push(o.matrix.clone()); col.setScalar((.3 + .95 * Math.pow((s + 1 / seg), 1.2)) * (.82 + R() * .36) * dark); C.push(col.clone()); } } } }
  for (let k = 0; k < 3; k++) { o.matrix.makeRotationY(k * 1.05); o.matrix.scale(V3(H * .07, H * .12, 1)); o.matrix.setPosition(x, y + H * .93, z); M.push(o.matrix.clone()); C.push(col.setScalar(1).clone()); }
  const g = new THREE.PlaneGeometry(1, 1, 1, 3); g.translate(0, .5, 0); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, -.14 * P.getY(i) ** 2); g.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({ map: twigTex(), alphaTest: .42, side: THREE.DoubleSide, roughness: .62 }); const I = new THREE.InstancedMesh(g, m, M.length); M.forEach((q, i) => { I.setMatrixAt(i, q); I.setColorAt(i, C[i]); }); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; const T = new THREE.Group(); T.add(I); const p = new Part(); p.add(G.cyl(H * .012, H * .03, H * .92, 12), '#4a3424', { p: [x, y + H * .46, z], k: 'bark' }); T.add(p.mesh(MATR)); return { o: T, tip };
}
