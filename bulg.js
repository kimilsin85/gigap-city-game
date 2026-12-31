// 보스 '불가사리': 쇠를 먹는 거대 괴수. 배 속 용광로의 문이 열릴 때가 약점
import * as THREE from 'three';
import { Builder, col } from './geo.js';
import { Boss, BR, RED } from './boss.js';
import { sees, ray, groundAt } from './world.js';
import { bulletOf } from './fx.js';
import * as S from './sound.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a = V(), b = V(), c = V(), d = V(), e = V(), u = V(), v = V(), n = V(), h = V(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), UP = V(0, 1, 0);
const rand = (x, y) => x + Math.random() * (y - x), clamp = (x, l, k) => Math.max(l, Math.min(k, x)), wrap = x => Math.atan2(Math.sin(x), Math.cos(x)), sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const TH = 5, SH = 5.1, HIPY = 9.2, WY = 9, L1 = 6, L2 = 7.1, SEGS = 12, FUR = V(0, 3.3, -3.6); // 허벅지, 정강이, 골반, 허리, 팔 두 마디, 코 마디 수, 용광로 자리(상체 기준)
const FING = [-1.43, -.47, .47, 1.43], AIMT = .9, PULL0 = 1.8, PULL1 = 5.2, WAVE = 24, WMAX = 46, POOL = 4.6; // 빨아들이기 시작과 끝, 충격파 속도와 끝, 쇳물 웅덩이 반지름. FING, AIMT: 손가락 네 개의 자리와 손을 뻗는 시간
const REST = [V(0, 11.6, -7.7), V(.2, 9.8, -9.8), V(.7, 7, -10.4), V(1.7, 4.6, -11.2), V(3.1, 4, -13), V(4, 5.4, -14.6)];
const ARM = [1, -1].map(s => ({ s, S: V(s * 6.7, 8.6, .4), H: V(s * 8, -.4, -4.6), D: V(s * -.22, -.66, -.72).normalize(), P: V(s * .75, -.1, .7) }));

let GEO = null; // 한 번 만들어 계속 쓴다
function parts() {
  if (GEO) return GEO; const out = {}, A = col('#8a5a40', 1.35), D = col('#57504b', 1.3), C = col('#b58a4c', 1.3), BK = col('#23262b', 1.2), GM = col('#4a4f57', 1.2), R = col('#ff7a1c', 3), HOT = col('#ffc46a', 3), IV = col('#d8cdb6', 1.2), both = f => { f(1); f(-1); };
  const nb = t => { const q = new Builder(.3); q.hull = true; q.tile = t; return q; }, part = (k, f, t = 3.4) => { const q = nb(t); f(q); out[k] = q.geometry(); };
  const put = (q, s, m) => { const nm = new THREE.Matrix3().getNormalMatrix(m); for (let i = 0; i < s.p.length; i += 3) { a.set(s.p[i], s.p[i + 1], s.p[i + 2]).applyMatrix4(m); q.p.push(a.x, a.y, a.z); a.set(s.n[i], s.n[i + 1], s.n[i + 2]).applyMatrix3(nm).normalize(); q.n.push(a.x, a.y, a.z); } for (const x of s.u) q.u.push(x); for (const x of s.c) q.c.push(x); };
  const at = (q, m, f, t = q.tile) => { const s = nb(t); f(s); put(q, s, m); };
  const along = (q, p, r, f, face = V(0, 0, -1)) => { const y = r.clone().sub(p), L = y.length(); y.normalize(); const z = face.clone().negate(); z.addScaledVector(y, -z.dot(y)).normalize(); at(q, new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z).setPosition(p), s => f(s, L)); };
  const dome = (q, o, r, rows, w, colr, keep, th) => { for (let j = -rows; j <= rows; j++) { const p = j / (rows + .5) * 1.5, X = Math.max(r.x, r.z), k = Math.max(5, Math.round(6.283 * X * Math.cos(p) / w)); for (let i = 0; i < k; i++) { const g = (i + (j & 1) * .5) / k * 6.283, q0 = V(Math.sin(g) * Math.cos(p), Math.sin(p), -Math.cos(g) * Math.cos(p)); if (!keep(q0)) continue; const N = V(q0.x / r.x, q0.y / r.y, q0.z / r.z).normalize(), e1 = q0.multiply(r).add(o); along(q, e1.clone().addScaledVector(N, -th), e1, (s, L) => s.box(6.283 * X * Math.cos(p) / k * 1.02, L, 1.5 * r.y / (rows + .5) * 1.06, colr(i, j), { y: L / 2, c: .24, tx: .88, tz: .86 }), Math.abs(N.y) > .96 ? V(0, 0, -1) : V(0, 1, 0)); } } };
  // y축으로 뻗은 팔다리 한 마디. dn이면 아래로
  const limb = (q, L, w, m, m2, t = .85, dn = 0, lit = 0) => { const y = k => dn ? L * (k - 1) : L * k; q.box(w * .6, L, w * .6, BK, { y: y(.5), c: .15 }).box(w * 1.15, L * .78, w * 1.05, m, { y: y(.54), z: -w * .06, c: w * .2, tx: t, tz: t }).box(w * .5, L * .6, w * .34, m2, { y: y(.5), z: w * .55, c: .1, tx: .7 }).cyl(w * .52, w * .52, w * 1.15, GM, { y: y(dn ? 1 : 0), ry: 1.571, n: 14 }); both(s => q.box(w * .22, L * .5, w * .7, m2, { x: s * w * .64, y: y(.58), c: .1, tz: .55 })); if (lit) q.box(w * .09, L * .36, .08, R, { y: y(.54), z: -w * .57, c: 0 }); };
  part('thigh', q => { limb(q, TH, 3.7, A, D, 1.12, 1); q.cyl(1.5, 1.5, 3.4, GM, { y: -TH, ry: 1.571, n: 14 }); }); part('shin', q => limb(q, SH, 3.1, D, A, 1.15, 1, 1));
  part('foot', q => { q.box(3.8, 1.5, 5.6, A, { y: .8, z: -.9, c: .45, tx: .8, tz: .7 }); for (const k of [-1.2, 0, 1.2]) q.box(.8, 1, 2.2, C, { x: k, y: .55, z: -4.3, c: .18, tx: .6, tz: .6 }); });
  part('hip', q => { q.box(7, 2.6, 5, BK, { y: .2, z: .8, c: .6 }).box(3, 3, 1.2, A, { y: -.4, z: -2, c: .4, tx: 1.4 }); let p = V(0, 0, 4); [V(.3, -1.8, 6.4), V(.7, -3.2, 8.8), V(1.4, -4.3, 11), V(2.6, -4.2, 12.8), V(3.8, -3.6, 14.2)].forEach((r, i) => { const w = 2.2 - i * .25; along(q, p, r, (s, L) => s.box(w, L * .9, w, i % 2 ? A : D, { y: L / 2, c: w * .2 }), V(0, 1, 0)); p = r; }); q.box(2.2, 2.2, 2.6, C, { x: 4.4, y: -3.4, z: 15, c: .6 }); });
  part('chest', q => {
    dome(q, V(0, 3.6, .6), V(5.5, 5.4, 4.9), 4, 2, (i, j) => (i + j) % 4 ? A : D, g => !(g.z < -.68 && Math.abs(g.y) < .62), .9); q.cyl(4.3, 4.3, 7, BK, { y: 3.6, z: .8, n: 20 }); for (let i = 0; i < 20; i++) { const g = i / 20 * 6.283; q.box(1, 1.05, 1.5, i % 5 ? C : GM, { x: Math.cos(g) * 3.05, y: 3.3 + Math.sin(g) * 3.05, z: -4.1, rz: g, c: .16 }); }
    q.box(10.4, 4.6, 6, D, { y: 9, z: .6, c: 1, tx: .8, tz: .8 }).cyl(2, 2.4, 4, BK, { y: 11.2, z: -2.6, rx: .35, n: 16 }); both(s => { q.box(4.6, 3.4, 1.4, A, { x: s * 2.6, y: 9.3, z: -2.5, c: .5, ry: s * -.22, tx: .85 }).cyl(2.1, 2.1, 4, GM, { x: s * 6, y: 9, z: .6, ry: 1.571, n: 18 }); dome(q, V(s * 6.4, 9.8, .6), V(3, 2.8, 3.2), 3, 1.6, (i, j) => j === 0 ? C : A, g => g.y > -.35 && s * g.x > -.45, .7); });
    for (const [x, z, k, g] of [[-3.4, 2.6, 5.4, .34], [-1.2, 3.4, 7, .12], [1.2, 3.4, 7, -.12], [3.4, 2.6, 5.4, -.34]]) at(q, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.28, 0, g)).setPosition(x, 10.4, z), s => s.cyl(.95, 1.15, k, GM, { y: k / 2, up: 1, n: 14 }).cyl(1.25, 1.25, .7, C, { y: k - .3, up: 1, n: 14, cap: BK }).cyl(1.2, 1.2, .5, D, { y: k * .5, up: 1, n: 14 }).cyl(1.4, 1.5, 1, D, { y: .4, up: 1, n: 14 }).cyl(.8, .8, .12, R, { y: k + .1, up: 1, n: 14, cap: R }));
  });
  part('core', q => { const K = col('#ff7a1c', 1), W = col('#ffc46a', 1); q.cyl(2.7, 2.7, .3, K, { n: 24, cap: K }).cyl(1.6, 1.6, .3, W, { y: -.2, z: -.1, n: 20, cap: W }); });
  both(s => part('door' + s, q => { for (const [x, k] of [[.35, 5.5], [1.2, 5], [2.05, 3.8]]) q.box(.34, k, .5, BK, { x: s * (x - 3.05), c: .08 }); q.box(2.9, .4, .5, BK, { x: s * -1.6, z: -.1, c: .08 }).box(.5, 2, .6, GM, { c: .1 }); }));
  part('head', q => {
    q.box(5, 3.6, 4.4, A, { y: .4, c: .9, tx: .66, tz: .75 }).box(3.4, 1.4, 3, C, { y: 2.2, z: -.5, c: .4, tx: .5, tz: .6 }).box(3.2, 2.6, 1.6, D, { y: -.4, z: -2.6, c: .45, tx: .8 }).box(3.8, .9, 3, BK, { y: -1.9, z: -1, c: .25 });
    both(s => { q.box(1.8, .5, 1, D, { x: s * 1.45, y: 1.05, z: -2.3, rz: s * .3, c: .14 }).box(1, .34, .2, HOT, { x: s * 1.5, y: .58, z: -2.42, rz: s * .28, c: 0 }).cyl(1, 1, 1, GM, { x: s * 2.7, y: .9, z: .4, ry: 1.571, n: 14 }); for (let i = 0; i < 4; i++) q.box(3.5 - i * .3, 1.05, .34, i % 2 ? D : A, { x: s * (4.4 - i * .16), y: 2 - i * 1.05, z: 1 + i * .12, ry: s * -.42, rz: s * (.3 - i * .16), c: .08 }); let p = V(s * 1.7, -1.4, -2.6); for (const r of [V(s * 2.5, -2.5, -4.4), V(s * 2.7, -2.1, -6.4), V(s * 2.3, -.7, -7.9)]) { const w = .95 - .2 * Math.abs(p.z + 2.6) / 1.9; along(q, p, r, (k, L) => k.box(w, L * 1.06, w, IV, { y: L / 2, c: .16, tx: .74, tz: .74 })); p = r; } });
  }, 2);
  part('seg', q => q.cyl(.36, .36, 1.1, BK, { y: .5, up: 1, n: 12 }).box(1, .72, 1, D, { y: .5, c: .2, tx: .92, tz: .92 }).box(.5, .1, .06, R, { y: .5, z: -.5, c: 0 }), 1);
  part('grip', q => { q.cyl(.95, .8, .7, GM, { y: .2, up: 1, n: 14 }).cyl(.5, .5, .2, R, { y: .6, up: 1, n: 12, cap: R }); for (let i = 0; i < 3; i++) { const g = i * 2.094; q.box(.45, 1.7, .5, C, { x: Math.cos(g) * .85, y: 1.1, z: Math.sin(g) * .85, c: .1, tx: .4, tz: .4 }); } }, 2);
  part('up', q => limb(q, L1, 2.9, D, A)); part('fo', q => limb(q, L2, 3.7, A, C, 1.2, 0, 1));
  part('to', q => { q.box(3.6, 1.8, 2.8, D, { y: .7, c: .4 }); for (const x of [-1.3, -.43, .43, 1.3]) q.box(.7, 2.2, .9, GM, { x, y: 2.3, z: -.3, c: .16 }).box(.62, 2.4, .8, C, { x: x * 1.1, y: 4.1, z: .2, c: .12, tx: .15, tz: .3, rx: .25 }); });
  return GEO = out;
}

export class Bulgasari extends Boss {
  build(m) {
    this.name = '불가사리'; this.coreN = '용광로'; this.coreX = 3; this.G = {}; Object.assign(this.cls, { r: 6, h: 25, eye: 15 });
    this.say = { iron: ['쇳물을 뿜습니다. 붉은 원 밖으로 피하세요\n열린 용광로를 맞히면 3배 피해', '쇳물 뿜기, 용광로 열림'], pull: ['쇠를 빨아들입니다\n건물 뒤로 숨거나 부스터로 벗어나세요', '빨아들이기, 용광로 열림'], slam: ['충격파가 옵니다\n빛나는 고리가 닿기 직전에 뛰어넘으세요', '충격파'], rage: ['불가사리 폭주, 공격이 빨라집니다\n용광로가 열릴 때 집중 공격하세요'] };
    const G = parts(), O = (k, t = m) => { const o = new THREE.Mesh(G[k], t); o.castShadow = o.receiveShadow = t === m; o.frustumCulled = false; return o; };
    this.hull = O('hip'); this.torso = O('chest'); this.torso.position.y = WY - HIPY; this.torso.rotation.order = 'YXZ'; this.coreM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }); this.core = O('core', this.coreM); this.core.position.copy(FUR); this.head = O('head'); this.head.position.set(0, 12.4, -5);
    this.doors = [1, -1].map(s => { const o = O('door' + s); o.position.set(s * 3.05, 3.3, -4.6); this.torso.add(o); return o; }); this.torso.add(this.core, this.head); this.hull.add(this.torso); this.root.add(this.hull);
    this.seg = new THREE.InstancedMesh(G.seg, m, SEGS); this.seg.frustumCulled = false; this.seg.castShadow = true; this.grip = O('grip'); this.grip.matrixAutoUpdate = false; this.torso.add(this.seg, this.grip); this.tk = REST.map(p => p.clone()); this.tg = REST.map(() => V()); this.curve = new THREE.CatmullRomCurve3(this.tk); this.tip = V(); this.tpos = Array.from({ length: SEGS + 1 }, () => V());
    this.legs = [1, -1].map((s, i) => { const l = { th: O('thigh'), sh: O('shin'), ft: O('foot'), s, p: V(), from: V(), to: V(), t: 1, knee: V(), hip: V(), g: i }; l.th.matrixAutoUpdate = l.sh.matrixAutoUpdate = false; this.root.add(l.th, l.sh, l.ft); return l; }); this.legs.forEach((l, i) => this.rest(i, l.p));
    this.limbs = ARM.map(o => { const g = { o, up: O('up'), fo: O('fo'), to: O('to'), H: o.H.clone(), D: o.D.clone(), E: V() }; for (const x of [g.up, g.fo, g.to]) { x.matrixAutoUpdate = false; this.torso.add(x); } return g; });
    this.hp = this.cls.hp = Math.round(this.hp * 2.8); this.bow = 0; this.turn = 0; this.op = 0; this.balls = []; this.pools = []; this.waves = []; this.fxG = [];
    const glow = (c1, o) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c1), transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    this.poolM = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), glow([1.5, .42, .06], .8), 24); this.waveM = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1.02, 1, 72, 1, true).translate(0, .5, 0), glow([1.6, .55, .1], .55), 4); for (const o of [this.poolM, this.waveM]) { o.count = 0; o.frustumCulled = false; this.root.add(o); }
  }
  dispose() { super.dispose(); this.coreM.dispose(); this.seg.dispose(); for (const o of [this.poolM, this.waveM]) { o.geometry.dispose(); o.material.dispose(); o.dispose(); } }
  rest(i, o) { const x = i ? -4 : 4; return o.set(this.pos.x + x * Math.cos(this.yaw), 0, this.pos.z - x * Math.sin(this.yaw)); }
  launch() { } // 드론은 태산만 부른다
  front(r, o) { const y = this.yaw + this.turn; return o.set(this.pos.x - Math.sin(y) * r, 0, this.pos.z - Math.cos(y) * r); }
  shake(p, r, k) { const m = this.B.me; if (m?.alive) { const q = m.pos.distanceTo(p); if (q < r) m.shake = Math.max(m.shake, k * (1 - q / r)); } }
  /* ---------- 평소 사격: 굴뚝에서 쇳덩이, 코에서 볼트 ---------- */
  // 손가락 유도탄: 두 손을 뻗어 손끝을 달군 뒤 여덟 손가락에서 한 발씩 번갈아 쏜다
  fingers(dt) {
    const B = this.B, fx = B.fx, F = this.fin; F.t += dt; const tip = (g, i, o) => o.set(FING[i], 5.3, .5).applyMatrix4(g.to.matrixWorld);
    if (F.t < AIMT) { for (const g of this.limbs) for (let i = 0; i < 4; i++) { tip(g, i, b); fx.add(b.x, b.y, b.z, 0, 0, 0, .05, .3 + F.t * .9, .3 + F.t * .9, 5, 1.6, .4, .8, 1, 1); } return; }
    if (F.i >= 8) { if (F.t > AIMT + 8 * .13 + .5) this.fin = null; return; } if (F.t < AIMT + F.i * .13) return;
    const g = this.limbs[F.i % 2], E = this.foes().filter(m => m.pos.distanceTo(this.pos) < 95), t = F.i < 3 && this.tgt?.alive ? this.tgt : E[Math.random() * E.length | 0]; tip(g, F.i >> 1, b); F.i++; if (!t) return;
    d.set(0, 1, 0).transformDirection(g.to.matrixWorld); d.x += rand(-.25, .25); d.y += rand(.1, .5); d.z += rand(-.25, .25); d.normalize(); B.shot('missile', b, d, 30, 15, 4, this, 4.5, t); fx.muzzle(b, d, 1.6); S.play('g-rocket', this.pos, .75, .85, .05);
  }
  fire(dt) {
    if (this.pat || this.stall > 0) this.fin = null; else if (this.fin) this.fingers(dt); else if ((this.tM -= dt * (1 + this.rage * .5)) <= 0 && this.tgt?.alive && this.tP > 3) { this.tM = 13; this.fin = { t: 0, i: 0 }; S.clang(this.pos, .9); }
    const B = this.B; if (this.pat) { this.tC = Math.max(this.tC, 1.5); this.tG = Math.max(this.tG, 1.8); } dt *= 1 + this.rage * .5; this.tC -= dt; this.tG -= dt; if (this.stall > 0) return;
    if ((this.look = (this.look || 0) - dt) <= 0) { this.look = .4; c.copy(this.pos).setY(17); this.tgt = this.target(120, c); c.y = 11; this.tgtG = this.target(48, c); }
    const T = this.tgt?.alive ? this.tgt : null; if (T && this.tC <= 0 && !this.pat) { this.tC = 4.4; for (const s of [-1, 1]) { b.set(s * 1.8, 17, 5).applyMatrix4(this.torso.matrixWorld); B.center(T, a); const w = Math.max(1.6, 5 - B.level * 1.4); d.set(a.x + T.vel.x * .5 + rand(-w, w), a.y - 1.6, a.z + T.vel.z * .5 + rand(-w, w)).sub(b).normalize(); B.shot('shell', b, d, 95, 42, 6.5, this, 3); B.fx.muzzle(b, UP, 3.6); B.fx.dust(b.x, b.y, b.z, 1.2); } B.fx.flash(b.x, b.y, b.z, 260, .16); S.play('g-boombig', this.pos, 1, .75); }
    const Q = this.tgtG?.alive ? this.tgtG : null; if (Q && !this.pat && this.tG < 1.6 && (this.mg = (this.mg || 0) - dt) <= 0) { this.mg = .1; if (this.tG <= 0) this.tG = 4; b.copy(this.tip); B.center(Q, a); d.set(a.x + rand(-1.7, 1.7), a.y + rand(-1.5, 1.5), a.z + rand(-1.7, 1.7)).sub(b); const l = d.length(); d.divideScalar(l); const t = B.hitMech(b, d, ray(b, d, l + 6), this.team, this), k = B.hitT; B.fx.tracer(b, d, k, bulletOf(this, B), .12); B.fx.muzzle(b, d, 1.1); S.play('g-enemy', this.pos, .8, .55, .05); if (t) { e.copy(b).addScaledVector(d, k); B.fx.spark(e.x, e.y, e.z, UP, 4, 1); B.dent(t, b, d, e, .5); B.hurt(t, 8, this, e, 'hit'); } }
  }
  /* ---------- 큰 패턴 ---------- */
  next(E) { const k = ['iron', 'pull', 'slam'][this.np++ % 3]; this[k + 'Go'](E); S.siren(); this.B.on.pattern?.(this, k); }
  run(P, dt) { this[P.k](P, dt); }
  // 쇳물 뿜기: 문을 열고 붉은 원마다 쇳물 덩이를 던진다. 떨어진 자리에는 잠시 웅덩이가 남는다
  ironGo(E) { const k = Math.min(10, 7 + Math.floor(E.length / 4)), L = []; for (let i = 0; i < k; i++) { const m = i === 0 && E.includes(this.B.me) ? this.B.me : E[i % E.length], r = i < E.length ? 1.5 : 11, x = m.pos.x + rand(-r, r) + m.vel.x * .4, z = m.pos.z + rand(-r, r) + m.vel.z * .4; L.push({ x, z, y: groundAt(x, z, m.pos.y + 1), t: 2.3 + i * .24 }); } this.pat = { k: 'iron', t: 0, L }; S.play('g-boombig', this.pos, .8, .5); }
  iron(P) {
    const B = this.B, fx = B.fx; let i = 0, left = 0; this.core.getWorldPosition(h); for (const o of P.L) {
      if (o.done) continue; left++; const k = P.t / o.t; M.makeScale(BR, 1, BR).setPosition(o.x, o.y + .14, o.z); this.ring.setMatrixAt(i, M); const r = BR * Math.min(1, k); M.makeScale(r, 1, r).setPosition(o.x, o.y + .12, o.z); this.disc.setMatrixAt(i++, M); const q = 1 - (o.t - P.t) / 1.15;
      if (q > 0) { if (!o.s) { o.s = 1; o.p = V().copy(h); S.incoming(o); S.play('g-rocket', this.pos, .8, .5, .05); fx.muzzle(h, d.set(o.x - h.x, 6, o.z - h.z).normalize(), 3); this.kick = .4; } const X = Math.min(1, q), H = 9 + Math.hypot(o.x - o.p.x, o.z - o.p.z) * .12; a.lerpVectors(o.p, o, X); a.y += Math.sin(X * Math.PI) * H; fx.add(a.x, a.y, a.z, 0, 0, 0, .06, 2.2, 1.9, 5, 1.7, .35, 1, 1, 1); fx.add(a.x + rand(-.4, .4), a.y, a.z + rand(-.4, .4), rand(-1, 1), rand(-3, 0), rand(-1, 1), rand(.3, .6), 1, .15, 3.6, 1, .2, .8, 1, 1, 1, 9); }
      if (P.t >= o.t) { o.done = 1; this.burst(o); this.pools.push({ x: o.x, y: o.y, z: o.z, t: 6 }); if (this.pools.length > 24) this.pools.shift(); }
    }
    this.ring.count = this.disc.count = i; if (i) this.ring.instanceMatrix.needsUpdate = this.disc.instanceMatrix.needsUpdate = true; this.ringM.opacity = .6 + .35 * Math.sin(P.t * 16); if (!left) { this.pat = null; }
  }
  // 빨아들이기: 앞쪽 부채꼴의 적을 코로 끌어당긴다. 가려져 있으면 안전하고, 코앞까지 끌려오면 물려 내던져진다
  pullGo(E) { this.pat = { k: 'pull', t: 0, m: E.includes(this.B.me) && Math.random() < .6 ? this.B.me : E.reduce((p, m) => (m.pos.distanceTo(this.pos) < p.pos.distanceTo(this.pos) ? m : p)), bit: new Map() }; S.charge(this.pos, PULL0); }
  pull(P, dt) {
    const B = this.B, fx = B.fx; if (P.t >= PULL1) { this.pat = null; return; } const on = P.t > PULL0; this.front(12, n); const y = this.yaw + this.turn; h.copy(this.tip);
    if (Math.random() < dt * (on ? 90 : 30)) { const g = y + rand(-1, 1), r = rand(9, on ? 46 : 20); a.set(h.x - Math.sin(g) * r, rand(.3, 7), h.z - Math.cos(g) * r); d.subVectors(h, a); const l = d.length(), t = Math.min(.9, l / 40); d.multiplyScalar(1 / t); fx.add(a.x, a.y, a.z, d.x, d.y, d.z, t, .25, .6, .62, .5, .4, .45, 0, 0, 0); } if (on && Math.random() < dt * 40) { const g = y + rand(-.9, .9), r = rand(8, 34); a.set(n.x - Math.sin(g) * r, .3, n.z - Math.cos(g) * r); d.subVectors(h, a).multiplyScalar(1.6); fx.add(a.x, a.y, a.z, d.x, d.y, d.z, .6, .16, .1, 3, 1.4, .4, 1, 1, 1); }
    if (!on) return; if ((P.w = (P.w || 0) - dt) <= 0) { P.w = .32; S.whoosh(this.pos); S.play('g-rocket', this.pos, .5, .4, .05); }
    for (const m of B.mechs) if (m.alive && m.team !== this.team) {
      const x = n.x - m.pos.x, z = n.z - m.pos.z, r = Math.hypot(x, z) || 1; if (r > 50 || m.kT > 0) continue; if (Math.abs(wrap(Math.atan2(-(m.pos.x - this.pos.x), -(m.pos.z - this.pos.z)) - y)) > 1.15) continue; B.center(m, a); if (!sees(h, a)) continue;
      const k = (m.siege ? .25 : 1) * (m.ground ? 1 : .4) * (92 - r * .7) * dt; m.vel.x += x / r * k; m.vel.z += z / r * k; if (m.me) m.shake = Math.max(m.shake, .22);
      if (r < 6.5 && !(P.bit.get(m) > P.t)) { P.bit.set(m, P.t + 1.6); B.hurt(m, 80, this, a, 'splash'); m.kD = m.kT = .5; m.kx = -x / r * 34; m.kz = -z / r * 34; m.vel.y = Math.max(m.vel.y, 5); fx.boom(a.x, a.y, a.z, .9); S.crash(m.me ? null : m.pos, 1); if (m.me) m.shake = 1; }
    }
  }
  // 충격파: 앞발로 바닥을 내려쳐 빛나는 고리를 퍼뜨린다. 뛰어넘거나 높은 곳에 있으면 맞지 않는다
  slamGo() { this.pat = { k: 'slam', t: 0, i: 0, n: this.mad ? 3 : 2 }; }
  slam(P) {
    const at = 1.7 + P.i * 1.7, r = at - P.t, fx = this.B.fx; if (P.i >= P.n) { if (P.t > at - 1) this.pat = null; return; } this.front(9, n); M.makeScale(9, 1, 9).setPosition(n.x, .14, n.z); this.ring.setMatrixAt(0, M); const q = 9 * clamp(1 - r / 1.6, .01, 1); M.makeScale(q, 1, q).setPosition(n.x, .12, n.z); this.disc.setMatrixAt(0, M); this.ring.count = this.disc.count = 1; this.ring.instanceMatrix.needsUpdate = this.disc.instanceMatrix.needsUpdate = true; this.ringM.opacity = .8;
    if (r > 0) return; P.i++; this.waves.push({ x: n.x, z: n.z, r: 3, hit: new Set() }); for (const s of [-1, 1]) fx.boom(n.x + s * 3 * Math.cos(this.yaw), .4, n.z - s * 3 * Math.sin(this.yaw), 1.1); fx.dust(n.x, 0, n.z, 7); fx.mark(n.x, .02, n.z, UP, 14); S.play('g-boombig', this.pos, 1, .6); S.land(n); this.shake(n, 60, 1.1);
    for (const m of this.foes()) { const l = Math.hypot(m.pos.x - n.x, m.pos.z - n.z); if (l < 9 && m.pos.y < 5) { this.B.center(m, a); this.B.hurt(m, 85 * (1 - l / 20), this, a, 'splash'); } }
  }
  after(dt) {
    const B = this.B, fx = B.fx; let i = 0; if (B.over) { this.pools.length = this.waves.length = 0; }
    this.pools = this.pools.filter(o => { o.t -= dt; const r = POOL * Math.min(1, (6 - o.t) * 4, Math.max(0, o.t) * 1.2); M.makeScale(r, 1, r).setPosition(o.x, o.y + .1, o.z); this.poolM.setMatrixAt(i++, M); if (Math.random() < dt * 5) { const g = rand(0, 6.28), q = Math.sqrt(Math.random()) * r; fx.add(o.x + Math.cos(g) * q, o.y + .2, o.z + Math.sin(g) * q, 0, rand(1.5, 4), 0, rand(.4, .9), .5, .1, 4, 1.2, .25, .7, 1, 1); } for (const m of B.mechs) if (m.alive && m.team !== this.team && m.pos.y < o.y + 1.2 && m.pos.y > o.y - 2 && Math.hypot(m.pos.x - o.x, m.pos.z - o.z) < r) { B.center(m, a); B.hurt(m, 30 * dt, this, a, 'burn'); } return o.t > 0; }); this.poolM.count = i; this.poolM.instanceMatrix.needsUpdate = true; i = 0;
    this.waves = this.waves.filter(w => { w.r += WAVE * dt; const f = clamp((WMAX - w.r) / 12, 0, 1); M.makeScale(w.r, .3 + 1.1 * f, w.r).setPosition(w.x, .05, w.z); this.waveM.setMatrixAt(i++, M); for (let j = 0; j < 3; j++) { const g = rand(0, 6.28); fx.add(w.x + Math.cos(g) * w.r, .3, w.z + Math.sin(g) * w.r, Math.cos(g) * 6, rand(1, 4), Math.sin(g) * 6, .5, .5, 1.6, .55, .45, .37, .35 * f, 0, 0, 2); }
      for (const m of B.mechs) if (m.alive && m.team !== this.team && !w.hit.has(m)) { const q = Math.hypot(m.pos.x - w.x, m.pos.z - w.z); if (Math.abs(q - w.r) > 1.2) continue; w.hit.add(m); if (m.pos.y > .9) continue; B.center(m, a); B.hurt(m, m.bot ? 30 : 50, this, a, 'splash'); m.kD = m.kT = .22; m.kx = (m.pos.x - w.x) / q * 16; m.kz = (m.pos.z - w.z) / q * 16; if (m.me) m.shake = Math.max(m.shake, .8); } return w.r < WMAX; }); this.waveM.count = i; this.waveM.instanceMatrix.needsUpdate = true;
  }
  danger(m) {
    if (m.team === this.team) return null; const P = this.pat, away = (o, r) => { const x = m.pos.x - o.x, z = m.pos.z - o.z, q = Math.hypot(x, z); return q < r && Math.abs(m.pos.y - o.y) < 5 ? [x / (q || 1), z / (q || 1)] : null; }; for (const o of this.pools) { const q = away(o, POOL + 1); if (q) return q; }
    if (P?.k === 'iron') for (const o of P.L) { if (o.done) continue; const q = away(o, BR + 1.6); if (q) return q; } if (P?.k === 'pull') return away(this.pos, 40); if (P?.k === 'slam') { this.front(9, n); return away(n, 11); } return null;
  }
  update(dt) {
    super.update(dt); this.after(dt); const fx = this.B.fx, k = this.alive && !this.B.over && (this.stall > 0 || this.pat?.k === 'iron' || this.pat?.k === 'pull') ? 1 : 0; const was = this.op; this.op += clamp(k - this.op, -dt * 2.2, dt * 3); if (k && was < .05 && this.op >= .05) S.play('g-boom', this.pos, .7, .5);
    if (!this.alive) return; this.coreM.color.setScalar((this.hurt > 0 ? 1.5 : 1) * (.55 + this.op * .9 + .1 * Math.sin(this.sway * 5))); if (this.op > .5 && Math.random() < dt * 22) { this.core.getWorldPosition(a); this.front(1, d).sub(this.pos); fx.add(a.x + rand(-2, 2), a.y + rand(-2, 2), a.z + rand(-2, 2), d.x * rand(3, 8), rand(0, 5), d.z * rand(3, 8), rand(.4, .9), .5, .1, 4, 1.4, .3, .9, 1, 1, 1, 6); }
    if (Math.random() < dt * (5 + this.rage * 8)) { a.set([-4.9, -1.9, 1.9, 4.9][Math.random() * 4 | 0], 16.6, 5).applyMatrix4(this.torso.matrixWorld); fx.add(a.x, a.y, a.z, rand(-.6, .6), rand(3, 5), rand(-.6, .6), rand(1.4, 2.4), .9, 3.4, .1, .09, .085, .4, 0, 0, .6); } // 굴뚝 연기
  }
  pose(dt) {
    const k = this.alive ? 0 : sm((this.fall - .5) / 2), hop = Math.max(...this.legs.map(l => l.p.y)), P = this.pat; this.squat = (this.squat || 0) + ((this.stall > 0 ? 2.8 : P?.k === 'slam' ? 1 : 0) - (this.squat || 0)) * Math.min(1, dt * 2.5); this.sway += dt;
    this.hull.position.set(this.pos.x, HIPY - .3 - hop * .1 - this.squat - k * 5.4, this.pos.z); this.hull.rotation.set(k * .3, this.yaw, clamp((this.legs[0].p.y - this.legs[1].p.y) * .022, -.07, .07), 'YXZ');
    let aim = null; if (this.alive) { if (P?.k === 'pull') aim = P.t < PULL0 + .4 && P.m.alive ? P.m.pos : null; else if (P?.k !== 'slam' && this.tgt?.alive) aim = this.tgt.pos; } if (aim || !P) { const ty = aim ? clamp(wrap(Math.atan2(-(aim.x - this.pos.x), -(aim.z - this.pos.z)) - this.yaw), -2.2, 2.2) : 0, w = (P ? 2 : .7) * dt; this.turn += clamp(wrap(ty - this.turn), -w, w); }
    const hit = P?.k === 'slam' && P.i < P.n ? 1.7 + P.i * 1.7 - P.t : 9, post = P?.k === 'slam' && P.i > 0 ? P.t - (1.7 + (P.i - 1) * 1.7) : 9, dn = hit < .16 || post < .45, bow = this.stall > 0 ? .3 : dn ? .55 : hit < 1.2 ? -.22 : P?.k === 'pull' ? .16 : P?.k === 'iron' ? -.08 : .03; this.bow += (bow - this.bow) * Math.min(1, dt * (dn ? 15 : 4)); this.st = dn ? 2 : hit < 1.2 ? 1 : 0;
    this.torso.rotation.set(-this.bow - k * .6, this.turn, Math.sin(this.sway * .7) * .014); this.head.rotation.x = this.bow * .6 + Math.sin(this.sway * .9) * .03 - .06; this.head.rotation.y = Math.sin(this.sway * .5) * .06; this.core.visible = this.alive; const od = sm(this.op) * 2.1; this.doors.forEach((o, i) => o.rotation.y = i ? od : -od); this.mat.color.setScalar(this.alive ? (this.hurt > 0 ? 1.3 : 1) : 1 - k * .65); this.hull.updateMatrixWorld(true); this.inv = (this.inv || new THREE.Matrix4()).copy(this.torso.matrixWorld).invert();
    for (const g of this.limbs) this.reach(g, dt); this.trunk(dt); this.body.set(this.pos.x, this.hull.position.y + 4, this.pos.z);
    n.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); for (const l of this.legs) {
      l.hip.set(l.s * 3.2, 0, .6).applyMatrix4(this.hull.matrixWorld); a.copy(l.p); a.y += 1.3; u.subVectors(a, l.hip); const D = clamp(u.length(), 2, TH + SH - .05); u.normalize(); b.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).addScaledVector(n, l.s * .3); v.copy(b).addScaledVector(u, -b.dot(u)).normalize(); const x = (TH * TH - SH * SH + D * D) / (2 * D), y = Math.sqrt(Math.max(0, TH * TH - x * x)); l.knee.copy(l.hip).addScaledVector(u, x).addScaledVector(v, y);
      const set = (o, p, q) => { const Y = b.subVectors(p, q).normalize(), X = e.copy(n).addScaledVector(Y, -n.dot(Y)).normalize(), Z = c.crossVectors(X, Y); o.matrix.makeBasis(X, Y, Z).setPosition(p); }; set(l.th, l.hip, l.knee); set(l.sh, l.knee, a); l.ft.position.copy(l.p); l.ft.rotation.set(-l.p.y * .08, this.yaw, 0, 'YXZ');
    }
    this.root.updateMatrixWorld(true); this.eye.copy(this.body); this.hits();
  }
  // 팔 하나를 손 자리(H)와 손끝 방향(D)에 맞춰 굽힌다. 상체 기준
  reach(g, dt) {
    const o = g.o, s = o.s, B0 = this.B; h.copy(o.H); d.copy(o.D); let sp = 4; h.y += Math.sin(this.sway * .9 + s) * .35; h.z += Math.sin(this.sway * .6 + s * 1.6) * .5;
    if (!this.alive) { h.set(s * 7, -4, -4); d.set(0, -1, -.3); sp = 2; } else if (this.stall > 0) { h.set(s * 7.4, -2.6, -5.5); d.set(s * -.1, -.8, -.6); } else if (this.st === 1) { h.set(s * 5.4, 19, -3); d.set(s * -.1, .9, -.4); sp = 6; } else if (this.st === 2) { h.set(s * 3.8, -2.6, -8.4); d.set(0, -.8, -.6); sp = 22; } else if (this.fin && this.tgt) { B0.center(this.tgt, a); a.applyMatrix4(this.inv).sub(o.S).normalize(); a.z = Math.min(a.z, -.55); a.normalize(); h.copy(o.S).addScaledVector(a, 10.5); h.x += s * 1.2; h.y += 1.5; d.copy(a); d.y += .25; sp = 7; } else if (this.op > .3) { h.set(s * 10.5, 2.4, -3.6); d.set(s * .3, .1, -1); }
    d.normalize(); const q = Math.min(1, dt * sp); g.H.lerp(h, q); g.D.lerp(d, q).normalize(); u.subVectors(g.H, o.S); const D = clamp(u.length(), 2, L1 + L2 - .05); u.normalize(); v.copy(o.P).addScaledVector(u, -o.P.dot(u)).normalize(); const x = (L1 * L1 - L2 * L2 + D * D) / (2 * D), y = Math.sqrt(Math.max(0, L1 * L1 - x * x)); g.E.copy(o.S).addScaledVector(u, x).addScaledVector(v, y); a.copy(o.S).addScaledVector(u, D);
    const set = (m, p, Y) => { const Z = c.set(0, .3, 1).addScaledVector(Y, -c.dot(Y)).normalize(), X = e.crossVectors(Y, Z); m.matrix.makeBasis(X, Y, Z).setPosition(p); m.matrixWorldNeedsUpdate = true; }; set(g.up, o.S, b.subVectors(g.E, o.S).normalize()); set(g.fo, g.E, b.subVectors(a, g.E).normalize()); set(g.to, a, g.D);
  }
  // 코: 여섯 점을 지나는 곡선에 마디를 놓는다. 빨아들일 때는 노린 쪽으로 곧게 뻗는다
  trunk(dt) {
    const P = this.pat, T = this.tg, k = this.sway; REST.forEach((p, i) => { const w = i / 5; T[i].copy(p); T[i].x += Math.sin(k * 1.1 - i * .7) * .9 * w; T[i].y += Math.sin(k * .8 - i * .5) * .5 * w; }); let sp = 4;
    if (!this.alive || this.stall > 0) T.forEach((p, i) => p.set(0, 11.6 - i * 2.1, -7.7 - Math.sin(i * .6) * 1.4)); else if (P?.k === 'pull') { if (P.m.alive) this.B.center(P.m, a); else this.front(30, a); a.applyMatrix4(this.inv).sub(REST[0]).normalize(); a.z = Math.min(a.z, -.4); a.normalize(); const w = P.t > PULL0 ? .22 : 0; T.forEach((p, i) => { p.copy(REST[0]).addScaledVector(a, i * (P.t > PULL0 ? 2.1 : 1.5)); p.y += Math.sin(i / 5 * 3.14) * (P.t > PULL0 ? .6 : 3); p.x += Math.sin(k * 26 - i) * w * i / 5; }); sp = 6; } else if (this.st === 1) T.forEach((p, i) => p.set(0, 11.6 + i * 1.7, -7.7 - Math.sin(i * .55) * 3)); else if (this.tgtG?.alive && this.tG < 1.6 && !P) { this.B.center(this.tgtG, a); a.applyMatrix4(this.inv).sub(T[4]).normalize(); T[5].copy(T[4]).addScaledVector(a, 2.2); sp = 8; }
    const q = Math.min(1, dt ? dt * sp : 1); this.tk.forEach((p, i) => p.lerp(T[i], q)); for (let i = 0; i <= SEGS; i++) this.curve.getPoint(i / SEGS, this.tpos[i]);
    for (let i = 0; i < SEGS; i++) { const p = this.tpos[i], w = 2 - i / SEGS * .85, Y = b.subVectors(this.tpos[i + 1], p), L = Y.length(); Y.divideScalar(L || 1); const Z = c.set(0, .4, 1).addScaledVector(Y, -c.dot(Y)).normalize(), X = e.crossVectors(Y, Z); M.makeBasis(X, Y, Z); if (i === SEGS - 1) this.grip.matrix.copy(M).setPosition(this.tpos[SEGS]); M.scale(v.set(w, L, w)).setPosition(p); this.seg.setMatrixAt(i, M); } this.seg.instanceMatrix.needsUpdate = true; this.grip.matrixWorldNeedsUpdate = true;
  }
  // 맞는 자리: 공 여러 개로 몸을 덮는다
  hits() {
    let i = 0; const put = (p, r, m) => { const o = this.balls[i] || (this.balls[i] = { p: V() }); o.p.copy(p); o.r = r; o.n = m; i++; }, W = this.torso.matrixWorld, at = (x, y, z, r, m = 'body') => put(v.set(x, y, z).applyMatrix4(W), r, m);
    at(0, 3.6, 1, 5); at(3.2, 9.4, .6, 2.9); at(-3.2, 9.4, .6, 2.9); at(0, 9.4, .4, 3); at(6.6, 9.4, .6, 2.8); at(-6.6, 9.4, .6, 2.8); at(0, 12.8, -5, 2.7); at(-2.4, 14, 4, 2.2); at(2.4, 14, 4, 2.2); if (this.op > .5) at(FUR.x, FUR.y, FUR.z + .9, 3.1, 'core');
    for (const l of this.legs) for (let j = 0; j < 3; j++) { put(v.lerpVectors(l.hip, l.knee, (j + .5) / 3), 2, 'leg'); put(v.lerpVectors(l.knee, l.p, (j + .5) / 3), 1.8, 'leg'); } this.tip.set(0, 1.2, 0).applyMatrix4(this.grip.matrixWorld);
    for (const g of this.limbs) { a.setFromMatrixPosition(g.up.matrixWorld); b.setFromMatrixPosition(g.fo.matrixWorld); c.setFromMatrixPosition(g.to.matrixWorld); d.set(0, 3.4, 0).applyMatrix4(g.to.matrixWorld); for (let j = 1; j < 4; j++) { put(v.lerpVectors(a, b, j / 3), 1.7, 'arm'); put(v.lerpVectors(b, c, j / 3), 2.1, 'arm'); } put(d, 1.8, 'arm'); } for (let j = 2; j <= SEGS; j += 2) put(v.copy(this.tpos[j]).applyMatrix4(W), .95, 'arm'); this.balls.length = i;
  }
  ray(o, dir, max) {
    b.subVectors(this.body, o); const l = b.dot(dir); if (b.lengthSq() - l * l > 700) return null; let t = max, part = null;
    for (const s of this.balls) { a.subVectors(o, s.p); const B = a.dot(dir), q = B * B - a.lengthSq() + s.r * s.r; if (q < 0) continue; const w = Math.sqrt(q), k = Math.max(0, -B - w); if (k < t && -B + w > 0) { t = k; part = s.n; } } this.hitT = t; this.part = part; return part;
  }
  dist(p) { let r = 1e9; for (const s of this.balls) r = Math.min(r, s.p.distanceTo(p) - s.r); return Math.max(0, r); }
  dentParts() { return this.dp ||= [this.hull, this.torso, this.head, ...this.legs.flatMap(l => [l.th, l.sh, l.ft]), ...this.limbs.flatMap(g => [g.up, g.fo, g.to])].map(o => [o, o.geometry]); }
}
