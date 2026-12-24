import { THREE, V3, damp } from './gfx.js';
import { app, renderer } from './core.js';
import { Santa } from './characters.js';
// 화면 구석에서 말해 주는 산타 할아버지
export class SantaHud {
  constructor(env) { const s = this.s = new THREE.Scene(); s.environment = env; s.environmentIntensity = .3; s.add(new THREE.HemisphereLight(0xdfe8ff, 0x8a5a4a, 1.0)); const l = new THREE.DirectionalLight(0xffe8c8, 2.1); l.position.set(-4, 6, 8); s.add(l); const b = new THREE.DirectionalLight(0x8fc0ff, 1.6); b.position.set(5, 4, -5); s.add(b); this.a = new Santa(); s.add(this.a.root); this.a.root.rotation.y = .28; this.a.root.traverse(o => o.castShadow = o.receiveShadow = false); this.cam = new THREE.PerspectiveCamera(26, 1, .1, 60); this.want = 0; this.on = 0; this.T = 0; }
  show(v = true) { this.want = v ? 1 : 0; if (v) app.speaker = this.a; return this; }
  update(dt) { this.on = damp(this.on, this.want, 7, dt); if (this.on < .01) return; this.T += dt; const m = this.a.mouth; if (!this.lock) this.a.pose = m > .05 ? 'talk' : this.pose || 'idle'; if (m > .05) this.hold = .7; else if ((this.hold -= dt) > 0 && !this.lock) this.a.pose = 'talk'; this.a.update(this.T, dt); }
  mood(p, d = 2) { this.lock = true; this.a.pose = p; this.a.happy = p === 'cheer' || p === 'laugh' || p === 'wave'; clearTimeout(this.tm); this.tm = setTimeout(() => { this.lock = false; this.a.happy = false; }, d * 1000); }
  render(r) { const tall = app.W < app.H * .95, h = tall ? Math.min(app.H * .25, app.W * .5) : Math.min(app.H * .46, app.W * .27), w = h * 1.02, k = 1 - this.on, x = (tall ? 0 : 4) - w * .1 - k * w, y = tall ? app.H * .115 - k * h * .3 : 0 - k * h * .5; r.clearDepth(); r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.setScissorTest(true); this.cam.position.set(.1, 5.9, 15.4); this.cam.lookAt(0, 5.05, 0); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); const s = r.shadowMap.enabled; const e = r.toneMappingExposure; r.toneMappingExposure = 1; r.render(this.s, this.cam); r.toneMappingExposure = e; r.setScissorTest(false); }
}
