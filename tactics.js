// AI 전술. 편마다 작전을 하나 고르고 기체마다 역할을 나눈다: 정면, 좌우 우회(뒤치기), 엄호, 치고 빠지기
import * as THREE from 'three';
import { WIDE } from './wide.js';
import { MAP, W, D, sees, cellPos, nearCell } from './world.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), rand = (x, y) => x + Math.random() * (y - x), clamp = (x, l, h) => Math.max(l, Math.min(h, x));
// 작전: 우회 인원을 [한쪽, 반대쪽]으로. 정면 돌파 / 한쪽 우회 / 양쪽 협공
const PLANS = [[0, 0], [1, 0], [2, 0], [1, 1], [1, 1]];
const FLANK = { falcon: 3, rhino: 2.4, bear: 1, proxy: .2, heron: .1, otter: 0, turtle: 0 }; // 우회에 어울리는 정도
const OVER = { heron: 1, turtle: 1, proxy: 1 };

export class Tactics {
  constructor(B) { this.B = B; this.clear(); }
  clear() { this.t = [0, 0]; this.last = [-1, -1]; this.side = [1, 1]; this.talkT = 4; this.warnT = 3; this.cen = [V(), V()]; }
  get on() { const B = this.B; return !B.range && !B.wave; }
  bots(t) { return this.B.mechs.filter(m => m.team === t && m.alive && m.bot && !m.me); }
  update(dt) {
    if (!this.on) return; const B = this.B; this.talkT -= dt; this.warnT -= dt;
    for (const t of [0, 1]) { const c = this.cen[t].set(0, 0, 0); let n = 0; for (const m of B.mechs) if (m.team === t && m.alive) { c.add(m.pos); n++; } if (n) c.divideScalar(n); if ((this.t[t] -= dt) <= 0) this.plan(t); }
    for (const m of B.mechs) if (m.bot && m.alive) this.step(m, dt);
    this.warn();
  }
  plan(t) {
    this.t[t] = rand(17, 24); const L = this.bots(t); if (!L.length) { this.t[t] = 2; return; }
    let i; do i = Math.floor(Math.random() * PLANS.length); while (i === this.last[t]); this.last[t] = i; this.side[t] = Math.random() < .5 ? 1 : -1;
    const X = this.B.boss, P = X?.alive && X.team !== t ? PLANS[0] : PLANS[i], /* 보스를 치는 편은 보스에 집중한다 */ F = L.slice().sort((p, q) => FLANK[q.cls.id] * rand(.5, 1) - FLANK[p.cls.id] * rand(.5, 1)), max = L.length - 1; let k = 0; // 적어도 한 대는 정면에 남는다
    L.forEach((m, j) => { m.ai.way = null; m.ai.back = 0; m.ai.role = OVER[m.cls.id] ? 'over' : m.cls.id === 'falcon' || (m.cls.id === 'bear' && Math.random() < .5) ? 'hit' : 'front'; m.ai.lane = (j - (L.length - 1) / 2) * 13; });
    for (const [n, s] of [[P[0], this.side[t]], [P[1], -this.side[t]]]) for (let q = 0; q < n && k < max; q++) { const m = F.find(o => !o.ai.way && o.hp > o.cls.hp * .6 && FLANK[o.cls.id] >= 1 && !(o.ai.vis && o.ai.tgt?.alive && o.ai.tgt.pos.distanceTo(o.pos) < 26)); if (!m) break; k++; this.flank(m, s); } // 이미 붙어 싸우는 기체는 빼내지 않는다
    if (t === 0) this.brief(L);
  }
  // 바깥 길로 돌아 적의 등 뒤로 간다
  flank(m, s) {
    const E = this.cen[1 - m.team], x = this.B.boss?.alive ? Math.sign(E.x - m.pos.x) || 1 : m.team ? -1 : 1, z = s * (MAP === 'city' ? 105 : WIDE[MAP] ? (Math.random() < .35 ? 2 : 1) * WIDE[MAP].h : D - 9), at = (x, z) => cellPos(nearCell(clamp(x, -W + 7, W - 7), clamp(z, -D + 6, D - 6), 0), V());
    m.ai.role = 'flank'; m.ai.way = [at((m.pos.x + E.x) / 2, z), at(E.x + x * 20, z * .75)]; m.ai.wayT = MAP === 'range' ? 24 : 45; m.ai.prey = null; m.ai.preyT = 0; m.ai.path = null;
  }
  step(m, dt) {
    const A = m.ai; A.hit = (A.hit || 0) - dt; if (A.hp0 > m.hp + .5) A.hit = 1.6; A.hp0 = m.hp;
    if (A.way?.length === 1 && (A.preyT -= dt) <= 0) this.stalk(m);
    if (A.way) { const w = A.way[0]; A.wayT -= dt; if (Math.hypot(w.x - m.pos.x, w.z - m.pos.z) < 8) { A.way.shift(); A.path = null; } if (!A.way.length || A.wayT <= 0) { A.way = null; A.path = null; A.rear = 9; } }
    if (A.rear > 0) A.rear -= dt;
    if (A.role === 'hit') { // 몇 초 싸우고 가림막 뒤로 빠졌다가 다른 쪽에서 다시 나온다
      if (A.back > 0) { if ((A.back -= dt) <= 0) { A.path = null; A.lane = -(A.lane || 13); A.eng = 0; } }
      else if (A.vis && A.tgt?.alive && !A.tgt.boss) { A.eng = (A.eng || 0) + dt; if (A.eng > (A.engM ||= rand(4, 6.5))) { const h = this.hide(m, A.tgt); A.engM = 0; A.eng = 0; if (h) { A.back = rand(2, 3); A.cover = h; A.path = null; } } }
    }
  }
  // 바깥 길을 지나면 노릴 적을 정하고 그 등 뒤를 계속 쫓는다
  stalk(m) {
    const A = m.ai; A.preyT = 1.2; if (!A.prey?.alive) { let q = 1e9; A.prey = null; for (const t of this.B.mechs) { if (!t.alive || t.team === m.team) continue; const r = t.pos.distanceTo(m.pos) * (this.behind(t, m.pos) ? .6 : 1) * (t.me ? .8 : 1); if (r < q) { q = r; A.prey = t; } } if (!A.prey) return; }
    const t = A.prey, l = t.pos.distanceTo(m.pos); if (l < (this.behind(t, m.pos) ? 32 : 20) && sees(a.copy(m.pos).setY(m.pos.y + 3), b.copy(t.pos).setY(t.pos.y + 2.5))) { A.way = null; A.path = null; A.rear = 9; A.tgt = t; A.vis = 1; A.see = .25; return; }
    cellPos(nearCell(clamp(t.pos.x + Math.sin(t.yaw) * 15, -W + 6, W - 6), clamp(t.pos.z + Math.cos(t.yaw) * 15, -D + 6, D - 6), 0), A.way[0]); A.path = null;
  }
  hide(m, t) { let best = null, q = 1e9; this.B.center(t, b); for (let i = 0; i < 10; i++) { const w = rand(0, 6.28), l = rand(12, 26); cellPos(nearCell(clamp(m.pos.x + Math.cos(w) * l, -W + 6, W - 6), clamp(m.pos.z + Math.sin(w) * l, -D + 6, D - 6), m.pos.y), a); a.y += 2; const d = a.distanceTo(m.pos) + (a.distanceTo(t.pos) < 14 ? 30 : 0); if (d < q && !sees(a, b)) { q = d; best = a.clone(); } } return best; }
  // 적을 내려다볼 먼 자리
  perch(m, want) { const E = this.cen[1 - m.team]; b.copy(E); b.y += 2.5; let best = null, q = -1e9; for (let i = 0; i < 9; i++) { const w = Math.atan2(m.pos.z - E.z, m.pos.x - E.x) + rand(-1, 1), l = want * rand(.75, 1.1); cellPos(nearCell(clamp(E.x + Math.cos(w) * l, -W + 6, W - 6), clamp(E.z + Math.sin(w) * l, -D + 6, D - 6), 0), a); const v = (sees(a.clone().setY(a.y + 3), b) ? 40 : 0) - a.distanceTo(m.pos) * .5 - this.crowd(m, a) * 15; if (v > q) { q = v; best = a.clone(); } } return best; }
  crowd(m, p) { let n = 0; for (const o of this.B.mechs) if (o !== m && o.alive && o.team === m.team && o.pos.distanceTo(p) < 12) n++; return n; }
  // 갈 곳. 정할 것이 없으면 null
  goal(m, want) {
    const A = m.ai; if (!this.on) return null;
    if (A.way) return A.way[0]; if (A.back > 0) return A.cover; if (this.B.boss?.alive) return null;
    if (A.role === 'over') return this.perch(m, want);
    const T = A.tgt?.alive ? A.tgt : this.pick(m); if (!T) return null; const l = Math.hypot(T.pos.x - m.pos.x, T.pos.z - m.pos.z) || 1, k = Math.min(1, l / 40) * (A.lane || 0); // 나란히 벌려 서서 다가간다
    return a.set(T.pos.x - (T.pos.z - m.pos.z) / l * k, T.pos.y, T.pos.z + (T.pos.x - m.pos.x) / l * k);
  }
  // 같은 편이 덜 노리는 적
  pick(m) { let best = null, q = 1e9; for (const t of this.B.mechs) { if (!t.alive || t.team === m.team) continue; const r = t.pos.distanceTo(m.pos) * this.share(m, t); if (r < q) { q = r; best = t; } } return best; }
  share(m, t) { if (!this.on || t.boss || t.drone) return 1; let n = 0; for (const o of this.B.mechs) if (o !== m && o.bot && o.alive && o.team === m.team && o.ai.tgt === t) n++; let k = 1 + n * .3; if (m.ai.rear > 0 && this.behind(t, m.pos)) k *= .45; return k; }
  behind(t, p) { const dx = p.x - t.pos.x, dz = p.z - t.pos.z, l = Math.hypot(dx, dz) || 1; return (Math.sin(t.yaw) * dx + Math.cos(t.yaw) * dz) / l > .35; }
  // 등 뒤로 다가오는 적은 가까이 오거나 쏘기 전까지 모른다
  unseen(m, t) { return this.on && t !== m.ai.tgt && !t.boss && !(m.ai.hit > 0) && t.pos.distanceTo(m.pos) > 15 && this.behind(m, t.pos); }
  // 돌아가는 중에는 바로 앞의 적이나 나를 쏜 적만 상대한다
  quiet(m, r) { const A = m.ai; return !!A.way && r > 20 && A.hit <= 0; }
  moving(m) { const A = m.ai; return !!A.way && A.hit <= 0 || A.back > 0; }
  // 가까운 같은 편에게서 떨어지는 쪽으로 민다
  apart(m, o) { o.x = o.z = 0; if (!this.on) return o; for (const t of this.B.mechs) { if (t === m || !t.alive || t.team !== m.team) continue; const dx = m.pos.x - t.pos.x, dz = m.pos.z - t.pos.z, l = Math.hypot(dx, dz); if (l < 11 && l > .1) { const k = (1 - l / 11) / l; o.x += dx * k; o.z += dz * k; } } return o; }
  brief(L) { const T = this.B.talk; if (this.talkT > 0 || !T || T.order) return; const f = L.find(m => m.ai.role === 'flank'), o = L.find(m => m.ai.role === 'over'), m = f || o; if (!m) return; this.talkT = 18; T.q.push({ m, s: f ? '옆으로 돌아 뒤를 치겠습니다!' : '뒤에서 엄호하겠습니다!', t: .4 }); }
  // 적이 내 뒤로 돌아오면 동료가 알려 준다
  warn() { const B = this.B, M = B.me; if (this.warnT > 0 || !M?.alive || !B.talk) return; for (const m of B.mechs) if (m.team !== M.team && m.alive && (m.ai.way?.length === 1 || m.ai.rear > 0) && m.pos.distanceTo(M.pos) < 38 && this.behind(M, m.pos)) { const s = this.bots(M.team).sort((p, q) => p.pos.distanceTo(M.pos) - q.pos.distanceTo(M.pos))[0]; if (!s) return; this.warnT = 14; B.talk.q.push({ m: s, s: '뒤를 조심하세요!', t: .1 }); return; } this.warnT = .4; }
}
