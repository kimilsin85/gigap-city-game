// 생존 전용 괴물 '바이퍼': 뱀처럼 기어 오는 기계 괴물 떼. 몸을 세우고 낫 팔로 내리찍는다
import * as THREE from 'three';
import { Builder, col } from './geo.js';
import { W, D, groundAt, pushOut, ray, sees, findPath, cellPos, nearCell } from './world.js';
import { drone } from './drones.js';
import * as S from './sound.js';

const V = () => new THREE.Vector3(), a = V(), c = V(), s3 = V(), M = new THREE.Matrix4(), Q = new THREE.Matrix4(), T4 = new THREE.Matrix4(), E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0), ZERO = V();
const rand = (x, y) => x + Math.random() * (y - x), clamp = (x, l, h) => Math.max(l, Math.min(h, x)), wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
export const ZMAX = 40, ZEVERY = 9, ZPACK = 14, ZDROP = 10; // 한꺼번에 있는 수, 나오는 간격(초), 한 번에 나오는 수, 몇 마리마다 아이템 하나
const KIND = [{ hp: 60, z: 1, sp: 10, dmg: 11, bot: 2.5, spit: 9 }, { hp: 42, z: .9, sp: 16, dmg: 8, bot: 2, spit: 7 }, { hp: 260, z: 1.65, sp: 7.5, dmg: 28, bot: 6, spit: 20 }]; // 보통, 달리는 놈, 덩치
const SPIT = { near: 11, far: 38, v: 30, g: 16, r: 2.6, max: 14, gap: .25 }; // 독 액체: 쏘는 거리(m), 나는 속도, 처지는 정도, 튀는 반경, 한꺼번에 나는 수, 떼 전체의 발사 간격(초)
const DEAD = 1.5, POOL = ZMAX + 24;

const VI = col('#4a3a78', 1.75), BK = col('#1c1a26', 1.4), CH = col('#b9bec8', 1.45), CD = col('#646872', 1.35), RE = col('#ff1408', 3.6), AC = col('#9cf000', 2.1), MG = col('#ff0870', 2.8);
function seg(q, a, b, w, d, c, o = {}) { const p = new THREE.Vector3(...a), e = new THREE.Vector3(...b), n = e.clone().sub(p), l = n.length(); n.normalize(); const x = new THREE.Vector3(1, 0, 0).addScaledVector(n, -n.x).normalize(), z = new THREE.Vector3().crossVectors(x, n), u = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, n, z)); p.add(e).multiplyScalar(.5); q.box(w, l, d, c, { x: p.x, y: p.y, z: p.z, rx: u.x, ry: u.y, rz: u.z, c: Math.min(w, d) * .2, ...o }); }
const mk = () => { const q = new Builder(.3); q.hull = true; q.tile = 2; return q; };
const line = (q, L, w, c) => { for (let i = 1; i < L.length; i++) seg(q, L[i - 1], L[i], w, w, c, { c: 0 }); };
// 곧추세운 몸통과 머리. 원점은 몸이 땅에서 일어서는 자리
function torso() {
  const q = mk(), B = [[0, -.12, .3], [0, .34, .4], [0, .78, .3], [0, 1.16, .1], [0, 1.5, -.06]];
  for (let i = 1; i < 5; i++) { const w = .5 + i * .07, a0 = B[i - 1], b0 = B[i]; seg(q, a0, b0, w, .5, VI, { c: .1, tx: 1.14, tz: 1.12 }); seg(q, [0, a0[1] + .04, a0[2] - .27], [0, b0[1] - .03, b0[2] - .3], w * .62, .09, i % 2 ? CH : CD, { tx: 1.15, c: 0 }); q.both(s => line(q, [[s * (w / 2 + .02), a0[1] + .06, a0[2] - .1], [s * (w / 2 + .07), b0[1], b0[2] - .12]], .05, i % 2 ? AC : BK)); }
  for (let i = 0; i < 4; i++) seg(q, [0, .3 + i * .36, .6 - i * .1], [0, .52 + i * .38, .94 - i * .07], .07, .24, i % 2 ? BK : CD, { tz: .12, c: 0 }); // 등뼈 가시
  q.box(1.02, .46, .62, VI, { y: 1.6, z: -.06, rx: -.18, c: .15, tx: .8, tz: .8 }).box(.5, .34, .1, BK, { y: 1.52, z: -.38, rx: .1, c: .04 }).cyl(.11, .11, .1, MG, { y: 1.53, z: -.43, n: 2 }); q.both(s => q.box(.36, .34, .46, BK, { x: s * .6, y: 1.62, z: -.06, rz: s * -.3, c: .09, tx: .75 }).box(.28, .05, .05, MG, { x: s * .62, y: 1.7, z: -.3, rz: s * -.3, c: 0 }));
  seg(q, [0, 1.7, .02], [0, 2.06, -.3], .3, .32, BK, { c: .06 }); q.both(s => line(q, [[s * .17, 1.66, -.12], [s * .2, 1.94, -.36], [s * .13, 2.06, -.6]], .05, AC));
  for (let i = 0; i < 7; i++) { const t = (i - 3) * .47, x = Math.sin(t), y = Math.cos(t), r = i % 2 ? .82 : .98; seg(q, [x * .2, 2.02 + y * .14, -.24], [x * r, 2.06 + y * r * .8, .12], .2, .06, i % 2 ? BK : VI, { tx: .25, c: 0 }); line(q, [[x * .26, 2.06 + y * .2, -.29], [x * r * .86, 2.06 + y * r * .69, .02]], .032, i % 2 ? RE : MG); } // 목 뒤로 펼친 칼날 깃
  q.box(.5, .36, .62, VI, { y: 2.2, z: -.62, rx: -.14, c: .11, tx: .68, tz: .9 }).box(.38, .2, .5, CH, { y: 2.12, z: -1.08, rx: -.24, c: .05, tx: .6, tz: .8 }).box(.16, .07, .9, BK, { y: 2.36, z: -.74, rx: -.2, c: .02 }); // 길쭉한 머리
  q.both(s => { for (let i = 0; i < 3; i++) q.box(.05, .065, .17, RE, { x: s * (.25 - i * .035), y: 2.24 - i * .035, z: -.74 - i * .2, rx: -.3, c: 0 }); // 여섯 눈
    seg(q, [s * .2, 2.02, -.62], [s * .27, 1.86, -1.02], .1, .16, CD, { c: 0 }); seg(q, [s * .27, 1.86, -1.02], [s * .1, 1.88, -1.4], .07, .13, CH, { tz: .3, c: 0 }); for (let i = 0; i < 3; i++) seg(q, [s * (.24 - i * .04), 1.9, -1.02 - i * .12], [s * (.13 - i * .03), 1.84, -1.06 - i * .12], .035, .05, CH, { c: 0 }); });
  return q.geometry();
}
// 낫 팔. 원점은 어깨, 아래로 늘어뜨린 자세
function claw(s) {
  const q = mk(); q.cyl(.16, .16, .3, CD, { ry: Math.PI / 2, n: 4 }); seg(q, [0, 0, 0], [s * .1, -.58, .2], .2, .24, VI, { c: .05 }); q.cyl(.14, .14, .26, BK, { x: s * .1, y: -.6, z: .2, ry: Math.PI / 2, n: 4 }); seg(q, [s * .1, -.6, .2], [s * .08, -1.06, -.24], .19, .25, BK, { c: .05 }); line(q, [[s * .2, -.56, .14], [s * .19, -1.02, -.2]], .045, AC);
  const L = [[s * .08, -.86, .1], [s * .08, -1.32, -.42], [s * .08, -1.86, -.7], [s * .06, -2.42, -.72]]; for (let i = 1; i < 4; i++) { const w = [.34, .3, .2][i - 1]; seg(q, L[i - 1], L[i], .075, w, CH, { tz: i === 3 ? .06 : .9, c: 0 }); const u = L[i - 1].slice(), v = L[i].slice(); u[2] -= w * .46; v[2] -= i === 3 ? 0 : w * .42; seg(q, u, v, .035, .04, MG, { c: 0 }); } return q.geometry();
}
// 꼬리 마디와 꼬리 끝. 앞(-z)이 몸 쪽
function link() { const q = mk(); q.box(.62, .44, .46, VI, { c: .12, tx: .7, tz: .86 }).box(.46, .12, .4, CD, { y: -.2, c: 0 }); seg(q, [0, .16, -.08], [0, .42, .18], .06, .22, BK, { tz: .1, c: 0 }); q.both(s => q.box(.04, .07, .3, AC, { x: s * .3, y: .02, c: 0 })); return q.geometry(); }
function sting() { const q = mk(); seg(q, [0, 0, -.16], [0, .1, .3], .26, .24, BK, { tx: .7, tz: .7 }); seg(q, [0, .1, .28], [0, .5, .66], .1, .2, CH, { tx: .3, tz: .1, c: 0 }); line(q, [[0, .12, .2], [0, .46, .56]], .05, MG); return q.geometry(); }
const HIP = .36, SH = [.68, 1.62, -.12], TAIL = 7;

export class Horde {
  constructor(B, mat) {
    this.B = B; this.t = 9; this.L = []; this.gone = []; this.dn = 0; this.n = 0; this.turn = 0; this.own = { alive: true, boss: true, team: 1, yaw: 0, safe: 0, name: '바이퍼' };
    this.mesh = [torso(), claw(1), claw(-1), link(), sting()].map((g, i) => { const o = new THREE.InstancedMesh(g, mat, POOL * (i === 3 ? TAIL : 1)); o.count = 0; o.frustumCulled = false; o.castShadow = i !== 1 && i !== 2; B.scene.add(o); return o; });
    this.goo = new THREE.InstancedMesh(new THREE.SphereGeometry(.17, 12, 9), new THREE.MeshStandardMaterial({ color: '#6fd400', emissive: '#3f9a00', emissiveIntensity: .8, roughness: .15 }), SPIT.max); this.goo.count = 0; this.goo.frustumCulled = false; B.scene.add(this.goo); this.G = []; this.gT = 0;
  }
  clear() { this.goo.material.dispose(); this.G = []; for (const o of [...this.mesh, this.goo]) { this.B.scene.remove(o); o.geometry.dispose(); o.dispose(); } for (const o of this.L) o.alive = false; this.L = []; this.gone = []; }
  // 한 떼는 한쪽에서 함께 나온다
  pack(again = 0) {
    const B = this.B, X = B.mechs.filter(m => m.alive); if (!X.length) return; const g = B.me.alive && Math.random() < .6 ? B.me : X[Math.floor(Math.random() * X.length)], p = V(); let best = -1e9;
    for (let i = 0; i < 12; i++) { const t = rand(0, 6.28), r = rand(32, 52); cellPos(nearCell(clamp(g.pos.x + Math.cos(t) * r, -W + 8, W - 8), clamp(g.pos.z + Math.sin(t) * r, -D + 6, D - 6), 0), a); const v = Math.min(40, a.distanceTo(g.pos)) + rand(0, 6); if (v > best) { best = v; p.copy(a); } }
    if (!findPath(p.x, p.z, g.pos.x, g.pos.z, p.y, g.pos.y)) { if (again < 3) this.pack(again + 1); else this.t = 2; return; } // 건물에 둘러싸여 못 나오는 자리는 거른다
    for (let i = 0; i < ZPACK && this.L.length < ZMAX; i++) { const q = V(); cellPos(nearCell(clamp(p.x + rand(-7, 7), -W + 4, W - 4), clamp(p.z + rand(-7, 7), -D + 4, D - 4), 0), q); if (!sees(c.copy(p).setY(p.y + 1.3), a.copy(q).setY(q.y + 1.3))) q.copy(p); q.x += rand(-.9, .9); q.z += rand(-.9, .9); this.add(q, ++this.n % 20 === 0 ? 2 : this.n % 4 === 0 ? 1 : 0); }
  }
  add(p, k) {
    const K = KIND[k], o = drone(this.own, p, { hp: K.hp }), z = K.z * rand(.93, 1.08); Object.assign(o, { mob: true, zom: this, K, z, name: '바이퍼', up: 0, ph: rand(0, 6), at: -1, cd: rand(.2, .8), sp0: rand(1.5, 4.5), sa: -1, wob: rand(0, 6), sp: K.sp * rand(.85, 1.15), re: rand(0, 1), path: null, yaw: rand(0, 6) });
    o.cls = { ...o.cls, id: 'scrap', name: '바이퍼', r: 1.1 * z, h: 3.7 * z }; this.L.push(o); this.B.drones.push(o); this.B.fx.dust(p.x, p.y, p.z, 1.2);
  }
  // 쓰러질 때: 불꽃 대신 살점과 쇳조각. 한꺼번에 많이 쓰러져도 가볍게
  die(o) {
    const B = this.B, P = o.pos, z = o.z; o.dt = 0; if (this.gone.length < POOL - ZMAX) this.gone.push(o); for (let i = 0; i < 7; i++) { const r = i < 4; B.fx.add(P.x, P.y + 2 * z, P.z, rand(-7, 7), rand(3, 10), rand(-7, 7), rand(.5, .9), .3 * z, .12, r ? .2 : .3, r ? .24 : .1, r ? .1 : .06, .95, 1, 0, .8, 24); } B.fx.spark(P.x, P.y + 2 * z, P.z, UP, 5, 1);
    S.play('hit-h', P, .5, .72, .05); S.play('st-l', P, .6, .7, .05); if (++this.dn % ZDROP === 0) B.loot.put(P);
  }
  update(dt) {
    const B = this.B; this.L = this.L.filter(o => o.alive); this.turn++;
    if (B.boss?.alive && (this.t -= dt) <= 0) { this.t = ZEVERY; this.pack(); }
    this.asked = false; let n = 0; for (const o of this.L) { this.walk(o, dt); this.pose(o, n++); }
    this.gone = this.gone.filter(o => { if ((o.dt += dt) > DEAD) return false; this.pose(o, n++); return true; });
    this.globs(dt); this.mesh.forEach((m, i) => { m.count = i === 3 ? n * TAIL : n; if (n) m.instanceMatrix.needsUpdate = true; });
  }
  walk(o, dt) {
    const B = this.B, P = o.pos, K = o.K, Z = o.z; o.up = Math.min(1, o.up + dt * 1.1); o.hurt = Math.max(0, o.hurt - dt); o.mark -= dt; o.spot -= dt; o.cd -= dt; o.re -= dt;
    if ((o.look = (o.look || 0) - dt) <= 0) { o.look = rand(.5, .9); let q = 1e9; o.tgt = null; for (const m of B.mechs) if (m.alive && m.safe <= 0) { const r = m.pos.distanceTo(P) * (m.me ? .75 : 1); if (r < q) { q = r; o.tgt = m; } } o.see = !!o.tgt && Math.abs(o.tgt.pos.y - P.y) < 3 && (c.copy(P).setY(P.y + 1.3), a.copy(o.tgt.pos).setY(o.tgt.pos.y + 1.3), sees(c, a)); }
    const T = o.tgt?.alive ? o.tgt : null, x = T ? T.pos.x - P.x : 0, z = T ? T.pos.z - P.z : 0, l = Math.hypot(x, z) || 1, near = T ? T.cls.r + 1.5 * Z + .5 : 0; let gx = 0, gz = 0, sp = o.sp * o.up;
    const X0 = P.x, Z0 = P.z; if ((o.det = (o.det || 0) - dt) > 0) o.see = false; if (T && (o.see || l < 6 && o.det <= 0)) { o.path = null; if (l > near) { const w = Math.sin(B.time * 1.1 + o.wob) * .35 * Math.min(1, l / 14); gx = x / l - z / l * w; gz = z / l + x / l * w; } }
    else if (T) { if ((!o.path || o.re <= 0) && !this.asked) { this.asked = true; o.re = rand(3, 4.5); o.path = findPath(P.x, P.z, T.pos.x, T.pos.z, P.y, T.pos.y); if (o.path) o.lost = 0; else { o.path = [0]; o.lost = (o.lost || 0) + 1; if (o.lost > 3) { o.alive = false; B.fx.dust(P.x, P.y, P.z, 1.2); } } o.pi = 1; } if (o.path && o.pi < o.path.length) { cellPos(o.path[o.pi], a); const u = a.x - P.x, w = a.z - P.z, r = Math.hypot(u, w); if (r < 1.9) o.pi++; gx = u / (r || 1); gz = w / (r || 1); } } // 길 찾기는 한 번에 한 마리만
    if (o.at >= 0) { const h = o.at; o.at += dt; sp *= .25; if (h < .34 && o.at >= .34 && T && l < near + 1 && Math.abs(T.pos.y - P.y) < 3) this.bite(o, T, x / l, z / l); if (o.at > .8) { o.at = -1; o.cd = rand(.5, 1); } } else if (T && l < near + .5 && Math.abs(T.pos.y - P.y) < 3 && o.cd <= 0 && o.up >= 1 && !B.over) { o.at = 0; S.play('st-r', P, .3, 1.3, .06); }
    // 거리가 있으면 몸을 젖혔다가 독 액체를 뱉는다
    o.sp0 -= dt; if (o.sa >= 0) { const h = o.sa; o.sa += dt; sp *= .2; if (h < .5 && o.sa >= .5 && T) this.spit(o, T); if (o.sa > .85) { o.sa = -1; o.sp0 = rand(3.5, 6); } } else if (T && o.see && o.at < 0 && o.sp0 <= 0 && this.gT <= 0 && o.up >= 1 && l > SPIT.near && l < SPIT.far && this.G.length < SPIT.max && !B.over) { o.sa = 0; this.gT = SPIT.gap; }
    if (o.hurt > 0) sp *= .55; const f = 1 - Math.exp(-dt * 5); o.vel.x += (gx * sp - o.vel.x) * f; o.vel.z += (gz * sp - o.vel.z) * f; P.x = clamp(P.x + o.vel.x * dt, -W + 2, W - 2); P.z = clamp(P.z + o.vel.z * dt, -D + 2, D - 2);
    for (const m of B.mechs) if (m.alive && Math.abs(m.pos.y - P.y) < 3) this.part(o, m.pos, m.cls.r + .9 * Z, 1); for (const m of this.L) if (m !== o) this.part(o, m.pos, .95 * (Z + m.z), .5);
    pushOut(P, .9 * Z, 3.2 * Z); if (o.see && l > near + 2 && Math.hypot(P.x - X0, P.z - Z0) < sp * dt * .2) { if ((o.jam = (o.jam || 0) + dt) > .8) { o.jam = 0; o.det = 3; o.re = 0; } } else o.jam = 0; /* 낮은 담에 막히면 돌아간다 */ P.y += (groundAt(P.x, P.z, P.y) - P.y) * Math.min(1, dt * 12); const v = o.v = Math.hypot(o.vel.x, o.vel.z), ty = T && (l < 7 || o.sa >= 0) ? Math.atan2(-x, -z) : v > .8 ? Math.atan2(-o.vel.x, -o.vel.z) : o.yaw; o.yaw += clamp(wrap(ty - o.yaw), -6 * dt, 6 * dt); o.ph += dt * (1.2 + v * .95 / Z);
  }
  part(o, q, R, k) { const u = o.pos.x - q.x, w = o.pos.z - q.z, r2 = u * u + w * w; if (r2 >= R * R) return; const r = Math.sqrt(r2) || .01; o.pos.x += u / r * (R - r) * k; o.pos.z += w / r * (R - r) * k; }
  bite(o, m, x, z) { const B = this.B; a.set(m.pos.x - x * m.cls.r, m.pos.y + 2.2, m.pos.z - z * m.cls.r); B.hurt(m, m.bot ? o.K.bot : o.K.dmg, o, a, 'splash'); B.fx.spark(a.x, a.y, a.z, UP, 5, 1); S.play('hit-h', m.me ? null : o.pos, m.me ? .5 : .4, .85, .07); if (o.K === KIND[2]) { m.kx = x * 9; m.kz = z * 9; if (!m.bot) m.kD = m.kT = .15; } }
  // 날아가는 동안 움직이면 피할 수 있게, 뱉는 순간 있던 자리로 던진다
  spit(o, T) {
    const B = this.B, Z = o.z, p = V().set(o.pos.x - Math.sin(o.yaw) * 1.7 * Z, o.pos.y + 2.5 * Z, o.pos.z - Math.cos(o.yaw) * 1.7 * Z); if (this.G.length >= SPIT.max) return; B.center(T, a); const x = a.x + rand(-.8, .8) - p.x, z = a.z + rand(-.8, .8) - p.z, t = Math.max(.25, Math.hypot(x, z) / SPIT.v);
    this.G.push({ p, v: V().set(x / t, (a.y - p.y) / t + SPIT.g * t / 2, z / t), o, t: 3, z: Z, s: 0 }); S.play('st-l', o.pos, .45, 1.5, .08); S.whoosh(o.pos); for (let i = 0; i < 4; i++) B.fx.add(p.x, p.y, p.z, rand(-3, 3), rand(0, 4), rand(-3, 3), .35, .16, .04, .5, 1.2, .05, .9, 1, 0, 1, 14);
  }
  globs(dt) {
    const B = this.B, fx = B.fx; this.gT -= dt; this.G = this.G.filter(g => {
      const v = g.v.length(), L = v * dt; c.copy(g.v).divideScalar(v || 1); const w = ray(g.p, c, L + .1), m = B.hitMech(g.p, c, Math.min(w, L + .2), 1, g.o); let hit = w < L || g.p.y < .1 || (g.t -= dt) <= 0; if (m) { g.p.addScaledVector(c, B.hitT); hit = true; } else if (hit) g.p.addScaledVector(c, Math.min(w, L)); else { g.p.addScaledVector(g.v, dt); g.v.y -= SPIT.g * dt; }
      if (!hit) { if ((g.s += dt) > .035) { g.s = 0; fx.add(g.p.x, g.p.y, g.p.z, 0, -1, 0, .4, .26 * g.z, .05, .42, 1, .04, .75, 1, 0, 1, 6); } return true; }
      for (const t of B.mechs) if (t.alive && t.team !== 1) { B.center(t, a); const q = t === m ? 0 : Math.max(0, a.distanceTo(g.p) - t.cls.r); if (q < SPIT.r) B.hurt(t, (t.bot ? g.o.K.bot : g.o.K.spit) * (1 - q / SPIT.r * .6), g.o, g.p, 'splash'); }
      for (let i = 0; i < 9; i++) fx.add(g.p.x, g.p.y + .15, g.p.z, rand(-6, 6), rand(1, 6), rand(-6, 6), rand(.35, .7), .26 * g.z, .06, .42, 1, .04, .9, 1, 0, 1, 20); S.play('hit', g.p, .45, .6, .06); return false;
    });
    this.goo.count = this.G.length; this.G.forEach((g, i) => this.goo.setMatrixAt(i, M.lookAt(g.v, ZERO, UP).scale(s3.set(g.z * .85, g.z * .85, g.z * 1.9)).setPosition(g.p))); if (this.G.length) this.goo.instanceMatrix.needsUpdate = true;
  }
  // 몸을 세우고 꼬리를 물결치며 기어간다. 때릴 때는 낫 팔을 치켜들었다가 몸을 숙이며 내리찍는다. 쓰러지면 옆으로 넘어가 땅으로 꺼진다
  pose(o, n) {
    const P = o.pos, Z = o.z, d = o.alive ? 0 : Math.min(1, o.dt / .45), k = Math.min(1, (o.v || 0) / 5), g = o.ph * .8, s = Math.sin(g), A = o.at >= 0 ? o.at : 0, up = A ? A < .3 ? A / .3 : Math.max(0, 1 - (A - .3) / .12) : 0, dn = A > .3 ? Math.max(0, 1 - (A - .3) / .5) : 0;
    const y = P.y - (1 - o.up) * 3.9 * Z - Math.max(0, o.dt - .6 || 0) * 1.4, w0 = wrap(o.yaw - (o.y0 ?? o.yaw)); o.y0 = o.yaw; o.bend = (o.bend || 0) * .9 + clamp(w0 * 3, -.5, .5) * .1;
    Q.makeRotationFromEuler(E.set(0, o.yaw, 0)).scale(s3.setScalar(Z)).setPosition(P.x, y, P.z); const put = (i, j, px, py, pz, rx, ry, rz, par, z = 1) => { M.makeRotationFromEuler(E.set(rx, ry, rz, 'YXZ')).scale(s3.setScalar(z)).setPosition(px, py, pz).premultiply(par); this.mesh[i].setMatrixAt(j, M); };
    T4.makeRotationFromEuler(E.set(-.1 - k * .2 + up * .28 - dn * .5 + (o.sa >= 0 ? o.sa < .5 ? o.sa * .9 : -Math.max(0, .85 - o.sa) * 1.3 : 0) + o.hurt * 2, s * .16 * k + Math.sin(g * .5 + o.wob) * .07, s * -.1 * k + d * 1.35, 'YXZ')).setPosition(s * .1 * k, HIP, 0).premultiply(Q); this.mesh[0].setMatrixAt(n, T4);
    for (const e of [1, -1]) put(e > 0 ? 1 : 2, n, SH[0] * e, SH[1], SH[2], .95 + Math.sin(g + e) * .16 + up * 1.5 - d * .4, 0, e * (.2 - up * .1), T4);
    let x = s * .1 * k, z = .34; for (let i = 0; i <= TAIL; i++) { const t = (i + 1) / TAIL, a1 = Math.sin(g - i * .85) * (.22 + .5 * k) * Math.min(1, t * 1.8) * (1 - d * .7) + o.bend * i * .4, c1 = 1.12 - t * .62; x += Math.sin(a1) * .4 * c1; z += Math.cos(a1) * .4 * c1; if (i < TAIL) put(3, n * TAIL + i, x, .2 * c1 + Math.max(0, .14 - i * .1), z, i ? 0 : .35, a1, 0, Q, c1); else put(4, n, x, .11, z - .1, .1, a1, 0, Q); } E.order = 'XYZ';
  }
}
