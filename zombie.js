// 생존 전용 괴물 '메카 좀비': 부서진 기계에 살이 엉겨 붙은 떼거리. 곧게 몰려와 팔로 후려친다
import * as THREE from 'three';
import { Builder, col } from './geo.js';
import { W, D, groundAt, pushOut, sees, findPath, cellPos, nearCell } from './world.js';
import { drone } from './drones.js';
import * as S from './sound.js';

const V = () => new THREE.Vector3(), a = V(), c = V(), s3 = V(), M = new THREE.Matrix4(), Q = new THREE.Matrix4(), T4 = new THREE.Matrix4(), E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);
const rand = (x, y) => x + Math.random() * (y - x), clamp = (x, l, h) => Math.max(l, Math.min(h, x)), wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
export const ZMAX = 40, ZEVERY = 9, ZPACK = 14, ZDROP = 10; // 한꺼번에 있는 수, 나오는 간격(초), 한 번에 나오는 수, 몇 마리마다 아이템 하나
const KIND = [{ hp: 60, z: 1, sp: 10, dmg: 11, bot: 2.5 }, { hp: 42, z: .9, sp: 16, dmg: 8, bot: 2 }, { hp: 260, z: 1.65, sp: 7.5, dmg: 28, bot: 6 }]; // 보통, 달리는 놈, 덩치
const DEAD = 1.5, POOL = ZMAX + 24;

const ME = col('#565a58', 1.3), DK = col('#26282a', 1.2), RU = col('#8a4a26', 1.35), BO = col('#b9b09a', 1.25), EY = col('#ffb02e', 8), FL = col('#a3ad84', 1.9), FD = col('#6d7659', 1.6), RW = col('#96453a', 1.6), PU = col('#c8d83a', 2.6);
// 울퉁불퉁한 살덩이. 꼭짓점마다 색을 섞어 썩은 살처럼 보이게 한다
function blob(q, x, y, z, rx, ry, rz, k = 0, n = 9, r = 6) {
  const h = (i, j) => { const s = Math.sin((i % n) * 12.9 + j * 78.2 + k * 37.7) * 43758.5; return s - Math.floor(s); }, P = [], C = [];
  for (let j = 0; j <= r; j++) for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, f = j / r * Math.PI, g = .78 + h(i, j === 0 || j === r ? 9 * j : j) * .44 * (j % r ? 1 : 0) + (j % r ? 0 : .2), u = h(i + 3, j + 5); P.push(new THREE.Vector3(x + Math.cos(t) * Math.sin(f) * rx * g, y + Math.cos(f) * ry * g, z + Math.sin(t) * Math.sin(f) * rz * g)); C.push(u < .2 ? RW : u < .55 ? FD : FL); }
  const o = new THREE.Vector3(x, y, z), N = p => p.clone().sub(o).divide(s3.set(rx * rx, ry * ry, rz * rz)).normalize();
  for (let j = 0; j < r; j++) for (let i = 0; i < n; i++) { const A = j * (n + 1) + i, L = [A, A + 1, A + n + 2, A + n + 1].filter((v, e, l) => !(j === 0 && e === 1) && !(j === r - 1 && e === 2)); q.face(L.map(v => P[v]), L.map(v => C[v]), undefined, L.map(v => N(P[v]))); }
}
function seg(q, a, b, w, d, c, o = {}) { const p = new THREE.Vector3(...a), e = new THREE.Vector3(...b), n = e.clone().sub(p), l = n.length(); n.normalize(); const x = new THREE.Vector3(1, 0, 0).addScaledVector(n, -n.x).normalize(), z = new THREE.Vector3().crossVectors(x, n), u = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, n, z)); p.add(e).multiplyScalar(.5); q.box(w, l, d, c, { x: p.x, y: p.y, z: p.z, rx: u.x, ry: u.y, rz: u.z, c: Math.min(w, d) * .2, ...o }); }
const mk = () => { const q = new Builder(.3); q.hull = true; q.tile = 2; return q; };
// 몸통과 머리. 원점은 골반
function torso() {
  const q = mk(); q.box(.8, .34, .5, ME, { y: .02, c: .1 }); seg(q, [0, .1, .05], [0, .75, .12], .2, .22, DK, { c: 0 }); seg(q, [0, .7, .12], [0, 1.35, -.12], .22, .24, DK, { c: 0 });
  blob(q, .12, .42, -.02, .34, .36, .3, 1); blob(q, -.3, 1.16, 0, .46, .44, .42, 2); blob(q, .16, 1.42, .2, .42, .3, .34, 3, 8, 5);
  for (let i = 0; i < 3; i++) { const y = .68 + i * .24; seg(q, [.1, y + .06, .2], [.58, y, -.1], .07, .1, BO, { c: 0 }); seg(q, [.58, y, -.1], [.16, y - .1, -.46], .07, .1, BO, { c: 0 }); } // 드러난 쇠 갈비뼈
  q.cyl(.17, .17, .2, PU, { x: .2, y: .95, z: -.16, n: 8 }); // 갈비뼈 안에서 빛나는 고름 주머니
  seg(q, [-.72, 1.56, -.1], [-.2, 1.72, -.1], .4, .62, RU, { tz: .8 }); q.box(.44, .2, .56, ME, { x: .62, y: 1.52, z: -.05, rz: -.34, c: .07 }).box(.5, .6, .26, RU, { y: 1.14, z: .42, rx: .14, rz: .1, c: .08 });
  seg(q, [.24, 1.5, .46], [.44, 2.2, .72], .09, .12, ME, { c: 0 }); seg(q, [-.16, 1.5, .46], [-.3, 1.96, .78], .08, .1, RU, { c: 0 }); // 등에 박힌 쇳조각
  seg(q, [0, 1.48, -.16], [0, 1.72, -.42], .2, .2, DK); blob(q, 0, 1.86, -.56, .28, .3, .34, 4, 8, 5); // 목과 머리
  q.box(.5, .24, .58, ME, { x: -.05, y: 2.1, z: -.5, rx: -.1, rz: .14, c: .09, tx: .7 }).box(.14, .14, .1, EY, { x: -.13, y: 1.93, z: -.87, c: .03 }).box(.07, .07, .08, EY, { x: .14, y: 1.9, z: -.86, c: .02 });
  q.box(.4, .1, .46, DK, { y: 1.52, z: -.72, rx: -.4, c: .03 }); for (let i = 0; i < 4; i++) q.box(.05, .15, .05, BO, { x: -.14 + i * .09, y: 1.62, z: -.93, tx: .2, tz: .2, c: 0 }).box(.05, .14, .05, BO, { x: -.13 + i * .09, y: 1.72, z: -.86, rx: Math.PI, tx: .2, tz: .2, c: 0 });
  return q.geometry();
}
// 오른팔은 쇠갈고리, 왼팔은 늘어진 살. 원점은 어깨, 아래로 늘어뜨린 자세
function claw() { const q = mk(); blob(q, 0, -.06, 0, .24, .26, .24, 5, 7, 4); seg(q, [0, 0, 0], [.06, -.72, .04], .2, .24, ME); q.cyl(.15, .15, .3, RU, { x: .06, y: -.74, z: .02, ry: Math.PI / 2, n: 8 }); seg(q, [.06, -.74, .02], [.03, -1.34, -.14], .26, .3, RU, { tx: .8 }); for (const x of [-.13, .03, .19]) { seg(q, [x, -1.32, -.14], [x * 1.3, -1.66, -.3], .08, .14, BO, { c: 0 }); seg(q, [x * 1.3, -1.66, -.3], [x * 1.1, -2, -.14], .07, .12, BO, { tx: .2, tz: .2, c: 0 }); } return q.geometry(); }
function paw() { const q = mk(); blob(q, 0, -.1, 0, .25, .34, .25, 6, 7, 5); blob(q, -.03, -.56, .02, .17, .36, .18, 7, 7, 5); seg(q, [-.03, -.7, 0], [0, -1.3, -.12], .12, .13, BO); blob(q, -.02, -1.0, -.05, .15, .24, .16, 8, 7, 4); q.box(.24, .2, .2, ME, { x: 0, y: -1.36, z: -.14, c: .05 }); for (let i = 0; i < 4; i++) seg(q, [-.1 + i * .07, -1.42, -.16], [-.13 + i * .09, -1.74, -.3], .045, .05, BO, { c: 0 }); return q.geometry(); }
function thigh() { const q = mk(); blob(q, 0, -.2, 0, .24, .36, .26, 9, 7, 5); seg(q, [0, 0, 0], [0, -.78, -.04], .17, .2, ME); return q.geometry(); }
function shin() { const q = mk(); q.cyl(.14, .14, .32, RU, { ry: Math.PI / 2, n: 8 }); seg(q, [0, 0, 0], [0, -.74, .04], .2, .24, ME, { tx: 1.2 }); q.box(.26, .42, .12, RU, { y: -.28, z: -.14, c: .04, tx: .8 }).box(.28, .13, .6, DK, { y: -.76, z: -.1, c: .04, tz: .8 }); return q.geometry(); }
const HIP = 1.56, SH = [.72, 1.46, -.1];

export class Horde {
  constructor(B, mat) {
    this.B = B; this.t = 9; this.L = []; this.gone = []; this.dn = 0; this.n = 0; this.turn = 0; this.own = { alive: true, boss: true, team: 1, yaw: 0, safe: 0, name: '메카 좀비' };
    this.mesh = [torso(), claw(), paw(), thigh(), shin()].map((g, i) => { const o = new THREE.InstancedMesh(g, mat, POOL * (i > 2 ? 2 : 1)); o.count = 0; o.frustumCulled = false; o.castShadow = i !== 1 && i !== 2; B.scene.add(o); return o; });
  }
  clear() { for (const o of this.mesh) { this.B.scene.remove(o); o.geometry.dispose(); o.dispose(); } for (const o of this.L) o.alive = false; this.L = []; this.gone = []; }
  // 한 떼는 한쪽에서 함께 나온다
  pack(again = 0) {
    const B = this.B, X = B.mechs.filter(m => m.alive); if (!X.length) return; const g = B.me.alive && Math.random() < .6 ? B.me : X[Math.floor(Math.random() * X.length)], p = V(); let best = -1e9;
    for (let i = 0; i < 12; i++) { const t = rand(0, 6.28), r = rand(32, 52); cellPos(nearCell(clamp(g.pos.x + Math.cos(t) * r, -W + 8, W - 8), clamp(g.pos.z + Math.sin(t) * r, -D + 6, D - 6), 0), a); const v = Math.min(40, a.distanceTo(g.pos)) + rand(0, 6); if (v > best) { best = v; p.copy(a); } }
    if (!findPath(p.x, p.z, g.pos.x, g.pos.z, p.y, g.pos.y)) { if (again < 3) this.pack(again + 1); else this.t = 2; return; } // 건물에 둘러싸여 못 나오는 자리는 거른다
    for (let i = 0; i < ZPACK && this.L.length < ZMAX; i++) { const q = V(); cellPos(nearCell(clamp(p.x + rand(-7, 7), -W + 4, W - 4), clamp(p.z + rand(-7, 7), -D + 4, D - 4), 0), q); if (!sees(c.copy(p).setY(p.y + 1.3), a.copy(q).setY(q.y + 1.3))) q.copy(p); q.x += rand(-.9, .9); q.z += rand(-.9, .9); this.add(q, ++this.n % 20 === 0 ? 2 : this.n % 4 === 0 ? 1 : 0); }
  }
  add(p, k) {
    const K = KIND[k], o = drone(this.own, p, { hp: K.hp }), z = K.z * rand(.93, 1.08); Object.assign(o, { mob: true, zom: this, K, z, name: '메카 좀비', up: 0, ph: rand(0, 6), at: -1, cd: rand(.2, .8), wob: rand(0, 6), sp: K.sp * rand(.85, 1.15), re: rand(0, 1), path: null, yaw: rand(0, 6) });
    o.cls = { ...o.cls, id: 'scrap', name: '메카 좀비', r: 1.1 * z, h: 3.7 * z }; this.L.push(o); this.B.drones.push(o); this.B.fx.dust(p.x, p.y, p.z, 1.2);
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
    this.mesh.forEach((m, i) => { m.count = i > 2 ? n * 2 : n; if (n) m.instanceMatrix.needsUpdate = true; });
  }
  walk(o, dt) {
    const B = this.B, P = o.pos, K = o.K, Z = o.z; o.up = Math.min(1, o.up + dt * 1.1); o.hurt = Math.max(0, o.hurt - dt); o.mark -= dt; o.spot -= dt; o.cd -= dt; o.re -= dt;
    if ((o.look = (o.look || 0) - dt) <= 0) { o.look = rand(.5, .9); let q = 1e9; o.tgt = null; for (const m of B.mechs) if (m.alive && m.safe <= 0) { const r = m.pos.distanceTo(P) * (m.me ? .75 : 1); if (r < q) { q = r; o.tgt = m; } } o.see = !!o.tgt && Math.abs(o.tgt.pos.y - P.y) < 3 && (c.copy(P).setY(P.y + 1.3), a.copy(o.tgt.pos).setY(o.tgt.pos.y + 1.3), sees(c, a)); }
    const T = o.tgt?.alive ? o.tgt : null, x = T ? T.pos.x - P.x : 0, z = T ? T.pos.z - P.z : 0, l = Math.hypot(x, z) || 1, near = T ? T.cls.r + 1.5 * Z + .5 : 0; let gx = 0, gz = 0, sp = o.sp * o.up;
    const X0 = P.x, Z0 = P.z; if ((o.det = (o.det || 0) - dt) > 0) o.see = false; if (T && (o.see || l < 6 && o.det <= 0)) { o.path = null; if (l > near) { const w = Math.sin(B.time * 1.1 + o.wob) * .35 * Math.min(1, l / 14); gx = x / l - z / l * w; gz = z / l + x / l * w; } }
    else if (T) { if ((!o.path || o.re <= 0) && !this.asked) { this.asked = true; o.re = rand(3, 4.5); o.path = findPath(P.x, P.z, T.pos.x, T.pos.z, P.y, T.pos.y); if (o.path) o.lost = 0; else { o.path = [0]; o.lost = (o.lost || 0) + 1; if (o.lost > 3) { o.alive = false; B.fx.dust(P.x, P.y, P.z, 1.2); } } o.pi = 1; } if (o.path && o.pi < o.path.length) { cellPos(o.path[o.pi], a); const u = a.x - P.x, w = a.z - P.z, r = Math.hypot(u, w); if (r < 1.9) o.pi++; gx = u / (r || 1); gz = w / (r || 1); } } // 길 찾기는 한 번에 한 마리만
    if (o.at >= 0) { const h = o.at; o.at += dt; sp *= .25; if (h < .34 && o.at >= .34 && T && l < near + 1 && Math.abs(T.pos.y - P.y) < 3) this.bite(o, T, x / l, z / l); if (o.at > .8) { o.at = -1; o.cd = rand(.5, 1); } } else if (T && l < near + .5 && Math.abs(T.pos.y - P.y) < 3 && o.cd <= 0 && o.up >= 1 && !B.over) { o.at = 0; S.play('st-r', P, .3, 1.3, .06); }
    if (o.hurt > 0) sp *= .55; const f = 1 - Math.exp(-dt * 5); o.vel.x += (gx * sp - o.vel.x) * f; o.vel.z += (gz * sp - o.vel.z) * f; P.x = clamp(P.x + o.vel.x * dt, -W + 2, W - 2); P.z = clamp(P.z + o.vel.z * dt, -D + 2, D - 2);
    for (const m of B.mechs) if (m.alive && Math.abs(m.pos.y - P.y) < 3) this.part(o, m.pos, m.cls.r + .9 * Z, 1); for (const m of this.L) if (m !== o) this.part(o, m.pos, .95 * (Z + m.z), .5);
    pushOut(P, .9 * Z, 3.2 * Z); if (o.see && l > near + 2 && Math.hypot(P.x - X0, P.z - Z0) < sp * dt * .2) { if ((o.jam = (o.jam || 0) + dt) > .8) { o.jam = 0; o.det = 3; o.re = 0; } } else o.jam = 0; /* 낮은 담에 막히면 돌아간다 */ P.y += (groundAt(P.x, P.z, P.y) - P.y) * Math.min(1, dt * 12); const v = o.v = Math.hypot(o.vel.x, o.vel.z), ty = T && l < 7 ? Math.atan2(-x, -z) : v > .8 ? Math.atan2(-o.vel.x, -o.vel.z) : o.yaw; o.yaw += clamp(wrap(ty - o.yaw), -6 * dt, 6 * dt); o.ph += dt * (1.2 + v * .95 / Z);
  }
  part(o, q, R, k) { const u = o.pos.x - q.x, w = o.pos.z - q.z, r2 = u * u + w * w; if (r2 >= R * R) return; const r = Math.sqrt(r2) || .01; o.pos.x += u / r * (R - r) * k; o.pos.z += w / r * (R - r) * k; }
  bite(o, m, x, z) { const B = this.B; a.set(m.pos.x - x * m.cls.r, m.pos.y + 2.2, m.pos.z - z * m.cls.r); B.hurt(m, m.bot ? o.K.bot : o.K.dmg, o, a, 'splash'); B.fx.spark(a.x, a.y, a.z, UP, 5, 1); S.play('hit-h', m.me ? null : o.pos, m.me ? .5 : .4, .85, .07); if (o.K === KIND[2]) { m.kx = x * 9; m.kz = z * 9; if (!m.bot) m.kD = m.kT = .15; } }
  // 절뚝이며 팔을 앞으로 뻗은 자세. 때릴 때는 갈고리를 들었다가 내려친다. 쓰러지면 뒤로 넘어가 땅으로 꺼진다
  pose(o, n) {
    const P = o.pos, Z = o.z, d = o.alive ? 0 : Math.min(1, o.dt / .45), k = Math.min(1, (o.v || 0) / 5), s = Math.sin(o.ph), A = o.at >= 0 ? o.at : 0, up = A ? A < .3 ? A / .3 : Math.max(0, 1 - (A - .3) / .12) : 0, dn = A > .3 ? Math.max(0, 1 - (A - .3) / .5) : 0;
    const y = P.y - (1 - o.up) * 3.9 * Z + Math.abs(Math.cos(o.ph)) * .1 * k * Z - (d ? d * d * 1.15 * Z + Math.max(0, o.dt - .8) * 1.6 : 0);
    Q.makeRotationFromEuler(E.set(d * 1.45, o.yaw, s * .07 * k, 'YXZ')).scale(s3.setScalar(Z)).setPosition(P.x, y, P.z); const put = (i, j, px, py, pz, rx, ry = 0, rz = 0, par = Q) => { M.makeRotationFromEuler(E.set(rx, ry, rz, 'XYZ')).setPosition(px, py, pz).premultiply(par); this.mesh[i].setMatrixAt(j, M); };
    const lean = -.42 - k * .16 + up * .25 - dn * .4 + o.hurt * 2; T4.makeRotationFromEuler(E.set(lean, s * .16 * k + (up - dn) * .35, Math.cos(o.ph) * .08, 'YXZ')).setPosition(0, HIP, 0).premultiply(Q); this.mesh[0].setMatrixAt(n, T4); E.order = 'XYZ';
    put(1, n, SH[0], SH[1], SH[2], .55 + s * .4 * k + up * 2 + dn * .9, 0, .12, T4); put(2, n, -SH[0], SH[1], SH[2], 1.35 + Math.sin(o.ph * .5 + o.wob) * .18 - s * .2 * k, 0, -.1, T4);
    for (const e of [0, 1]) { const g = o.ph + e * Math.PI, w = Math.sin(g) * .62 * k * (e ? .75 : 1) + .12, b = -.22 - Math.max(0, Math.cos(g)) * .95 * k, X = e ? -.27 : .27; put(3, n * 2 + e, X, HIP, 0, w); M.multiply(T4.makeRotationX(b).setPosition(0, -.78, -.04)); this.mesh[4].setMatrixAt(n * 2 + e, M); }
  }
}
