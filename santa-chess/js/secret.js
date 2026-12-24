import { $, app, say, wait, tween, until, sfx, sting, quiet, shake, talking, preload, fade } from './core.js';
import { P, R, B, N, K, type, color, sq } from './chess.js'; import { ui, save, put, flash } from './ui.js'; import { near } from './dojo.js';
// 비밀 기술 책: 기술마다 보여 주기 → 같이 하기 → 여러 상황 → 알아맞히기 → 한마디로 정리
const g6 = { P: '<circle cx="12" cy="7" r="3.6"/><path d="M9.500 10.500h5l1.700 8H7.800zM6 19h12v2.500H6z"/>', Q: '<path d="m4 6 4 5 1.500-7L12 10l2.500-6L16 11l4-5-2.200 11H6.200zM6 18.500h12v3H6z"/>', K: '<path d="M11 1.500h2v2h2v2h-2v2h-2v-2H9v-2h2zM12 8c6-1.500 9 3.500 5 9H7C3 11.500 6 6.500 12 8zM6 18.500h12v3H6z"/>', R: '<path d="M6 3h3v2h2V3h2v2h2V3h3v5l-2 1.600.8 8H7.200l.8-8L6 8zM5 18.500h14v3H5z"/>', E: '<path d="M4 10h9V6l7 6-7 6v-4H4z"/>', X: '<path d="M3 10h12v4H3zM14 5l7 7-7 7z"/><path d="M4 4l5 5M9 4 4 9" stroke="#c02028" stroke-width="2.400"/>' };
const HAND = '<path d="M2 8l5-3 5 2 5-2 5 3v8l-3 1-6 4-3-1-6-4-2-1z"/><path d="m8 11 4-2 5 5M10 14l3 3M8 16l2 2" fill="none" stroke="#fff6e0" stroke-width="1.500" stroke-linecap="round"/>', CROWN = '<path d="M3 6l4.500 5L12 4l4.500 7L21 6l-2 12H5zM5 19.500h14V22H5z"/>';
const svg = p => `<svg viewBox="0 0 24 24">${p}</svg>`, BOOK = [svg(g6.P) + svg(g6.E) + svg(g6.Q), svg(g6.K) + svg(g6.R), svg(g6.P) + svg(g6.X) + svg(g6.P), svg(HAND)];
const mate = (g, m) => { g.make(m); const r = g.inCheck() && !g.legal().length; g.unmake(); return r; }, stale = (g, m) => { g.make(m); const r = !g.inCheck() && !g.legal().length; g.unmake(); return r; };
const pick = a => a[Math.random() * a.length | 0], alarm = t => { flash(t); sfx('alarm'); shake(.04); };

export async function secret(A, choose, boardCam) {
  const D = save.secret || {}; let first = true, told = 0, played = 0; boardCam(); await fade(0, .4); preload(['u0', 'uy', 'uo', 'ux', 'u9', 'up1', 'uc1', 'ue1', 'us1']);
  const cheer = async () => { app.hud.mood('cheer', 1.4); await say(pick(['ok1', 'ok2', 'ok3', 'ok4', 'ok5'])); };
  const set = async (fen, turn = 0) => { A.danger([]); A.unhint(); A.point(null); await A.drop(fen.includes(' ') ? fen : fen + ' w - - 0 1', .05); A.game.turn = turn; };
  const find = (f, t) => A.game.legal().find(m => m.f === sq(f) && m.t === sq(t) && (!m.x || m.x === 5));
  // 아이가 둘 때까지: ok에 맞는 수만 통과하고, 오래 멈추면 말과 갈 칸을 차례로 가리킨다
  const move = async (ok, v, { help = 9, best = ok } = {}) => {
    if (v) quiet(say(v)); let t = 0, lv = 0; $('#bHint').disabled = false; let ask = 0; $('#bHint').onclick = () => { ask = 1; };
    const good = A.game.legal().find(m => best(m) && (!m.x || m.x === 5)); const r = await choose({ idle: 0, filter: ok, bad: () => { lv = Math.max(lv, 1); if (!talking()) quiet(say('no1')); }, btn: () => { t += app.dt; if (ask || (t > help && !talking())) { if (ask && !talking()) quiet(say('th')); ask = 0; t = 0; lv = 2; } if (lv && good) { if (A.sel === null) A.point(good.f, type(A.game.b[good.f]) === P ? 1.35 : 1.85); else if (A.sel === good.f) A.point(good.t, 1.1); } return false; } }); A.point(null); await A.play(r); return r;
  };
  const show = async m => { A.select(m.f, [m]); await wait(.9); A.deselect(); await A.play(m); await wait(.5); };
  // 동그라미 / 엑스, 왕관 / 악수
  const quiz = async (v, right, why, { marks = ['o', 'x'], after } = {}) => {
    const box = $('#pick'), T = { o: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="33" fill="none" stroke="#2a9a4c" stroke-width="15"/></svg>', x: '<svg viewBox="0 0 100 100"><path d="m22 22 56 56M78 22 22 78" stroke="#d8232f" stroke-width="16" stroke-linecap="round"/></svg>', c: `<svg viewBox="0 0 24 24" fill="#e0a010">${CROWN}</svg>`, h: `<svg viewBox="0 0 24 24" fill="#c98a50">${HAND}</svg>` }; let got = null; $('#bHint').disabled = true;
    box.firstElementChild.innerHTML = marks.map(k => `<button data-k="${k}" aria-label="${{ o: '할 수 있어요', x: '할 수 없어요', c: '체크메이트', h: '비겼어요' }[k]}">${T[k]}</button>`).join(''); box.classList.add('ox'); box.hidden = false; box.querySelectorAll('button').forEach(b => b.onclick = () => { got = b.dataset.k; sfx('pick'); });
    const line = (async () => { await say(v); if (!got && marks[0] === 'o' && !told) { told = 1; await say('uy'); } })(); quiet(line); let t = 0; await until(() => { t += app.dt; if (app.auto && t > .3) got = Math.random() < .7 ? right : marks.find(k => k !== right); if (t > 16 && !talking()) { t = 0; quiet(say(marks[0] === 'o' ? 'uy' : v)); } return got; }); box.hidden = true; box.classList.remove('ox');
    if (got === right) { sting('clear'); app.hud.mood('cheer', 1.6); await say('uo'); } else { sfx('no', .7); await say('ux'); } after?.(); await say(why); await wait(.5); A.danger([]); A.unhint(); A.point(null);
  };
  const guard = () => { const g = A.game, o = []; for (let i = 0; i < 64; i++) if (g.attacked(i, 1) && !(g.b[i] && color(g.b[i]))) o.push(i); return o; };

  // ---------- 1. 폰의 변신 ----------
  const promo = async () => {
    const top = m => type(m.p) === P; await set('8/8/4P3/8/8/8/8/8'); for (const s of [60]) A.star(s); await say('up1'); for (const t of ['e7', 'e8']) { A.game.turn = 0; await show(find(t === 'e7' ? 'e6' : 'e7', t)); if (t === 'e8') A.take(60); } flash('변신!'); sting('clear'); A.cheer(); await wait(1.2);
    const run = async (fen, v, king) => { await set(fen); quiet(say(v)); for (; ;) { const m = await move(top); if (m.x) { flash('변신!'); A.cheer(); break; } if (king) { await wait(.25); const L = A.game.legal(); L.sort((a, b) => dist(a.t) - dist(b.t)); await A.play(L[0]); } A.game.turn = 0; A.game.ep = -1; } await until(() => !talking()); await cheer(); }; const dist = s => Math.max(Math.abs((s & 7) - 7), Math.abs((s >> 3) - 7));
    await run('8/8/2P5/8/8/8/8/8', 'up2'); await run('3rn3/4P3/8/8/8/8/8/8', 'up3'); await run('8/8/8/1k5P/8/8/8/6K1', 'up4', 1);
    await set('1r6/1P3P2/8/8/8/8/8/8'); await move(m => m.x, 'up5'); flash('변신!'); A.cheer(); await cheer();
    await set('6k1/1P3ppp/8/8/8/8/8/6K1'); await move(m => m.x === 5, 'up6'); A.danger([A.game.king[1]]); alarm('체크메이트!'); sting('win'); A.cheer(); quiet(A.fire(3)); await wait(1.2); await cheer(); await say('up7');
  };
  // ---------- 2. 캐슬링 ----------
  const castle = async () => {
    const k = m => !!m.k, done = async () => { A.wave(A.at[A.game.king[0]].root.position, 1.6, 0xffe070); sfx('bigshine', .5); await until(() => !talking()); await cheer(); };
    await set('8/8/8/8/8/8/5PPP/4K2R w K - 0 1'); await say('uc1'); A.hint([{ t: 6 }]); await wait(.8); A.unhint(); await show(A.game.legal().find(k)); await wait(.9);
    await set('8/8/8/8/8/8/5PPP/4K2R w K - 0 1'); await move(k, 'uc2'); await done();
    await set('8/8/8/8/8/8/PPP5/R3K3 w Q - 0 1'); await move(k, 'uc3'); await done();
    await set('8/8/8/8/8/6P1/5P1P/4KB1R w K - 0 1'); A.hint([{ t: 5 }]); await move(m => type(m.p) === B, 'uc4'); A.game.turn = 0; await move(k, 'uc4b'); await done();
    await set('r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 1'); await move(k, 'uc5'); await done();
    await set('8/8/8/8/8/8/5PPP/4K2R w K - 0 1'); await quiz('uc6', 'o', 'uc7', { after: () => A.hint([{ t: 5 }, { t: 6 }]) }); await show(A.game.legal().find(k));
    await set('8/8/8/8/8/8/5PPP/4K1NR w K - 0 1'); await quiz('uc6', 'x', 'uc8', { after: () => A.point(6, 1.85) });
    await set('4r3/8/8/8/8/8/3P1PPP/4K2R w K - 0 1'); A.danger([4]); alarm('체크!'); await quiz('uc6', 'x', 'uc9', { after: () => A.danger([4]) });
    await set('5r2/8/8/8/8/8/6PP/4K2R w K - 0 1'); await quiz('uc6', 'x', 'uc10', { after: () => A.danger(guard().filter(s => (s & 7) === 5)) });
    await set('8/8/8/8/8/8/5PPP/4K2R w K - 0 1'); await show(find('e1', 'e2')); A.game.turn = 0; await show(find('e2', 'e1')); A.game.turn = 0; await quiz('uc6', 'x', 'uc11', { after: () => A.point(4, 1.95) });
    await say('uc12');
  };
  // ---------- 3. 앙파상 ----------
  const passant = async () => {
    const e = m => !!m.e, dash = async (f, t) => { const m = find(f, t); sfx('whoosh', .5); await A.play(m); await wait(.3); };
    await set('8/3p4/8/4P3/8/8/8/8', 1); await say('ue1'); await dash('d7', 'd5'); A.star(sq('d6')); A.hint([{ t: sq('d6') }]); await say('ue2'); await say('ue3'); { const m = A.game.legal().find(e); A.select(m.f, [m]); await wait(.8); A.unhint(); A.deselect(); await A.play(m); A.take(m.t); } A.cheer(); await wait(.9);
    const go = async (fen, f, t, v, star) => { await set(fen, 1); const T = say(v); quiet(T); await wait(1.2); await dash(f, t); const m = A.game.legal().find(e); if (star) A.star(m.t); A.hint([{ t: m.t }]); await move(e); A.unhint(); if (star) A.take(m.t); A.cheer(); await until(() => !talking()); await cheer(); };
    await go('8/3p4/8/4P3/8/8/8/8', 'd7', 'd5', 'ue4', 1); await go('8/6p1/8/5P2/8/8/8/8', 'g7', 'g5', 'ue5'); await go('8/1p6/8/2P2P2/8/7P/8/8', 'b7', 'b5', 'ue6'); await go('4k3/ppp2ppp/8/3P4/8/8/PP3PPP/4K3', 'c7', 'c5', 'ue5b');
    await set('8/2p5/8/3P4/8/8/8/8', 1); await dash('c7', 'c5'); await quiz('ue7', 'o', 'ue8', { after: () => { A.star(sq('c6')); A.hint([{ t: sq('c6') }]); } }); A.take(sq('c6')); await show(A.game.legal().find(e));
    await set('8/8/4p3/3P4/8/8/8/8', 1); await dash('e6', 'e5'); await quiz('ue7', 'x', 'ue9', { after: () => A.point(sq('e5'), 1.35) });
    await set('8/1n6/8/3P4/8/8/8/8', 1); await dash('b7', 'c5'); await quiz('ue7', 'x', 'ue10', { after: () => A.point(sq('c5'), 1.85) });
    await set('7k/2p5/8/3P4/8/8/8/K7', 1); await dash('c7', 'c5'); await show(find('a1', 'b1')); await dash('h8', 'g8'); await quiz('ue7', 'x', 'ue11', { after: () => A.point(sq('c5'), 1.35) });
    await say('ue12');
  };
  // ---------- 4. 비기기 ----------
  const draw = async () => {
    const free = () => near(A.game).filter(s => !(A.game.b[s] && color(A.game.b[s]) === 1));
    await set('7k/8/6Q1/8/8/8/8/K7', 1); await say('us1'); A.point(63, 1.95); quiet(wait(3.2).then(() => { A.point(null); A.danger(free()); })); await say('us2'); await wait(.4);
    for (const [f, r] of [['6k1/5ppp/8/8/8/8/8/K3R3', 0], ['k7/2Q5/8/8/8/8/8/K7', 'h'], ['k7/1Q6/2K5/8/8/8/8/8', 'c'], ['5k2/5P2/5K2/8/8/8/8/8', 'h'], ['6k1/R7/8/8/8/8/1R6/K7', 0]]) {
      await set(f, r ? 1 : 0); let c = r; if (!r) { const m = A.game.legal().find(m => mate(A.game, m)); await show(m); c = 'c'; } await quiz('us3', c, c === 'c' ? 'us4' : 'us5', { marks: ['c', 'h'], after: () => { if (c === 'c') A.danger([A.game.king[1], ...free()]); else { A.danger(free()); A.point(A.game.king[1], 1.95); } } });
    }
    for (const f of ['7k/8/5K2/6Q1/8/8/8/8', 'k7/8/1K6/8/8/8/8/2Q5', '7k/5K2/8/8/8/8/8/R7']) {
      for (; ;) { await set(f); quiet(say('us6')); const g = A.game, m = await move(m => mate(g, m) || stale(g, m), null, { help: 12, best: m => mate(g, m) }); if (g.inCheck()) break; A.danger(free()); sfx('no'); await say('us7'); }
      A.danger([A.game.king[1]]); alarm('체크메이트!'); sting('clear'); A.cheer(); quiet(A.fire(3)); await until(() => !talking()); await wait(.8); await cheer();
    } await say('us8');
  };
  const S = [promo, castle, passant, draw];
  for (; ;) {
    const box = $('#pick'), nx = S.findIndex((_, i) => !(D[i] > 0)); let got = -1, el = 0; app.sub = null; A.clear(); A.danger([]); ui(['bHome', 'bPar', 'pick']); box.classList.add('dj', 'bk');
    box.firstElementChild.innerHTML = BOOK.map((s, i) => `<button data-i="${i}" ${save.free || nx < 0 || i <= nx ? '' : 'disabled'} class="${i === nx ? 'pulse' : ''}"><span>${s}</span><em>${[1, 2, 3].map(j => `<i class="${(D[i] || 0) >= j ? 'f' : ''}"></i>`).join('')}</em></button>`).join('') + '<button data-i="99" class="out"><span><svg viewBox="0 0 24 24"><path d="M12 2 2 10h3v11h5v-6h4v6h5V10h3z"/></svg></span></button>';
    box.querySelectorAll('button').forEach(b => b.onclick = () => { got = +b.dataset.i; sfx('pick'); }); if (first || nx >= 0) quiet(say('u0')); first = false;
    await until(() => { el += app.dt; if (app.auto && el > .3) got = app.autoSecret?.length ? app.autoSecret.shift() : 99; return got >= 0; }); box.hidden = true; box.classList.remove('dj', 'bk'); if (got === 99) return played && S.every((_, i) => D[i] > 0);
    ui(['bHome', 'bPar', 'bHint']); $('#bHint').disabled = true; told = 0; app.sub = { k: 'secret', i: got }; await S[got](); played = 1; A.danger([]); D[got] = (D[got] || 0) + 1; put({ secret: D }); sting('clear'); A.cheer(); quiet(A.fire(5)); app.hud.mood('cheer', 3); await wait(.5); await say(S.every((_, i) => D[i]) && D[got] === 1 ? 'ua' : 'u9'); await wait(.3);
  }
}
