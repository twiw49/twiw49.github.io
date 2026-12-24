// 체스 규칙 엔진 + 작은 AI. 칸 번호: 0=a1 … 7=h1, 8=a2 … 63=h8
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, BLACK = 8;
export const type = p => p & 7, color = p => (p & 8 ? 1 : 0);
export const sq = s => (s.charCodeAt(0) - 97) + (s.charCodeAt(1) - 49) * 8;
export const name = i => String.fromCharCode(97 + (i & 7)) + ((i >> 3) + 1);
const CH = ' PNBRQK';
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const KN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const ray = [], hop = [], step = [];
for (let s = 0; s < 64; s++) {
  const f = s & 7, r = s >> 3, on = (a, b) => a >= 0 && a < 8 && b >= 0 && b < 8;
  ray[s] = DIRS.map(([a, b]) => { const l = []; for (let x = f + a, y = r + b; on(x, y); x += a, y += b) l.push(x + y * 8); return l; });
  hop[s] = KN.filter(([a, b]) => on(f + a, r + b)).map(([a, b]) => s + a + b * 8);
  step[s] = DIRS.filter(([a, b]) => on(f + a, r + b)).map(([a, b]) => s + a + b * 8);
}

export class Chess {
  constructor(fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1') { this.load(fen); }
  load(fen) {
    const [b, t = 'w', c = '-', e = '-', h = '0'] = fen.split(' ');
    this.b = new Int8Array(64); this.king = [-1, -1];
    b.split('/').forEach((row, i) => {
      let f = 0;
      for (const ch of row) {
        if (ch > '0' && ch < '9') { f += +ch; continue; }
        const s = f++ + (7 - i) * 8, u = ch.toUpperCase(), p = CH.indexOf(u) | (ch === u ? 0 : 8);
        this.b[s] = p; if (type(p) === K) this.king[color(p)] = s;
      }
    });
    this.turn = t === 'w' ? 0 : 1;
    this.castle = [...'KQkq'].reduce((a, x, i) => a | (c.includes(x) ? 1 << i : 0), 0);
    this.ep = e === '-' ? -1 : sq(e); this.half = +h; this.hist = []; this.keys = [this.key()];
  }
  key() { return this.b.join('') + this.turn + '/' + this.castle + '/' + this.ep; }
  attacked(s, by) { // by 색이 s칸을 공격하는가
    const b = this.b, c = by << 3, f = s & 7;
    for (const t of hop[s]) if (b[t] === (N | c)) return true;
    for (const t of step[s]) if (b[t] === (K | c)) return true;
    const d = by ? 8 : -8;
    if (f > 0 && b[s + d - 1] === (P | c)) return true;
    if (f < 7 && b[s + d + 1] === (P | c)) return true;
    for (let i = 0; i < 8; i++) for (const t of ray[s][i]) {
      const p = b[t]; if (!p) continue;
      if (p >> 3 === by) { const y = type(p); if (y === Q || (i < 4 ? y === R : y === B)) return true; }
      break;
    }
    return false;
  }
  inCheck(c = this.turn) { return this.king[c] >= 0 && this.attacked(this.king[c], c ^ 1); }
  pseudo(caps = false) {
    const b = this.b, me = this.turn, out = [], add = (f, t, x = 0) => out.push({ f, t, p: b[f], c: b[t], x });
    for (let s = 0; s < 64; s++) {
      const p = b[s]; if (!p || p >> 3 !== me) continue;
      const y = type(p);
      if (y === P) {
        const d = me ? -8 : 8, f = s & 7, last = me ? 0 : 7, o = s + d;
        if (o < 0 || o > 63) continue;
        const pr = o >> 3 === last;
        if (!b[o] && (!caps || pr)) {
          add(s, o, pr ? Q : 0);
          if (pr) { add(s, o, N); add(s, o, R); add(s, o, B); }
          if (s >> 3 === (me ? 6 : 1) && !b[o + d]) add(s, o + d);
        }
        for (const dx of [-1, 1]) {
          if (f + dx < 0 || f + dx > 7) continue;
          const t = o + dx;
          if (b[t] && b[t] >> 3 !== me) { add(s, t, pr ? Q : 0); if (pr) { add(s, t, N); add(s, t, R); add(s, t, B); } }
          else if (t === this.ep && !b[t]) out.push({ f: s, t, p, c: P | (me ^ 1) << 3, x: 0, e: 1 });
        }
      } else if (y === N || y === K) {
        for (const t of (y === N ? hop : step)[s]) if (b[t] ? b[t] >> 3 !== me : !caps) add(s, t);
        if (y === K && !caps && !this.inCheck()) {
          const h = me ? 56 : 0, sh = me * 2, rk = R | me << 3;
          if (s === h + 4) {
            if (this.castle >> sh & 1 && b[h + 7] === rk && !b[h + 5] && !b[h + 6] && !this.attacked(h + 5, me ^ 1)) out.push({ f: s, t: h + 6, p, c: 0, x: 0, k: 1 });
            if (this.castle >> sh & 2 && b[h] === rk && !b[h + 1] && !b[h + 2] && !b[h + 3] && !this.attacked(h + 3, me ^ 1)) out.push({ f: s, t: h + 2, p, c: 0, x: 0, k: 2 });
          }
        }
      } else for (let i = y === B ? 4 : 0, n = y === R ? 4 : 8; i < n; i++) for (const t of ray[s][i]) {
        if (!b[t]) { if (!caps) add(s, t); } else { if (b[t] >> 3 !== me) add(s, t); break; }
      }
    }
    return out;
  }
  make(m) {
    const b = this.b, me = this.turn;
    this.hist.push([m, this.castle, this.ep, this.half]);
    b[m.f] = 0; b[m.t] = m.x ? m.x | me << 3 : m.p;
    if (m.e) b[m.t + (me ? 8 : -8)] = 0;
    if (type(m.p) === K) {
      this.king[me] = m.t; this.castle &= ~(3 << me * 2);
      if (m.k) { const h = me ? 56 : 0; m.k === 1 ? (b[h + 5] = b[h + 7], b[h + 7] = 0) : (b[h + 3] = b[h], b[h] = 0); }
    }
    for (const s of [m.f, m.t]) { if (s === 7) this.castle &= ~1; if (s === 0) this.castle &= ~2; if (s === 63) this.castle &= ~4; if (s === 56) this.castle &= ~8; }
    this.ep = type(m.p) === P && Math.abs(m.t - m.f) === 16 ? (m.f + m.t) / 2 : -1;
    this.half = m.c || type(m.p) === P ? 0 : this.half + 1;
    this.turn ^= 1;
  }
  unmake() {
    const [m, c, e, h] = this.hist.pop(), b = this.b, me = this.turn ^= 1;
    b[m.f] = m.p; b[m.t] = m.e ? 0 : m.c;
    if (m.e) b[m.t + (me ? 8 : -8)] = m.c;
    if (type(m.p) === K) {
      this.king[me] = m.f;
      if (m.k) { const o = me ? 56 : 0; m.k === 1 ? (b[o + 7] = b[o + 5], b[o + 5] = 0) : (b[o] = b[o + 3], b[o + 3] = 0); }
    }
    this.castle = c; this.ep = e; this.half = h;
  }
  legal(from) {
    const me = this.turn;
    return this.pseudo().filter(m => {
      if (from !== undefined && m.f !== from) return false;
      this.make(m); const ok = !this.inCheck(me); this.unmake(); return ok;
    });
  }
  play(m) { this.make(m); this.keys.push(this.key()); }
  undo() { this.unmake(); this.keys.pop(); }
  status() { // null | mate | stale | draw
    if (!this.legal().length) return this.inCheck() ? 'mate' : 'stale';
    const k = this.keys[this.keys.length - 1];
    if (this.half >= 100 || this.keys.filter(x => x === k).length >= 3) return 'draw';
    const men = [...this.b].map((p, s) => [type(p), s]).filter(x => x[0] && x[0] !== K);
    if (!men.length || (men.length === 1 && (men[0][0] === N || men[0][0] === B))) return 'draw';
    return null;
  }
  // ---------- AI ----------
  eval() {
    let v = 0, heavy = 0; const b = this.b;
    for (let s = 0; s < 64; s++) { const y = b[s] & 7; if (y > 1 && y < 6) heavy += VAL[y]; }
    const end = heavy < 2600;
    for (let s = 0; s < 64; s++) {
      const p = b[s]; if (!p) continue;
      const y = p & 7, c = p >> 3, f = s & 7, r = c ? 7 - (s >> 3) : s >> 3;
      const cen = 3.5 - Math.max(Math.abs(f - 3.5), Math.abs(r - 3.5));
      let x = VAL[y];
      if (y === P) x += r * (end ? 12 : 4) + (f > 1 && f < 6 ? r * 4 : 0);
      else if (y === N) x += cen * 14 - (r === 0 ? 12 : 0);
      else if (y === B) x += cen * 7 - (r === 0 ? 10 : 0);
      else if (y === R) x += r === 6 ? 18 : cen * 2;
      else if (y === Q) x += cen * 3;
      else x += end ? cen * 12 : (r === 0 ? (f === 6 || f === 2 ? 34 : f === 4 ? 8 : 0) : -r * 22);
      v += c ? -x : x;
    }
    if (end) { // 유리한 쪽이 상대 킹을 구석으로 몰도록
      const [a, z] = this.king, d = s => Math.max(Math.abs((s & 7) - 3.5), Math.abs((s >> 3) - 3.5));
      if (a >= 0 && z >= 0 && Math.abs(v) > 250) { const w = v > 0, near = Math.max(Math.abs((a & 7) - (z & 7)), Math.abs((a >> 3) - (z >> 3))); v += (w ? 1 : -1) * (d(w ? z : a) * 14 - near * 5); }
    }
    return this.turn ? -v : v;
  }
  _q(a, b, d) {
    const s = this.eval(); if (s >= b) return b; if (s > a) a = s; if (!d) return a;
    for (const m of order(this.pseudo(true))) {
      if (type(m.c) === K) return 90000;
      this.make(m); const v = this.inCheck(this.turn ^ 1) ? -1e9 : -this._q(-b, -a, d - 1); this.unmake();
      if (v >= b) return b; if (v > a) a = v;
    }
    return a;
  }
  _s(d, a, b, ply) {
    if (performance.now() > this.dead) throw 0;
    const chk = this.inCheck(); if (chk && ply < 8) d++;
    if (d <= 0) return this._q(a, b, 5);
    let any = false;
    for (const m of order(this.pseudo())) {
      this.make(m);
      if (this.inCheck(this.turn ^ 1)) { this.unmake(); continue; }
      any = true; let v;
      try { v = this.half >= 100 ? 0 : -this._s(d - 1, -b, -a, ply + 1); } finally { this.unmake(); }
      if (v >= b) return b; if (v > a) a = v;
    }
    return any ? a : chk ? -80000 + ply : 0;
  }
  // 모든 수에 점수를 매겨 좋은 순서로 돌려준다
  rank(depth, ms) {
    this.dead = performance.now() + ms;
    let L = this.legal().map(m => ({ m, v: 0 })); if (L.length < 2) return L;
    for (let d = 1; d <= depth; d++) {
      const R2 = [];
      try {
        for (const o of L) {
          this.make(o.m); let v;
          try { v = this.keys.includes(this.key()) ? -20 : -this._s(d - 1, -1e6, 1e6, 1); } finally { this.unmake(); }
          R2.push({ m: o.m, v });
        }
      } catch (e) { if (e !== 0) throw e; break; }
      L = R2.sort((x, y) => y.v - x.v);
      if (L[0].v > 70000) break;
    }
    return L;
  }
  // level 0 아기 눈사람 · 1 요정 · 2 얼음 대장
  think(level, rnd = Math.random) {
    const L = this.rank([2, 2, 4][level], [250, 400, 1200][level]);
    if (!L.length) return null;
    if (level === 2) { const g = L.filter(o => o.v > L[0].v - 12); return g[Math.floor(rnd() * g.length)].m; }
    // 쉬운 상대: 아이의 왕을 바로 이겨 버리는 수와 큰 공짜 먹기는 자주 지나친다
    let pool = L;
    if (level === 0) {
      const calm = L.filter(o => o.v < 70000 && (!o.m.c || rnd() < .3));
      if (calm.length) pool = calm;
      const i = Math.floor(rnd() * Math.min(pool.length, 14)); return pool[i].m;
    }
    if (rnd() < .3) pool = L.slice(0, 7); else pool = L.filter(o => o.v > L[0].v - 45);
    return pool[Math.floor(rnd() * pool.length)].m;
  }
}
const VAL = [0, 100, 320, 330, 500, 950, 0];
const order = l => { for (const m of l) m.o = (m.c ? 10 * VAL[m.c & 7] - VAL[m.p & 7] + 1000 : 0) + (m.x === Q ? 900 : 0); return l.sort((a, b) => b.o - a.o); };
