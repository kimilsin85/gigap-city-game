// 드론: 태산이 쏟아내는 공격 드론과, 정비형 곁을 지키는 호위 드론 2대
import * as THREE from 'three';
import { Builder, col } from './geo.js';
import { sees, ray } from './world.js';
import { bulletOf } from './fx.js';
import * as S from './sound.js';

const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), d = V(), e = V(), M = new THREE.Matrix4(), EU = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const rand = (x, y) => x + Math.random() * (y - x), clamp = (x, l, h) => Math.max(l, Math.min(h, x)), wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
const CAP = 24, GUARD = 2, BACK = 12; // BACK: 격추된 호위 드론이 다시 나오는 시간(초)

import * as Nest from './nest.js';
export function drone(owner, pos, o = {}) {
  const hp = o.hp || 70, guard = !owner.boss;
  return { drone: true, guard, owner, name: guard ? '정비 드론' : '호위 드론', cls: { id: 'drone', name: '드론', r: guard ? 1 : 1.35, h: guard ? 1.1 : 1.5, hp }, hp, alive: true, team: owner.team, pos, vel: o.vel || V(), yaw: owner.yaw, dir: V(), bot: true, kills: 0, spot: guard ? 0 : 99, safe: 0, hurt: 0, mark: 0, dealt: 0, t: rand(.6, 2), n: 0, a: rand(0, 6), side: o.side || 1, life: o.life || 1e9 };
}
function shape(body, trim, ring, eye) {
  const q = new Builder(.3), GU = col('#4b5055', 1.2), DA = col('#25282c', 1.2), ST = col('#a0a6aa', 1.3); q.hull = true;
  q.box(1.1, .5, 1.5, body, { c: .14, tx: .8 }).box(.6, .3, .7, trim, { y: .34, c: .1 }).box(.5, .14, .12, eye, { y: .06, z: -.78, c: .02 }).both(s => q.cyl(.07, .09, .9, ST, { x: s * .26, y: -.3, z: -.7, n: 7 }).box(.2, .22, .6, GU, { x: s * .26, y: -.3, z: -.2, c: .04 }));
  for (const x of [1, -1]) for (const z of [1, -1]) q.box(.16, .12, 1.1, GU, { x: x * .75, z: z * .75, ry: x * z * .785, c: .03 }).cyl(.44, .5, .26, ring, { x: x * 1.15, z: z * 1.15, up: 1, n: 10, cap: DA });
  return q.geometry();
}

export class Drones {
  constructor(scene, mat, battle) {
    this.B = battle; const W = col('#d5d6cc', 1.25), G = col('#5cff9a', 4);
    this.mesh = [shape(col('#6d7274', 1.25), col('#90908a', 1.25), col('#c79a3a', 1.3), col('#ff5a2a', 6)), shape(W, col('#3fd9a4', 1.9), col('#3fd9a4', 1.9), G), shape(W, col('#d23a24', 1.9), col('#d23a24', 1.9), G)].map(g => { const m = new THREE.InstancedMesh(g, mat, CAP); m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); return m; });
  }
  clear() { this.B.drones = []; for (const m of this.mesh) m.count = 0; }
  // 정비형마다 두 대를 유지한다. 격추되면 잠시 뒤 등에서 다시 나온다
  guard(m, dt) {
    m.dn ||= [0, 0]; for (let i = 0; i < GUARD; i++) { if (m.dr?.[i]?.alive) continue; m.dr ||= []; if (m.dr[i]) { m.dr[i] = null; m.dn[i] = BACK; } if ((m.dn[i] -= dt) > 0) continue; const p = V().copy(m.pos); p.y += m.cls.h; const o = drone(m, p, { side: i ? -1 : 1, vel: V().set(0, 7, 0) }); m.dr[i] = o; this.B.drones.push(o); }
  }
  target(o) {
    const B = this.B, L = o.owner.last; let best = null, q = o.guard ? 48 : 90; const from = o.guard ? o.owner.pos : o.pos;
    for (const m of o.guard ? B.foes(o) : B.mechs) { if (!m.alive || m.team === o.team || m.safe > 0 || (m.low && m.pos.distanceTo(o.pos) > 30)) continue; const r = (m.boss ? m.dist(o.pos) + 12 : m.pos.distanceTo(from)) * (o.guard && m === L ? .5 : 1) * (m.me ? .9 : 1); if (r < q && (!o.guard || sees(o.pos, B.center(m, a)))) { q = r; best = m; } } return best;
  }
  update(dt) {
    const B = this.B, fx = B.fx, N = [0, 0, 0];
    for (const m of B.mechs) if (m.cls.id === 'otter' && m.alive && !m.ally && !B.over) this.guard(m, dt);
    for (const o of B.drones) if (o.alive && (!o.owner.alive || (o.guard && o.owner.dr?.indexOf(o) < 0)) && (o.guard || Math.random() < dt * 2)) { o.alive = false; fx.boom(o.pos.x, o.pos.y, o.pos.z, .8); S.dronePop(o.pos, .8); }
    B.drones = B.drones.filter(o => o.alive && (o.life -= dt) > 0);
    for (const o of B.drones) {
      if (o.mob) continue; if (o.big) { if (o.alive) Nest.step(B, o, dt); continue; }
      const O = o.owner; o.hurt = Math.max(0, o.hurt - dt); o.a += dt * .55; o.mark -= dt; if (o.guard) o.spot -= dt;
      if ((o.look = (o.look || 0) - dt) <= 0) { o.look = rand(.4, .8); o.tgt = this.target(o); o.see = !!o.tgt && sees(o.pos, B.center(o.tgt, a)); }
      const T = o.tgt?.alive ? o.tgt : null; let reach = 40;
      if (o.guard) { // 정비형의 양옆 앞에서 난다. 뒤에서 보는 화면을 가리지 않는다
        const s = Math.sin(O.yaw), k = Math.cos(O.yaw), x = o.side * 4.4, z = -2.6; c.set(O.pos.x + x * k + z * s, O.pos.y + 4.7 + Math.sin(o.a * 3 + o.side) * .35, O.pos.z - x * s + z * k); reach = 60;
      } else if (T) c.set(T.pos.x + Math.cos(o.a) * 15, T.pos.y + 8 + Math.sin(o.a * 2.3) * 1.6 + (o.see ? 0 : 5), T.pos.z + Math.sin(o.a) * 11); else c.set(O.pos.x + Math.cos(o.a) * 16, 14, O.pos.z + Math.sin(o.a) * 11);
      d.subVectors(c, o.pos); const l = d.length(); if (o.guard && l > 30) { o.pos.copy(c); o.vel.set(0, 0, 0); }
      if (o.guard) { d.multiplyScalar(Math.min(34, l * 5) / (l || 1)); if (l < 8) { d.x += O.vel.x * .8; d.z += O.vel.z * .8; } o.vel.lerp(d, 1 - Math.exp(-dt * 7)); } else { d.multiplyScalar(Math.min(17, l * 1.6) / (l || 1)); o.vel.lerp(d, 1 - Math.exp(-dt * 2.2)); }
      const v2 = o.vel.length(); if (v2 > .5) { d.copy(o.vel).divideScalar(v2); const gap = o.guard ? .7 : 1.5, w = ray(o.pos, d, v2 * dt + gap); if (w < v2 * dt + gap - .02) { if (o.guard) { o.vel.multiplyScalar(.1); c.set(O.pos.x, O.pos.y + O.cls.h + .6, O.pos.z); d.subVectors(c, o.pos); o.vel.addScaledVector(d, 3); o.pos.addScaledVector(d, Math.min(1, dt * 3)); o.vel.multiplyScalar(.3); } else { o.vel.multiplyScalar(-.3); o.vel.y = 9; o.a += 1; } } }
      o.pos.addScaledVector(o.vel, dt); o.pos.y = Math.max(2.5, o.pos.y);
      const ty = T ? (B.center(T, a), Math.atan2(-(a.x - o.pos.x), -(a.z - o.pos.z))) : o.guard ? O.yaw : o.yaw; o.yaw += clamp(wrap(ty - o.yaw), -5 * dt, 5 * dt);
      if (T && o.see && O.safe <= 0 && (o.t -= dt) <= 0 && o.pos.distanceTo(a) < (T.boss ? 75 : reach)) this.fire(o, a);
      const z = o.guard ? .62 : 1; for (const x of [1, -1]) for (const y of [1, -1]) { a.set(x * 1.15 * z, .55 * z, y * 1.15 * z).applyAxisAngle(UP, o.yaw).add(o.pos); fx.flame(a, DOWN, rand(.7, 1.1) * z, .3 * z, .5, .8, 1.4); }
      const i = o.guard ? 1 + o.team : 0; if (N[i] >= CAP) continue; const tl = clamp(Math.hypot(o.vel.x, o.vel.z) / 50, 0, .35); M.makeRotationFromEuler(EU.set(-tl, o.yaw, Math.sin(o.a * 3) * .1, 'YXZ')).scale(e.setScalar(z)).setPosition(o.pos.x, o.pos.y + .75 * z, o.pos.z); this.mesh[i].setMatrixAt(N[i]++, M);
    }
    this.mesh.forEach((m, i) => { m.count = N[i]; if (N[i]) m.instanceMatrix.needsUpdate = true; });
  }
  fire(o, at) {
    const B = this.B, fx = B.fx, w = o.guard ? 1.2 : 1.6; o.n = (o.n || 5) - 1; o.t = o.n > 0 ? .1 : rand(1.5, 2.3); b.set(o.n % 2 ? .26 : -.26, .3, -1.2); if (o.mob) o.dog ? b.set(o.n % 2 ? .42 : -.42, 2, -1.5) : b.set(o.n % 2 ? 1.18 : -1.18, 1.83, -1.9); b.applyAxisAngle(UP, o.yaw).add(o.pos); d.set(at.x + rand(-w, w), at.y + rand(-w, w) * .75, at.z + rand(-w, w)).sub(b); const L = d.length(); d.divideScalar(L);
    const l = ray(b, d, L + 5), h = B.hitMech(b, d, l, o.team, o.owner), t = B.hitT; if (!h && l < L + 4.9) B.dents.onWall(e.copy(b).addScaledVector(d, l), d, .5); fx.tracer(b, d, t, bulletOf(o, B), .08); fx.muzzle(b, d, o.guard ? .45 : .6); S.play('g-enemy', o.pos, o.guard ? .3 : .45, o.guard ? 1.25 : .95, .04);
    if (h) { e.copy(b).addScaledVector(d, t); fx.spark(e.x, e.y, e.z, UP, 3, 1); const was = h.alive; B.dent(h, b, d, e, .34); B.hurt(h, o.mob ? (h.bot ? .8 : 2) : 4, o, e, 'hit'); if (was && !h.alive && o.guard && !h.drone) o.owner.kills++; }
  }
}
