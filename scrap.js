// 생존 전용 잡몹 '톱바퀴'와 '사냥개', 잡으면 떨어지는 아이템 세 가지(수리 팩, 공격력 증가, 방화벽)
import * as THREE from 'three';
import { Builder, col } from './geo.js';
import { W, D, groundAt, pushOut, ray, sees, findPath, cellPos, nearCell } from './world.js';
import { drone } from './drones.js';
import * as S from './sound.js';

const V = () => new THREE.Vector3(), a = V(), c = V(), s3 = V(), M = new THREE.Matrix4(), Q = new THREE.Matrix4(), E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);
const rand = (x, y) => x + Math.random() * (y - x), clamp = (x, l, h) => Math.max(l, Math.min(h, x)), wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
export const MAX = 12, PACK = 6, DROP = 3, KEEP = 25, BUFF = 15, ATK = 1.5, DEF = .5, HEAL = .4; // 한꺼번에 있는 수, 한 번에 나오는 수, 몇 마리마다 아이템 하나, 아이템이 남는 시간, 효과 시간, 공격 배율, 받는 피해 배율, 수리 비율
export const ITEMS = [{ name: '수리 팩', css: '#7dffa0', hex: '#1fc45c', tip: '내구도 40% 회복' }, { name: '공격력 증가', css: '#ffb347', hex: '#f07a12', tip: `${BUFF}초 동안 공격력 1.5배` }, { name: '방화벽', css: '#e4e9ff', hex: '#b9c0dc', tip: `${BUFF}초 동안 받는 피해 절반` }];

// 톱날을 두른 외바퀴. 바퀴만 구르고 가운데 몸통은 수평을 지킨다
const R0 = 1.87, TAU = Math.PI * 2, GM = col('#596065', 1.35), LG = col('#7b8488', 1.3), DA = col('#2c3034', 1.25), ST = col('#a8aeb2', 1.35), RD = col('#c42a1c', 1.7), GL = col('#ff4a24', 7);
function wheel() {
  const w = new Builder(.3), N = 14, R = 1.45; w.hull = true;
  for (let i = 0; i < N; i++) {
    const t = i / N * TAU, c = Math.cos(t), s = Math.sin(t), u = t + .1; w.box(.78, .34, .6, i % 2 ? GM : DA, { y: R * c, z: R * s, rx: t, c: .07, tx: .8 }).box(.98, .14, .5, LG, { y: (R - .2) * c, z: (R - .2) * s, rx: t, c: .03 }).box(.2, .42, .34, ST, { y: (R + .28) * Math.cos(u), z: (R + .28) * Math.sin(u), rx: u - .5, c: .02, tz: .15, tx: .5 });
    if (i % 2) w.both(k => w.box(.05, .1, .34, RD, { x: k * .5, y: (R - .2) * c, z: (R - .2) * s, rx: t, c: .01 }));
  } return w.geometry();
}
function hub() {
  const q = new Builder(.3), P = Math.PI / 2; q.hull = true; q.cyl(.62, .62, 1.2, GM, { ry: P, n: 14 }).cyl(.36, .36, 1.75, DA, { ry: P, n: 12 });
  q.both(k => q.cyl(.5, .74, .3, LG, { x: k * .82, ry: -k * P, n: 12 }).cyl(.2, .2, .16, GL, { x: k * 1.02, ry: P, n: 10 }).box(.34, .5, 1.5, GM, { x: k * 1.18, y: .02, z: -.15, c: .1, tx: .7, tz: .8 }).box(.1, .34, .9, RD, { x: k * 1.38, y: .04, c: .03, tz: .7 }).cyl(.1, .12, 1.1, DA, { x: k * 1.18, y: -.04, z: -1.3, n: 8 }).cyl(.14, .14, .24, ST, { x: k * 1.18, y: -.04, z: -1.8, n: 8 }).box(.08, .16, .5, GL, { x: k * 1.18, y: .27, z: -.62, rx: .3, c: .02 }).box(.12, 1.13, .3, LG, { x: k * 1.24, y: .52, z: .87, rx: .72, c: .03, tz: .3 }));
  return q.geometry();
}
// 두 점을 잇는 상자
function seg(q, a, b, w, d, c, o = {}) { const p = new THREE.Vector3(...a), e = new THREE.Vector3(...b), n = e.clone().sub(p), l = n.length(); n.normalize(); const x = new THREE.Vector3(1, 0, 0).addScaledVector(n, -n.x).normalize(), z = new THREE.Vector3().crossVectors(x, n), u = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, n, z)); p.add(e).multiplyScalar(.5); return q.box(w, l, d, c, { x: p.x, y: p.y, z: p.z, rx: u.x, ry: u.y, rz: u.z, c: Math.min(w, d) * .22, ...o }); }
// 네 다리 기계. 다리는 어깨와 엉덩이를 축으로 흔들리게 따로 만든다
const LEG = [[.53, 1.75, -.8], [.5, 1.8, 1.1]];
function hound() {
  const q = new Builder(.3); q.hull = true;
  q.box(.78, .72, 1.25, GM, { y: 1.72, z: -.55, c: .16, tx: .7, tz: .85 }).box(.5, .46, 1.1, DA, { y: 1.68, z: .42, c: .1 }).box(.72, .62, .85, GM, { y: 1.72, z: 1.05, c: .14, tx: .65 }).box(.3, .2, 2.3, LG, { y: 2.1, z: .15, c: .05 }); seg(q, [0, 1.9, -1], [0, 2.25, -1.55], .4, .42, DA);
  q.box(.52, .36, .7, GM, { y: 2.36, z: -1.72, rx: -.12, c: .1, tx: .75 }).box(.36, .2, .95, LG, { y: 2.26, z: -2.3, rx: -.16, c: .06, tx: .6 }).box(.3, .1, .8, DA, { y: 2.02, z: -2.1, rx: -.36, c: .03 }).box(.5, .09, .1, GL, { y: 2.42, z: -2.08, c: .02 });
  q.both(k => {
    q.box(.06, .1, .42, GL, { x: k * .25, y: 2.38, z: -1.88, rx: -.12, c: .01 }).box(.2, .24, .8, DA, { x: k * .42, y: 2.24, z: -.45, c: .05 }).cyl(.06, .07, .7, ST, { x: k * .42, y: 2.26, z: -1.1, n: 8 }); seg(q, [k * .2, 2.5, -1.5], [k * .34, 2.98, -1], .07, .24, RD, { tz: .2 });
    for (let i = 0; i < 4; i++) q.box(.06, .16, .1, ST, { x: k * .12, y: 2.1 - i * .015, z: -2.1 - i * .15, c: .01, tx: .3, tz: .3 });
  });
  for (let i = 0; i < 6; i++) seg(q, [0, 2.12, -.75 + i * .4], [0, 2.72 - Math.abs(i - 1.5) * .09, -.4 + i * .42], .08, .3, i % 2 ? GM : RD, { tz: .12 });
  let p = [0, 1.95, 1.45]; for (let i = 0; i < 6; i++) { const n = [p[0] + Math.sin(i * .9) * .08, p[1] + .2 - i * .055 + (i > 3 ? .16 : 0), p[2] + .34]; seg(q, p, n, .17 - i * .018, .17 - i * .018, i % 2 ? DA : LG); p = n; } seg(q, p, [p[0], p[1] + .3, p[2] + .5], .05, .24, GL, { tz: .1 });
  return q.geometry();
}
function leg(i) {
  const q = new Builder(.3), L = i ? [[0, 0, 0], [0, -.6, -.35], [0, -1.08, .45], [0, -1.7, .15]] : [[0, 0, 0], [0, -.63, .35], [0, -1.25, -.12], [0, -1.65, -.22]], w = i ? .6 : .48; q.hull = true;
  seg(q, L[0], L[1], .3, w, GM, { tz: 1.25 }); seg(q, L[1], L[2], .2, .29, LG, { tz: 1.3 }); seg(q, L[2], L[3], .16, .2, DA); q.box(.3, .14, .55, ST, { y: L[3][1], z: L[3][2] - .12, c: .04, tz: .7 }).cyl(.17, .17, .36, DA, { y: L[1][1], z: L[1][2], ry: Math.PI / 2, n: 10 }).cyl(.25, .25, .34, RD, { ry: Math.PI / 2, n: 10 });
  return q.geometry();
}
// 종류별 이름, 내구도, 달리는 속도, 맴도는 거리, 덤비는 거리, 겨누는 시간, 덤비는 시간과 속도, 피해, 밀림
const KIND = [{ name: '톱바퀴', hp: 270, h: 3.7, sp: 14, far: 20, near: 12, at: 26, aim: .7, dash: 1.15, v: 32, dmg: 45, kick: 13 }, { name: '사냥개', hp: 200, h: 2.7, sp: 19, far: 16, near: 9, at: 18, aim: .42, dash: .75, v: 31, dmg: 34, kick: 7 }];
function icon(i) {
  const p = new THREE.Shape(), L = [[[-.3, -.9], [.3, -.9], [.3, -.3], [.9, -.3], [.9, .3], [.3, .3], [.3, .9], [-.3, .9], [-.3, .3], [-.9, .3], [-.9, -.3], [-.3, -.3]], [[-.35, -.95], [.35, -.95], [.35, .05], [.9, .05], [0, 1], [-.9, .05], [-.35, .05]], [[0, -1], [.55, -.55], [.8, 0], [.8, .75], [0, 1], [-.8, .75], [-.8, 0], [-.55, -.55]]][i];
  L.forEach(([x, y], j) => j ? p.lineTo(x, y) : p.moveTo(x, y)); if (i === 2) { const h = new THREE.Path(); [[0, -.55], [-.36, -.2], [-.42, .45], [0, .6], [.42, .45], [.36, -.2]].forEach(([x, y], j) => j ? h.lineTo(x, y) : h.moveTo(x, y)); p.holes.push(h); }
  return new THREE.ExtrudeGeometry(p, { depth: .3, bevelSize: .07, bevelThickness: .07, bevelSegments: 1 }).translate(0, 0, -.15);
}

// 떨어진 보급품: 생존의 잡몹과 무너진 건물에서 나온다
export class Loot {
  constructor(B) {
    this.B = B; this.items = []; this.icons = ITEMS.map((k, i) => { const o = new THREE.InstancedMesh(icon(i), new THREE.MeshStandardMaterial({ color: k.hex, emissive: k.hex, emissiveIntensity: .3, roughness: .5, metalness: .1 }), 12); o.count = 0; o.frustumCulled = false; B.scene.add(o); return o; });
  }
  clear() { for (const o of this.icons) { this.B.scene.remove(o); o.geometry.dispose(); o.material.dispose(); o.dispose(); } this.items = []; }
  put(p) { this.items.push({ k: this.pick(), p: p.clone(), t: KEEP, up: 0 }); if (this.items.length > 10) this.items.shift(); }
  pick() { this.bag = this.bag?.length ? this.bag : [0, 1, 2].sort(() => Math.random() - .5); return this.bag.pop(); } // 순서는 섞되 한 종류만 이어 나오지는 않는다
  take(m, i) {
    const B = this.B; if (i.k === 0) { m.hp = Math.min(m.cls.hp, m.hp + m.cls.hp * HEAL); m.heal = 1; const o = m.dro; if (o?.alive) o.hp = Math.min(o.cls.hp, o.hp + o.cls.hp * HEAL); } else if (i.k === 1) m.atT = BUFF; else m.fwT = BUFF;
    const q = col(ITEMS[i.k].css, 3); for (let j = 0; j < 14; j++) B.fx.add(i.p.x + rand(-1.5, 1.5), i.p.y + rand(.3, 2.5), i.p.z + rand(-1.5, 1.5), 0, rand(2, 6), 0, rand(.4, .8), .24, .05, q.r, q.g, q.b, 1, 1, 1); S.clang(m.me ? null : i.p, .5); if (m.me) { S.podReady(); B.on.item?.(ITEMS[i.k]); }
  }
  update(dt) {
    const B = this.B; for (const m of B.mechs) { if (!m.alive) m.atT = m.fwT = 0; m.atT = Math.max(0, (m.atT || 0) - dt); m.fwT = Math.max(0, (m.fwT || 0) - dt); }
    const N = [0, 0, 0]; this.items = this.items.filter(i => {
      i.t -= dt; i.up += dt; if (i.t <= 0) return false;
      for (const m of B.mechs) { if (!m.alive || (i.k === 0 && m.hp >= m.cls.hp && !(m.dro?.alive && m.dro.hp < m.dro.cls.hp))) continue; const R = m.bot ? 8 : 4, near = p => Math.hypot(p.x - i.p.x, p.z - i.p.z) < R && Math.abs(p.y - i.p.y) < 6; if (near(m.pos) || (m.dro?.alive && near(m.dro.pos))) { this.take(m, i); return false; } }
      const q = col(ITEMS[i.k].css, 2.2); if (Math.random() < dt * 9) { const g = rand(0, 6.28); B.fx.add(i.p.x + Math.cos(g) * 1.5, i.p.y + .2, i.p.z + Math.sin(g) * 1.5, 0, rand(2, 4), 0, rand(.6, 1.1), .16, .04, q.r, q.g, q.b, .9, 1, 1); }
      if (i.t < 5 && Math.sin(i.t * 14) < -.3) return true; const z = Math.min(1, i.up * 4) * 1.5; M.makeRotationFromEuler(E.set(0, B.me.yaw + Math.sin(i.up * 1.8) * .7, 0)).scale(s3.setScalar(z)).setPosition(i.p.x, i.p.y + 2.3 + Math.sin(i.up * 2.6) * .22, i.p.z); this.icons[i.k].setMatrixAt(N[i.k]++, M); return true;
    });
    this.icons.forEach((m, k) => { m.count = N[k]; if (N[k]) m.instanceMatrix.needsUpdate = true; });
  }
}
export class Scrap {
  constructor(B, mat) {
    this.B = B; this.mobs = []; this.own = { alive: true, boss: true, team: 1, yaw: 0, safe: 0, name: '잡몹' };
    const im = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; B.scene.add(o); return o; };
    this.mesh = [wheel(), hub(), hound(), leg(0), leg(1)].map(g => { const o = im(g, mat, MAX * 2); o.castShadow = true; return o; });
  }
  clear() { for (const o of this.mesh) { this.B.scene.remove(o); o.geometry.dispose(); o.dispose(); } for (const o of this.mobs) o.alive = false; this.mobs = []; }
  pack() { for (let i = 0; i < PACK && this.mobs.length < MAX; i++) this.spawn(); }
  spawn(again = 0) {
    const B = this.B, L = B.mechs.filter(m => m.alive); if (!L.length) return; const g = B.me.alive && Math.random() < .6 ? B.me : L[Math.floor(Math.random() * L.length)], X = B.boss; let best = -1e9; const p = V();
    for (let i = 0; i < 10; i++) { const t = rand(0, 6.28), r = rand(26, 44); cellPos(nearCell(clamp(g.pos.x + Math.cos(t) * r, -W + 6, W - 6), clamp(g.pos.z + Math.sin(t) * r, -D + 5, D - 5), 0), a); const v = Math.min(30, X?.alive ? X.pos.distanceTo(a) : 30) + (a.distanceTo(g.pos) < 18 ? -40 : 0) + rand(0, 8); if (v > best) { best = v; p.copy(a); } }
    if (again < 3 && !findPath(p.x, p.z, g.pos.x, g.pos.z, p.y, g.pos.y)) return this.spawn(again + 1); // 둘러싸여 못 나오는 자리는 거른다
    const K = KIND[this.nk = this.nk ? 0 : 1], o = drone(this.own, p, { hp: K.hp }); Object.assign(o, { mob: true, K, dog: K === KIND[1], name: K.name, path: null, pi: 0, re: 0, up: 0, ph: rand(0, 6), m: 0, st: rand(1.5, 3), side: Math.random() < .5 ? 1 : -1 }); o.cls = { ...o.cls, id: 'scrap', name: K.name, r: 1.5, h: K.h }; this.mobs.push(o); B.drones.push(o); B.fx.dust(p.x, p.y, p.z, 2.4);
  }
  drop(o) { this.dn = this.dn || Math.floor(Math.random() * DROP); if (this.dn++ % DROP) return; this.B.loot.put(o.pos); }
  update(dt) {
    const B = this.B; 
    this.mobs = this.mobs.filter(o => { if (o.alive) return true; this.drop(o); return false; });
    const C = [0, 0]; for (const o of this.mobs) this.walk(o, dt, C[+o.dog]++);
    this.mesh.forEach((m, i) => { m.count = i < 2 ? C[0] : i < 3 ? C[1] : C[1] * 2; if (m.count) m.instanceMatrix.needsUpdate = true; });
  }
  // 맴돌다가(0) 멈춰 겨누고(1) 곧게 덤빈다(2). 톱바퀴는 굴러서 들이받고 사냥개는 뛰어올라 문다. 부딪히면 잠깐 비틀거린다(3)
  walk(o, dt, n) { // 한 발 피해는 5 (drones.js fire)
    const B = this.B, P = o.pos, K = o.K, dog = o.dog; o.up = Math.min(1, o.up + dt * 1.6); o.hurt = Math.max(0, o.hurt - dt); o.mark -= dt; o.spot -= dt; o.st -= dt;
    if ((o.look = (o.look || 0) - dt) <= 0) { o.look = rand(.4, .7); let q = 1e9; if (o.m !== 1 && o.m !== 2) o.tgt = null; for (const m of o.tgt ? [] : B.mechs) if (m.alive && m.safe <= 0) { const r = m.pos.distanceTo(P); if (r < q) { q = r; o.tgt = m; } } o.see = !!o.tgt && (c.copy(P).setY(P.y + 1.9), sees(c, B.center(o.tgt, a))); }
    const T = o.tgt?.alive ? o.tgt : null, x = T ? T.pos.x - P.x : 0, z = T ? T.pos.z - P.z : 0, l = Math.hypot(x, z) || 1, go = m => { o.m = m; o.st = [rand(1, 1.9), K.aim, K.dash, dog ? .45 : .9][m]; }; let gx = 0, gz = 0, sp = K.sp * o.up, turn = 4;
    if (o.m === 0) {
      if (T && o.see && l < 34) { o.path = null; const k = l > K.far ? 1 : l < K.near ? -.8 : 0; gx = x / l * k - z / l * o.side * .9; gz = z / l * k + x / l * o.side * .9; if (o.st <= 0 && o.up >= 1 && l < K.at && Math.abs(T.pos.y - P.y) < 4) { go(1); o.t = 0; o.n = 5; } }
      else if (T) { if ((o.re -= dt) <= 0 || !o.path) { o.re = rand(2.5, 3.5); o.path = findPath(P.x, P.z, T.pos.x, T.pos.z, P.y, T.pos.y); o.pi = 1; if (o.path) o.lost = 0; else if ((o.lost = (o.lost || 0) + 1) > 240) { o.alive = false; return; } } // 갈 길이 없는 채로 오래 갇히면 사라져 다음 떼를 막지 않는다
      if (o.path && o.pi < o.path.length) { cellPos(o.path[o.pi], a); const u = a.x - P.x, w = a.z - P.z, r = Math.hypot(u, w); if (r < 1.8) o.pi++; gx = u / (r || 1); gz = w / (r || 1); } }
    } else if (o.m === 1) { turn = 7; if (!dog) o.ph -= dt * 24 * (1 - o.st / K.aim); if (!dog && Math.random() < dt * 30) B.fx.spark(P.x + Math.sin(o.yaw) * .5, P.y + .1, P.z + Math.cos(o.yaw) * .5, UP, 2, 1); if (!T) go(0); else if (o.st <= 0) { go(2); o.dx = x / l; o.dz = z / l; o.vel.x = o.dx * K.v * .86; o.vel.z = o.dz * K.v * .86; S.whoosh(P); B.fx.dust(P.x, P.y, P.z, 1.6); } }
    else if (o.m === 2) { gx = o.dx; gz = o.dz; sp = K.v; if (!dog && Math.random() < dt * 22) B.fx.spark(P.x, P.y + .1, P.z, UP, 1, 1); if (o.st <= 0) { go(0); o.side *= -1; } }
    else if (o.st <= 0) { go(0); o.side *= -1; }
    const f = 1 - Math.exp(-dt * (o.m === 3 ? 3 : 6)); o.vel.x += (gx * sp - o.vel.x) * f; o.vel.z += (gz * sp - o.vel.z) * f; P.x = clamp(P.x + o.vel.x * dt, -W + 2, W - 2); P.z = clamp(P.z + o.vel.z * dt, -D + 2, D - 2); const qx = P.x, qz = P.z; pushOut(P, 1.4, 3.6); const push = Math.hypot(P.x - qx, P.z - qz);
    if (push > .02 && o.m === 0) { if ((o.wall = (o.wall || 0) + dt) > .5) { o.side *= -1; o.wall = 0; } } else if (o.m === 2 && push > .25) { go(3); o.vel.multiplyScalar(-.3); S.crash(P, .4); B.fx.spark(P.x, P.y + 1.8, P.z, UP, 10, 1); }
    for (const m of [...B.mechs, ...this.mobs]) {
      if (m === o || !m.alive || Math.abs(m.pos.y - P.y) > 3) continue; const u = P.x - m.pos.x, w = P.z - m.pos.z, r = Math.hypot(u, w) || 1, R = m.cls.r + 1.5; if (r >= R) continue; P.x += u / r * (R - r); P.z += w / r * (R - r); if (o.m !== 2 || m.mob) continue;
      a.set(P.x - u / r, P.y + 1.9, P.z - w / r); B.hurt(m, m.bot ? K.dmg * .24 : K.dmg, o, a, 'splash'); B.fx.spark(a.x, a.y, a.z, UP, 14, 1); S.crash(m.me ? null : P, .7); if (!m.bot) m.kD = m.kT = .2; m.kx = -u / r * K.kick; m.kz = -w / r * K.kick; if (m.me) m.shake = Math.max(m.shake, .6); go(3); o.vel.set(u / r * 11, 0, w / r * 11);
    }
    P.y += (groundAt(P.x, P.z, P.y) - P.y) * Math.min(1, dt * 14); const v = Math.hypot(o.vel.x, o.vel.z), y0 = o.yaw, face = o.m === 1 && T;
    if (o.m !== 3) { const ty = face ? Math.atan2(-x, -z) : v > 1 ? Math.atan2(-o.vel.x, -o.vel.z) : o.yaw; o.yaw += clamp(wrap(ty - o.yaw), -turn * dt, turn * dt); }
    if (face && o.see && !B.over && Math.abs(wrap(Math.atan2(-x, -z) - o.yaw)) < .3 && (o.t -= dt) <= 0) B.air.fire(o, B.center(T, a));
    if (dog) return this.dog(o, dt, n, v);
    o.ph -= (-Math.sin(o.yaw) * o.vel.x - Math.cos(o.yaw) * o.vel.z) / R0 * dt; o.lean = (o.lean || 0) + ((o.m === 3 ? Math.sin(o.st * 17) * .3 : clamp((o.yaw - y0) / dt * v * .02, -.45, .45)) - (o.lean || 0)) * Math.min(1, dt * 7);
    const y = P.y + R0 - (1 - o.up) * 3.8; M.makeRotationFromEuler(E.set(o.ph, o.yaw, o.lean, 'YZX')).setPosition(P.x, y, P.z); this.mesh[0].setMatrixAt(n, M); M.makeRotationFromEuler(E.set(o.m === 2 ? -.12 : 0, o.yaw, o.lean, 'YZX')).setPosition(P.x, y, P.z); this.mesh[1].setMatrixAt(n, M); E.order = 'XYZ';
  }
  // 사냥개의 자세: 빠를수록 크게 뛰고, 겨눌 때 웅크리고, 덤빌 때 떠오른다
  dog(o, dt, n, v) {
    const P = o.pos, k = Math.min(1, v / 9), j = o.m === 2 ? 1 - o.st / o.K.dash : 0, air = o.m === 2 ? Math.sin(Math.min(1, j) * Math.PI) : 0; o.ph += dt * (2 + v * .85); o.cr = (o.cr || 0) + ((o.m === 1 ? 1 : 0) - (o.cr || 0)) * Math.min(1, dt * 12);
    const s = Math.sin(o.ph), y = P.y - (1 - o.up) * 3 + air * 1.5 + Math.abs(s) * .16 * k * (1 - air) - o.cr * .28, pt = o.m === 2 ? .3 - j * .6 : s * .07 * k - o.cr * .08;
    Q.makeRotationFromEuler(E.set(pt, o.yaw, 0, 'YXZ')).setPosition(P.x, y, P.z); E.order = 'XYZ'; this.mesh[2].setMatrixAt(n, Q);
    for (let i = 0; i < 2; i++) for (const e of [0, 1]) { const g = o.ph + i * 2.5 + e * .7, w = o.m === 2 ? (i ? -.75 : .75) * Math.cos(j * 2.6) : Math.sin(g) * .62 * k + (i ? .1 : -.1) * o.cr, L = LEG[i]; M.makeRotationX(w).setPosition(e ? -L[0] : L[0], L[1], L[2]).premultiply(Q); this.mesh[3 + i].setMatrixAt(n * 2 + e, M); }
  }
}
