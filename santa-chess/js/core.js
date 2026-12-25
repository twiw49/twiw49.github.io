import { THREE, V3, lerp, clamp, ease, U, pSize, damp } from './gfx.js';
import { Post, LOOK } from './post.js'; import { FUR } from './fur.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const $ = s => document.querySelector(s);
export const CANCEL = Symbol('cancel');
export const TEST = /[?&]test/.test(location.search);

// ---------- 파일 읽기: 한 파일짜리 버전에서는 window.PACK 안에 들어 있다 ----------
export async function asset(path) {
  const p = window.PACK?.[path];
  if (p) { const s = atob(p), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; }
  if (path.startsWith('audio/')) { offs ||= get('assets/pack.json').then(b => JSON.parse(new TextDecoder().decode(b))); const o = (await offs)[path]; if (o) { packs[o[0]] ||= get(o[0]).catch(e => { delete packs[o[0]]; throw e; }); return (await packs[o[0]]).slice(o[1], o[1] + o[2]); } }
  return get(path);
}
let offs; const packs = {}; // 온라인판의 소리 묶음
async function get(path) {
  const r = await fetch(path); if (!r.ok) throw new Error(path + ' ' + r.status); return r.arrayBuffer();
}

// ---------- 화면 ----------
export const app = { t: 0, scene: null, W: 1, H: 1, q: 0, upd: new Set(), tasks: [], hud: null, speed: 1 };
export const cam = new THREE.PerspectiveCamera(35, 1, .1, 900);
app.cam = cam; cam.layers.enable(1); // 1번 층은 털: 거울 반사에서는 그리지 않는다
export let renderer; let post, env;
export function initGfx(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.autoClear = false; renderer.info.autoReset = false;
  const pg = app.pg = new THREE.PMREMGenerator(renderer); env = app.env = pg.fromScene(new RoomEnvironment(), .04).texture;
  { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); app.ultra = /NVIDIA|GeForce|RTX|Radeon (RX|Pro)|Apple M|Arc/i.test(n) && !TEST ? 1 : 0; } post = app.post = new Post(renderer); addEventListener('resize', resize); resize();
}
export function resize() {
  const W = app.W = innerWidth || 1, H = app.H = innerHeight || 1, dpr = devicePixelRatio || 1; let pr = app.ultra ? Math.min(2, Math.max(dpr, 1.6)) : Math.min(dpr, [2, 1.5, 1.1, .8][app.q]); pr = Math.min(pr, Math.sqrt((app.ultra ? 6.2e6 : [4.2e6, 2.1e6, 1.1e6, 6e5][app.q]) / (W * H))); if (app.pr) pr = app.pr;
  renderer.setPixelRatio(pr); renderer.setSize(W, H, false); post.setSize(W * pr, H * pr, app.q); FUR.q = app.q;
  pSize.value = H * pr * .5; cam.aspect = W / H; document.body.classList.toggle('tall', W / H < .95); app.onresize?.();
}
// 장면 스스로를 비추는 환경 빛: 금속과 얼음, 눈동자에 진짜 주변이 비친다
export function bakeEnv(S, x = 0, y = 3, z = 0, I = .7) {
  const rt = new THREE.WebGLCubeRenderTarget(S.arena && app.ultra ? 512 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(.1, 900, rt), hid = (S.envHide || []).filter(o => o.visible); S.scene.traverse(o => { if ((o.isReflector || o.isInstancedMesh2) && o.visible) hid.push(o); }); hid.forEach(o => o.visible = false); c.position.set(x, y, z); S.scene.add(c); const sm = renderer.shadowMap.autoUpdate; c.update(renderer, S.scene); renderer.shadowMap.autoUpdate = sm; S.scene.remove(c); hid.forEach(o => o.visible = true);
  const t = app.pg.fromCubemap(rt.texture).texture; rt.dispose(); S.scene.environment = t; S.scene.environmentIntensity = I;
}
export function newScene({ bg = 0x0a1230, fog, sky = 0x8fb0ff, ground = 0x40303a, hemi = .6, envI = .35 } = {}) {
  const s = new THREE.Scene(); s.background = bg === null ? null : new THREE.Color(bg); if (fog) s.fog = new THREE.Fog(fog[0], fog[1], fog[2]); s.environment = env; s.environmentIntensity = envI; s.hemi = new THREE.HemisphereLight(sky, ground, hemi); s.add(s.hemi); return s;
}
export function sun(s, col, I, x, y, z, R = 10, { cx = 0, cy = 0, cz = 0, size = 2048, far = 60 } = {}) {
  const l = new THREE.DirectionalLight(col, I); l.position.set(cx + x, cy + y, cz + z); l.target.position.set(cx, cy, cz); l.castShadow = true; l.shadow.mapSize.set(size, size); Object.assign(l.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: .5, far }); l.shadow.normalBias = .035; l.shadow.bias = -.0004; l.shadow.radius = 3; s.add(l, l.target); return l;
}
export function show(S) { document.body.classList.toggle('bd', !!S.arena); document.body.classList.toggle('film', !!S.film); if (app.S && app.S !== S) app.S.leave?.(); app.S = S; app.scene = S.scene; U.rimK.value = S.rim ?? .16; U.snow.value = S.snowOn ?? 0; S.L ||= { ...LOOK, ...S.look }; if (S.envAt && !S.envDone) { S.envDone = 1; bakeEnv(S, ...S.envAt); } S.enter?.(); }
export function render() {
  if (!app.scene) return; renderer.info.reset(); renderer.setScissorTest(false); renderer.setRenderTarget(null); renderer.setViewport(0, 0, app.W, app.H); renderer.clear(); app.S.pre?.(renderer, cam);
  const f = C.focus ? cam.position.distanceTo(C.focus) : cam.position.distanceTo(C.l) * .97; app.foc = app.foc ? lerp(app.foc, f, .12) : f; if (TEST || Math.abs(app.foc / f - 1) > .8) app.foc = f; FUR.lod(app.scene, cam); app.S.L.exp = app.S.exp ?? 1; post.render(app.scene, cam, app.S.L, app.t, app.foc);
  const h = app.hud; if (h && h.on > .01) { renderer.toneMapping = THREE.ACESFilmicToneMapping; h.render(renderer); renderer.toneMapping = THREE.NoToneMapping; }
}

// ---------- 시간: 모든 연출은 이 시계 하나로 움직인다 ----------
let last = 0, slow = 0, frames = 0;
export function step(dt) {
  dt *= app.speed; app.dt = dt; app.t += dt; U.time.value = app.t;
  for (const k of [...app.tasks]) { k.t += dt; if (k.dead) continue; const u = k.d ? clamp(k.t / k.d) : 1; k.fn?.(k.e ? k.e(u) : u, dt); if (k.until ? k.until() : u >= 1) { k.dead = true; app.tasks.splice(app.tasks.indexOf(k), 1); k.res(); } }
  app.S?.update?.(dt, app.t); for (const f of [...app.upd]) f(dt, app.t); camUpdate(dt); app.hud?.update(dt); audioTick(dt);
}
export function loop(now) {
  requestAnimationFrame(loop); if (document.hidden || app.paused) { last = now; return; }
  const raw = (now - last) / 1000; last = now; let left = Math.min(raw, raw > 1 ? .05 : .5); while (left > .001) { const d = Math.min(left, .05); step(d); left -= d; } render(); if (raw > 1) return;
  // 느린 기기에서는 화질을 한 단계씩 낮춘다
  frames++; slow = lerp(slow, raw, .04); if (app.ultra && frames > 40 && slow > .0215) { app.ultra = 0; frames = 0; slow = .016; resize(); return; } // 초고화질은 여유 있는 그래픽카드에서만
  if ((frames > 90 || (frames > 12 && slow > .09)) && slow > .03 && app.q < 3) { app.q++; frames = 0; slow = .016; resize(); }
}
export const task = (d, fn, e) => new Promise((res, rej) => app.tasks.push({ t: 0, d, fn, e, res, rej }));
export const wait = d => task(d);
export const until = f => new Promise((res, rej) => app.tasks.push({ t: 0, d: 0, until: f, res, rej }));
export const tween = (d, fn, e = ease.io) => task(d, fn, e);
export const move = (o, to, d, e = ease.io) => { const a = o.position.clone(); return tween(d, u => o.position.lerpVectors(a, to, u), e); };
export const quiet = p => { p.catch(e => { if (e !== CANCEL) throw e; }); return p; };
export function cancelAll() { const L = app.tasks.splice(0); for (const k of L) { k.dead = true; k.rej(CANCEL); } hush(); app.tap = app.drag = app.up = app.hover = app.wheel = null; app.arena?.hover(-1); $('#mouse').classList.remove('on'); $('#pick').classList.remove('dj', 'bk', 'ox', 'tc'); $('#bPass').hidden = true; app.sub = null; $('#skip').onclick = null; }
let flowId = 0;
export async function flow(fn) { // 새 장면 흐름을 시작하면 앞의 것은 멈춘다
  const id = ++flowId; cancelAll(); sub(''); app.speed = 1; cam.shake = 0;
  try { await fn(); } catch (e) { if (e !== CANCEL) { console.error(e); if (id === flowId) app.onerror?.(e); } }
}

// ---------- 카메라 ----------
const C = { p: V3(0, 3, 10), l: V3(0, 1, 0), fov: 35, fit: .62, float: 1 }; cam.shake = 0; export const view = C;
export function setCam(p, l, o = {}) { C.p.set(...p); C.l.set(...l); Object.assign(C, { fov: 35, fit: .62, float: 1 }, o); C.go = null; }
export function camTo(p, l, d, o = {}) {
  const a = C.p.clone(), b = C.l.clone(), f0 = C.fov, t0 = C.fit, P = V3(...p), L = V3(...l), f1 = o.fov ?? C.fov, t1 = o.fit ?? C.fit, me = C.go = {}; const m = o.via && V3(...o.via);
  return tween(d, u => { if (C.go !== me) return; if (m) { const x = 1 - u; C.p.copy(a).multiplyScalar(x * x).addScaledVector(m, 2 * x * u).addScaledVector(P, u * u); } else C.p.lerpVectors(a, P, u); C.l.lerpVectors(b, L, u); C.fov = lerp(f0, f1, u); C.fit = lerp(t0, t1, u); }, o.e || ease.sine);
}
const _d = V3();
function camUpdate(dt) {
  if (C.follow) C.follow(dt);
  // 세로 화면에서도 주인공이 잘리지 않게: 필요한 가로 폭만큼 시야를 넓히고 뒤로 물러난다
  const need = Math.tan(C.fov * Math.PI / 360) * 16 / 9 * C.fit, have = Math.tan(C.fov * Math.PI / 360) * cam.aspect; let k = Math.max(1, need / have), f = C.fov;
  if (k > 1) { const t = Math.min(k, 1.45); f = 2 * Math.atan(Math.tan(C.fov * Math.PI / 360) * t) * 180 / Math.PI; k /= t; }
  _d.copy(C.p).sub(C.l).multiplyScalar(k); cam.position.copy(C.l).add(_d); const T = app.t, z = _d.length() * .0035 * C.float; cam.position.x += Math.sin(T * .43) * z; cam.position.y += Math.sin(T * .61 + 1) * z * .8;
  if (cam.shake > .001) { cam.shake *= Math.exp(-dt * 5); cam.position.x += Math.sin(T * 71) * cam.shake; cam.position.y += Math.sin(T * 83 + 2) * cam.shake; }
  if (cam.fov !== f) cam.fov = f; cam.near = C.near || .1; cam.lookAt(C.l); if (C.roll) cam.rotateZ(C.roll); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
export const shake = a => { cam.shake = Math.max(cam.shake, a); };
export function project(v) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * app.W, (1 - p.y) / 2 * app.H, p.z < 1]; }
const rc = new THREE.Raycaster(), nd = new THREE.Vector2();
export function rayAt(x, y) { nd.set(x / app.W * 2 - 1, 1 - y / app.H * 2); rc.setFromCamera(nd, cam); return rc; }

// ---------- 소리 ----------
let ac, master, mus, vox, sfxG, V = {}; const buf = {}, pend = {}; const now = { src: null, id: null, t: 0, d: 0, e: '', who: null }; const M = { cur: null, name: null };
export const setVoices = v => { V = v; }; export const voices = () => V; export const audio = { on: true };
export function initAudio() {
  if (ac) { ac.resume?.(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = audio.ctx = new AC();
  master = ac.createDynamicsCompressor(); master.threshold.value = -12; master.ratio.value = 5; const out = ac.createGain(); master.connect(out).connect(ac.destination); audio.out = out;
  mus = ac.createGain(); mus.gain.value = .5; vox = ac.createGain(); vox.gain.value = 1.5; sfxG = ac.createGain(); sfxG.gain.value = .75; for (const g of [mus, vox, sfxG]) g.connect(master);
  document.addEventListener('visibilitychange', () => document.hidden || app.paused ? ac.suspend() : ac.resume()); ac.resume?.();
}
export function mute(m) { audio.on = !m; if (audio.out) audio.out.gain.value = m ? 0 : 1; }
export function load(path) { // 소리 파일 하나
  if (!ac) return Promise.resolve(null); if (buf[path]) return Promise.resolve(buf[path]);
  return pend[path] ||= asset(path).then(b => ac.decodeAudioData(b)).then(b => buf[path] = b).catch(e => { delete pend[path]; if (TEST) console.error('audio', path, e); return null; });
}
export const preload = ids => { for (const i of ids) load('audio/voice/' + i + '.mp3'); };
export async function preloadAll() { const L = Object.keys(V); let i = 0; const w = async () => { while (i < L.length) await load('audio/voice/' + L[i++] + '.mp3'); }; await Promise.all([w(), w(), w(), w()]); }
export const SFX = 'alarm bigshine boom cannon cheer fire hammer jingle jump laser no paper pick pop roll slash sparkle star step stomp tap thrust transform whoosh wind'.split(' ');
export async function sfx(n, vol = 1, rate = 1) { if (!ac) return; const b = buf['audio/s/' + n + '.mp3'] || await load('audio/s/' + n + '.mp3'); if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate * (.97 + Math.random() * .06); g.gain.value = vol; s.connect(g).connect(sfxG); s.start(); return s; }
const LEN = { jingle: 43.636, deck: 73.846, silent: 51.429, wish: 58.571, march: 33.103, battle: 41.739, map: 40 };
export async function music(n, vol = 1, fade = 1.2) {
  if (M.name === n) { if (M.cur) M.cur.g.gain.setTargetAtTime(vol, ac.currentTime, .4); return; } M.name = n; if (!ac) return;
  const old = M.cur; M.cur = null; if (old) { old.g.gain.setTargetAtTime(0, ac.currentTime, fade / 3); old.s.stop(ac.currentTime + fade * 1.6); } if (!n) return;
  const b = await load('audio/m/' + n + '.mp3'); if (!b || M.name !== n) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; if (LEN[n]) { s.loop = true; s.loopStart = .06; s.loopEnd = .06 + LEN[n]; }
  g.gain.value = 0; g.gain.setTargetAtTime(vol, ac.currentTime, fade / 3); s.connect(g).connect(mus); s.start(0, LEN[n] ? .06 : 0); M.cur = { s, g };
}
export async function sting(n, vol = 1) { if (!ac) return; const b = await load('audio/m/' + n + '.mp3'); if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = vol * .7; s.buffer = b; s.connect(g).connect(sfxG); s.start(); }
export function hush() { try { now.src?.stop(); } catch { } now.src = null; if (now.who) now.who.mouth = 0; now.id = null; now.n = (now.n || 0) + 1; }
// 말하기. who: 입을 움직일 캐릭터
export async function say(id, who = app.speaker, gap = .18) {
  hush(); const v = V[id]; if (!v) { console.error('no line', id); return; } const n = now.n;
  if (ac) { const b = buf['audio/voice/' + id + '.mp3'] || await Promise.race([load('audio/voice/' + id + '.mp3'), new Promise(r => setTimeout(r, TEST ? 0 : 6000))]); if (n !== now.n) return; if (b) { const s = ac.createBufferSource(); s.buffer = b; s.connect(vox); s.start(); now.src = s; } }
  Object.assign(now, { id, t: 0, d: v.d, e: v.e, who }); sub(v.t, v.s); app.log?.push(id);
  const T = task(v.d + gap); await T; if (now.n === n) { hush(); }
}
export const talking = () => !!now.id;
function audioTick(dt) {
  if (now.id) { now.t += dt; const i = now.t * 20, a = +(now.e[i | 0] || 0), b = +(now.e[(i | 0) + 1] || 0); if (now.who) now.who.mouth = damp(now.who.mouth, clamp(lerp(a, b, i % 1) / 7), 28, dt); if (now.t > now.d + .1) { if (now.who) now.who.mouth = 0; now.id = null; } }
  else if (app.subT !== undefined && (app.subT -= dt) < 0) sub('');
  if (now.id) app.subT = .8;
  if (mus && ac.state === 'running') mus.gain.setTargetAtTime(now.id ? .2 : .5, ac.currentTime, .25);
}

// ---------- 자막·전환 ----------
const WHO = { S: '산타 할아버지', W: '산타 할아버지', E: '요정', K: '윤우', P: '폰', R: '룩', N: '나이트', B: '비숍', Q: '퀸', G: '킹' };
export function sub(t, w) { const e = $('#sub'); if (!t) { e.classList.remove('on'); app.subT = undefined; return; } e.querySelector('b').textContent = WHO[w] || ''; e.querySelector('span').textContent = t; e.classList.add('on'); app.subT = 1; }
export async function fade(to, d = .5, col = '#0a0f24') { const f = $('#fade'); f.style.background = col; const a = +f.style.opacity || 0; f.style.pointerEvents = to > .5 ? 'auto' : 'none'; await tween(d, u => f.style.opacity = lerp(a, to, u), ease.lin); }

// ---------- 손가락 ----------
export function initInput(el) {
  let id = null, sx, sy, moved;
  el.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false; el.setPointerCapture?.(id); app.down?.(sx, sy); app.tap?.(sx, sy); });
  el.addEventListener('wheel', e => { app.wheel?.(e.deltaY + e.deltaX); e.preventDefault(); }, { passive: false }); el.addEventListener('pointermove', e => { if (id === null && e.pointerType === 'mouse') document.body.classList.toggle('hot', !!app.hover?.(e.clientX, e.clientY)); if (e.pointerId === id || (id === null && e.pointerType === 'mouse')) app.drag?.(e.clientX, e.clientY, id !== null, e.clientX - sx, e.clientY - sy); });
  const end = e => { if (e.pointerId !== id) return; id = null; app.up?.(e.clientX, e.clientY, Math.hypot(e.clientX - sx, e.clientY - sy)); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('contextmenu', e => e.preventDefault());
}
export const tapped = () => new Promise((res, rej) => { app.tasks.push({ t: 0, d: 0, until: () => app._tp, res: () => { app._tp = 0; app.tap = null; res(); }, rej }); app._tp = 0; app.tap = () => { app._tp = 1; }; });
