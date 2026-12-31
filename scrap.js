// 생존 전용 잡몹 '고철충'과, 잡으면 떨어지는 아이템 세 가지(수리 팩, 공격력 증가, 방화벽)
import * as THREE from 'three';
import { Builder, col } from './geo.js';
import { W, D, groundAt, pushOut, ray, sees, findPath, cellPos, nearCell } from './world.js';
import { drone } from './drones.js';
import * as S from './sound.js';

const V = () => new THREE.Vector3(), a = V(), c = V(), s3 = V(), M = new THREE.Matrix4(), E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);
const rand = (x, y) => x + Math.random() * (y - x), clamp = (x, l, h) => Math.max(l, Math.min(h, x)), wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
export const MAX = 4, EVERY = 14, HP = 150, KEEP = 25, BUFF = 15, ATK = 1.5, DEF = .5, HEAL = .4; // 한꺼번에 있는 수, 나오는 간격, 내구도, 아이템이 남는 시간, 효과 시간, 공격 배율, 받는 피해 배율, 수리 비율
export const ITEMS = [{ name: '수리 팩', css: '#7dffa0', hex: '#1fc45c', tip: '내구도 40% 회복' }, { name: '공격력 증가', css: '#ffb347', hex: '#f07a12', tip: `${BUFF}초 동안 공격력 1.5배` }, { name: '방화벽', css: '#e4e9ff', hex: '#b9c0dc', tip: `${BUFF}초 동안 받는 피해 절반` }];

// 등에 고철 상자를 진 여섯 다리 기계. 몸통, 다리 세 개씩 두 벌
function body() {
  const q = new Builder(.3), RU = col('#8a5a3c', 1.2), DA = col('#2b2a2c', 1.2), ST = col('#9a9c98', 1.3), RD = col('#c23a22', 1.6), GL = col('#ff6a2a', 6); q.hull = true;
  q.box(1.7, .55, 2.1, RU, { y: .95, c: .16, tx: .78, tz: .85 }).box(1.9, .16, 1.5, DA, { y: .68, c: .04 }).box(1.15, .62, 1.05, ST, { y: 1.5, z: .35, c: .1, tx: .88 }).box(1.22, .12, .3, RD, { y: 1.52, z: .35, c: .02 }).box(1, .4, .7, DA, { y: .92, z: -1.2, c: .12, tx: .7 }).box(.62, .13, .1, GL, { y: 1, z: -1.56, c: .02 });
  q.cyl(.05, .06, .8, ST, { x: .42, y: 2.1, z: .7, up: 1, n: 6 }).both(s => { q.cyl(.09, .11, .9, DA, { x: s * .72, y: 1.02, z: -1.25, n: 8 }).box(.2, .5, .24, DA, { x: s * .5, y: .72, z: -1.3, c: .04 }).box(.2, .26, .75, RD, { x: s * .46, y: .5, z: -1.62, ry: s * .3, c: .05 }).box(.34, .4, .5, RU, { x: s * .82, y: 1.3, z: .2, c: .07 }); });
  return q.geometry();
}
function legs(k) {
  const q = new Builder(.3), DA = col('#35363a', 1.2), RU = col('#a06a44', 1.2), ST = col('#a0a6aa', 1.3); q.hull = true;
  [[-.8, 1], [0, -1], [.8, 1]].forEach(([z, s]) => { s *= k; const t = -z * s * .45, x = s * Math.cos(t), w = -Math.sin(t) * s; q.box(1.1, .2, .26, DA, { x: s * .7 + x * .5, y: .98, z: z + w * .5, ry: t, c: .05 }).box(.24, 1, .3, RU, { x: s * .7 + x, y: .58, z: z + w, ry: t, c: .06, tx: 1.4 }).box(.3, .14, .4, ST, { x: s * .7 + x, y: .08, z: z + w, ry: t, c: .04 }); });
  return q.geometry();
}
function icon(i) {
  const p = new THREE.Shape(), L = [[[-.3, -.9], [.3, -.9], [.3, -.3], [.9, -.3], [.9, .3], [.3, .3], [.3, .9], [-.3, .9], [-.3, .3], [-.9, .3], [-.9, -.3], [-.3, -.3]], [[-.35, -.95], [.35, -.95], [.35, .05], [.9, .05], [0, 1], [-.9, .05], [-.35, .05]], [[0, -1], [.55, -.55], [.8, 0], [.8, .75], [0, 1], [-.8, .75], [-.8, 0], [-.55, -.55]]][i];
  L.forEach(([x, y], j) => j ? p.lineTo(x, y) : p.moveTo(x, y)); if (i === 2) { const h = new THREE.Path(); [[0, -.55], [-.36, -.2], [-.42, .45], [0, .6], [.42, .45], [.36, -.2]].forEach(([x, y], j) => j ? h.lineTo(x, y) : h.moveTo(x, y)); p.holes.push(h); }
  return new THREE.ExtrudeGeometry(p, { depth: .3, bevelSize: .07, bevelThickness: .07, bevelSegments: 1 }).translate(0, 0, -.15);
}

export class Scrap {
  constructor(B, mat) {
    this.B = B; this.t = 5; this.mobs = []; this.items = []; this.own = { alive: true, boss: true, team: 1, yaw: 0, safe: 0, name: '고철충' };
    const im = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; B.scene.add(o); return o; };
    this.mesh = [body(), legs(1), legs(-1)].map(g => { const o = im(g, mat, MAX); o.castShadow = true; return o; });
    this.icons = ITEMS.map((k, i) => im(icon(i), new THREE.MeshStandardMaterial({ color: k.hex, emissive: k.hex, emissiveIntensity: .3, roughness: .5, metalness: .1 }), 12));
  }
  clear() { for (const o of [...this.mesh, ...this.icons]) { this.B.scene.remove(o); o.geometry.dispose(); o.dispose(); } for (const o of this.icons) o.material.dispose(); for (const o of this.mobs) o.alive = false; this.mobs = []; this.items = []; }
  spawn() {
    const B = this.B, L = B.mechs.filter(m => m.alive); if (!L.length) return; const g = B.me.alive && Math.random() < .6 ? B.me : L[Math.floor(Math.random() * L.length)], X = B.boss; let best = -1e9; const p = V();
    for (let i = 0; i < 10; i++) { const t = rand(0, 6.28), r = rand(26, 44); cellPos(nearCell(clamp(g.pos.x + Math.cos(t) * r, -W + 6, W - 6), clamp(g.pos.z + Math.sin(t) * r, -D + 5, D - 5), 0), a); const v = Math.min(30, X?.alive ? X.pos.distanceTo(a) : 30) + (a.distanceTo(g.pos) < 18 ? -40 : 0) + rand(0, 8); if (v > best) { best = v; p.copy(a); } }
    const o = drone(this.own, p, { hp: HP }); Object.assign(o, { mob: true, name: '고철충', path: null, pi: 0, re: 0, up: 0, ph: rand(0, 6) }); o.cls = { ...o.cls, id: 'scrap', name: '고철충', r: 1.5, h: 2 }; this.mobs.push(o); B.drones.push(o); B.fx.dust(p.x, p.y, p.z, 2.4);
  }
  drop(o) { this.items.push({ k: this.pick(), p: o.pos.clone(), t: KEEP, up: 0 }); if (this.items.length > 10) this.items.shift(); }
  pick() { this.bag = this.bag?.length ? this.bag : [0, 1, 2].sort(() => Math.random() - .5); return this.bag.pop(); } // 순서는 섞되 한 종류만 이어 나오지는 않는다
  take(m, i) {
    const B = this.B; if (i.k === 0) { m.hp = Math.min(m.cls.hp, m.hp + m.cls.hp * HEAL); m.heal = 1; const o = m.dro; if (o?.alive) o.hp = Math.min(o.cls.hp, o.hp + o.cls.hp * HEAL); } else if (i.k === 1) m.atT = BUFF; else m.fwT = BUFF;
    const q = col(ITEMS[i.k].css, 3); for (let j = 0; j < 14; j++) B.fx.add(i.p.x + rand(-1.5, 1.5), i.p.y + rand(.3, 2.5), i.p.z + rand(-1.5, 1.5), 0, rand(2, 6), 0, rand(.4, .8), .24, .05, q.r, q.g, q.b, 1, 1, 1); S.clang(m.me ? null : i.p, .5); if (m.me) { S.podReady(); B.on.item?.(ITEMS[i.k]); }
  }
  update(dt) {
    const B = this.B; for (const m of B.mechs) { if (!m.alive) m.atT = m.fwT = 0; m.atT = Math.max(0, (m.atT || 0) - dt); m.fwT = Math.max(0, (m.fwT || 0) - dt); }
    this.mobs = this.mobs.filter(o => { if (o.alive) return true; this.drop(o); return false; });
    if (B.boss?.alive && (this.t -= dt) <= 0) { this.t = EVERY; for (let i = 0; i < 2 && this.mobs.length < MAX; i++) this.spawn(); }
    let n = 0; for (const o of this.mobs) this.walk(o, dt, n++);
    for (const m of this.mesh) { m.count = n; if (n) m.instanceMatrix.needsUpdate = true; }
    const N = [0, 0, 0]; this.items = this.items.filter(i => {
      i.t -= dt; i.up += dt; if (i.t <= 0) return false;
      for (const m of B.mechs) { if (!m.alive || (i.k === 0 && m.hp >= m.cls.hp && !(m.dro?.alive && m.dro.hp < m.dro.cls.hp))) continue; const R = m.bot ? 8 : 4, near = p => Math.hypot(p.x - i.p.x, p.z - i.p.z) < R && Math.abs(p.y - i.p.y) < 6; if (near(m.pos) || (m.dro?.alive && near(m.dro.pos))) { this.take(m, i); return false; } }
      const q = col(ITEMS[i.k].css, 2.2); if (Math.random() < dt * 9) { const g = rand(0, 6.28); B.fx.add(i.p.x + Math.cos(g) * 1.5, i.p.y + .2, i.p.z + Math.sin(g) * 1.5, 0, rand(2, 4), 0, rand(.6, 1.1), .16, .04, q.r, q.g, q.b, .9, 1, 1); }
      if (i.t < 5 && Math.sin(i.t * 14) < -.3) return true; const z = Math.min(1, i.up * 4) * 1.5; M.makeRotationFromEuler(E.set(0, B.me.yaw + Math.sin(i.up * 1.8) * .7, 0)).scale(s3.setScalar(z)).setPosition(i.p.x, i.p.y + 2.3 + Math.sin(i.up * 2.6) * .22, i.p.z); this.icons[i.k].setMatrixAt(N[i.k]++, M); return true;
    });
    this.icons.forEach((m, k) => { m.count = N[k]; if (N[k]) m.instanceMatrix.needsUpdate = true; });
  }
  // 가까운 우리 편에게 기어가 짧게 쏜다. 보이지 않으면 길을 찾아간다
  walk(o, dt, n) { // 한 발 피해는 2 (drones.js fire)
    const B = this.B, P = o.pos; o.up = Math.min(1, o.up + dt * 1.6); o.hurt = Math.max(0, o.hurt - dt); o.mark -= dt; o.spot -= dt;
    if ((o.look = (o.look || 0) - dt) <= 0) { o.look = rand(.4, .7); let q = 1e9; o.tgt = null; for (const m of B.mechs) if (m.alive && m.safe <= 0) { const r = m.pos.distanceTo(P); if (r < q) { q = r; o.tgt = m; } } o.see = !!o.tgt && (c.copy(P).setY(P.y + 1.4), sees(c, B.center(o.tgt, a))); }
    const T = o.tgt?.alive ? o.tgt : null; let gx = 0, gz = 0;
    if (T) {
      const x = T.pos.x - P.x, z = T.pos.z - P.z, l = Math.hypot(x, z) || 1;
      if (o.see && l < 34) { o.path = null; const k = l > 17 ? 1 : l < 10 ? -.8 : 0, sd = Math.sin(o.ph * .23) > 0 ? 1 : -1; gx = x / l * k - z / l * sd * .6; gz = z / l * k + x / l * sd * .6; }
      else { if ((o.re -= dt) <= 0 || !o.path) { o.re = rand(2.5, 3.5); o.path = findPath(P.x, P.z, T.pos.x, T.pos.z, P.y, T.pos.y); o.pi = 1; } if (o.path && o.pi < o.path.length) { cellPos(o.path[o.pi], a); const u = a.x - P.x, w = a.z - P.z, r = Math.hypot(u, w); if (r < 1.8) o.pi++; gx = u / (r || 1); gz = w / (r || 1); } }
    }
    const sp = 9.5 * o.up, f = 1 - Math.exp(-dt * 6); o.vel.x += (gx * sp - o.vel.x) * f; o.vel.z += (gz * sp - o.vel.z) * f; P.x = clamp(P.x + o.vel.x * dt, -W + 2, W - 2); P.z = clamp(P.z + o.vel.z * dt, -D + 2, D - 2); pushOut(P, 1.4, 2);
    for (const m of [...B.mechs, ...this.mobs]) { if (m === o || !m.alive || Math.abs(m.pos.y - P.y) > 3) continue; const x = P.x - m.pos.x, z = P.z - m.pos.z, l = Math.hypot(x, z) || 1, r = m.cls.r + 1.4; if (l < r) { P.x += x / l * (r - l); P.z += z / l * (r - l); } }
    P.y += (groundAt(P.x, P.z, P.y) - P.y) * Math.min(1, dt * 14); const v = Math.hypot(o.vel.x, o.vel.z); o.ph += dt * (1 + v * 1.3);
    const ty = T && o.see ? Math.atan2(P.x - T.pos.x, P.z - T.pos.z) : v > 1 ? Math.atan2(-o.vel.x, -o.vel.z) : o.yaw; o.yaw += clamp(wrap(ty - o.yaw), -4 * dt, 4 * dt);
    if (T && o.see && o.up >= 1 && !B.over && P.distanceTo(T.pos) < 38 && (o.t -= dt) <= 0) { P.y += .75; B.air.fire(o, B.center(T, a)); P.y -= .75; }
    const w = Math.sin(o.ph) * Math.min(1, v / 4), y = P.y - (1 - o.up) * 2.2; for (let i = 0; i < 3; i++) { M.makeRotationFromEuler(E.set(i ? 0 : -clamp(v, 0, 9) * .006, o.yaw + (i ? (i === 1 ? w : -w) * .2 : 0), i ? 0 : w * .03)).setPosition(P.x, y + (i ? Math.max(0, i === 1 ? Math.cos(o.ph) : -Math.cos(o.ph)) * .16 * Math.min(1, v / 4) : Math.abs(w) * .07), P.z); this.mesh[i].setMatrixAt(n, M); }
  }
}
