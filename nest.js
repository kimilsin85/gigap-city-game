// 프록시의 대형 드론: 분리, 직접 조종, 자폭, 5초 뒤 재소환. AI가 탄 기체에서는 드론이 스스로 난다
import * as THREE from 'three';
import { reach, fall, W, D, groundAt, ceilAt, pushOut, ray, hitN, sees, MAP } from './world.js';
import { bulletOf } from './fx.js';
import { FAN, GUNS } from './proxy.js';
import * as S from './sound.js';

export const BACK = 5, BLAST = { r: 12, dmg: 280 }; // 재소환까지(초), 자폭 반경(m)과 한가운데 피해
export const GUN = { name: '드론 쌍열 기관총', kind: 'gun', dmg: 9, rate: .07, mag: 100, reload: 1.2, spread: .011, range: 150 };
export const DRONE = { id: 'nest', name: '대형 드론', r: 2.25, h: 1.7, hp: 260 }; const SP = 19, UPS = 11, TOP = 32, MID = .85;
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), d = V(), e = V(), UP = new THREE.Vector3(0, 1, 0), EU = new THREE.Euler(0, 0, 0, 'YXZ'), M = new THREE.Matrix4(), N = new THREE.Matrix4();
const rand = (x, y) => x + Math.random() * (y - x), clamp = (x, l, h) => Math.max(l, Math.min(h, x)), wrap = x => Math.atan2(Math.sin(x), Math.cos(x));

export function reset(m) { m.dro = m.pilot = null; m.drT = 0; m.dhp = DRONE.hp; m.dock = true; m.low = false; }
export function launch(B, m) {
  if (m.dro || m.drT > 0 || !m.ground || !m.alive) return false; m.safe = 0; m.low = true; const p = V().setFromMatrixPosition(m.rig.dr.matrixWorld); p.y -= MID;
  const o = m.dro = { drone: true, big: true, guard: false, owner: m, name: '대형 드론', cls: DRONE, hp: m.dhp, alive: true, team: m.team, pos: p, vel: V().set(0, 9, 0), yaw: m.yaw, pitch: m.pitch * .5, dir: V(), eye: V(), bot: true, kills: 0, spot: 0, safe: 0, hurt: 0, mark: 0, dealt: 0, life: 1e9, a: rand(0, 6), t: 0, look: 0, idle: 0, ammo: GUN.mag, reT: 0, fireT: .3, gT: 0, side: 1, tx: 0, tz: 0, ctl: { mx: 0, mz: 0, up: 0, fire: 0, boom: 0, reload: 0 } };
  m.dock = false; B.drones.push(o); if (m.me && !m.bot) m.pilot = o; S.play('r-tube-a', m.me ? null : m.pos, .9, .8); S.whoosh(m.me ? null : m.pos); B.fx.dust(m.pos.x, m.pos.y, m.pos.z, 2); if (m.me) B.on.nest?.('go', o); return true;
}
export function recall(B, m) { const o = m.dro; if (!o || o.home) return; o.home = true; o.homeT = 0; m.pilot = null; m.low = false; S.servo?.(.2, 1); if (m.me) B.on.nest?.('home', o); }
// 드론을 잃었을 때. 자폭이든 격추든 5초 뒤 새 드론이 본체에 올라온다
export function lost(B, o, how) {
  const m = o.owner, p = o.pos, me = m.pilot === o; o.alive = false; m.dro = null; m.drT = BACK; m.dhp = DRONE.hp; m.low = false; m.pilot = null;
  B.fx.boom(p.x, p.y + MID, p.z, how === 'boom' ? 1.9 : 1.4); S.dronePop(me ? null : p, 1.4); if (how === 'boom') { S.play('g-boombig', me ? null : p, 1, .7); if (groundAt(p.x, p.z, p.y) > p.y - 5) B.fx.mark(p.x, groundAt(p.x, p.z, p.y) + .02, p.z, UP, 10); }
  if (m.me) B.on.nest?.(how, o, me);
}
// 자폭: 한가운데 280, 반경 12m 끝에서는 40%
export function blow(B, o) {
  const m = o.owner, p = V().copy(o.pos); p.y += MID; lost(B, o, 'boom'); B.smash.blast(p, BLAST.r * .7, BLAST.dmg, m); B.src = o; const X = B.boss, k = q => BLAST.dmg * (1 - q / BLAST.r * .6);
  if (X?.alive && X.team !== m.team) { const q = Math.max(0, X.dist(p) - 1); if (q < BLAST.r) { B.hitPart = null; B.hurt(X, k(q), m, p, 'splash'); } }
  for (const t of B.soft()) if (t.alive && t.team !== m.team) { B.center(t, a); const q = Math.max(0, a.distanceTo(p) - t.cls.r); if (q < BLAST.r && (q < 3 || sees(p, a))) { B.hurt(t, k(q), m, a.clone(), 'splash'); if (t.rig && t.alive) { d.subVectors(t.pos, p).setY(0).normalize(); t.vel.addScaledVector(d, 14); t.jolt = 1.2; } } }
  B.src = null; const u = B.me; if (u?.alive && (m.me || u.pos.distanceTo(p) < 22)) u.shake = 1;
}
function matrix(o) { return M.makeRotationFromEuler(EU.set(o.pitch * .55 + o.tx, o.yaw, o.tz)).setPosition(o.pos.x, o.pos.y + MID, o.pos.z); }
function fire(B, o, dir, sp) {
  const fx = B.fx, m = o.owner, snd = m.pilot === o ? null : o.pos, G = GUN; o.fireT = G.rate + Math.min(0, Math.max(o.fireT, -.03)); o.ammo--; o.side *= -1; o.kick = 1; matrix(o); b.set(GUNS[0] * o.side, GUNS[1], GUNS[2]).applyMatrix4(M);
  c.set(dir.x + rand(-sp, sp), dir.y + rand(-sp, sp), dir.z + rand(-sp, sp)).normalize(); const RG = reach(), wall = ray(o.eye, c, RG), t = B.hitMech(o.eye, c, wall, m.team, m), len = B.hitT; B.smash.ray(o.eye, c, len, G.dmg, m); e.copy(o.eye).addScaledVector(c, len); d.subVectors(e, b); const l = d.length(); d.divideScalar(l || 1);
  fx.tracer(b, d, l, bulletOf(m, B), .08); if (!(m.pilot === o && B.pilotFP)) fx.muzzle(b, d, .5); fx.flash(b.x, b.y, b.z, 40, .06); S.play('mg', snd, snd ? .55 : .85, 1.08, snd ? .04 : 0); o.gT = .001;
  if (t) { const p = e.clone(); B.dent(t, o.eye, c, p, .55); B.src = o; B.hurt(t, G.dmg * fall(len, G.range), m, p, 'hit'); B.src = null; fx.spark(p.x, p.y, p.z, a.copy(c).negate(), 4, 1); }
  else if (len < RG - .1) { ray(o.eye, c, RG); fx.spark(e.x, e.y, e.z, hitN, 3); if (!B.dents.onWall(e, c, .6) && MAP === 'park') fx.mark(e.x, e.y, e.z, hitN, .5); }
}
function brain(B, o, dt) { // AI 드론: 표적 위를 돌며 쏘고, 부서지기 직전이면 달려들어 자폭한다
  const k = o.ctl, m = o.owner; k.mx = k.mz = k.up = k.fire = k.boom = 0; o.a += dt * .5;
  if ((o.look -= dt) <= 0) { o.look = rand(.3, .5); let q = 88 - B.haze * 45; o.tgt = null; for (const t of B.foes(o)) { if (!t.alive || t.team === o.team || t.safe > 0) continue; const r = t.boss ? t.dist(o.pos) + 10 : t.pos.distanceTo(o.pos); if (r < q && !(t.low && r > 30) && sees(o.eye, B.center(t, a))) { q = r; o.tgt = t; } } if (o.tgt) { o.idle = 0; o.tgt.spot = Math.max(o.tgt.spot || 0, .6); } }
  const T = o.tgt?.alive ? o.tgt : null, L = [.05, .032, .02][B.level]; if (!T) { if ((o.idle += dt) > 4) recall(B, m); c.set(m.pos.x + Math.cos(o.a) * 9, m.pos.y + 13, m.pos.z + Math.sin(o.a) * 9); } else {
    B.center(T, a); const dive = !T.boss && !T.drone && o.hp < DRONE.hp * .35; if (dive) { c.copy(a); if (o.pos.distanceTo(a) < 6) return blow(B, o); } else c.set(T.pos.x + Math.cos(o.a) * (T.boss ? 24 : 17), T.pos.y + (T.boss ? 15 : 9), T.pos.z + Math.sin(o.a) * (T.boss ? 20 : 14));
    d.subVectors(a, o.eye); const l = d.length(), y = Math.atan2(-d.x, -d.z), dy = wrap(y - o.yaw); o.yaw += clamp(dy, -2.6 * dt, 2.6 * dt); o.pitch += clamp(Math.asin(clamp(d.y / l, -1, 1)) - o.pitch, -2 * dt, 2 * dt); if (Math.abs(dy) < .12 && l < 95) { o.t -= dt; if (o.t < -.8) o.t = rand(.6, 1.3); k.fire = o.t > 0; } B.fwd(o.yaw, o.pitch, o.dir); o.err = L;
  }
  d.subVectors(c, o.pos); const l = Math.hypot(d.x, d.z), s = Math.min(1, l / 6) / (l || 1), sn = Math.sin(o.yaw), cs = Math.cos(o.yaw); d.x *= s; d.z *= s; k.mx = d.x * cs - d.z * sn; k.mz = d.x * sn + d.z * cs; k.up = clamp(d.y / 3, -1, 1);
  if (l > 3) { a.set(d.x, 0, d.z).normalize(); if (ray(o.eye, a, 7) < 6.9) k.up = 1; } // 앞이 막히면 넘어간다
}
export function step(B, o, dt) {
  const m = o.owner, fx = B.fx; o.hurt = Math.max(0, o.hurt - dt); o.mark -= dt; o.spot -= dt; o.kick = Math.max(0, (o.kick || 0) - dt * 6); o.eye.set(o.pos.x, o.pos.y + MID, o.pos.z);
  if (o.home) { // 돌아와 등판에 내려앉는다. 길을 잃지 않게 곧장 온다
    a.setFromMatrixPosition(m.rig.dr.matrixWorld); a.y -= MID; o.homeT += dt; c.copy(a); d.subVectors(a, o.pos); const h = Math.hypot(d.x, d.z); if (h > 4) c.y += Math.min(12, h * .4); d.subVectors(c, o.pos); const l = d.length();
    if (h < .8 && Math.abs(a.y - o.pos.y) < .9 || o.homeT > 5) { o.alive = false; m.dro = null; m.dock = true; m.dhp = o.hp; S.clang(m.me ? null : m.pos, .6); m.landT = .08; if (m.me) B.on.nest?.('dock', o); return; }
    d.multiplyScalar(Math.min(Math.max(26, h / Math.max(.2, 1.6 - o.homeT)), l * 6) / (l || 1)); o.vel.lerp(d, 1 - Math.exp(-dt * 7)); o.pos.addScaledVector(o.vel, dt); o.yaw += clamp(wrap(m.yaw - o.yaw), -4 * dt, 4 * dt); o.pitch *= 1 - Math.min(1, dt * 4); lean(o, dt); return;
  }
  const mine = m.pilot === o; if (!mine) { brain(B, o, dt); if (!o.alive || o.home) return; } const k = o.ctl, sn = Math.sin(o.yaw), cs = Math.cos(o.yaw); let x = k.mx * cs + k.mz * sn, z = -k.mx * sn + k.mz * cs; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
  c.set(x * SP, k.up * UPS, z * SP); if (!k.up) c.y = Math.sin((o.bob = (o.bob || 0) + dt * 2.2)) * .5; o.vel.lerp(c, 1 - Math.exp(-dt * 3.4)); o.pos.addScaledVector(o.vel, dt);
  if (pushOut(o.pos, 2, DRONE.h)) o.vel.multiplyScalar(Math.exp(-dt * 6)); const X = B.boss; if (X?.alive) { const q = X.dist(o.eye); if (q < 2.4) { d.subVectors(o.pos, X.pos).setY(0).normalize(); o.pos.addScaledVector(d, 2.4 - q); } }
  const fl = groundAt(o.pos.x, o.pos.z, o.pos.y) + .7, cl = ceilAt(o.pos.x, o.pos.z, o.pos.y, DRONE.h + .4) - DRONE.h - .4; if (o.pos.y > cl) { o.pos.y = cl; o.vel.y = Math.min(0, o.vel.y); } if (o.pos.y < fl) { o.pos.y = fl; o.vel.y = Math.max(0, o.vel.y); } if (o.pos.y > TOP) { o.pos.y = TOP; o.vel.y = Math.min(0, o.vel.y); } o.pos.x = clamp(o.pos.x, -W + 2.5, W - 2.5); o.pos.z = clamp(o.pos.z, -D + 2.5, D - 2.5);
  lean(o, dt); o.eye.set(o.pos.x, o.pos.y + MID, o.pos.z); if (mine) { B.fwd(o.yaw, o.pitch, o.dir); if (B.aimP) o.dir.subVectors(B.aimP, o.eye).normalize(); }
  if (o.pos.y - fl < 4 && Math.random() < dt * 16) fx.dust(o.pos.x + rand(-2, 2), fl - .7, o.pos.z + rand(-2, 2), .8); if (o.hp < DRONE.hp * .35 && Math.random() < dt * 12) fx.add(o.pos.x + rand(-.6, .6), o.pos.y + 1.4, o.pos.z + rand(-.6, .6), 0, 3, 0, 1.2, .5, 1.8, .1, .09, .09, .5, 0, 0, 1);
  o.fireT -= dt; if (o.gT > 0 && ((o.gT += dt) > .3 || !k.fire || o.reT > 0) && o.gT > .04) { S.tail('mg-end', mine ? null : o.pos, mine ? 1 : .6, o.gT); o.gT = 0; }
  if (o.reT > 0) { if ((o.reT -= dt) <= 0) o.ammo = GUN.mag; } else if (o.ammo <= 0 || (k.reload && o.ammo < GUN.mag)) o.reT = GUN.reload; else if (k.fire) while (o.fireT <= 0 && o.ammo > 0 && !B.over) { fire(B, o, o.dir, mine ? GUN.spread : o.err || .03); if (mine) m.shake = Math.max(m.shake, .08); }
  if (k.boom && mine && !B.over) blow(B, o);
}
function lean(o, dt) { const sn = Math.sin(o.yaw), cs = Math.cos(o.yaw), f = -o.vel.x * sn - o.vel.z * cs, r = o.vel.x * cs - o.vel.z * sn, q = 1 - Math.exp(-dt * 6); o.tx += (-f / SP * .3 - o.tx) * q; o.tz += (-r / SP * .34 - o.tz) * q; o.spin = (o.spin || 0) + dt * 34; }
export function draw(B, o) {
  const R = B.R, r = o.hurt > 0 ? .9 : 0, t = o.owner.me ? R.skin('proxy', B.skin || 0) : o.team; matrix(o); N.copy(M); R.push('proxy', t, 'drone', N, 1, r);
  for (let i = 0; i < 4; i++) { const f = FAN[i]; M.makeRotationY((o.spin || 0) * (i === 1 || i === 2 ? -1 : 1)).setPosition(f[0], f[1], f[2]).premultiply(N); R.push('proxy', t, 'blade', M); }
}
