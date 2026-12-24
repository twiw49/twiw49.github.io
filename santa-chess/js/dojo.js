import { V3, ease } from './gfx.js';
import { $, app, say, wait, tween, until, sfx, sting, quiet, shake, talking, preload, fade } from './core.js';
import { Chess, P, K, type, color, sq } from './chess.js'; import { PUZ } from './puzzles.js'; import { ui, save, put, flash } from './ui.js';
// 체크메이트 도장: 보여 주기 → 같이 하기 → 혼자 하기. 한 번에 네 문제씩만
const G6 = { P: '<circle cx="12" cy="7" r="3.6"/><path d="M9.500 10.500h5l1.700 8H7.800zM6 19h12v2.500H6z"/>', R: '<path d="M6 3h3v2h2V3h2v2h2V3h3v5l-2 1.600.8 8H7.200l.8-8L6 8zM5 18.500h14v3H5z"/>', N: '<path d="M8 21.500V18c0-3 2-4 2.500-6L6.500 13.500 5 11l4-5 1-3 2 2c5 .5 7 5 6.500 10l-.5 3.500v3z"/>', B: '<circle cx="12" cy="3" r="1.500"/><path d="M12 4c4 3.500 5 7 2.500 11h-5C7 11 8 7.500 12 4zM7.500 16h9l1.500 5.500H6z"/>', Q: '<path d="m4 6 4 5 1.500-7L12 10l2.500-6L16 11l4-5-2.200 11H6.200zM6 18.500h12v3H6z"/>', K: '<path d="M11 1.500h2v2h2v2h-2v2h-2v-2H9v-2h2zM12 8c6-1.500 9 3.500 5 9H7C3 11.500 6 6.500 12 8zM6 18.500h12v3H6z"/>', E: '<path d="M4 10h9V6l7 6-7 6v-4H4z"/>', X: '<path d="M12 2l3 7 7 .7-5.300 4.800 1.600 7.300L12 18l-6.300 3.800 1.600-7.300L2 9.700 9 9z"/>' };
export const STAGE = [['E', 'K'], ['R', 'R'], ['R', 'P'], ['Q', 'K'], ['Q', 'R'], ['Q', 'B'], ['Q', 'N'], ['R', 'K'], ['N'], ['B', 'B'], ['P', 'Q'], ['R', 'R', '2'], ['X']];
const flip = f => f.split('/').map(r => [...r].reverse().join('')).join('/'), flipM = m => m.replace(/[a-h]/g, c => 'hgfedcba'['abcdefgh'.indexOf(c)]);
const icon = s => s.map(k => k === '2' ? '<b>2</b>' : `<svg viewBox="0 0 24 24">${G6[k]}</svg>`).join('');
const mates = g => g.legal().filter(m => (!m.x || m.x === 5) && isMate(g, m)), isMate = (g, m) => { g.make(m); const r = g.inCheck() && !g.legal().length; g.unmake(); return r; };
export const winsNext = (g, m) => { g.make(m); const L = g.legal(); let ok = L.length > 0; for (const r of L) { g.make(r); const x = mates(g).length; g.unmake(); if (!x) { ok = false; break; } } g.unmake(); return ok; };
export function near(g, c = 1) { const k = g.king[c], o = []; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const f = (k & 7) + x, r = (k >> 3) + y; if ((x || y) && f >= 0 && f < 8 && r >= 0 && r < 8) o.push(f + r * 8); } return o; }
const safe = g => { const k = g.king[1], p = g.b[k]; g.b[k] = 0; const L = near(g).filter(s => !g.attacked(s, 0) && !(g.b[s] && color(g.b[s]) === 1)); g.b[k] = p; return L; };
const alarm = t => { flash(t); sfx('alarm'); shake(.04); };

export async function dojo(A, choose, boardCam) {
  const D = save.dojo || {}; preload(['t0', 'td3', 'tz1', 'tz2', 'tz3', 'tz4', 'te1', 'te2', 'te3', 'te4']); boardCam(); await fade(0, .4); let first = !save.dojoSeen; put({ dojoSeen: 1 });
  for (; ;) {
    const nextS = STAGE.findIndex((_, i) => !(D[i] > 0)), box = $('#pick'); let got = -1; A.clear(); ui(['bHome', 'bPar', 'pick']); box.classList.add('dj');
    box.firstElementChild.innerHTML = STAGE.map((s, i) => { const n = D[i] || 0, open = save.free || i <= (nextS < 0 ? 99 : nextS); return `<button data-i="${i}" ${open ? '' : 'disabled'} class="${i === nextS ? 'pulse' : ''}"><span>${icon(s)}</span><em>${[1, 2, 3].map(j => `<i class="${n >= j ? 'f' : ''}"></i>`).join('')}</em></button>`; }).join('') + '<button data-i="99" class="out"><span><svg viewBox="0 0 24 24"><path d="M12 2 2 10h3v11h5v-6h4v6h5V10h3z"/></svg></span></button>';
    box.querySelectorAll('button').forEach(b => b.onclick = () => { got = +b.dataset.i; sfx('pick'); }); quiet(say(first ? 't0' : 'td3')); first = false; let el = 0;
    await until(() => { el += app.dt; if (app.auto && el > .3) got = app.autoDojo?.length ? app.autoDojo.shift() : 99; return got >= 0; }); box.hidden = true; box.classList.remove('dj'); ui(['bHome', 'bPar', 'bHint']); if (got === 99) return;
    if (got === 0) await escape(A); else await stage(A, choose, got, D); D[got] = (D[got] || 0) + 1; put({ dojo: D }); sting('clear'); A.cheer(); quiet(A.fire(5)); app.hud.mood('cheer', 3); await wait(.5); await say(STAGE.every((_, i) => D[i]) && !save.doctor ? (put({ doctor: 1 }), 'td2') : 'td1');
  }
}
// 0. 도망갈 칸 찾기
async function escape(A) {
  const F = ['8/8/8/3k4/8/8/2R5/8', '3k4/R7/8/8/8/8/8/8', '8/8/8/8/8/2k5/8/1Q6', 'k7/8/8/8/8/8/1R6/8']; let n = 0;
  for (const f of F) {
    await A.drop(f); const g = A.game; let left = safe(g), idle = 0; quiet(say(n++ ? 'e03' : 'e01')); if (n > 1) quiet(until(() => !talking()).then(() => left.length && say('e01')));
    app.tap = (x, y) => { const h = A.sq(x, y); if (h.g < 0) return; idle = 0; if (left.includes(h.g)) { left = left.filter(s => s !== h.g); A.star(h.g); sfx('star', .7, 1 + (8 - left.length) * .05); } else if (near(g).includes(h.g)) { sfx('no', .7); A.danger([h.g]); quiet(say('e02')); quiet(wait(1).then(() => A.danger([]))); } };
    await until(() => { idle += app.dt; if (app.auto && idle > .15) { idle = 0; const s = left.pop(); s !== undefined && A.star(s); } if (idle > 10 && !talking()) { idle = 0; A.point(left[0], .8); } return !left.length; }); app.tap = null; A.point(null); app.hud.mood('cheer', 1.4); await wait(1.1); for (const s in A.stars) A.take(+s); await wait(.4);
  }
  await A.drop('k6R/6R1/8/8/8/8/8/8'); A.danger([A.game.king[1], ...near(A.game)]); alarm('체크메이트!'); await say('e04'); A.danger([]);
}
async function win(A, m) { await A.play(m); const g = A.game; A.danger([g.king[1]]); alarm('체크메이트!'); sting('clear'); A.cheer(); quiet(A.fire(3)); app.hud.mood('cheer', 2); await wait(1); }
const reset = async (A, f) => { A.danger([]); sfx('whoosh', .5); A.load(f); await wait(.25); };
async function stage(A, choose, n, D) {
  const played = D[n] || 0; let list;
  if (n === 12) list = Array.from({ length: 5 }, () => { const t = PUZ[Math.random() * 11 | 0]; return t[Math.random() * t.length | 0]; });
  else { const t = PUZ[n - 1]; list = Array.from({ length: 5 }, (_, i) => t[(played * 4 + i) % t.length]); }
  const two = p => p[1] && n === 11 || PUZ[10].includes(p);
  for (const [i, p0] of list.entries()) {
    const fl = (played * 4 + i) >= 10 && n < 12 ? ((played * 4 + i) / 10 | 0) % 2 : n === 12 && Math.random() < .5, pawns = /[pP]/.test(p0[0]), f = (fl ? flip(p0[0]) : p0[0]) + ' w - - 0 1', S = (fl ? flipM(p0[1]) : p0[1]).split(' '), t2 = two(p0);
    await A.drop(f, .06); const g = A.game, solve = () => t2 && !mates(g).length ? g.legal().find(m => (!m.x || m.x === 5) && winsNext(g, m)) : mates(g)[0];
    if (i === 0 && !played && n < 12) { // 보여 주기
      await say('t' + n); await say('tz1'); for (let k = 0; k < (t2 ? 2 : 1); k++) { const m = solve(); A.select(m.f, [m]); await wait(.8); if (k < (t2 ? 1 : 0)) { await A.play(m); await wait(.4); const r = g.legal(); await A.play(r[Math.random() * r.length | 0]); await wait(.4); } else { await win(A, m); A.danger([g.king[1], ...near(g).filter(s => !(g.b[s] && color(g.b[s]) === 1))]); await say('tz4'); } } await reset(A, f); quiet(say('tz2'));
    } else if (i === 0) quiet(say('t' + n)); else if (i === 1 && !played && n < 12) quiet(say('tz3')); else if (i > 0) app.hud.mood('cheer', 1);
    let miss = 0, tm = 0, help = i === 0 && !played && n < 12 ? 2 : 0; $('#bHint').disabled = false; const hint = lv => { help = Math.max(help, lv); const m = solve(); if (m && A.sel === null) A.point(m.f, type(g.b[m.f]) === P ? 1.35 : 1.85); }; let cmd = 0; $('#bHint').onclick = () => { cmd = 1; };
    for (; ;) {
      tm = 0; const sol = solve(); if (help) hint(help); const m = await choose({ idle: 0, btn: () => { tm += app.dt; if (cmd) { cmd = 0; tm = 0; if (!talking()) quiet(say('th')); hint(2); } if (tm > (help ? 12 : 18) && !talking()) { tm = 0; quiet(say('th')); hint(1); } if (help > 1 && sol && A.sel === sol.f) A.point(sol.t, 1.1); return false; } }); // 말을 고르면 갈 자리도 알려 준다
      if (isMate(g, m)) { await win(A, m); await until(() => !talking()); quiet(say(['ok1', 'ok2', 'ok3', 'ok4', 'ok5'][Math.random() * 5 | 0], app.hud.a)); await wait(1.2); A.danger([]); break; }
      if (t2 && winsNext(g, m)) { await A.play(m); app.hud.mood('cheer', 1.2); await wait(.5); const r = g.legal(); await A.play(r[Math.random() * r.length | 0]); await wait(.3); continue; }
      // 틀리면 왜 안 되는지 눈으로 보여 준다
      miss++; await A.play(m); const R = g.legal(), ck = g.inCheck(), k = g.king[1]; let line = 'te4', r = null; if (!R.length) line = 'te5'; else if (ck) { r = R.find(x => x.c && x.f !== k) || R.find(x => x.c && x.t === m.t); if (r) line = 'te3'; else { r = R.find(x => x.f === k); line = 'te1'; if (!r) { r = R[0]; line = 'te2'; } } alarm('체크!'); await wait(.4); }
      const T = say(line); if (r) { if (line === 'te1') A.hint(R.filter(x => x.f === k).map(x => ({ t: x.t }))); await wait(1); A.unhint(); await A.play(r); } await T; await reset(A, f); if (miss > 1) help = 2; else if (miss > 0) help = 1;
    } A.point(null);
  }
}
// 폰 달리기: 폰만으로 하는 작은 시합
export async function race(A, choose) {
  for (; ;) {
    await A.drop('8/2pppp2/8/8/8/8/2PPPP2/8'); quiet(say('pr1')); const g = A.game; let res = 0;
    for (let n = 0; !res; n++) {
      g.turn = 0; g.ep = -1; let L = g.legal(); if (L.length) { const m = await choose({ idle: 0 }); await A.play(m); if (m.x || !g.b.some(p => p & 8)) { res = 1; break; } } g.turn = 1; g.ep = -1; const B = g.legal(); if (!L.length && !B.length) { res = -1; break; } if (!B.length) continue; await wait(.35); const c = B.filter(m => m.c), e = B.filter(m => m.x); const pick = a => a[Math.random() * a.length | 0]; const m = e.length ? e[0] : c.length && Math.random() < .35 ? pick(c) : pick(B); await A.play(m); if (m.x || !g.b.some(p => p && !(p & 8))) res = -1;
    }
    if (res > 0) { sting('clear'); A.cheer(); quiet(A.fire(4)); app.hud.mood('cheer', 2); await say('pr2'); return; } await say('pr3'); if (app.auto) return;
  }
}
