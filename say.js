// 숫자키 소통 대사. 같은 편에게만 보이고, 공격과 수비는 AI 동료가 실제로 따른다
export const LINES = ['감사합니다!', '공격해라!', '수비하자!', '천만에요!'];
const pick = L => L[Math.floor(Math.random() * L.length)], ORDER = 25; // 지시가 이어지는 시간(초)
const BACK = [['천만에요!', '별말씀을요!'], ['알겠습니다. 공격합니다!', '앞으로 나갑니다!'], ['알겠습니다. 수비합니다!', '곁으로 모이겠습니다!'], null];

export class Talk {
  constructor(B) { this.B = B; this.clear(); }
  clear() { this.q = []; this.wait = 0; this.fT = -1; this.fo = null; this.order = null; this.left = 0; }
  mates(m) { return this.B.mechs.filter(o => o.bot && o.alive && o.team === m.team && o !== m).sort((p, q) => p.pos.distanceToSquared(m.pos) - q.pos.distanceToSquared(m.pos)); }
  // 내가 n번 대사를 말한다. 연달아 누르면 1초에 한 번만 나간다
  say(m, n) {
    if (this.wait > 0 || !LINES[n]) return false; this.wait = 1; this.put(m, LINES[n]); const L = this.mates(m);
    if (n === 1 || n === 2) { this.order = n === 1 ? 'go' : 'keep'; this.left = ORDER; this.q.length = 0; for (const o of L) { o.ai.path = null; o.ai.re = 0; o.ai.hold = 0; if (o.siege) { this.B.setSiege(o, false); o.ai.sgW = 4; } } }
    if (BACK[n]) L.slice(0, n ? 2 : 1).forEach((o, i) => this.q.push({ m: o, s: BACK[n][n ? i : Math.random() < .5 ? 0 : 1], t: .7 + i * .7 + Math.random() * .3 })); return true;
  }
  put(m, s) { m.said = s; m.saidT = 3; this.B.on.say?.(m, s); }
  // 수리를 끝내 주면 AI 동료가 고맙다고 한다
  thanks(o) { if (o.bot && o.alive) this.q.push({ m: o, s: '감사합니다!', t: .5 }); }
  update(dt) {
    this.wait -= dt; if (this.left > 0 && (this.left -= dt) <= 0) this.order = null; for (const m of this.B.mechs) if (m.saidT > 0) m.saidT -= dt;
    this.q = this.q.filter(x => { if ((x.t -= dt) > 0) return true; if (x.m.alive) this.put(x.m, x.s); return false; });
  }
  orderFor(m) { return this.order && m.bot && m.team === this.B.me?.team ? this.order : null; }
  // 공격 때 함께 노릴 적: 나에게서 가장 가까운 기체
  focus() { const B = this.B; if (this.fT === B.time) return this.fo; this.fT = B.time; const P = B.me.pos; let q = 1e9; this.fo = null; for (const t of B.mechs) { if (!t.alive || t.team === B.me.team) continue; const r = t.pos.distanceTo(P); if (r < q) { q = r; this.fo = t; } } return this.fo; }
  // 수비 때 모일 자리: 호위전은 태산, 나머지는 나
  anchor() { const B = this.B, X = B.boss; return X?.alive && X.team === B.me.team ? X.pos : B.me.alive ? B.me.pos : null; }
}
