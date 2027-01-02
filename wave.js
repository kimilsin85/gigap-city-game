// 생존 모드: 보스 셋이 하나씩 차례로 나온다. 셋을 모두 잡으면 승리. 팀이 함께 쓰는 재출격 횟수를 다 쓰고 내 기체가 부서지면 패배
import * as THREE from 'three';
import { W, D, MAP, nearCell, cellPos } from './world.js';
import { WIDE } from './wide.js';
import { Boss, routeAt, TOTAL } from './boss.js';
import { Asura } from './asura.js';
import { Bulgasari } from './bulg.js';
import { Scrap } from './scrap.js';
import { Horde } from './zombie.js';
import * as S from './sound.js';

const V = () => new THREE.Vector3(), a = V(), c = V();
const rand = (x, y) => x + Math.random() * (y - x), clamp = (x, l, h) => Math.max(l, Math.min(h, x));
export const LIVES = 10, REST = 15, GAP = 7, BOSSES = [[Boss, 22000], [Asura, 25000], [Bulgasari, 32000]]; // 재출격 횟수, 쉬는 시간(초), 한 떼를 모두 쓰러뜨리고 다음 떼가 나올 때까지(초), 나오는 차례와 내구도

export class Waves {
  constructor(B, mat) { this.B = B; this.mat = mat; this.n = 0; this.won = 0; this.lives = LIVES; this.rest = 6; this.next = null; this.fresh = true; this.scrap = new Scrap(B, mat); this.horde = new Horde(B, mat); this.gap = 5; this.pre = BOSSES.map((_, i) => this.make(i)); } // 보스 셋을 출격 전에 만들어 두고 하나씩 꺼내 쓴다
  get left() { return this.B.boss?.alive ? 1 : 0; }
  clear() { this.next?.dispose(); this.next = null; this.scrap.clear(); this.horde.clear(); for (const X of this.pre || []) X?.dispose(); this.pre = []; }
  // 우리 편에서 가까운 설 자리. from에서 r0~r1 거리의 후보 가운데 보스와 가장 먼 곳
  place(o, from, r0, r1) {
    const X = this.B.boss; let best = -1e9; for (let i = 0; i < 14; i++) { const s = Math.random() < .5 ? -1 : 1; let x = from.x + s * rand(r0, r1); if (Math.abs(x) > W - 8) x = from.x - s * rand(r0, r1); cellPos(nearCell(clamp(x, -W + 8, W - 8), clamp(from.z + rand(-12, 12), -D + 6, D - 6), 0), a); const v = (X?.alive ? Math.min(60, X.pos.distanceTo(a)) : 0) + rand(0, 6); if (v > best) { best = v; o.copy(a); } } return o;
  }
  spawn(m) { // 기체가 나올 자리. battle.spawn이 부른다
    const B = this.B; if (this.fresh) { const w = WIDE[MAP]; cellPos(nearCell((w ? w.c[0] + 10 : -6) - (m.slot % 2) * 7, (m.slot - 2) * 6, 0), m.pos); m.yaw = -Math.PI / 2; /* 넓은 맵은 길이 꺾이는 모퉁이에서 시작 */ return; }
    const g = m.me ? B.mechs.find(f => f.alive && f !== m) || m : B.me || m; c.copy(g.pos); this.place(m.pos, V().copy(c), 6, m.me ? 34 : 20); const X = B.boss; m.yaw = X?.alive ? Math.atan2(m.pos.x - X.pos.x, m.pos.z - X.pos.z) : -Math.PI / 2;
  }
  // 우리 팀이 부서지면 그 자리에서 재출격 횟수를 하나 쓴다
  died(m) { if (this.lives > 0) this.lives--; else { m.wait = Infinity; m.out = true; if (m.me) this.end(false); } }
  end(won) { const B = this.B; if (B.over) return; B.over = true; B.won = B.killed = won; B.on.end?.(); }
  begin() {
    const B = this.B; this.n++; if (this.gone) { this.gone.dispose(); if (B.boss === this.gone) B.boss = null; this.gone = null; } this.rest = 0;
    const X = this.next || this.make(); this.next = null; B.boss = X; X.root.visible = true; let s = 0, q = 1e9; for (let u = 0; u < TOTAL - 90; u += 3) { const r = Math.abs(routeAt(u, a).distanceTo(B.me.pos) - 78); if (r < q) { q = r; s = u; } } /* 나에게서 80m쯤 떨어진 길 위, 길이 난 쪽을 보고 */ routeAt(s + 6, a); routeAt(s, X.pos); X.yaw = Math.atan2(X.pos.x - a.x, X.pos.z - a.z); X.s = s; X.pos.copy(routeAt(s, a)); X.legs.forEach((l, i) => X.rest(i, l.p)); X.pose(0);
    for (let i = 0; i < 6; i++) B.fx.dust(X.pos.x + rand(-9, 9), 0, X.pos.z + rand(-9, 9), 4); S.play('g-boombig', X.pos, 1, .5); if (B.me) B.me.shake = 1; B.on.wave?.(this.n, X.name);
  }
  make(i = this.n - 1) { const p = this.pre?.[i]; if (p) { this.pre[i] = null; return p; } const B = this.B, [T, hp] = BOSSES[i], X = new T(B.scene, this.mat, B, 1, 5); X.hp = X.cls.hp = hp; for (const g of X.arms || []) g.hp = g.max = hp * .045; X.root.visible = false; return X; }
  update(dt) {
    const B = this.B; if (B.over) return; this.fresh = false; this.scrap.update(dt); this.horde.update(dt);
    if (this.scrap.mobs.some(o => o.alive) || this.horde.L.some(o => o.alive)) this.gap = GAP; else if (B.boss?.alive && (this.gap -= dt) <= 0) { this.gap = GAP; this.scrap.pack(); this.horde.pack(); }
    if (this.rest > 0) { // 쉬는 시간: 살아 있는 우리 팀을 고친다
      for (const m of B.mechs) if (m.alive && m.hp < m.cls.hp) { m.hp = Math.min(m.cls.hp, m.hp + m.cls.hp * .07 * dt); m.heal = .2; }
      if (!this.next && this.rest < REST - 5) { this.next = this.make(this.n); B.on.prep?.(); }
      if ((this.rest -= dt) <= 0) this.begin(); return;
    }
    if (!this.left) { this.won = this.n; if (this.n === BOSSES.length) return this.end(true); this.rest = REST; this.gone = B.boss; B.on.clear?.(this.n, B.boss.name); }
  }
}
