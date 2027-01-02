// 보스 '태산': 도로를 꽉 채우는 네 발 보행 병기. 정해진 길을 따라 걸으며 싸운다
import * as THREE from 'three';
import { Builder, col } from './geo.js';
import { ROUTE } from './gangnam.js';
import { WIDE, bentRoute } from './wide.js';
import { drone } from './drones.js';
import { sees, ray, groundAt } from './world.js';
import { bulletOf } from './fx.js';
import * as S from './sound.js';

const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), d = V(), u = V(), v = V(), n = V(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
const HIP = [[4.6, 4.6], [-4.6, 4.6], [4.6, -4.6], [-4.6, -4.6]], REST = [[7.9, 7.6], [-7.9, 7.6], [7.9, -7.6], [-7.9, -7.6]], TH = 9.6, SH = 13.4, BODY = 15.2;
const rand = (x, y) => x + Math.random() * (y - x), clamp = (x, l, h) => Math.max(l, Math.min(h, x)), wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
let R = ROUTE, LEN = []; export let TOTAL = 0;
// 맵에 맞춰 길을 바꾼다: 가로(kx)와 세로(kz) 배율
export function setRoute(map, kx = 1, kz = 1) { R = WIDE[map] ? bentRoute(map) : ROUTE.map(([x, z]) => [x * kx, z * kz]); LEN = []; let s = 0; R.forEach((p, i) => { if (i) s += Math.hypot(p[0] - R[i - 1][0], p[1] - R[i - 1][1]); LEN.push(s); }); TOTAL = s; }
setRoute();
// 길 가운데에서 옆으로 k만큼 벗어난 자리. 꺾인 길에서도 늘 길을 가로지르는 쪽이다
const _p = new THREE.Vector3(), _q = new THREE.Vector3(); export function routeOff(s, k, o) { routeAt(s - 1, _p); routeAt(s + 1, _q); const x = _q.x - _p.x, z = _q.z - _p.z, l = Math.hypot(x, z) || 1; routeAt(s, o); o.x -= z / l * k; o.z += x / l * k; return o; }
export function routeAt(s, o) { s = clamp(s, 0, TOTAL); let i = 1; while (i < LEN.length - 1 && LEN[i] < s) i++; const t = (s - LEN[i - 1]) / (LEN[i] - LEN[i - 1]), p = R[i - 1], q = R[i]; return o.set(p[0] + (q[0] - p[0]) * t, 0, p[1] + (q[1] - p[1]) * t); }

const MA = col('#6d7274', 1.25), SU = col('#90908a', 1.25), GU = col('#4b5055', 1.2), DA = col('#25282c', 1.2), ST = col('#a0a6aa', 1.3), HAZ = col('#c79a3a', 1.3), EYE = col('#ff5a2a', 6), CORE = col('#6fe8ff', 6);
function parts() {
  const out = {}, part = (k, f) => { const q = new Builder(.3); q.hull = true; q.tile = 3; f(q); out[k] = q.geometry(); };
  part('body', q => {
    q.box(7.4, 3, 11.5, MA, { c: .5, tx: .86, tz: .92 }).box(5, 1.6, 8.6, GU, { y: -2, c: .3 }).box(5.4, 1.5, 6.4, SU, { y: 2.1, z: .6, c: .35, tx: .8, tz: .85 });
    q.box(4.2, 2.6, 3.4, MA, { y: .4, z: -6.6, c: .45, tx: .75, rx: .1 }).box(3, 1, 1.6, SU, { y: -.9, z: -8, c: .25, rx: .2 }).box(2.6, .3, .3, EYE, { y: .9, z: -8.25, c: .04, rx: .1 }).box(.5, .5, .4, EYE, { y: -.1, z: -8.3, c: .08 });
    q.box(4.6, 2.2, 2.6, GU, { y: .2, z: 6.4, c: .3 });
    q.both(s => {
      q.box(1.3, 2.4, 8.4, SU, { x: s * 3.9, y: .3, c: .3, rz: s * .1, tz: .85 }).box(.4, .5, 7.4, HAZ, { x: s * 4.5, y: 1.2, c: .08 });
      for (const z of [-4.6, 4.6]) q.cyl(1.7, 1.7, 2.1, ST, { x: s * 4.4, y: -.8, z, ry: Math.PI / 2, n: 16 });
      for (let i = 0; i < 4; i++) q.box(1.5, .16, .9, DA, { x: s * 1.5, y: 1.2 - i * .36, z: 7.75, c: .03, rx: -.4 }); q.cyl(.5, .7, 1.4, DA, { x: s * 1.3, y: -.7, z: 7.9, n: 12 });
      for (let i = 0; i < 4; i++) q.cyl(.13, .13, 3.6, i % 2 ? HAZ : ST, { x: s * (1.1 + i * .34), y: -2.5, z: -4.6, rx: .5, n: 7 }); q.cyl(.05, .09, 5, ST, { x: s * 1.9, y: 5, z: 4, up: 1, n: 5 });
      q.box(1.7, 1.5, 3, GU, { x: s * 2.7, y: 2.5, z: 3.6, c: .2 }); for (let i = 0; i < 6; i++) q.cyl(.24, .24, .12, DA, { x: s * (2.2 + (i % 3) * .5), y: 2.2 + (i / 3 | 0) * .6, z: 2.06, n: 10 });
    });
    q.cyl(1.5, 1.7, .7, DA, { y: 3.1, z: 3, up: 1, n: 16 });
  });
  part('core', q => { q.cyl(1.05, 1.05, .8, CORE, { up: 1, n: 14, cap: CORE }); for (let i = 0; i < 4; i++) q.box(.3, 1.5, .5, HAZ, { x: Math.cos(i * 1.571) * 1.35, z: Math.sin(i * 1.571) * 1.35, ry: -i * 1.571 + 1.571, c: .06 }); });
  part('turret', q => { q.cyl(1.5, 1.7, .6, GU, { up: 1, n: 14 }).box(2.5, 1.4, 3, MA, { y: .9, z: .2, c: .28, tx: .8 }).box(1.2, .5, 1.4, SU, { y: 1.7, z: .2, c: .12 }); });
  part('gun', q => q.both(s => { q.cyl(.34, .44, 5.2, ST, { x: s * .75, z: -3.4, n: 12 }).cyl(.56, .56, 1.1, GU, { x: s * .75, z: -5.7, n: 12, cap: DA }).box(.9, .9, 1.8, GU, { x: s * .75, z: -1, c: .14 }).cyl(.6, .6, .16, HAZ, { x: s * .75, z: -5.1, n: 12 }); }));
  part('belly', q => { q.cyl(.8, .8, .6, GU, { up: 1, n: 12 }).box(1.1, .8, 1.6, SU, { y: -.6, c: .14 }); for (let i = 0; i < 4; i++) q.cyl(.09, .09, 2.2, ST, { x: (i % 2 - .5) * .36, y: -.6 + ((i / 2 | 0) - .5) * .36, z: -1.8, n: 7 }); });
  part('thigh', q => { q.box(1.5, TH, 1.7, GU, { y: -TH / 2, c: .25 }).box(2.3, TH * .74, 2.5, MA, { y: -TH * .46, c: .4, tx: 1.15, tz: 1.1 }).box(.5, TH * .5, 2.7, HAZ, { y: -TH * .5, c: .1 }).cyl(1.35, 1.35, 2.6, ST, { y: -TH, ry: 0, n: 16 }); q.both(s => q.cyl(.2, .2, TH * .6, ST, { z: s * 1.5, y: -TH * .55, up: 1, n: 8 })); });
  part('shin', q => { q.box(1.2, SH, 1.3, GU, { y: -SH / 2, c: .2 }).box(2.2, SH * .5, 2.2, SU, { y: -SH * .36, c: .4, tx: 1.1, tz: 1.1 }).box(1.7, SH * .32, 1.7, MA, { y: -SH * .74, c: .3, tx: 1.15, tz: 1.15 }).cyl(.95, .95, 2, ST, { y: -SH + .3, n: 12 }); q.both(s => q.cyl(.16, .16, SH * .55, HAZ, { z: s * 1.25, y: -SH * .55, up: 1, n: 7 })); });
  part('foot', q => { q.cyl(1.1, 2, 1, GU, { y: .7, up: 1, n: 8 }).cyl(2.2, 2.4, .5, DA, { y: .25, up: 1, n: 8 }); for (let i = 0; i < 4; i++) q.box(.9, .7, 1.5, SU, { x: Math.sin(i * 1.571 + .78) * 1.9, y: .5, z: Math.cos(i * 1.571 + .78) * 1.9, ry: i * 1.571 + .78, c: .14 }); });
  return out;
}

export class Boss {
  constructor(scene, mat, battle, team, size) {
    this.B = battle; this.team = team; this.boss = true; this.name = '태산'; this.bot = true; this.kills = this.deaths = this.dealt = 0; this.cls = { id: 'boss', name: '보스', r: 6, h: 20, hp: 0, eye: 15 };
    this.hp = this.cls.hp = team ? 3400 * size - 800 : 2500 + 2900 * size; // AI끼리 붙여 승률이 반반 가까이 되도록 맞춘 값
    this.alive = true; this.safe = 0; this.s = 0; this.pos = routeAt(0, V()); this.vel = V(); this.yaw = -Math.PI / 2; this.pitch = 0; this.body = V(); this.eye = V(); this.spot = 99; this.hurt = 0; this.stall = 0; this.stage = 3; this.fall = 0; this.ai = {};
    this.tC = 5; this.tM = 9; this.tG = 2; this.gA = 0; this.turn = 0; this.kick = 0; this.sway = 0; this.q = 0;
    this.root = new THREE.Group(); const m = this.mat = mat.clone(); this.build(m); scene.add(this.root); this.pose(0);
    // 패턴: 도로 레이저, 바닥 예고 포격. 바닥 표시는 붉은 띠와 원으로 보여 준다
    this.tP = 14; this.np = 0; this.pat = null; this.rage = 0; m.emissive.setRGB(0, 0, 0); m.emissiveMap = m.map;
    const red = o => new THREE.MeshBasicMaterial({ color: o.c, transparent: true, opacity: o.o, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.strip = this.band(red({ c: new THREE.Color(1, .05, .02), o: .5 }), scene);
    this.ringM = red({ c: new THREE.Color(1, .16, .06), o: .9 }); this.fillM = red({ c: new THREE.Color(1, .04, .02), o: .4 }); const RG = new THREE.RingGeometry(.9, 1, 40).rotateX(-Math.PI / 2), FG = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
    this.ring = new THREE.InstancedMesh(RG, this.ringM, 12); this.disc = new THREE.InstancedMesh(FG, this.fillM, 12); for (const o of [this.ring, this.disc]) { o.count = 0; o.frustumCulled = false; scene.add(o); }
  }
  build(m) {
    const G = parts(), O = k => { const o = new THREE.Mesh(G[k], m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; };
    this.hull = O('body'); this.core = O('core'); this.core.position.set(0, 3.7, 3); this.turret = O('turret'); this.turret.position.set(0, 3.1, -1.6); this.gun = O('gun'); this.gun.position.set(0, 1, -.8); this.turret.add(this.gun); this.belly = O('belly'); this.belly.position.set(0, -3, -3.4); this.hull.add(this.core, this.turret, this.belly); this.root.add(this.hull);
    this.legs = REST.map((r, i) => { const l = { th: O('thigh'), sh: O('shin'), ft: O('foot'), p: V(), from: V(), to: V(), t: 1, knee: V(), hip: V(), g: i === 0 || i === 3 ? 0 : 1 }; l.th.matrixAutoUpdate = l.sh.matrixAutoUpdate = false; this.root.add(l.th, l.sh, l.ft); return l; });
    this.legs.forEach((l, i) => this.rest(i, l.p)); this.G = G;
  }
  // 길 모양의 붉은 띠
  band(mat, scene) {
    const o = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 6), 3)), mat), ix = []; for (let i = 0; i < SEG; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); o.geometry.setIndex(ix); o.frustumCulled = false; o.visible = false; scene.add(o); return o;
  }
  lay(strip, L) { const A = strip.geometry.attributes.position; for (let i = 0; i <= SEG; i++) { const p = L[Math.max(0, i - 1)], q = L[Math.min(SEG, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l * LW, nz = (q[0] - p[0]) / l * LW; A.setXYZ(i * 2, L[i][0] + nx, .12, L[i][1] + nz); A.setXYZ(i * 2 + 1, L[i][0] - nx, .12, L[i][1] - nz); } A.needsUpdate = true; }
  dispose() { for (const o of [this.root, this.strip, this.ring, this.disc]) o.removeFromParent(); for (const o of [this.strip, this.ring, this.disc]) { o.geometry.dispose(); o.material.dispose(); } this.B.drones = this.B.drones.filter(o => o.owner !== this); for (const k in this.G) this.G[k].dispose(); this.mat.dispose(); }
  rest(i, o) { const r = REST[i], s = Math.sin(this.yaw), k = Math.cos(this.yaw), z = -r[1]; return o.set(this.pos.x + r[0] * k + z * s, 0, this.pos.z - r[0] * s + z * k); }
  update(dt) {
    const B = this.B, fx = B.fx; this.hurt = Math.max(0, this.hurt - dt); this.kick = Math.max(0, this.kick - dt * 2);
    this.pattern(dt); const hot = this.alive ? this.rage * (.5 + .2 * Math.sin(this.sway * 7)) : 0; this.mat.emissive.setRGB(hot * .75, hot * .05, hot * .01);
    if (!this.alive) { this.fall += dt; if (this.fall < 3.4 && (this.q -= dt) <= 0) { this.q = .16; const l = this.body; fx.boom(l.x + rand(-6, 6), l.y + rand(-4, 4), l.z + rand(-6, 6), rand(.8, 1.7)); S.play('g-boom', l, 1, .7, .05); } this.pose(dt); return; }
    // 이동: 체력이 1/3씩 깎일 때마다 잠시 주저앉는다
    if (this.hp < this.cls.hp * (this.stage - 1) / 3 && this.stage > 1) { this.stage--; this.stall = 7; this.pat = null; this.tP = 9; if (this.stage === 1) this.tR = 7; B.on.stage?.(this); S.play('g-boombig', this.pos, 1, .6); fx.boom(this.body.x, this.body.y, this.body.z, 2); }
    this.stall = Math.max(0, this.stall - dt); let near = 0; for (const m of B.mechs) if (m.alive && m.team === this.team && Math.hypot(m.pos.x - this.pos.x, m.pos.z - this.pos.z) < 42) near++;
    this.alone = !near; const sp = this.stall > 0 ? 0 : near ? 1.18 : .55; if (this.rage > .5) this.s += sp * dt * .2; if (this.tR && (this.tR -= dt) <= 0) { this.tR = 0; this.mad = 1; S.siren(); S.play('g-boombig', null, .9, .55); fx.boom(this.body.x, this.body.y + 3, this.body.z, 2.4); if (B.me) B.me.shake = 1; this.launch(8); B.on.pattern?.(this, 'rage'); } if (this.mad) { this.rage = Math.min(1, this.rage + dt * .8); if (Math.random() < dt * 16) fx.add(this.body.x + rand(-4, 4), this.body.y + rand(-1, 3), this.body.z + rand(-6, 6), rand(-1, 1), rand(4, 9), rand(-1, 1), rand(.6, 1.2), .3, 1.4, 5, 1.5, .3, .6, 1, 1); }
    this.s += sp * dt * Math.max(1, TOTAL / 327); /* 길이 길어도 도착까지 걸리는 시간은 같다 */ routeAt(this.s, a); routeAt(this.s + 6, b); this.vel.subVectors(a, this.pos).divideScalar(Math.max(dt, .001)); this.pos.copy(a); const ty = Math.atan2(-(b.x - a.x), -(b.z - a.z)); if (this.s < TOTAL - 7) this.yaw += clamp(wrap(ty - this.yaw), -.16 * dt, .16 * dt);
    // 걸음: 대각선 두 발씩 번갈아 옮긴다
    for (const g of [0, 1]) if (!this.legs.some(l => l.t < 1)) { let far = 0; this.legs.forEach((l, i) => { if (l.g === g) far = Math.max(far, this.rest(i, a).distanceTo(l.p)); }); if (far > 2.3) this.legs.forEach((l, i) => { if (l.g === g) { l.from.copy(l.p); this.rest(i, l.to).addScaledVector(this.vel, 2.3); l.t = 0; } }); }
    for (const l of this.legs) if (l.t < 1) { l.t = Math.min(1, l.t + dt / 1.25); const k = l.t * l.t * (3 - 2 * l.t); l.p.lerpVectors(l.from, l.to, k).setY(Math.sin(l.t * Math.PI) * 3.4); if (l.t >= 1) this.stomp(l.p); }
    this.fire(dt); this.pose(dt); if (this.s >= TOTAL) B.finishBoss(false);
  }
  stomp(p) {
    const B = this.B; B.fx.dust(p.x, 0, p.z, 3.4); B.fx.dust(p.x, 0, p.z, 2.4); S.land(p); S.play('g-boom', p, .55, .45); const me = B.me; if (me?.alive) { const r = me.pos.distanceTo(p); if (r < 45) me.shake = Math.max(me.shake, .75 * (1 - r / 45)); }
    B.fx.mark(p.x, .02, p.z, UP, 6); for (const m of B.mechs) if (m.alive && m.team !== this.team && m.pos.y < 4) { const r = m.pos.distanceTo(p); if (r < 5.5) { B.hurt(m, 60 * (1 - r / 9), this, null, 'splash'); m.vel.x += (m.pos.x - p.x) * 3; m.vel.z += (m.pos.z - p.z) * 3; } }
  }
  target(max, o) { let best = null, q = max; for (const m of this.B.mechs) if (m.alive && m.team !== this.team) { const r = m.pos.distanceTo(this.pos); if (r < q && !(m.low && r > 30)) { this.B.center(m, a); if (sees(o, a)) { q = r; best = m; } } } return best; }
  fire(dt) {
    const B = this.B; if (this.pat?.k === 'laser') { this.tC = Math.max(this.tC, 1.5); this.turn *= 1 - Math.min(1, dt * 2); } dt *= 1 + this.rage * .5; this.tC -= dt; this.tM -= dt; this.tG -= dt; if (this.stall > 0) return; c.set(0, 4.6, -1.6).applyMatrix4(this.hull.matrixWorld);
    if ((this.look = (this.look || 0) - dt) <= 0) { this.look = .4; this.tgt = this.target(120, c); d.set(0, -4.4, -3.4).applyMatrix4(this.hull.matrixWorld); this.tgtG = this.target(48, d); }
    const T = this.tgt?.alive ? this.tgt : null; if (T) { B.center(T, a); const y = wrap(Math.atan2(-(a.x - c.x), -(a.z - c.z)) - this.yaw); this.turn += clamp(wrap(y - this.turn), -.9 * dt, .9 * dt); this.gA = clamp(Math.atan2(a.y - c.y, Math.hypot(a.x - c.x, a.z - c.z)), -.9, .4);
      if (this.tC <= 0 && Math.abs(wrap(y - this.turn)) < .1) { this.tC = 4.4; this.kick = 1; for (const s of [-.75, .75]) { b.set(s, 0, -6.4).applyMatrix4(this.gun.matrixWorld); const w = Math.max(1.6, 5 - this.B.level * 1.4); d.set(a.x + T.vel.x * .5 + rand(-w, w), a.y - 1.6, a.z + T.vel.z * .5 + rand(-w, w)).sub(b).normalize(); B.shot('shell', b, d, 95, 42, 6.5, this, 3); B.fx.muzzle(b, d, 3.4); } B.fx.flash(b.x, b.y, b.z, 260, .16); S.play('g-boombig', this.pos, 1, .8); } }
    const Gt = this.tgtG?.alive ? this.tgtG : null; if (Gt && this.tG < 1.6 && (this.mg = (this.mg || 0) - dt) <= 0) { this.mg = .1; if (this.tG <= 0) this.tG = 4; b.set(0, -.6, -2.9).applyMatrix4(this.belly.matrixWorld); B.center(Gt, a); d.set(a.x + rand(-1.7, 1.7), a.y + rand(-1.5, 1.5), a.z + rand(-1.7, 1.7)).sub(b); const l = d.length(); d.divideScalar(l); const h = B.hitMech(b, d, l + 6, this.team, this); B.fx.tracer(b, d, h ? B.hitT : l + 3, bulletOf(this, B), .12); B.fx.muzzle(b, d, 1.2); S.play('g-enemy', this.pos, .8, .55, .05); if (h) { e2.copy(b).addScaledVector(d, B.hitT); B.fx.spark(e2.x, e2.y, e2.z, UP, 4, 1); B.dent(h, b, d, e2, .5); B.hurt(h, 8, this, e2, 'hit'); } }
    if (this.tM <= 0 && T) { this.tM = 15; this.salvo = 10; } if (this.salvo > 0 && (this.sv = (this.sv || 0) - dt) <= 0) { this.sv = .13; const s = this.salvo-- % 2 ? 1 : -1, E = B.mechs.filter(m => m.alive && m.team !== this.team && m.pos.distanceTo(this.pos) < 90), t = E[Math.floor(Math.random() * E.length)]; b.set(s * 2.7, 3.2, 1.6).applyMatrix4(this.hull.matrixWorld); d.set(rand(-.5, .5), 1, rand(-.5, .5)).normalize(); B.shot('missile', b, d, 30, 15, 4, this, 4.5, t); B.fx.muzzle(b, d, 1.6); S.play('g-rocket', this.pos, .7, .8); }
  }
  /* ---------- 큰 패턴 ---------- */
  foes() { return this.B.mechs.filter(m => m.alive && m.team !== this.team); }
  pattern(dt) {
    const B = this.B, fx = B.fx; this.strip.visible = false; this.ring.count = this.disc.count = 0; if (!this.alive || B.over) return; const P = this.pat;
    if (!P) { if (this.stall > 0) return; this.tP -= dt * (1 + this.rage * .6); if (this.tP <= 0) { this.tP = 15; const E = this.foes().filter(m => m.pos.distanceTo(this.pos) < 105); if (!E.length) { this.tP = 2; return; } this.next(E); } return; }
    P.t += dt; this.run(P, dt);
  }
  next(E) { this.np++ % 2 ? this.startBomb(E) : this.startLaser(E); this.launch(3 + Math.floor(this.B.mechs.length / 16)); }
  run(P, dt) { if (P.k === 'laser') this.laser(P, dt); else this.bomb(P, dt); }
  // 도로 레이저: 3초 동안 바닥에 길을 보여 준 뒤, 가까운 곳에서 먼 곳으로 지그재그로 쓸고 간다
  startLaser(E) {
    const t = E.reduce((u, m) => (m.pos.distanceTo(this.pos) < u.pos.distanceTo(this.pos) ? m : u)), f = (t.pos.x - this.pos.x) * -Math.sin(this.yaw) + (t.pos.z - this.pos.z) * -Math.cos(this.yaw) >= 0 ? 1 : -1, L = [], sd = Math.random() < .5 ? 1 : -1; let px = 0, pz = 0;
    for (let i = 0; i <= SEG; i++) { const s = this.s + f * (15 + i / SEG * 68); routeOff(s, Math.sin(i / SEG * 9.4) * 7.5 * sd, a); if (s < 0) a.x += s; if (s > TOTAL) a.x += s - TOTAL; L.push([a.x, a.z]); }
    this.pat = { k: 'laser', t: 0, L, f }; this.lay(this.strip, L);
    S.charge(this.pos, CH); S.siren(); this.B.on.pattern?.(this, 'laser');
  }
  laser(P, dt, strip = this.strip, src) {
    const B = this.B, fx = B.fx, f = P.f; src ? b.copy(src) : b.set(0, f > 0 ? .5 : 0, f > 0 ? -8.9 : 8.4).applyMatrix4(this.hull.matrixWorld); strip.visible = P.t < CH + SW; strip.material.opacity = P.t < CH ? .16 + .34 * (.5 + .5 * Math.sin(P.t * (6 + P.t * 5))) : .3;
    if (P.t < CH) { const k = P.t / CH; if (Math.random() < dt * 60) { d.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(); const r = rand(3, 6); fx.add(b.x + d.x * r, b.y + d.y * r, b.z + d.z * r, -d.x * r * 2.4, -d.y * r * 2.4, -d.z * r * 2.4, .4, .1, .4, 6, 1.4, .3, 1, 1, 1); } fx.add(b.x, b.y, b.z, 0, 0, 0, .05, 1 + k * 4, 1 + k * 4, 5, 1.2, .3, k, 1, 1); a.set(P.L[0][0], .1, P.L[0][1]).sub(b); const l = a.length(); fx.beam(b, a.divideScalar(l), l, RED, .05 + k * .05, .05); return; }
    const u = (P.t - CH) / SW; if (u >= 1) { this.pat = null; return; } const x = u * SEG, i = Math.min(SEG - 1, x | 0), p = P.L[i], q = P.L[i + 1], w = x - i; if (!P.go) { P.go = 1; S.play('g-boombig', this.pos, 1, 1.5); S.rail(this.pos); this.kick = .4; }
    a.set(p[0] + (q[0] - p[0]) * w, .1, p[1] + (q[1] - p[1]) * w); d.subVectors(a, b); const full = d.length(); d.divideScalar(full); const l = Math.min(full, ray(b, d, full + 1)); e2.copy(b).addScaledVector(d, l); // 차, 건물, 고가 기둥 뒤는 안전하다
    fx.beam(b, d, l, WHITE, .35, .05); fx.beam(b, d, l, RED, 1.1, .05, 1); fx.add(e2.x, e2.y + .5, e2.z, 0, 0, 0, .07, 7, 9, 5, 1.6, .5, .8, 2, 1); fx.add(b.x, b.y, b.z, 0, 0, 0, .05, 5, 5, 6, 2, .7, 1, 2, 1); fx.flash(e2.x, e2.y + 2, e2.z, 300, .1);
    if ((P.fx = (P.fx || 0) - dt) <= 0) { P.fx = .07; fx.boom(e2.x + rand(-1, 1), e2.y, e2.z + rand(-1, 1), .75); fx.mark(e2.x, e2.y, e2.z, UP, 5); S.play('g-boom', e2, .7, .9, .06); const me = B.me; if (me?.alive) { const r = me.pos.distanceTo(e2); if (r < 30) me.shake = Math.max(me.shake, .7 * (1 - r / 30)); } }
    for (const m of B.mechs) if (m.alive && m.team !== this.team) { B.center(m, a); const g = Math.hypot(m.pos.x - e2.x, m.pos.z - e2.z), k = c.subVectors(a, b).dot(d); let hit = g < LW + m.cls.r * .5 && m.pos.y < e2.y + 4; if (!hit && k > 0 && k < l) hit = c.copy(b).addScaledVector(d, k).distanceTo(a) < m.cls.r + .5; if (hit) B.hurt(m, 240 * dt, this, a, 'laser'); }
  }
  // 바닥 예고 포격: 적이 선 자리에 붉은 원이 뜨고, 원이 다 차면 폭탄이 떨어진다
  startBomb(E) {
    const n = Math.min(12, 6 + Math.floor(E.length / 3)), L = []; for (let i = 0; i < n; i++) { const m = i === 0 && E.includes(this.B.me) ? this.B.me : E[i % E.length], r = i < E.length ? 1.5 : 11, x = m.pos.x + rand(-r, r) + m.vel.x * .4, z = m.pos.z + rand(-r, r) + m.vel.z * .4; L.push({ x, z, y: groundAt(x, z, m.pos.y + 1), t: 2.1 + i * .17 }); }
    this.pat = { k: 'bomb', t: 0, L }; S.siren(); for (const s of [-1, 1]) { b.set(s * 2.7, 3.4, 3.6).applyMatrix4(this.hull.matrixWorld); for (let i = 0; i < 3; i++) { d.set(rand(-.2, .2), 1, rand(-.2, .2)).normalize(); this.B.fx.muzzle(b, d, 2.4); this.B.fx.tracer(b, d, 60, bulletOf(this, this.B), .3); } } S.play('g-rocket', this.pos, 1, .6); this.B.on.pattern?.(this, 'bomb');
  }
  bomb(P) {
    const B = this.B, fx = B.fx; let n = 0, left = 0;
    for (const o of P.L) { if (o.done) continue; left++; const k = P.t / o.t; M.makeScale(BR, 1, BR).setPosition(o.x, o.y + .14, o.z); this.ring.setMatrixAt(n, M); const r = BR * Math.min(1, k); M.makeScale(r, 1, r).setPosition(o.x, o.y + .12, o.z); this.disc.setMatrixAt(n++, M);
      if (o.t - P.t < .55 && !o.s) { o.s = 1; S.incoming(o); } if (o.t - P.t < .5) { const h = (o.t - P.t) * 110; a.set(o.x, o.y + h, o.z); fx.flame(a, UP, 7, .8, 1.6, .6, .2); fx.add(a.x, a.y, a.z, 0, 0, 0, .06, 1.6, 1.2, 6, 2.6, .8, 1, 1, 1); }
      if (P.t >= o.t) { o.done = 1; this.burst(o); } }
    this.ring.count = this.disc.count = n; if (n) this.ring.instanceMatrix.needsUpdate = this.disc.instanceMatrix.needsUpdate = true; this.ringM.opacity = .6 + .35 * Math.sin(P.t * 16); if (!left) this.pat = null;
  }
  // 붉은 원 하나가 터진다
  burst(o) {
    const B = this.B, fx = B.fx; fx.boom(o.x, o.y + .5, o.z, 1.35); fx.mark(o.x, o.y, o.z, UP, 9); S.play('g-boom', o, 1, .6, .02); for (const m of B.mechs) if (m.alive && m.team !== this.team && Math.abs(m.pos.y - o.y) < 5) { const q = Math.hypot(m.pos.x - o.x, m.pos.z - o.z); if (q < BR + m.cls.r * .4) { B.center(m, a); B.hurt(m, 70 * (1 - q / BR * .45), this, a, 'splash'); } } const me = B.me; if (me?.alive) { const q = Math.hypot(me.pos.x - o.x, me.pos.z - o.z); if (q < 35) me.shake = Math.max(me.shake, .9 * (1 - q / 35)); }
  }
  // AI가 피할 방향. 위험하지 않으면 없다
  danger(m) {
    const P = this.pat; if (!P || m.team === this.team) return null; if (P.k === 'bomb') { for (const o of P.L) { if (o.done) continue; const x = m.pos.x - o.x, z = m.pos.z - o.z, r = Math.hypot(x, z); if (r < BR + 1.6 && Math.abs(m.pos.y - o.y) < 5) return [x / (r || 1), z / (r || 1)]; } return null; }
    if (m.pos.y > 4) return null; const z = m.pos.z; if (Math.abs(z) > 15) return null; const x0 = P.L[0][0], x1 = P.L[SEG][0]; if (m.pos.x < Math.min(x0, x1) - 4 || m.pos.x > Math.max(x0, x1) + 4) return null; return [0, z >= 0 ? 1 : -1];
  }
  /* ---------- 호위 드론 ---------- */
  launch(n) {
    const B = this.B; for (let i = 0; i < n && B.drones.filter(o => o.owner === this).length < 12; i++) { const p = V().set(rand(-2, 2), 4, 4).applyMatrix4(this.hull.matrixWorld); B.drones.push(drone(this, p, { hp: 55, life: 38, vel: V().set(rand(-9, 9), rand(9, 15), rand(-9, 9)) })); B.fx.muzzle(p, UP, 1.8); } S.play('g-rocket', this.pos, .8, 1.2);
  }
  pose(dt) {
    const f = this.fall, k = this.alive ? 0 : Math.min(1, Math.max(0, f - .7) / 1.5), avg = this.legs.reduce((s, l) => s + l.p.y, 0) / 4; this.squat = (this.squat || 0) + ((this.stall > 0 ? 3 : 0) - (this.squat || 0)) * Math.min(1, dt * 2.5);
    this.body.set(this.pos.x, BODY + avg * .25 - this.squat - k * k * 11.2, this.pos.z); this.hull.position.copy(this.body); this.sway += dt; this.hull.rotation.set(Math.sin(this.sway * .8) * .012 + k * .12, this.yaw, (this.legs[0].p.y - this.legs[1].p.y) * .012 + k * .2, 'YXZ');
    this.turret.rotation.y = this.turn; this.gun.rotation.x = this.gA; this.gun.position.z = -.8 + this.kick * .9; this.belly.rotation.y = this.tgtG?.alive ? Math.atan2(-(this.tgtG.pos.x - this.pos.x), -(this.tgtG.pos.z - this.pos.z)) - this.yaw : 0; this.core.visible = this.alive; this.mat.color.setScalar(this.alive ? (this.hurt > 0 ? 1.35 : 1) : 1 - k * .7); this.hull.updateMatrixWorld(true);
    this.legs.forEach((l, i) => {
      l.hip.set(HIP[i][0], -.8, -HIP[i][1]).applyMatrix4(this.hull.matrixWorld); a.copy(l.p); a.y += .9; u.subVectors(a, l.hip); const D = clamp(u.length(), 5, TH + SH - .1); u.normalize(); b.set(l.p.x - this.pos.x, 0, l.p.z - this.pos.z).normalize().multiplyScalar(.75); b.y = .85; v.copy(b).addScaledVector(u, -b.dot(u)).normalize();
      const x = (TH * TH - SH * SH + D * D) / (2 * D), y = Math.sqrt(Math.max(0, TH * TH - x * x)); l.knee.copy(l.hip).addScaledVector(u, x).addScaledVector(v, y); n.crossVectors(u, v).normalize();
      const set = (o, p, q) => { const Y = b.subVectors(p, q).normalize(), Z = c.crossVectors(n, Y).normalize(); M.makeBasis(n, Y, Z).setPosition(p); o.matrix.copy(M); }; set(l.th, l.hip, l.knee); set(l.sh, l.knee, a); l.ft.position.copy(l.p);
    });
    this.root.updateMatrixWorld(true); I.copy(this.hull.matrixWorld).invert(); this.inv = (this.inv || new THREE.Matrix4()).copy(I); this.eye.copy(this.body);
  }
  dentParts() { return this.dp ||= [this.hull, this.core, this.turret, this.gun, this.belly, ...this.legs.flatMap(l => [l.th, l.sh, l.ft])].map(o => [o, o.geometry]); }
  // 광선 판정: 등 위 동력로, 몸통, 다리 순
  ray(o, dir, max) {
    let t = max, part = null; const sph = (p, r, name) => { a.subVectors(o, p); const B = a.dot(dir), q = B * B - a.lengthSq() + r * r; if (q < 0) return; const s = Math.max(0, -B - Math.sqrt(q)); if (s < t && -B + Math.sqrt(q) > 0) { t = s; part = name; } };
    b.subVectors(this.body, o); const l = b.dot(dir); if (b.lengthSq() - l * l > 400) return null;
    c.copy(o).applyMatrix4(this.inv); d.copy(dir).transformDirection(this.inv); let t0 = 0, t1 = t; for (const [p, q, h, m] of [[c.x, d.x, 4.4, 0], [c.y, d.y, 2.7, 0], [c.z, d.z, 7.6, 0]]) { if (Math.abs(q) < 1e-6) { if (Math.abs(p) > h) t1 = -1; continue; } const x = (-h - p) / q, y = (h - p) / q; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y)); } if (t1 > t0) { t = t0; part = 'body'; }
    v.set(0, 3.9, 3).applyMatrix4(this.hull.matrixWorld); sph(v, 1.9, 'core');
    for (const g of this.legs) for (let i = 0; i < 4; i++) { u.lerpVectors(g.hip, g.knee, i / 3.2); sph(u, 1.35, 'leg'); u.lerpVectors(g.knee, g.p, (i + .5) / 4); sph(u, 1.25, 'leg'); }
    this.hitT = t; this.part = part; return part;
  }
  // 점에서 가장 가까운 몸통·다리까지의 거리
  dist(p) { a.copy(p).applyMatrix4(this.inv); let r = Math.hypot(Math.max(0, Math.abs(a.x) - 4.4), Math.max(0, Math.abs(a.y) - 2.7), Math.max(0, Math.abs(a.z) - 7.6)); for (const l of this.legs) { u.subVectors(l.p, l.knee); const k = clamp(b.subVectors(p, l.knee).dot(u) / u.lengthSq(), 0, 1); r = Math.min(r, b.copy(l.knee).addScaledVector(u, k).distanceTo(p) - 1.2); } return Math.max(0, r); }
}
export const e2 = V(), RED = new THREE.Color(6, .9, .3), WHITE = new THREE.Color(9, 6, 4), SEG = 48, LW = 3.4, CH = 3, SW = 2.8, BR = 6.5;
