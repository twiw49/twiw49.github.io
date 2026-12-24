// 영화 같은 화면: 틈새 그림자, 아웃포커스, 공기 원근 안개, 빛줄기, 번짐, 색 보정
import * as THREE from 'three';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH = `uniform sampler2D tD;uniform vec2 cz;uniform vec2 tf;float lin(vec2 p){float d=texture2D(tD,p).x;return cz.x*cz.y/(cz.y-d*(cz.y-cz.x));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)).setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2)));
quad.frustumCulled = false; const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const mat = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, ...o });
const T = v => ({ value: v }); const V2 = () => T(new THREE.Vector2());
const NOISE = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

export class Post {
  constructor(r) {
    this.r = r; this.q = 0; const L = THREE.LinearFilter, H = THREE.HalfFloatType;
    this.mk = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: H, minFilter: L, magFilter: L, depthBuffer: false, ...o });
    this.main = this.mk({ samples: 4, depthBuffer: true }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.ao = [this.mk(), this.mk()]; this.half = this.mk(); this.dof = [this.mk(), this.mk()]; this.ray = [this.mk(), this.mk()]; this.bl = [0, 1, 2, 3, 4, 5, 6].map(() => this.mk()); this.up = [0, 1, 2, 3, 4, 5].map(() => this.mk());
    const D = this.D = { tD: T(this.main.depthTexture), cz: V2(), tf: V2() };
    // 틈새 그림자
    this.mAO = mat(`${DEPTH}varying vec2 v;uniform vec2 px;uniform float R;
vec3 P(vec2 p){float z=lin(p);return vec3((p*2.-1.)*tf*z,-z);}
void main(){vec3 p=P(v);if(-p.z>cz.y*.55){gl_FragColor=vec4(1.);return;}
vec3 r=P(v+vec2(px.x,0.))-p,l=p-P(v-vec2(px.x,0.)),u=P(v+vec2(0.,px.y))-p,d=p-P(v-vec2(0.,px.y));vec3 dx=abs(r.z)<abs(l.z)?r:l,dy=abs(u.z)<abs(d.z)?u:d;vec3 n=normalize(cross(dx,dy));
float j=ign(gl_FragCoord.xy),R1=R*clamp(-p.z*.12,.35,4.),rs=clamp(R1/(-p.z*tf.y),2.*px.y,.22);float o=0.;const int N=14;
for(int i=0;i<N;i++){float a=(float(i)+j)*2.39996,k=sqrt((float(i)+.5)/float(N));vec2 q=vec2(cos(a),sin(a))*k*rs;q.x*=px.x/px.y;vec3 s=P(v+q)-p;float dl=dot(s,s);float t=max(dot(n,s)/sqrt(dl+1e-5)-.06,0.);o+=t*smoothstep(1.,0.,sqrt(dl)/(R1*1.6));}
gl_FragColor=vec4(vec3(clamp(1.-o/float(N)*2.3,0.,1.)),1.);}`, { ...D, px: V2(), R: T(.55) });
    this.mBl = mat(`${DEPTH}uniform sampler2D t;uniform vec2 d;varying vec2 v;void main(){float z=lin(v),w=1.,s=texture2D(t,v).r;for(int i=1;i<5;i++){float k=exp(-float(i*i)*.09);for(int g=-1;g<2;g+=2){vec2 q=v+d*float(i*g);float e=k*exp(-abs(lin(q)-z)/z*60.);s+=texture2D(t,q).r*e;w+=e;}}gl_FragColor=vec4(vec3(s/w),1.);}`, { ...D, t: T(null), d: V2() });
    // 안개 + 틈새 그림자를 입힌 그림을 반으로 줄이고 흐림 크기를 알파에 담는다
    const FOG = `uniform sampler2D tC,tA;uniform mat4 iV;uniform vec3 cp,fc,sc,sd;uniform vec4 fg;uniform float tm,aoK;${NOISE}
vec3 shade(vec2 p,float z){vec3 c=texture2D(tC,p).rgb;float sky=step(cz.y*.6,z);float a=mix(1.,texture2D(tA,p).r,aoK*(1.-sky));c*=mix(vec3(a),vec3(1.),clamp(dot(c,vec3(.3))-.9,0.,1.));
if(fg.x>0.){vec3 vd=vec3((p*2.-1.)*tf,-1.);vec3 wd=(iV*vec4(vd,0.)).xyz;float L=min(z,fg.w)*length(vd);vec3 d=normalize(wd);float h0=(cp.y-fg.z)*fg.y,dh=d.y*fg.y;float I=exp(-h0)*(abs(dh)<1e-4?L:(1.-exp(-clamp(dh*L,-30.,30.)))/dh);
vec3 m=cp+d*min(L,40.)*.6;float n=.65+.7*n3(m*.13+vec3(tm*.12,0.,tm*.05));float f=1.-exp(-max(I,0.)*fg.x*n);f*=mix(1.,.55,sky);float g=pow(max(dot(d,sd),0.),6.);c=mix(c,fc+sc*g,clamp(f,0.,1.));}return c;}`;
    const F = this.F = { tC: T(this.main.texture), tA: T(this.ao[0].texture), iV: T(new THREE.Matrix4()), cp: T(new THREE.Vector3()), fc: T(new THREE.Color()), sc: T(new THREE.Color()), sd: T(new THREE.Vector3(0, 1, 0)), fg: T(new THREE.Vector4()), tm: T(0), aoK: T(1), foc: V2(), ...D };
    const COC = 'uniform vec2 foc;float coc(float z){return clamp(foc.y*(z-foc.x)/z*min(foc.x*.1,.9)/(1.+max(foc.x-9.,0.)*.1),-1.,1.);}';
    this.mHalf = mat(`${DEPTH}${FOG}${COC}varying vec2 v;void main(){float z=lin(v);gl_FragColor=vec4(min(shade(v,z),vec3(40.)),coc(z));}`, F);
    this.mDof = mat(`uniform sampler2D t;uniform vec2 px;uniform float mr;varying vec2 v;float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec4 c=texture2D(t,v);vec3 s=c.rgb;float w=1.,cc=abs(c.a)*mr,mx=cc;float j=ign(gl_FragCoord.xy)*6.28;const int N=TAPS;for(int i=0;i<N;i++){float k=sqrt((float(i)+.7)/float(N))*mr,a=float(i)*2.39996+j;vec4 q=texture2D(t,v+vec2(cos(a),sin(a))*k*px);float qc=abs(q.a)*mr;if(q.a>c.a)qc=min(qc,cc*2.);float e=smoothstep(k-1.,k+1.,qc)*(1.+min(dot(q.rgb,vec3(.33)),6.)*.5);s+=q.rgb*e;w+=e;mx=max(mx,q.a<0.?smoothstep(k-1.,k+1.,qc)*qc:0.);}
gl_FragColor=vec4(s/w,mx/mr);}`, { t: T(null), px: V2(), mr: T(9) }, { defines: { TAPS: 40 } });
    this.mSm = mat('uniform sampler2D t;uniform vec2 px;varying vec2 v;void main(){vec4 s=texture2D(t,v)*4.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i%2==0?-1.:1.);s+=texture2D(t,v+o*px)*1.;s+=texture2D(t,v+(i<2?vec2(o.y,0.):vec2(0.,o.y))*px)*2.;}gl_FragColor=s/16.;}', { t: T(null), px: V2() });
    // 빛줄기
    this.mR0 = mat(`${DEPTH}uniform sampler2D t;varying vec2 v;uniform float th;void main(){vec3 c=texture2D(t,v).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c,vec3(6.))*smoothstep(th,th*2.2,l),1.);}`, { ...D, t: T(null), th: T(1) });
    this.mR1 = mat('uniform sampler2D t;uniform vec2 o;uniform float s;varying vec2 v;float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}void main(){vec2 d=(o-v)*s;float j=ign(gl_FragCoord.xy);vec3 c=vec3(0.);float w=0.;for(int i=0;i<20;i++){float k=(float(i)+j)/20.,e=1.-k*.75;c+=texture2D(t,v+d*k).rgb*e;w+=e;}gl_FragColor=vec4(c/w,1.);}', { t: T(null), o: V2(), s: T(.6) });
    // 번짐
    this.mDn = mat('uniform sampler2D t;uniform vec2 px;uniform float k;varying vec2 v;vec3 f(vec2 o){vec3 c=min(texture2D(t,v+o*px).rgb,vec3(30.));if(k>0.){float l=max(c.r,max(c.g,c.b));c*=max(l-k,0.)/(l+1e-4);c/=1.+max(c.r,max(c.g,c.b))*.12;}return c;}void main(){vec3 c=f(vec2(0.))*.25;c+=(f(vec2(-1.))+f(vec2(1.))+f(vec2(-1.,1.))+f(vec2(1.,-1.)))*.125;c+=(f(vec2(-2.,0.))+f(vec2(2.,0.))+f(vec2(0.,2.))+f(vec2(0.,-2.)))*.0625;gl_FragColor=vec4(c,1.);}', { t: T(null), px: V2(), k: T(0) });
    this.mUp = mat('uniform sampler2D t,b;uniform vec2 px;uniform float k;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb*4.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)if(i!=0||j!=0)c+=texture2D(t,v+vec2(i,j)*px).rgb*((i==0||j==0)?2.:1.);gl_FragColor=vec4(texture2D(b,v).rgb+c/16.*k,1.);}', { t: T(null), b: T(null), px: V2(), k: T(.9) });
    // 마지막: 색 보정
    this.mOut = mat(`${DEPTH}${FOG}${COC}varying vec2 v;uniform sampler2D tH,tB,tR;uniform vec2 px;uniform float ex,bk,rk,mr,gr,vg,sat,ca,dofOn;uniform vec3 tint,shd,hil,rc;
vec3 aces(vec3 c){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=a*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(b*c,0.,1.);}
void main(){float z=lin(v);vec3 c=shade(v,z);
if(dofOn>.5){vec4 b=texture2D(tH,v);float k=max(abs(coc(z)),b.a);c=mix(c,b.rgb,smoothstep(.06,.28,k));}
vec2 e=v-.5;vec3 b=texture2D(tB,v).rgb;if(ca>0.){b.r=texture2D(tB,v+e*ca).r;b.b=texture2D(tB,v-e*ca).b;}
c+=b*bk;c+=texture2D(tR,v).rgb*rk*rc;c*=ex/.6*tint;float vd=dot(e*vec2(1.,.82),e*vec2(1.,.82));c*=mix(1.,smoothstep(.62,.08,vd),vg);
c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=c*mix(shd,hil,smoothstep(.0,.75,l));c=mix(c,c*c*(3.-2.*c),.22);
c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));float n=ign(gl_FragCoord.xy+fract(tm*7.)*61.)-.5;c+=n*gr*(1.-.6*l);gl_FragColor=vec4(c,1.);}`,
      { ...F, tH: T(null), tB: T(null), tR: T(null), px: V2(), ex: T(1), bk: T(.1), rk: T(0), mr: T(9), gr: T(.028), vg: T(.75), sat: T(1.06), ca: T(.01), dofOn: T(1), tint: T(new THREE.Color(1, 1, 1)), shd: T(new THREE.Color(1, 1, 1)), hil: T(new THREE.Color(1, 1, 1)), rc: T(new THREE.Color(1, 1, 1)) });
  }
  setSize(W, H, q) {
    this.q = q; W = Math.max(2, W | 0); H = Math.max(2, H | 0); this.W = W; this.H = H; this.main.setSize(W, H); this.main.samples = q < 2 ? 4 : q < 3 ? 2 : 0; const h = [W + 1 >> 1, H + 1 >> 1];
    for (const t of [...this.ao, this.half, ...this.dof]) t.setSize(...h); for (const t of this.ray) t.setSize(W + 3 >> 2, H + 3 >> 2); let w = h[0], y = h[1]; this.bl.forEach((t, i) => { t.setSize(Math.max(w >>= 1, 1), Math.max(y >>= 1, 1)); if (i < 6) this.up[i].setSize(w || 1, y || 1); });
    const n = q ? 24 : 40; if (this.mDof.defines.TAPS !== n) { this.mDof.defines.TAPS = n; this.mDof.needsUpdate = true; }
  }
  pass(m, to) { quad.material = m; this.r.setRenderTarget(to); this.r.render(qs, qc); }
  // L: 장면별 화면 설정
  render(scene, cam, L, t, focus) {
    const r = this.r, q = this.q, D = this.D, F = this.F; r.setRenderTarget(this.main); r.clear(); r.render(scene, cam);
    D.cz.value.set(cam.near, cam.far); const ty = Math.tan(cam.fov * Math.PI / 360); D.tf.value.set(ty * cam.aspect, ty); F.iV.value.copy(cam.matrixWorld); F.cp.value.copy(cam.position); F.tm.value = t;
    F.aoK.value = q < 3 ? L.ao : 0; if (q < 3 && L.ao > 0) { const h = this.ao[0]; this.mAO.uniforms.px.value.set(1 / h.width, 1 / h.height); this.mAO.uniforms.R.value = L.aoR; this.pass(this.mAO, h); this.mBl.uniforms.t.value = h.texture; this.mBl.uniforms.d.value.set(1 / h.width, 0); this.pass(this.mBl, this.ao[1]); this.mBl.uniforms.t.value = this.ao[1].texture; this.mBl.uniforms.d.value.set(0, 1 / h.height); this.pass(this.mBl, h); }
    F.fg.value.set(...L.fog); F.fc.value.set(L.fogC); F.sc.value.set(L.sunC); F.sd.value.set(...L.sunD).normalize(); F.foc.value.set(focus, q < 3 ? L.dof : 0);
    this.pass(this.mHalf, this.half); let H = this.half; const mr = this.H / 1080 * 11; const dof = q < 3 && L.dof > 0;
    if (dof) { const u = this.mDof.uniforms; u.t.value = this.half.texture; u.px.value.set(1 / H.width, 1 / H.height); u.mr.value = mr; this.pass(this.mDof, this.dof[0]); this.mSm.uniforms.t.value = this.dof[0].texture; this.mSm.uniforms.px.value.copy(u.px.value); this.pass(this.mSm, this.dof[1]); }
    const O = this.mOut.uniforms; O.tH.value = this.dof[1].texture; O.dofOn.value = dof ? 1 : 0; O.mr.value = mr;
    let src = this.half; this.bl.forEach((b, i) => { const u = this.mDn.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.k.value = i ? 0 : L.bt; this.pass(this.mDn, b); src = b; });
    for (let i = 5; i >= 0; i--) { const u = this.mUp.uniforms, s = i === 5 ? this.bl[6] : this.up[i + 1]; u.t.value = s.texture; u.b.value = this.bl[i].texture; u.px.value.set(1 / s.width, 1 / s.height); this.pass(this.mUp, this.up[i]); }
    O.tB.value = this.up[0].texture; O.bk.value = L.bloom; let rk = 0; if (L.rays && q < 2) { const p = L.rays.p.clone().project(cam); const d = cam.getWorldDirection(new THREE.Vector3()).dot(L.rays.p.clone().sub(cam.position).normalize()); rk = L.rays.k * THREE.MathUtils.smoothstep(d, .2, .75); if (rk > .001) { this.mR0.uniforms.t.value = this.half.texture; this.mR0.uniforms.th.value = L.rays.th || 1; this.pass(this.mR0, this.ray[0]); const u = this.mR1.uniforms; u.o.value.set(p.x * .5 + .5, p.y * .5 + .5); u.t.value = this.ray[0].texture; u.s.value = .75; this.pass(this.mR1, this.ray[1]); u.t.value = this.ray[1].texture; u.s.value = .25; this.pass(this.mR1, this.ray[0]); } O.rc.value.set(L.rays.c || 0xffffff); }
    O.rk.value = rk; O.tR.value = this.ray[0].texture; O.ex.value = L.exp; O.sat.value = L.sat; O.vg.value = L.vig; O.gr.value = L.grain; O.tint.value.setRGB(...L.tint); O.shd.value.setRGB(...L.shd); O.hil.value.setRGB(...L.hil); this.pass(this.mOut, null);
  }
}
// 장면이 정하지 않은 값
export const LOOK = { ao: 1, aoR: .55, fog: [0, .1, 0, 200], fogC: 0x223355, sunC: 0x000000, sunD: [0, 1, 0], dof: .5, bt: .9, bloom: .16, rays: null, exp: 1, sat: 1.06, vig: .8, grain: .03, tint: [1, 1, 1], shd: [.96, .99, 1.05], hil: [1.02, 1, .97] };
