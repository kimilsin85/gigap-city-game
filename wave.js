// 생존 모드: 단계마다 더 많이 몰려오는 적을 막는다. 팀이 함께 쓰는 재출격 횟수를 다 쓰고 내 기체가 부서지면 끝난다
import * as THREE from 'three';
import { W, D, nearCell, cellPos, sees } from './world.js';
import { drone } from './drones.js';
import { Boss, routeAt } from './boss.js';
import { CLASSES } from './mechs.js';
import * as S from './sound.js';

const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), UP = new THREE.Vector3(0, 1, 0);
const rand = (x, y) => x + Math.random() * (y - x), clamp = (x, l, h) => Math.max(l, Math.min(h, x)), pickOf = l => l[Math.floor(Math.random() * l.length)];
export const LIVES = 10, REST = 15, CAP = 16; // 재출격 횟수, 쉬는 시간(초), 한꺼번에 나오는 적의 최대 수
const F = 0, BE = 1, HE = 2, RH = 3, TU = 5, DR = 'd';
const SET = [[F, F, DR, DR], [F, F, F, DR, DR], [F, F, F, BE, DR, DR], [F, F, F, F, BE, DR, DR, DR], [F, F, F, BE, DR, DR], [F, F, F, BE, BE, RH, DR, DR], [F, F, F, BE, BE, HE, RH, DR, DR], [F, F, F, BE, BE, BE, HE, RH, RH, DR, DR], [F, F, F, BE, BE, BE, HE, HE, RH, RH, TU, DR], [F, F, BE, BE, RH]];
// 단계 구성: 5단계마다 대장, 10단계마다 태산, 11단계부터 체력과 공격력이 조금씩 오른다
export function plan(n) {
  const over = Math.max(0, n - 10), boss = n % 10 === 0, chief = !boss && n % 5 === 0 ? [BE, TU, RH][((n - 5) / 10) % 3] : -1; let q = SET[n - 1]?.slice();
  if (!q) { q = []; const k = boss ? 7 : Math.min(24, 11 + over); for (let i = 0; i < k; i++) q.push([F, BE, RH, HE, F, TU, BE, DR][(i + n) % 8]); }
  return { q, boss, chief, hp: 1 + over * .08, pw: 1 + over * .05 };
}

export class Waves {
  constructor(B, mat) {
    this.B = B; this.mat = mat; this.n = 0; this.lives = LIVES; this.rest = 6; this.queue = []; this.gap = 0; this.next = null; this.fresh = true;
    this.src = { boss: true, alive: true, team: 1, pos: V(), yaw: 0, safe: 0, vel: V() }; // 드론이 따르는 가상의 지휘기
  }
  get slots() { return this.B.mechs.filter(m => m.team); }
  get left() { const B = this.B; return this.queue.length + B.mechs.filter(m => m.team && m.alive).length + B.drones.filter(o => o.alive && o.owner === this.src).length + (B.boss?.alive ? 1 : 0); }
  clear() { this.next?.dispose(); this.next = null; }
  // 적과 떨어진 설 자리. from에서 r0~r1 거리의 후보 가운데 고른다
  place(o, from, r0, r1, hide) {
    const B = this.B, E = B.mechs.filter(m => m.alive && (hide ? !m.team : m.team)); let best = -1e9;
    for (let i = 0; i < 14; i++) {
      const s = hide && this.n < 4 ? 1 : Math.random() < .5 ? -1 : 1; let x = from.x + s * rand(r0, r1); if (Math.abs(x) > W - 8) x = from.x - s * rand(r0, r1); x = clamp(x, -W + 8, W - 8);
      cellPos(nearCell(x, clamp(hide ? rand(-36, 36) : from.z + rand(-12, 12), -D + 6, D - 6), 0), a); const q = E.reduce((u, m) => Math.min(u, m.pos.distanceTo(a)), 90); let v = Math.min(q, hide ? 60 : 90) + rand(0, 6);
      if (hide && B.me.alive && sees(b.copy(B.me.pos).setY(B.me.pos.y + 4), c.copy(a).setY(a.y + 3))) v -= 25; if (v > best) { best = v; o.copy(a); }
    } return o;
  }
  spawn(m) { // 기체가 나올 자리. battle.spawn이 부른다
    const B = this.B, me = B.me || m;
    if (m.team) { this.place(m.pos, me.pos, 58, 88, true); m.yaw = Math.atan2(m.pos.x - me.pos.x, m.pos.z - me.pos.z); return; }
    if (this.fresh) { cellPos(nearCell(-6 - (m.slot % 2) * 7, (m.slot - 2) * 6, 0), m.pos); m.yaw = -Math.PI / 2; return; }
    const g = m.me ? B.mechs.find(f => f.alive && !f.team && f !== m) || m : me; c.copy(g.pos); this.place(m.pos, V().copy(c), 6, m.me ? 34 : 20, false); const E = B.mechs.filter(f => f.alive && f.team).sort((p, q) => p.pos.distanceTo(m.pos) - q.pos.distanceTo(m.pos))[0]; m.yaw = E ? Math.atan2(m.pos.x - E.pos.x, m.pos.z - E.pos.z) : -Math.PI / 2;
  }
  // 우리 팀이 부서지면 그 자리에서 재출격 횟수를 하나 쓴다
  died(m) { if (m.team) { m.wait = Infinity; return; } if (this.lives > 0) this.lives--; else { m.wait = Infinity; m.out = true; if (m.me) this.end(); } }
  end() { const B = this.B; if (B.over) return; B.over = true; B.on.end?.(); }
  begin() {
    const B = this.B, P = this.P = plan(++this.n); if (this.gone) { this.gone.dispose(); if (B.boss === this.gone) B.boss = null; this.gone = null; } this.rest = 0; this.queue = P.q.sort(() => Math.random() - .5); this.gap = .5;
    if (P.chief >= 0) this.put(P.chief, true);
    if (P.boss) { const X = this.next || this.make(); this.next = null; B.boss = X; X.root.visible = true; const x = B.me.pos.x, t = x > -60 ? x - 80 : x + 75; let s = 0; while (s < 330 && routeAt(s, a).x < t) s += 2; X.s = s; X.pos.copy(routeAt(s, a)); X.legs.forEach((l, i) => X.rest(i, l.p)); X.pose(0); for (let i = 0; i < 6; i++) B.fx.dust(X.pos.x + rand(-9, 9), 0, X.pos.z + rand(-9, 9), 4); S.play('g-boombig', X.pos, 1, .5); if (B.me) B.me.shake = 1; }
    B.on.wave?.(this.n, P.boss ? 'boss' : P.chief >= 0 ? 'chief' : '', P.chief >= 0 ? CLASSES[P.chief].name : '');
  }
  make() { const B = this.B, X = new Boss(B.scene, this.mat, B, 1, 5); X.hp = X.cls.hp = Math.round(9000 * (1 + Math.max(0, this.n - 10) * .05)); X.root.visible = false; return X; }
  put(k, chief) {
    const B = this.B, P = this.P;
    if (k === DR) { this.place(b, B.me.pos, 50, 75, true); const p = V().copy(b); p.y += 11; B.drones.push(drone(this.src, p, { hp: 55 * P.hp })); return true; }
    const m = this.slots.find(f => !f.alive); if (!m) return false; m.next = k; m.mod = { hp: P.hp * (chief ? 4.5 : 1), size: chief ? 1.4 : 1, name: chief ? '대장 ' + CLASSES[k].name : '' }; m.pw = P.pw * (chief ? 1.3 : 1); m.chief = chief; m.lost = 0; B.spawn(m); m.safe = 1; if (chief) m.mark = m.spot = 1e9; else m.mark = 0; return true;
  }
  update(dt) {
    const B = this.B; if (B.over) return; this.fresh = false; this.src.pos.copy(B.me.pos);
    if (this.rest > 0) { // 쉬는 시간: 살아 있는 우리 팀을 고친다
      for (const m of B.mechs) if (!m.team && m.alive && m.hp < m.cls.hp) { m.hp = Math.min(m.cls.hp, m.hp + m.cls.hp * .07 * dt); m.heal = .2; }
      if ((this.n + 1) % 10 === 0 && !this.next && this.rest < REST - 5 && this.n) { this.next = this.make(); B.on.prep?.(); }
      if ((this.rest -= dt) <= 0) this.begin(); return;
    }
    const live = this.left - this.queue.length;
    if (this.queue.length && (this.gap -= dt) <= 0 && live < CAP) { this.gap = .45; if (this.put(this.queue[0])) this.queue.shift(); }
    for (const m of B.mechs) if (m.team && m.alive) { // 길을 잃은 적은 가까운 곳에서 다시 나온다
      m.lost = m.ai.vis || m.hurt > 0 || B.boss?.alive ? 0 : m.lost + dt; if (m.lost > 35) { m.lost = 0; this.place(m.pos, B.me.pos, 45, 70, true); m.vel.set(0, 0, 0); m.ai.path = null; m.siege && B.setSiege(m, false); } if (live <= 3 && !this.queue.length) m.spot = Math.max(m.spot, 1); }
    if (!this.left) { this.rest = REST; if (B.boss && !B.boss.alive) this.gone = B.boss; B.on.clear?.(this.n); }
  }
}
