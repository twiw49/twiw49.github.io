import { $, app, say, wait, until, sfx, sting, quiet, shake, talking, preload, fade } from './core.js';
import { P, N, B, R, Q, K, type, color, sq } from './chess.js'; import { TAC } from './tacpuz.js'; import { G6 } from './dojo.js'; import { ui, save, put, flash } from './ui.js';
// 전술 도장: 작전마다 보여 주기 → 같이 하기 → 혼자 하기. 작전을 걸고 나면 정말로 로봇을 잡아 본다
export const TKIND = ['free', 'save', 'nf', 'fk', 'pin', 'sk', 'ds', 'mix']; const NAME = { nf: '포크!', fk: '포크!', pin: '꼼짝 마!', sk: '스큐어!', ds: '숨은 공격!' };
const g6 = { ...G6, H: '<path d="M12 2 4 5v6c0 5.500 3.500 9 8 11 4.500-2 8-5.500 8-11V5z"/>', G: '<path d="M4 9h16v12H4z"/><path d="M3 6h18v4H3z"/><path d="M12 6v15M12 6C8 6 6 5 7 3s4 0 5 3c1-3 4-5 5-3s-1 3-5 3" fill="none" stroke="#fff6e0" stroke-width="1.600"/>', Y: '<path d="M12 21V12M12 12 5 5M12 12l7-7M4 9V4h5M15 4h5v5" fill="none" stroke="#7a3a1a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>', L: '<path d="M6 11h12v10H6z"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="#7a3a1a" stroke-width="2.600"/>', I: '<path d="M2 21 21 2" stroke="#7a3a1a" stroke-width="2" stroke-linecap="round"/><circle cx="8" cy="15" r="3.600"/><circle cx="14.500" cy="8.500" r="3.600"/>', Z: '<path d="M2 12c4-7 16-7 20 0-4 7-16 7-20 0z"/><circle cx="12" cy="12" r="3.400" fill="#fff6e0"/>' };
const ICON = ['G', 'H', 'NY', 'QY', 'L', 'I', 'Z', 'X'], VAL = [0, 1, 3, 3, 5, 9, 0], svg = k => `<svg viewBox="0 0 24 24">${g6[k]}</svg>`;
const flip = f => f.split('/').map(r => [...r].reverse().join('')).join('/'), flipM = m => m.replace(/[a-h]/g, c => 'hgfedcba'['abcdefgh'.indexOf(c)]);
const alarm = t => { flash(t); sfx('alarm'); shake(.04); }, pick = a => a[Math.random() * a.length | 0];
// 말의 값으로만 따지는 아주 얕은 계산: 잡고 잡히기를 끝까지 따라가 본다
const mat = g => { let s = 0; for (const p of g.b) if (p) s += VAL[type(p)] * (color(p) === g.turn ? 1 : -1); return s; };
function calm(g, a = -300, z = 300, d = 6) { const c = g.inCheck(); let s = -300, L = g.legal().filter(m => !m.x || m.x === Q); if (!L.length) return c ? -200 : 0; if (!c) { s = mat(g); if (s >= z || d <= 0) return s; a = Math.max(a, s); L = L.filter(m => m.c || m.x); } else if (d <= -2) return mat(g); L.sort((p, q) => VAL[type(q.c)] - VAL[type(p.c)]); for (const m of L) { g.make(m); const v = -calm(g, -z, -a, d - 1); g.unmake(); if (v > s) s = v; if (s > a) a = s; if (a >= z) break; } return s; }
export const net = (g, m) => { const b = mat(g); g.make(m); const v = -calm(g); g.unmake(); return v - b; }; // 이 수를 두고 나면 몇 점을 얻는가
const hits = (g, t) => { const k = g.turn; g.turn = color(g.b[t]); const L = g.pseudo().filter(m => m.f === t && m.c && type(m.c) !== P).map(m => m.t); g.turn = k; return L; }; // t에 있는 말이 노리는 상대 말들

export async function tactics(A, choose, boardCam) {
  const D = save.tactics || {}; preload(['z0', 'z00', 'zc', 'zw', 'zd', 'tz1', 'tz2', 'tz3', 'th']); boardCam(); await fade(0, .4); let first = !save.tacSeen; put({ tacSeen: 1 });
  for (; ;) {
    const nx = TKIND.findIndex((_, i) => !(D[i] > 0)), box = $('#pick'); let got = -1, el = 0; app.sub = null; A.clear(); ui(['bHome', 'bPar', 'pick']); box.classList.add('dj', 'tc');
    box.firstElementChild.innerHTML = ICON.map((s, i) => `<button data-i="${i}" ${save.free || nx < 0 || i <= nx ? '' : 'disabled'} class="${i === nx ? 'pulse' : ''}"><span>${[...s].map(svg).join('')}</span><em>${[1, 2, 3].map(j => `<i class="${(D[i] || 0) >= j ? 'f' : ''}"></i>`).join('')}</em></button>`).join('') + '<button data-i="99" class="out"><span><svg viewBox="0 0 24 24"><path d="M12 2 2 10h3v11h5v-6h4v6h5V10h3z"/></svg></span></button>';
    box.querySelectorAll('button').forEach(b => b.onclick = () => { got = +b.dataset.i; sfx('pick'); }); quiet(say(first ? 'z0' : 'z00')); first = false;
    await until(() => { el += app.dt; if (app.auto && el > .3) got = app.autoTac?.length ? app.autoTac.shift() : 99; return got >= 0; }); box.hidden = true; box.classList.remove('dj', 'tc'); if (got === 99) return TKIND.every((_, i) => D[i] > 0);
    ui(['bHome', 'bPar', 'bHint']); app.sub = { k: 'tactics', i: got }; await stage(A, choose, got, D[got] || 0); D[got] = (D[got] || 0) + 1; put({ tactics: D }); sting('clear'); A.cheer(); quiet(A.fire(5)); app.hud.mood('cheer', 3); await wait(.5); await say(TKIND.every((_, i) => D[i]) && D[got] === 1 ? 'zz' : 'zd');
  }
}
async function stage(A, choose, n, played) {
  const kind = TKIND[n], n5 = kind === 'mix' ? 6 : 5, list = Array.from({ length: n5 }, (_, i) => { if (kind !== 'mix') return [kind, (played * 4 + i)]; const k = ['free', 'nf', 'pin', 'fk', 'sk', 'ds'][i]; return [k, Math.random() * TAC[k].length | 0]; });
  for (const [i, [k, j]] of list.entries()) {
    const T = TAC[k], p = T[j % T.length], fl = (j / T.length | 0) % 2 || (kind === 'mix' && Math.random() < .5), F = (fl ? flip(p[0]) : p[0]) + ' w - - 0 1', S = (fl ? flipM(p[1]) : p[1]).split(' '), hot = p[2] ? sq(fl ? flipM(p[2]) : p[2]) : -1, ok = m => S.includes(nm(m.f) + nm(m.t)), show = i === 0 && !played && kind !== 'mix', me = k === 'free' || k === 'save';
    const reset = async () => { A.danger([]); A.unhint(); sfx('whoosh', .5); A.load(F); await wait(.25); warn(); }, warn = () => { if (k === 'save') A.danger([hot]); }, solve = () => A.game.legal().find(ok), sweet = g => { const L = g.legal().filter(m => m.c && (!m.x || m.x === Q)).map(m => [net(g, m), m]).sort((a, b) => b[0] - a[0]); return L.filter(x => x[0] >= 2 && x[0] >= L[0][0] - 3).map(x => x[1]); };
    // 작전을 건 다음: 노리는 로봇을 빨갛게 보여 주고, 상대가 하나를 구하면 남은 것을 잡는다
    const spring = async m => { await A.play(m); const g = A.game, t = g.inCheck() ? [g.king[1]] : []; if (k !== 'pin') t.push(...hits(g, m.t)); else t.push(...hits(g, m.t).filter(s => behind(g, m.t, s) === g.king[1]), g.king[1]); if (k === 'sk') { const x = behind(g, m.t); if (x >= 0) t.push(x); } A.danger([...new Set(t)]); alarm(NAME[k]); sting('clear'); app.hud.mood('cheer', 1.4); await wait(.6); };
    const reply = async () => { const g = A.game, L = g.legal().map(r => { g.make(r); const v = calm(g) - mat(g); g.unmake(); return [v, Math.random(), r]; }).sort((a, b) => a[0] - b[0] || a[1] - b[1]); A.danger([]); await A.play(L[0][2]); await wait(.25); };
    const move = async (good, help) => { // 맞는 수를 둘 때까지. 오래 멈추면 말과 갈 칸을 차례로 가리킨다
      let tm = 0, lv = help, cmd = 0; $('#bHint').disabled = false; $('#bHint').onclick = () => { cmd = 1; }; const best = app.tacBest = good()[0];
      const m = await choose({ idle: 0, btn: () => { tm += app.dt; if (cmd) { cmd = 0; tm = 0; if (!talking()) quiet(say('th')); lv = 2; } if (tm > (lv ? 11 : 16) && !talking()) { tm = 0; quiet(say('th')); lv = Math.min(2, lv + 1); } if (lv && best) { if (A.sel === null) A.point(best.f, type(A.game.b[best.f]) === P ? 1.35 : 1.85); else if (lv > 1 && A.sel === best.f) A.point(best.t, 1.1); } return false; } }); A.point(null); $('#bHint').disabled = true; return m; };
    await A.drop(F, .06); warn(); const intro = 'z' + (n + 1);
    if (show) { // 보여 주기
      await say(intro); await say('tz1'); const m = solve(); A.select(m.f, [m]); await wait(.9); A.deselect(); if (me) { A.danger([]); await A.play(m); A.cheer(); await wait(.3); await say(k === 'free' ? 'z1b' : 'z2b'); } else { await spring(m); await say({ nf: 'z3b', fk: 'z3b', pin: 'z5b', sk: 'z6b', ds: 'z7b' }[k]); await reply(); const c = sweet(A.game)[0]; if (c) { A.select(c.f, [c]); await wait(.7); A.deselect(); await A.play(c); A.cheer(); } await wait(.7); } await reset(); quiet(say('tz2'));
    } else if (i === 0) quiet(say(intro)); else if (i === 1 && !played && kind !== 'mix') quiet(say('tz3')); else app.hud.mood('cheer', 1);
    let miss = 0; for (; ;) {
      const m = await move(() => [solve()], show || miss > 1 ? 2 : miss ? 1 : 0);
      if (ok(m)) {
        if (me) { A.danger([]); await A.play(m); sting('clear'); A.cheer(); app.hud.mood('cheer', 1.6); await until(() => !talking()); if (i === 1 && !played) await say(k === 'free' ? 'z1b' : 'z2b'); else await say(pick(['ok1', 'ok2', 'ok3', 'ok4', 'ok5'])); break; }
        await spring(m); await until(() => !talking()); if (kind !== 'mix' && !played && i === 1) await say({ nf: 'z3b', fk: 'z3b', pin: 'z5b', sk: 'z6b', ds: 'z7b' }[k]); await reply();
        const L = sweet(A.game); if (L.length) { quiet(say(i < 3 || kind === 'mix' ? 'zc' : pick(['ok1', 'ok2', 'ok3']))); A.hint(L.map(x => ({ t: x.t, c: 1 }))); A.point(L[0].t, 1.85); for (; ;) { const c = await move(() => L, 1); if (L.some(x => x.f === c.f && x.t === c.t)) { A.unhint(); await A.play(c); break; } sfx('no', .7); quiet(say('zc')); A.hint(L.map(x => ({ t: x.t, c: 1 }))); } }
        A.cheer(); app.hud.mood('cheer', 1.6); await until(() => !talking()); quiet(say(pick(['ok1', 'ok2', 'ok3', 'ok4', 'ok5'], app.hud.a))); await wait(1.4); break;
      }
      // 틀리면 상대가 어떻게 하는지 눈으로 보여 준다
      miss++; A.danger([]); await A.play(m); const g = A.game, bad = g.legal().filter(r => r.c && net(g, r) >= 1).sort((a, b) => net(g, b) - net(g, a))[0]; if (bad) { await A.play(bad); await say(k === 'free' ? 'z1x' : k === 'save' ? 'z2x' : 'te3'); } else await say('zw'); await reset();
    } A.danger([]); A.unhint(); A.point(null);
  }
}
const nm = i => String.fromCharCode(97 + (i & 7)) + ((i >> 3) + 1);
function behind(g, s, k = g.king[1]) { const f = Math.sign((k & 7) - (s & 7)), r = Math.sign((k >> 3) - (s >> 3)); let x = (k & 7) + f, y = (k >> 3) + r; for (; x >= 0 && x < 8 && y >= 0 && y < 8; x += f, y += r) if (g.b[x + y * 8]) return x + y * 8; return -1; }
