// 전투 규칙: 기체 상태, 무기, 피해, 인공지능 조종사
import * as THREE from 'three';
import { CLASSES, Rig, MUZZLE, SUBMUZ, NOZZLE } from './mechs.js';
import { reach, fall, W, D, pads, groundAt, ceilAt, pushOut, ray, hitN, sees, findPath, cellPos, okAt, nearCell, roofs, nav, MAP, root } from './world.js';
import { stormAt } from './mars.js';
import { Boss, routeAt, routeOff, TOTAL, setRoute } from './boss.js';
import { Asura } from './asura.js';
import { Bulgasari } from './bulg.js';
import { bulletOf } from './fx.js';
import * as Nest from './nest.js';
import { Drones } from './drones.js';
import { Dents } from './dents.js';
import { HEAVY } from './feel.js';
import { Waves } from './wave.js';
import { Talk } from './say.js';
import { Tactics } from './tactics.js';
import { Smash } from './smash.js';
import { ATK, DEF, Loot } from './scrap.js';
import { Range, COUNT } from './range.js';
import * as S from './sound.js';

const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), d = V(), e = V(), UP = new THREE.Vector3(0, 1, 0);
const rand = (x, y) => x + Math.random() * (y - x), clamp = (x, l, h) => Math.max(l, Math.min(h, x)), wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
// 팀전에서 출격하는 곳 [x, z]. 상대 팀은 점대칭 자리. 넓힌 맵은 대각선 양 끝이라 길을 꺾어 가며 만난다
const HOME = { city: [250, 0], dock: [113, -46], park: [152, -96], mars: [156, -96], tokyo: [156, -96], gangnam: [150, -84] };
const OVERS = new Set(['heron', 'turtle', 'proxy']), SEP = { x: 0, z: 0 };
const NAMES = ['까치', '번개', '돌쇠', '보라매', '여울', '한울', '솔개', '가온', '마루', '두루', '바우', '미르', '새벽', '단비', '노을', '하랑', '강철', '벼락', '도담', '아라', '해일', '송골', '무쇠', '이든', '산들', '너울', '차돌', '회오리', '별똥', '우레', '온새', '칼바람'];
const LV = [ // 난이도: 조준 오차, 회전 속도, 반응 시간, 피해 배율
  { err: .085, turn: 1.7, react: 1.0, dmg: .45 }, { err: .05, turn: 2.4, react: .6, dmg: .7 }, { err: .026, turn: 3.4, react: .32, dmg: 1 },
];
const WANT = { falcon: 30, bear: 36, heron: 72, rhino: 7, otter: 24, turtle: 50, proxy: 48 }; // AI가 지키려는 거리(m)
const SHOVE = { falcon: 31, bear: 20, heron: 29, rhino: 23, otter: 28, turtle: 18, proxy: 19 }; // 들이받혔을 때 밀리는 세기. 무거울수록 덜 밀린다
const MISSILE = new THREE.Color('#c9c6bd');

const hM = new THREE.Matrix4(), hO = new THREE.Vector3(), hD = new THREE.Vector3(), hP = new THREE.Vector3();
export class Battle {
  constructor(scene, fx, renderer, mat) {
    this.scene = scene; this.fx = fx; this.R = renderer; this.mechs = []; this.shots = []; this.debris = []; this.drones = []; this.score = [0, 0]; this.time = 0; this.haze = 0; this.level = 1; this.on = {}; this.over = true; this.talk = new Talk(this); this.tac = new Tactics(this); this.smash = new Smash(this);
    this.shell = new THREE.InstancedMesh(new THREE.CylinderGeometry(.1, .16, .9, 7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false }), 220);
    this.shell.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(660), 3); this.shell.count = 0; this.shell.frustumCulled = false; scene.add(this.shell); this.air = new Drones(scene, mat, this); this.dents = new Dents(scene); this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion();
  }
  start({ size, level, cls, limit, goal, auto, boss, bossMat, who, wave, range }) {
    MAP === 'city' ? setRoute(MAP, wave ? 1.6 : 1, .7) : setRoute(MAP);
    this.range = range ? new Range(this) : null;
    this.talk.clear(); this.tac.clear(); this.wave?.clear(); this.wave = null; this.loot?.clear(); this.loot = new Loot(this); this.dents.clear(); if (this.dents.root !== root) { this.dents.root = root; this.dents.setMap(root, W, D); } this.smash.bp = null; this.smash.reset(); this.fx.di = this.fx.dec.count = 0;
    this.boss?.dispose(); this.boss = null; this.air.clear(); this.bossMode = !!boss; if (boss) this.boss = new ({ asura: Asura, bulgasari: Bulgasari }[who] || Boss)(this.scene, bossMat, this, boss === 'escort' ? 0 : 1, size); // 사용자는 항상 청팀. escort면 보스가 우리 편
    this.mechs.length = this.shots.length = this.debris.length = 0; this.score = [0, 0]; this.level = level; this.left = limit; this.goal = goal; this.over = false; this.time = 0;
    const nm = NAMES.slice().sort(() => Math.random() - .5), x5 = Math.random() < .5 ? 2 : 3, mix = [0, 1, 5, 4, x5, 5 - x5, 0, 1]; mix[Math.random() < .5 ? 2 : 4] = 6; // 한 자리는 드론형이 맡는다
    for (let i = 0; i < (range ? COUNT : wave ? size : size * 2); i++) {
      const t = range ? this.range.team(i) : wave ? 0 : i % 2, me = i === 0, k = wave ? i : Math.floor(i / 2), m = {
        id: i, team: t, name: me ? '나' : nm[i % nm.length], bot: !me || auto, me, next: me ? cls : mix[k % 8], pos: V(), vel: V(), eye: V(), dir: V(), kills: 0, deaths: 0, dealt: 0, fixed: 0,
        ctl: { mx: 0, mz: 0, jump: 0, boost: 0, fire: 0, sub: 0, pod: 0, reload: 0 }, ai: { t: Math.random() * .2, path: null, i: 0, tgt: null, see: 0, side: 1, sideT: 0, ex: 0, ey: 0, stuck: 0, lx: 0, lz: 0, burst: 0 }, slot: k,
      };
      if (wave && !i) { this.me = m; this.wave = new Waves(this, bossMat); } if (range) { this.range.setup(m, i); if (!i) this.me = m; } this.mechs.push(m); this.spawn(m);
    }
    this.me = this.mechs[0];
  }
  spawn(m) {
    if (m.dro) m.dro.alive = false; Nest.reset(m); m.dr = m.dn = m.last = m.dents = null; let cl = CLASSES[m.next]; const Z = m.mod?.size || 1; if (m.mod) cl = { ...cl, hp: Math.round(cl.hp * m.mod.hp), r: cl.r * Z, h: cl.h * Z, eye: cl.eye * Z, name: m.mod.name || cl.name }; m.cls = cl; const s = m.team ? 1 : -1, n = m.slot; m.rig = new Rig(cl); m.rig.root.scale.setScalar(Z);
    const H = HOME[MAP] || [73, 0]; m.pos.set(s * (H[0] + Math.floor(n / 8) * 4 - 2 - (H[1] ? (n % 2) * 6 : 0)), 0, s * H[1] + (n % 8 - (H[1] ? 2 : 3.5)) * (H[1] ? 3.6 : 5) * (n % 16 > 7 ? .9 : 1)); if (HOME[MAP] && !this.wave && !this.boss && !this.range) cellPos(nearCell(m.pos.x, m.pos.z, 0), m.pos); /* 큰길 양쪽에서 나온다. 차와 방호벽은 피한다 */ m.vel.set(0, 0, 0); m.yaw = m.team ? Math.PI / 2 : -Math.PI / 2; m.pitch = 0;
    if (this.range) this.range.spawn(m); else if (this.wave) this.wave.spawn(m); else if (this.boss) this.bossSpawn(m);
    Object.assign(m, { hp: cl.hp, alive: true, ground: true, boost: cl.boostMax, boostWait: 0, boosting: false, landT: 0, shield: false, gd: 0, zoom: false, ammo: cl.main.mag, reT: 0, fireT: 0, subT: 2, subQ: 0, subW: 0, safe: 2.5, hurt: 0, spot: 0, ram: 0, shake: 0, heal: 0, lock: 0, lockT: null, flame: 0, haste: 0, still: 0, siege: false, sg: 0, rc: 0, rq: 0, rn: 0, subW0: 0, podO: 0, kT: 0, belt: cl.siege?.mag || 0, mark: 0, fixT: null, fixW: 0, chg: 0, pow: 0, dT: 0, dW: 0, lit: 0 }); this.range?.after(m);
    m.ai.path = null; m.ai.tgt = null; m.ai.way = null; m.ai.back = m.ai.rear = m.ai.eng = 0; m.ai.hp0 = m.hp; if (OVERS.has(cl.id)) m.ai.role = 'over'; else if (m.ai.role === 'over' || m.ai.role === 'flank') m.ai.role = 'front';
  }
  // 보스 모드 출격: 호위는 보스 뒤, 공격은 앞쪽 거리나 옥상
  bossSpawn(m) {
    const B = this.boss, esc = m.team === B.team, s = B.s + (esc ? -rand(20, 34) : rand(62, 84)); routeAt(s, a); if (s < 0) a.x += s; if (s > TOTAL) a.x += (s - TOTAL) * .4; a.x = clamp(a.x, -W + 6, W - 6);
    const R = !esc && m.cls.id === 'heron' && m.bot ? roofs.filter(r => !r.gone && r.x - B.pos.x > 28 && r.x - B.pos.x < 105 && Math.abs(r.z - B.pos.z) < 60) : []; if (R.length) { const r = R[Math.floor(Math.random() * R.length)]; m.pos.set(r.x + rand(-2, 2), r.y, r.z); }
    else { const c = nearCell(a.x + rand(-7, 7), a.z + ((m.slot % 5) - 2) * 4.4, 0); cellPos(c, m.pos); m.pos.x += rand(-.4, .4); }
    m.yaw = Math.atan2(-(B.pos.x - m.pos.x), -(B.pos.z - m.pos.z)); if (esc) m.yaw = -Math.PI / 2;
  }
  finishBoss(killed) { if (this.over) return; if (this.wave) { if (!killed) this.boss.s = TOTAL - .1; return; } this.over = true; this.killed = killed; this.won = (this.boss.team === 0) !== killed; this.on.end?.(); }
  foes(m) { if (this.wave) { const L = this.soft(); return this.boss?.alive && !m.team ? [...L, this.boss] : L; } return this.boss?.alive && this.boss.team !== m.team ? [...this.mechs, ...this.drones, this.boss] : this.drones.some(o => o.big) ? this.soft() : this.mechs; }
  soft() { return this.drones.length ? [...this.mechs, ...this.drones] : this.mechs; } // 폭발과 불길이 닿는 대상
  hurtDrone(m, amt, by) { if (!m.alive || this.over) return; const mine = m.big && m.owner.pilot === m; if (mine && by.bot) amt *= LV[this.level].dmg * (m.owner.fwT > 0 ? DEF : 1); m.hp -= amt; m.hurt = .12; if (mine) { m.owner.shake = Math.min(1, m.owner.shake + amt / 60); this.on.hurt?.(amt, this.src || by, m); } if (by.dealt !== undefined) by.dealt += amt; if (by.me) this.on.hit?.(amt, false, m); if (m.hp <= 0 && m.big) { Nest.lost(this, m, 'shot'); if (by.me) this.on.kill?.(m, by); return; } if (m.hp <= 0 && m.zom) { m.alive = false; m.zom.die(m); if (by.kills !== undefined && by.me) S.hitConfirm(false, 60); return; } if (m.hp <= 0) { m.alive = false; this.fx.boom(m.pos.x, m.pos.y + .5, m.pos.z, .9); S.dronePop(m.pos, by.me ? 1.35 : 1); if (by.me) this.on.kill?.(m, by); } }
  center(m, o) { if (m.boss) return o.copy(m.body); return o.copy(m.pos).setY(m.pos.y + this.tall(m) * .58); }
  tall(m) { return m.cls.nest ? m.cls.h - (m.dock ? 0 : 1.4) - m.sg * .8 : m.cls.h; } // 드론을 떼고 엎드리면 낮아진다
  fwd(yaw, pitch, o) { const k = Math.cos(pitch); return o.set(-Math.sin(yaw) * k, Math.sin(pitch), -Math.cos(yaw) * k); }

  update(dt) {
    this.smash.update(dt); this.talk.update(dt); this.tac.update(dt); this.haze = MAP === 'mars' ? stormAt(this.time) : 0; // 모래 폭풍: 봇과 유도탄이 보는 거리도 줄어든다
    if (!this.over) { this.time += dt; this.left -= dt; this.loot.update(dt); if (this.range) this.range.update(dt); else if (this.wave) this.wave.update(dt); else if (this.boss) { if (this.left <= 0) this.finishBoss(false); } else if (this.left <= 0 || Math.max(...this.score) >= this.goal) { this.over = true; this.on.end?.(); } }
    for (const m of this.mechs) {
      if (!m.alive) { m.wait -= dt; if (m.wait <= 0 && !this.over && (!m.me || m.ready || m.bot)) { this.spawn(m); if (m.me) this.on.spawn?.(); } continue; }
      if (m.bot) this.think(m, dt); this.move(m, dt); this.weapons(m, dt);
    }
    for (let i = 0; i < this.mechs.length; i++) for (let j = i + 1; j < this.mechs.length; j++) this.bump(this.mechs[i], this.mechs[j]);
    this.fx.flames(); this.boss?.update(dt); { const X = this.boss; if (X?.alive && X.hp <= X.cls.hp * .3) for (let i = 0; i < 4; i++) if (Math.random() < dt * 15) { const q = [[3, 2.6, 3.5], [-3, 2, 5], [2.4, 1, -4], [-1.5, 3.4, -1]][i], sn = Math.sin(X.yaw), cs = Math.cos(X.yaw), r = rand(1, 1.9); this.fx.fire(X.body.x + q[0] * cs + q[2] * sn + rand(-.6, .6), X.body.y + q[1], X.body.z - q[0] * sn + q[2] * cs + rand(-.6, .6), rand(-.5, .5), rand(2, 3.5), rand(-.5, .5), rand(.45, .8), r * .8, r * 1.3, 1, .9, 1, .5, -2); } } this.air.update(dt); this.fly(dt);
    for (const m of this.mechs) if (m.alive) {
      m.rig.update(m, dt); this.fxMech(m, dt);
    }
    if (this.pops?.length) this.pops = this.pops.filter(p => { if ((p.t -= dt) > 0) return true; this.fx.boom(p.x, p.y, p.z, .8); S.play('g-boom', p, .7, 1.1, .02); return false; });
    this.debris = this.debris.filter(p => { p.t -= dt; if (!p.rest) { p.v.y -= 24 * dt * (MAP === 'mars' ? .42 : 1); p.p.addScaledVector(p.v, dt); p.r.x += p.w.x * dt; p.r.y += p.w.y * dt; if (p.p.y < .35) { p.p.y = .35; p.v.y *= -.3; p.v.x *= .6; p.v.z *= .6; p.w.multiplyScalar(.5); if (Math.abs(p.v.y) < 1) p.rest = 1; } if (p.smoke && Math.random() < dt * 14) this.fx.add(p.p.x, p.p.y, p.p.z, 0, 2, 0, 1.4, .4, 1.8, .1, .09, .09, .5, 0, 0, 1); } if (p.t < 1) p.p.y -= dt * .8; return p.t > 0; });
  }

  gun(m) { return m.siege ? m.cls.siege : m.cls.main; }
  // 시즈 모드 전환: 이동용 탄창과 500발 탄띠를 서로 바꿔 끼운다
  setSiege(m, on) {
    if (m.siege === on || (on && !m.ground)) return; m.siege = on; [m.ammo, m.belt] = [m.belt, m.ammo]; m.reT = 0; m.fireT = Math.max(m.fireT, on ? .9 : .35); S.play('r-tube-a', m.me ? null : m.pos, .9, on ? .6 : .8); S.clang(m.me ? null : m.pos, .5); if (on) this.fx.dust(m.pos.x, m.pos.y, m.pos.z, 2);
  }
  move(m, dt) {
    if (m.cls.siege) { const k = m.ctl; m.sg = clamp(m.sg + (m.siege ? dt : -dt) / .8, 0, 1); if (m.siege && m.me && !m.bot && k.jump) this.setSiege(m, false); if (m.siege) k.mx = k.mz = k.boost = k.jump = 0; }
    if (m.cls.nest) { const k = m.ctl; if (!m.dro) { if (m.drT > 0 && (m.drT -= dt) <= 0) { m.dock = true; m.dhp = Nest.DRONE.hp; S.clang(m.me ? null : m.pos, .5); if (m.me) this.on.nest?.('ready'); } m.dhp = Math.min(Nest.DRONE.hp, m.dhp + 22 * dt); } if (m.pilot && !m.bot) m.low = true; m.sg = clamp(m.sg + (m.low ? dt : -dt) / .5, 0, 1); if (m.low) k.mx = k.mz = k.boost = k.jump = 0; }
    const k = m.ctl, L = m.cls, sn = Math.sin(m.yaw), cs = Math.cos(m.yaw); let wx = k.mx * cs + k.mz * sn, wz = -k.mx * sn + k.mz * cs; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
    m.boostWait -= dt; const was = m.boosting, can = L.boostMax && m.boost > (was ? 0 : 12);
    if (L.dash) this.dash(m, k, wx, wz, wl, dt); // 번아웃: 누를 때마다 한 번씩 치고 나간다
    else if (m.boosting = !!(k.boost && can && wl > .1 && !L.lift)) { m.boost -= 32 * dt; m.boostWait = .55; if (!was) { if (m.me) this.on.boost?.(); S.whoosh(m.me ? null : m.pos); m.vel.x += wx * 9; m.vel.z += wz * 9; } }
    else if (m.boostWait <= 0) m.boost = Math.min(L.boostMax, m.boost + (MAP === 'mars' && !m.ground ? 6 : 30) * dt);
    let sp = m.boosting ? L.boost : L.speed; if (m.shield) sp *= .7; if (m.zoom) sp *= .4; if (k.mz > .3 && !m.boosting) sp *= .8;
    const ac = (m.ground ? (m.boosting ? 5 : 7) : 2.4) * dt, f = 1 - Math.exp(-ac); m.vel.x += (wx * sp - m.vel.x) * f; m.vel.z += (wz * sp - m.vel.z) * f; if (m.dT > 0) { m.vel.x = m.dx * L.dash.v; m.vel.z = m.dz * L.dash.v; }
    if (m.kT > 0) this.shove(m, dt);
    const up = L.lift && k.boost, vmax = L.lift ? 10.5 : 6; // 저격형은 부스터가 위로만 작동한다
    if ((k.jump || (up && m.boost > 12)) && m.ground) { if (up) S.whoosh(m.me ? null : m.pos); m.vel.y = 11; m.ground = false; m.pos.y += .02; }
    m.jet = false; if ((k.jump || up) && !m.ground && L.jet && m.vel.y < vmax && m.boost > 0) { m.vel.y += (MAP === 'mars' ? 38 : 52) * dt; m.boost -= 38 * dt; m.boostWait = .5; m.jet = true; }
    if (!m.ground) m.vel.y -= (MAP === 'mars' ? 11 : 26) * dt; // 화성은 중력이 약하다
    const ox = m.pos.x, oz = m.pos.z; m.pos.x += m.vel.x * dt; m.pos.z += m.vel.z * dt; const vy = m.vel.y, ny = m.pos.y + vy * dt; if (this.boss && m.pos.y < 7) for (const l of this.boss.legs) { const dx = m.pos.x - l.p.x, dz = m.pos.z - l.p.z, q = Math.hypot(dx, dz), r = L.r + 1.9; if (q < r && l.p.y < 4) { if (L.dash && m.dG > 0 && m.ram <= 0 && this.boss.alive && this.boss.team !== m.team) this.ram(m, this.boss, -dx / (q || 1), -dz / (q || 1)); m.pos.x += dx / (q || 1) * (r - q); m.pos.z += dz / (q || 1) * (r - q); } } pushOut(m.pos, L.r, L.h);
    if (m.kT > 0 && Math.hypot(m.pos.x - ox, m.pos.z - oz) < Math.hypot(m.vel.x, m.vel.z) * dt * .45) { m.kT = 0; m.vel.x *= -.12; m.vel.z *= -.12; m.jolt = -(m.jolt || 0); S.crash(m.me ? null : m.pos, .45); this.fx.dust(m.pos.x, m.pos.y, m.pos.z, 2.2); this.fx.spark(m.pos.x, m.pos.y + 2.5, m.pos.z, UP, 10, 1); if (m.me) m.shake = .9; } // 밀려나다 벽에 부딪힘
    m.pos.x = clamp(m.pos.x, -W + L.r, W - L.r); m.pos.z = clamp(m.pos.z, -D + L.r, D - L.r);
    const g = groundAt(m.pos.x, m.pos.z, Math.max(m.pos.y, ny));
    if (m.ground) { if (m.pos.y - g > 1) { m.ground = false; m.vel.y = 0; } else m.pos.y += (g - m.pos.y) * Math.min(1, dt * 16); }
    else { m.pos.y = ny; const cl = ceilAt(m.pos.x, m.pos.z, m.pos.y, L.h); if (m.pos.y + L.h > cl) { m.pos.y = cl - L.h; m.vel.y = Math.min(0, m.vel.y); } if (m.pos.y <= g && vy <= 0) { m.pos.y = g; m.vel.y = 0; m.ground = true; if (m.me) this.on.land?.(vy); if (vy < -7) { m.landT = .16; S.land(m.me ? null : m.pos); this.fx.dust(m.pos.x, g, m.pos.z, 1.6); if (m.me) m.shake = .5; } } }
    m.landT = Math.max(0, m.landT - dt); m.safe -= dt; m.hurt = Math.max(0, m.hurt - dt); m.spot -= dt; m.ram -= dt; m.mark -= dt; m.haste = m.boosting ? 2 : m.haste - dt; m.still = m.ground && Math.hypot(m.vel.x, m.vel.z) < 1.6 ? m.still + dt : 0;
    if (L.id === 'otter') for (const n of this.mechs) if (n.alive && n.team === m.team && n.pos.distanceTo(m.pos) < 12) this.mend(m, n, n.cls.hp * .015 * dt);
    m.heal = Math.max(0, m.heal - dt);
    for (const p of pads) if (m.hp < L.hp && Math.hypot(m.pos.x - p.x, m.pos.z - p.z) < p.r) { m.hp = Math.min(L.hp, m.hp + L.hp * .12 * dt); m.heal = .2; if (Math.random() < dt * 14) this.fx.add(m.pos.x + rand(-2, 2), rand(0, 3), m.pos.z + rand(-2, 2), 0, 3, 0, .8, .22, .05, .6, 4, 2, 1, 1, 1); }
    m.eye.set(m.pos.x, m.pos.y + L.eye - m.rig.crouch * .8, m.pos.z); this.fwd(m.yaw, m.pitch, m.dir); if (m.me && !m.bot && this.aimP) m.dir.subVectors(this.aimP, m.eye).normalize(); // 뒤 시점에서는 조준점이 가리키는 곳을 향해 쏜다
  }
  // 순간 부스터: 누른 순간의 이동 방향으로 짧게 치고 나간다. 방향 키가 없으면 앞으로. 게이지 가득이면 세 번
  dash(m, k, wx, wz, wl, dt) {
    const D = m.cls.dash; if (m.dT > 0) m.dT -= dt; m.dW = (m.dW || 0) - dt;
    if (k.boost && !(m.dT > 0) && m.dW <= 0 && (m.bot || !m.dK) && m.boost >= D.cost) {
      if (wl > .1) { const l = Math.hypot(wx, wz); m.dx = wx / l; m.dz = wz / l; } else { m.dx = -Math.sin(m.yaw); m.dz = -Math.cos(m.yaw); }
      m.dT = D.t; m.dW = m.bot ? rand(.4, .7) : D.t + .06; m.boost -= D.cost; m.boostWait = .35; m.th = 1.5; const r = m.dx * Math.cos(m.yaw) - m.dz * Math.sin(m.yaw); if (m.me) this.on.boost?.(r); S.burst(m.me ? null : m.pos);
      const x = m.pos.x, y = m.pos.y, z = m.pos.z; if (m.ground) this.fx.dust(x, y, z, 1.8); if (!(m.me && this.firstPerson)) { this.fx.flash(x - m.dx * 2, y + 2, z - m.dz * 2, 190, .22); for (let i = 0; i < 12; i++) this.fx.add(x - m.dx * 1.4 + rand(-.7, .7), y + rand(1.4, 3), z - m.dz * 1.4 + rand(-.7, .7), -m.dx * rand(8, 26) + rand(-3, 3), rand(-2, 3), -m.dz * rand(8, 26) + rand(-3, 3), rand(.18, .4), rand(.7, 1.2), .2, 4.6, 1.9, .5, .85, 0, 1, 2); }
    }
    m.dK = k.boost; m.boosting = m.dT > 0; m.dG = m.boosting ? .15 : (m.dG || 0) - dt; if (!m.boosting && m.boostWait <= 0) m.boost = Math.min(m.cls.boostMax, m.boost + 45 * dt);
  }
  mend(by, n, amt) { const v = Math.min(amt, n.cls.hp - n.hp); if (v <= 0) return 0; n.hp += v; n.heal = .2; if (n !== by) by.fixed += v; return v; }
  // 수리 광선이 닿을 다친 아군. 사용자는 보고 있는 쪽에서, AI는 가까운 순으로 고른다
  findHurt(m, range) {
    let best = null, q = 1e9; for (const n of this.mechs) { if (!n.alive || n === m || n.team !== m.team || n.hp > n.cls.hp * (n === m.fixT ? .9999 : m.bot ? .92 : .99)) continue; this.center(n, a); d.subVectors(a, m.eye); const l = d.length(); if (l > range) continue; const c = d.dot(m.dir) / l; if (!m.bot && c < .82) continue; const r = m.bot ? l * (n === m.fixT ? .6 : 1) + n.hp / n.cls.hp * 10 : (1 - c) * 60 + l * .1; if (r < q && sees(m.eye, a)) { q = r; best = n; } } return best;
  }
  bump(m, n) {
    if (!m.alive || !n.alive || Math.abs(m.pos.y - n.pos.y) > 4) return; const dx = n.pos.x - m.pos.x, dz = n.pos.z - m.pos.z, r = (m.cls.r + n.cls.r) * .92, q = dx * dx + dz * dz, far = m.team !== n.team && (m.dG > 0 || n.dG > 0) ? r + 1.2 : r; if (q > far * far) return; // 돌진 중에는 내민 팔과 방패 길이만큼 먼저 닿는다
    const l = Math.sqrt(q) || .01, k = Math.max(0, r - l) / 2 / l; m.pos.x -= dx * k; m.pos.z -= dz * k; n.pos.x += dx * k; n.pos.z += dz * k;
    if (m.team === n.team) return; for (const [p, o, s] of [[m, n, 1], [n, m, -1]]) if (p.cls.id === 'rhino' && p.dG > 0 && p.ram <= 0 && (p.vel.x * dx + p.vel.z * dz) * s / l > 10) this.ram(p, o, dx / l * s, dz / l * s);
  }
  // 들이받기: 부딪힌 쪽은 뒤로 튕겨 밀려나고, 들이받은 쪽은 그 자리에 멈칫한다
  ram(p, o, nx, nz) {
    p.ram = .3; p.dG = 0; const v = Math.hypot(p.vel.x, p.vel.z) || 1; let x = nx + p.vel.x / v, z = nz + p.vel.z / v; const l = Math.hypot(x, z) || 1; x /= l; z /= l;
    const at = new THREE.Vector3(p.pos.x + nx * (p.cls.r + .3), p.pos.y + 3.3, p.pos.z + nz * (p.cls.r + .3)), mine = p.me || o.me;
    p.dT = 0; p.boosting = false; p.vel.x = -x * 5; p.vel.z = -z * 5; p.jolt = -.7; S.crash(mine ? null : at, 1); this.fx.crash(at, x, z);
    if (!o.boss) { const w = SHOVE[o.cls.id] * (o.siege ? .4 : o.gd > .65 ? .6 : 1); o.kT = o.kD = .4; o.kx = x * w; o.kz = z * w; o.dT = 0; o.boosting = false; o.chg = 0; if (o.ground && !o.siege) { o.vel.y = 4.5; o.ground = false; o.pos.y += .02; } }
    this.hurt(o, 45, p, at, 'ram'); if (!o.boss && o.alive) o.jolt = Math.sin(o.yaw) * x + Math.cos(o.yaw) * z > 0 ? 1.9 : -1.9;
    if (o.me) o.shake = 1; if (mine) this.on.ram?.(o, p, x, z);
  }
  shove(m, dt) { m.kT -= dt; const q = .3 + .7 * Math.max(0, m.kT / m.kD); m.vel.x = m.kx * q; m.vel.z = m.kz * q; if (Math.random() < dt * 34) this.fx.dust(m.pos.x, groundAt(m.pos.x, m.pos.z, m.pos.y + 1), m.pos.z, .9); if (m.pos.y < .6 && Math.random() < dt * 40) this.fx.ember(m.pos.x + rand(-1, 1), m.pos.y + .2, m.pos.z + rand(-1, 1), m.vel.x * .5 + rand(-4, 4), rand(2, 6), m.vel.z * .5 + rand(-4, 4), .4); }
  muzzle(m, o, sub) { const p = (sub ? SUBMUZ : MUZZLE)[m.cls.id], alt = m.alt && !sub; o.set(alt ? -p[0] : p[0], p[1], p[2]).applyMatrix4((sub ? m.cls.id === 'falcon' ? m.rig.armL : m.rig.torso : alt ? m.rig.armL : m.rig.armR).matrixWorld); if (m.me && this.firstPerson) { this.fwd(m.yaw, m.pitch, d); e.crossVectors(d, UP).normalize(); o.copy(m.eye).addScaledVector(d, 3.4).addScaledVector(e, sub && m.cls.id === 'falcon' || alt ? -1.2 : 1).addScaledVector(UP, sub ? .3 : -.75); if (m.zoom) o.addScaledVector(d, 7).addScaledVector(UP, -1.4); } return o; }

  tip(m) { this.muzzle(m, b); if (m.me && this.firstPerson) { this.fwd(m.yaw, m.pitch, d); e.crossVectors(d, UP).normalize(); b.copy(m.eye).addScaledVector(d, 3.4).addScaledVector(e, 1.6).addScaledVector(UP, -1.1); } } // 1인칭에서는 화면의 포구 끝에 맞춘다
  // 레이저 포: 누르는 동안 모으고 놓으면 쏜다. 모은 만큼 세다
  laser(m, M, dt) {
    if (m.fireT > 0 || m.reT > 0 || m.ammo <= 0 || m.fixT) { m.chg = 0; return; }
    if (m.ctl.fire) {
      m.chg = Math.min(1, m.chg + dt / M.charge); const q = m.chg; this.tip(m); const k = m.me && this.firstPerson ? .5 : m.me ? 1.8 : 1.2, s = .4 + q * 1.2;
      this.fx.glow(b, s * k * (1 + Math.random() * .12)); if (Math.random() < dt * (18 + q * 30)) { a.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(1.1, 2) * k); this.fx.add(b.x + a.x + m.vel.x * .02, b.y + a.y, b.z + a.z, -a.x * 4 + m.vel.x, -a.y * 4 + m.vel.y, -a.z * 4 + m.vel.z, .25, .16 * k, .05, .5, 1.6, 6, 1, 1, 1); }
      if (q > .3) this.fx.flash(b.x, b.y, b.z, 60 * q, .06, '#4aa8ff'); return;
    }
    if (m.chg <= 0) return; const q = m.pow = m.chg, snd = m.me ? null : m.pos; m.chg = 0; m.fireT = M.rate; m.ammo--; m.spot = Math.max(m.spot, 1.5); m.rig.kick = 1;
    const sp = M.spread * (m.bot ? 4 : 1), ay = Math.atan2(-m.dir.x, -m.dir.z), ap = Math.asin(clamp(m.dir.y, -1, 1)); this.tip(m); this.fwd(ay + rand(-sp, sp), ap + rand(-sp, sp), c); if (m.me) { this.on.fire?.(m, 'laser'); m.shake = Math.max(m.shake, .25 + q * .5); }
    const RG = reach(), wall = ray(m.eye, c, RG), t = this.hitMech(m.eye, c, wall, m.team, m), len = this.hitT, dmg = M.low + (M.dmg - M.low) * q; this.smash.ray(m.eye, c, len, dmg * 1.5, m); e.copy(m.eye).addScaledVector(c, len); d.subVectors(e, b); const tl = d.length(); d.divideScalar(tl || 1);
    this.fx.lance(b, d, tl, .1 + q * .24, .16 + q * .2); this.fx.glow(b, 1 + q * 1.4, .1); this.fx.flash(b.x, b.y, b.z, 120 + q * 160, .2, '#4aa8ff'); S.laser(snd, q);
    if (t) { this.dent(t, m.eye, c, e, .6 + q * .5); this.hurt(t, dmg * fall(len, M.range), m, e, 'hit'); } const wallHit = !t && len < RG - .1; if (wallHit) { ray(m.eye, c, RG); this.fx.mark(e.x, e.y, e.z, hitN, 1 + q * 1.4); this.dents.onWall(e, c, .8 + q * .8); } if (!t && !wallHit) return; this.fx.burst(e, .5 + q);
    const z = M.splash * q, x = { x: e.x, y: e.y, z: e.z }; if (z < 1) return; const X = this.boss; if (X?.alive && X !== t && X.team !== m.team && X.dist(e) < z) this.hurt(X, dmg * .35, m, e, 'splash');
    for (const n of this.soft()) if (n !== t && n.alive && n.team !== m.team) { this.center(n, a); const l = Math.max(0, a.distanceTo(x) - n.cls.r); if (l < z) this.hurt(n, dmg * .35 * (1 - l / z * .7), m, a, 'splash'); }
  }
  // 광선에 맞은 적 기체
  dent(t, from, dir, at, s) { this.dents.onBody(t, from, dir, at, s, this.R.geo); } // 맞은 기체에 총알 자국을 남긴다
  hitMech(o, dir, max, team, me) {
    let best = null, t = max;
    for (const m of this.soft()) {
      if (!m.alive || m.team === team || m === me || (m.mob && me?.bot && me.ai?.tgt?.boss)) continue; const ox = o.x - m.pos.x, oz = o.z - m.pos.z, A = dir.x * dir.x + dir.z * dir.z; if (A < 1e-6) continue;
      const B = ox * dir.x + oz * dir.z; if (m.rig) { const w = this.hitParts(m, o, dir, t, ox * ox + oz * oz - B * B / A, B, A); if (w < t) { t = w; best = m; } }
      const r = m.cls.r * .92, C = ox * ox + oz * oz - r * r, q = B * B - A * C; if (q < 0) continue; const s = (-B - Math.sqrt(q)) / A; if (s < 0 && C > 0 || s >= t) continue; const u = Math.max(0, s), y = o.y + dir.y * u - m.pos.y; if (y < .1 || y > this.tall(m)) continue; t = u; best = m;
    }
    this.hitPart = null; const X = this.boss; if (X?.alive && X.team !== team && X !== me && X.ray(o, dir, t)) { t = X.hitT; best = X; this.hitPart = X.part; }
    this.hitT = t; return best;
  }
  // 가운데 원기둥 밖으로 나온 팔·방패·포탑·다리: 상자로 거른 다음 보이는 장갑 면과 견준다
  hitParts(m, o, dir, max, side, B, A) {
    const Z = m.mod?.size || 1; if (side > 25 * Z * Z || -B / A - 6 * Z > max || -B / A < -6 * Z) return max; let t = max;
    for (const [k, x] of m.rig.parts()) {
      const g = this.R.geo[m.cls.id + m.team][k]; if (!g) continue; if (!g.boundingBox) g.computeBoundingBox(); const X = g.boundingBox; hM.copy(x.matrixWorld).invert(); hO.copy(o).applyMatrix4(hM); hD.copy(dir).transformDirection(hM); // 크기가 다른 대장은 아래에서 거리를 되돌린다
      let u = 0, v = max / Z, ok = true; for (const w of ['x', 'y', 'z']) { const p = hO[w], q = hD[w]; if (Math.abs(q) < 1e-9) { if (p < X.min[w] || p > X.max[w]) { ok = false; break; } continue; } let i = (X.min[w] - p) / q, j = (X.max[w] - p) / q; if (i > j) { const n = i; i = j; j = n; } if (i > u) u = i; if (j < v) v = j; if (u > v) { ok = false; break; } }
      if (!ok || u * Z >= t) continue; const s = Math.max(0, u * Z - .2), h = this.dents.cast([[x, g]], hP.copy(o).addScaledVector(dir, s), dir); if (h) t = Math.min(t, s + hO.copy(o).addScaledVector(dir, s).applyMatrix4(hM).distanceTo(h.p) * Z);
    } return t;
  }
  hurtBoss(m, amt, by, how) {
    if (!m.alive || this.over) return; if (by.bot && this.boss.team === 0) amt *= .85; const crit = how === 'hit' && this.hitPart === 'core'; if (crit) amt *= m.coreX || 2; if (how === 'hit') m.partHit?.(this.hitPart, amt * (by.siege ? 2 : 1), by); if (by.siege && how === 'hit') amt *= 2; by.dealt += amt; m.hp -= amt; m.hurt = .06; if (by.me) this.on.hit?.(amt, crit, m);
    if (m.hp <= 0) { m.hp = 0; m.alive = false; if (by.kills !== undefined) by.kills++; this.on.kill?.(m, by); S.play('g-boombig', null, 1, .5); this.finishBoss(true); }
  }
  hurt(m, amt, by, at, how) {
    if (by?.atT > 0) amt *= ATK; if (m.fwT > 0) amt *= DEF; // 생존 아이템: 공격력 증가, 방화벽
    if (m.boss) return this.hurtBoss(m, amt, by, how); if (m.drone) return by && this.hurtDrone(m, amt, by);
    if (!m.alive || m.safe > 0 || this.over) return; let crit = false; if (by?.pw) amt *= by.pw;
    if (by) {
      if (by.bot && !m.bot) amt *= LV[this.level].dmg; const sr = this.src || by, dx = m.pos.x - sr.pos.x, dz = m.pos.z - sr.pos.z, l = Math.hypot(dx, dz) || 1, f = (-Math.sin(m.yaw) * dx - Math.cos(m.yaw) * dz) / l;
      if (m.gd > .65 && f < .55) { amt *= f < -.45 ? .1 : .5; /* 방패: 앞 90%, 옆 50%. 뒤는 그대로 */ if (at) this.fx.spark(at.x, at.y, at.z, UP, 4, 1); S.clang(m.me ? null : m.pos, .35); }
      else if (how !== 'splash' && f > .55) { amt *= 1.5; crit = true; }
      if (crit && at && by.me) { this.fx.spark(at.x, at.y, at.z, UP, 9, 1); this.fx.add(at.x, at.y, at.z, 0, 0, 0, .16, .6, 2.6, 5, 2.2, .5, .9, 3, 1); } by.dealt += Math.min(amt, m.hp); m.last = sr; m.spot = 3; if (m.ai.tgt !== sr && m.bot && !sr.mob && (!m.ai.tgt || Math.random() < .2)) { m.ai.tgt = by.boss && m.ai.tgt ? m.ai.tgt : sr; m.ai.see = LV[this.level].react * .5; }
      if (by.me) this.on.hit?.(amt, crit, m); if (m.me) this.on.hurt?.(amt, sr);
    }
    if (m.cls.id === 'bear' && m.still > .5) amt *= .7; if (m.siege && by && Math.sin(m.yaw) * (m.pos.x - by.pos.x) + Math.cos(m.yaw) * (m.pos.z - by.pos.z) > 0) amt *= .7; 
    if (how === 'hit' && by?.cls?.id === 'heron') { m.mark = 5; m.spot = 5; }
    m.hp -= amt; m.hurt = .12; if (by) { const sr = this.src || by, q = -Math.sin(m.yaw) * (m.pos.x - sr.pos.x) - Math.cos(m.yaw) * (m.pos.z - sr.pos.z); m.jolt = clamp((m.jolt || 0) + (q > 0 ? -1 : 1) * Math.min(1, amt / 45 + .12), -1.2, 1.2); } if (m.me) m.shake = Math.min(1, m.shake + amt / 60); if (m.hp <= 0) this.die(m, by);
  }
  die(m, by) {
    m.alive = false; m.hp = 0; m.deaths++; m.wait = m.me ? 3.5 : 5; m.ready = false; m.zoom = m.shield = false; if (m.dro) { const o = m.dro; o.alive = false; m.dro = m.pilot = null; this.fx.boom(o.pos.x, o.pos.y + .8, o.pos.z, 1.2); S.dronePop(o.pos, 1); } m.pilot = null; if (by && by !== m) { if (by.cls.id === 'rhino' && by.alive) this.mend(by, by, 90); by.kills++; this.score[by.team]++; } else this.score[1 - m.team]++;
    this.center(m, a); this.fx.boom(a.x, a.y, a.z, 1.5); S.play('g-boombig', m.me ? null : m.pos, 1, .75); m.rig.root.updateMatrixWorld(true);
    const far = by?.me ? 1.5 : 1; if (by?.me) { // 내가 격파하면 충격파와 파편, 잇따른 폭발을 더한다
      this.fx.add(a.x, a.y, a.z, 0, 0, 0, .45, 2, 17, 4, 2.4, 1.1, .8, 3, 1); this.fx.add(a.x, a.y, a.z, 0, 0, 0, .14, 7, 11, 6, 4.4, 2.6, 1, 2, 1); for (let i = 0; i < 26; i++) this.fx.add(a.x, a.y, a.z, rand(-24, 24), rand(3, 22), rand(-24, 24), rand(.7, 1.3), .22, .05, 6, 2.4, .6, 1, 1, 1, .8, 24);
      this.pops = [.16, .34, .6].map(t => ({ t, x: a.x + rand(-2, 2), y: a.y + rand(-1, 1.5), z: a.z + rand(-2, 2) }));
    }
    for (const [n, o] of m.rig.parts()) { const p = V(), q = new THREE.Quaternion(), s = V(); o.matrixWorld.decompose(p, q, s); if (this.debris.length > 90) this.debris.shift(); this.debris.push({ cls: m.cls.id, team: m.team, n, p, q, r: V(), w: V().set(rand(-6, 6), rand(-6, 6), 0), v: V().set(rand(-9, 9), rand(5, 15), rand(-9, 9)).multiplyScalar(far).addScaledVector(m.vel, .4), t: rand(6, 9), smoke: Math.random() < .4 }); }
    this.fx.mark(m.pos.x, m.pos.y + .01, m.pos.z, UP, 9); if (m.chief) { m.mark = m.spot = 0; this.fx.boom(a.x, a.y + 2, a.z, 2.4); } this.wave?.died(m); this.range?.died(m); this.on.kill?.(m, by);
  }

  // 기관총 반동: 5발까지는 그대로, 더 쏘면 조준이 조금씩 올라간다(최대 약 2.9도). 손을 떼면 올라간 만큼만 돌아온다
  recoil(m, on, dt) {
    if (m.rq > 0) { const q = m.rq * Math.min(1, dt * 22), top = m.siege ? .008 : .05, u = Math.min(q, Math.max(0, top - (m.rc || 0)), .95 - m.pitch); m.rq -= q; if (u > 0) { m.pitch += u; m.rc = (m.rc || 0) + u; } }
    if (on) return; m.rq = 0; m.rn = Math.max(0, (m.rn || 0) - dt * 25); if (m.rc > 0) { const u = Math.min(m.rc, m.rc * dt * 11 + dt * .02); m.rc -= u; if (!m.bot) m.pitch -= u; }
  }
  weapons(m, dt) {
    const k = m.ctl, L = m.cls; if (L.siege) { if (k.sub && !m.subW0) this.setSiege(m, !m.siege); m.subW0 = k.sub; } if (L.nest) { if (k.sub && !m.subW0) { if (!m.dro) { if (!Nest.launch(this, m) && m.me) this.on.nest?.('wait'); } else Nest.recall(this, m); } m.subW0 = k.sub; } const M = this.gun(m); m.fireT -= dt; m.subT -= dt; if (m.mgT > 0 && ((m.mgT += dt) > .3 || !k.fire || m.reT > 0 || m.ammo <= 0) && m.mgT > .04) { S.tail(m.mgN, m.me ? null : m.pos, m.me ? m.mgN === 'mc-end' ? .7 : 1 : .6, m.mgT); m.mgT = 0; } /* 연사가 멈추면 총성이 멀리 울린다 */ m.podO -= dt; m.flame = Math.max(0, m.flame - dt); this.recoil(m, k.fire && m.reT <= 0 && m.ammo > 0, dt);
    if (m.reT > 0) { m.reT -= dt; if (m.reT <= 0) { m.ammo = M.mag;  } } else if (m.ammo <= 0 || (k.reload && m.ammo < M.mag)) { m.reT = M.reload;  }
    if (L.sub.kind === 'shield') { if (m.bot) m.shield = !!k.sub; else { if (k.sub && !m.subW0) { m.shield = !m.shield; } m.subW0 = k.sub; } // 사람은 한 번 눌러 켜고 다시 눌러 끈다
      const w = m.gd, sh = m.shield && !(k.fire && m.reT <= 0 && m.ammo > 0) && m.flame <= 0 && m.podO <= 0; m.gd = clamp(w + (sh ? dt : -dt) / .18, 0, 1); if (sh !== !!m.sh0) { m.sh0 = sh; const at = m.me ? null : m.pos, v = m.me ? .9 : .6; if (sh && w < .5) S.play('g-shc', at, v, 1, .3); else if (!sh && w > .5) S.play('g-sho', at, v, 1, .3); } } // 방패: 다 모였을 때만 막고, 쏘면 열린다
    m.zoom = L.sub.kind === 'zoom' && !!k.sub;
    if (m.safe > 0 && (k.fire || k.sub)) m.safe = 0;
    if (M.kind === 'laser') this.laser(m, M, dt); else if (k.fire && m.fireT <= 0 && m.reT <= 0 && m.ammo > 0 && m.gd < .35 && !m.fixT) {
      m.fireT = M.rate / (L.id === 'falcon' && m.haste > 0 ? 1.4 : 1) + Math.min(0, m.fireT > -dt ? m.fireT : 0); m.ammo--; m.spot = Math.max(m.spot, 1.5); m.rig.kick = Math.min(1, m.rig.kick + (M.kind === 'gun' ? .35 : M.kind === 'flame' ? .05 : 1));
      m.alt = (m.siege || L.id === 'falcon') && !m.alt; // 시즈 모드는 양팔을 번갈아, 글리치는 양팔로 함께 쏜다
      this.muzzle(m, b); const sp = m.zoom ? .0006 : M.spread * (m.bot ? 1.6 : 1) * (m.ground ? 1 : 1.6), snd = m.me ? null : m.pos;
      const ay = Math.atan2(-m.dir.x, -m.dir.z), ap = Math.asin(clamp(m.dir.y, -1, 1)); this.fwd(ay + rand(-sp, sp), ap + rand(-sp, sp), c); if (m.me) this.on.fire?.(m, M.kind); if (M.kind === 'gun' && (m.rn = (m.rn || 0) + 1) > 5) m.rq = (m.rq || 0) + (m.siege ? .0003 : .0022);
      // 글리치는 두 팔이 저마다 한 발씩 쏜다. 한쪽만 맞을 수도 있다
      if (M.kind === 'gun' || M.kind === 'rail') for (let arm = 0; arm < (L.id === 'falcon' ? 2 : 1); arm++) {
        if (arm) { m.alt = !m.alt; this.muzzle(m, b); m.alt = !m.alt; this.fwd(ay + rand(-sp, sp), ap + rand(-sp, sp), c); }
        const RG = reach(), wall = ray(m.eye, c, RG), t = this.hitMech(m.eye, c, wall, m.team, m), len = this.hitT; this.smash.ray(m.eye, c, len, M.dmg, m); e.copy(m.eye).addScaledVector(c, len); d.subVectors(e, b); const tl = d.length(); d.divideScalar(tl || 1);
        if (M.kind === 'gun') { this.fx.tracer(b, d, tl, bulletOf(m, this), M.tw || .08); if (!(m.me && this.firstPerson)) this.fx.muzzle(b, d, .52); if (m.me) this.fx.flash(b.x + d.x, b.y + .3, b.z + d.z, 35 + Math.random() * 25, .06); if (!arm) { S.play(m.siege ? 'mc' : 'mg', snd, m.me ? m.siege ? .62 : .9 : .6, 1, m.me ? 0 : .04); m.mgT = .001; m.mgN = m.siege ? 'mc-end' : 'mg-end'; } if (m.me) m.shake = Math.max(m.shake, .1); }
        else { this.fx.beam(b, d, tl, new THREE.Color(1.6, 3.4, 6), m.zoom ? .07 : .16); this.fx.beam(b, d, tl, new THREE.Color(.25, .7, 1.8), m.zoom ? .2 : .5, .55); if (!(m.me && m.zoom)) { this.fx.muzzle(b, d, 1.6); this.fx.flash(b.x, b.y, b.z, 160, .2); } S.heavyShot(snd); if (m.me) m.shake = .8; }
        if (t) { this.dent(t, m.eye, c, e, M.kind === 'rail' ? 1.05 : .55); this.hurt(t, M.dmg * (M.kind === 'rail' ? 1 : fall(len, M.range)), m, e, 'hit'); this.fx.spark(e.x, e.y, e.z, a.copy(c).negate(), M.kind === 'rail' ? 16 : 5, 1); if (Math.random() < .4) t.me ? S.clang(null, .3) : S.thud(t.pos, .3); }
        else if (len < RG - .1) { ray(m.eye, c, RG); this.fx.spark(e.x, e.y, e.z, hitN, M.kind === 'rail' ? 12 : 4); if (!this.dents.onWall(e, c, M.kind === 'rail' ? 1.5 : .62) && (MAP === 'park' || MAP === 'city') && Math.abs(e.x) < W - 1 && Math.abs(e.z) < D - 1) this.fx.mark(e.x, e.y, e.z, hitN, .5); }
      } else if (M.kind === 'cannon') { // 화면 가운데가 가리키는 곳으로 날아가게 한다
        const RG = reach(), wall = ray(m.eye, c, RG); this.hitMech(m.eye, c, wall, m.team, m); const len = this.hitT; e.copy(m.eye).addScaledVector(c, Math.max(12, len)); if (len < RG - .1) e.y += 2.5 * (len / M.speed) ** 2 * clamp((len - 150) / 100, 0, 1); d.subVectors(e, b).normalize(); this.shot('shell', b, d, M.speed, M.dmg, M.splash, m, 2.4); this.fx.muzzle(b, d, m.me ? this.firstPerson ? 1.3 : 3.8 : 2.6); this.fx.flash(b.x, b.y, b.z, 170, .14); S.play('g-boom', snd, .75, .8); S.play('g-spear', snd, .4, .5); if (m.me) m.shake = .9;
      } else { // 화염
        m.flame = .15; this.tip(m); (m.fp ||= V()).copy(b); (m.fd ||= V()).copy(c); const wall = ray(m.eye, c, M.range + 2), near = m.me && this.firstPerson ? .6 : 1; // 보이는 불길. 판정은 아래에서 따로 한다
        for (let i = 0; i < 4; i++) { const s = rand(34, 51), q = i * .6; this.fx.fire(b.x + c.x * q, b.y + c.y * q, b.z + c.z * q, (c.x + rand(-.075, .075)) * s + m.vel.x * .7, (c.y + rand(-.06, .07)) * s, (c.z + rand(-.075, .075)) * s + m.vel.z * .7, rand(.55, .95), rand(.3, .45) * near, rand(1.9, 3.2), rand(.72, 1.08), i ? .88 : .65, 0, rand(.9, 1.5), -8); }
        if (Math.random() < .55) this.fx.add(b.x + c.x * 2, b.y, b.z + c.z * 2, (c.x + rand(-.14, .14)) * 38, c.y * 38 + rand(1, 5), (c.z + rand(-.14, .14)) * 38, rand(.5, 1.1), .09, .03, 6, 2.6, .6, 1, 1, 1, 1.4, -2);
        if (Math.random() < .4) { const q = rand(12, 21); this.fx.add(b.x + c.x * q, b.y + c.y * q + 1, b.z + c.z * q, c.x * 6, rand(3, 5), c.z * 6, rand(1.2, 1.9), 1, 3.4, .07, .06, .06, .34, 0, 0, 1); }
        if (wall < M.range + 1.5) { e.copy(m.eye).addScaledVector(c, wall); ray(m.eye, c, M.range + 2); e.addScaledVector(hitN, .25); const n = hitN; for (let i = 0; i < 2; i++) this.fx.fire(e.x, e.y, e.z, rand(-8, 8) * (1 - Math.abs(n.x)) + n.x * 3, rand(0, 8) * (1 - n.y * .7), rand(-8, 8) * (1 - Math.abs(n.z)) + n.z * 3, rand(.35, .6), .6, rand(1.3, 2.1), 1, .85, 0, 2.6, -5); if (n.y > .5) { if (Math.random() < .35) { a.copy(e).setY(e.y - .2); this.fx.burn(a, rand(1.4, 2.6)); } } if (Math.random() < .1) this.fx.mark(e.x, e.y, e.z, n, rand(1.6, 2.8)); }
        this.smash.ray(m.eye, c, Math.min(wall, M.range), M.dmg * M.rate, m); this.fx.flash(b.x + c.x * 6, b.y + 1, b.z + c.z * 6, rand(90, 170), .14, '#ff8a3a');
        if (this.boss?.alive && this.boss.team !== m.team) { for (const q of [9, 15, 20]) { e.copy(m.eye).addScaledVector(c, q); if (this.boss.dist(e) < 5.5) { this.hitPart = null; this.hurt(this.boss, M.dmg * M.rate, m, e, 'flame'); break; } } }
        for (const t of this.soft()) if (t.alive && t.team !== m.team) { this.center(t, a); d.subVectors(a, m.eye); const l = d.length(); if (l < M.range + t.cls.r && (l < 3 || d.dot(c) / l > 1 - .05 - .6 / l) && sees(m.eye, a)) { t.lit = 1.1; this.hurt(t, M.dmg * M.rate, m, a, 'flame'); } }
      }
    }
    // 보조 무기
    const Q = L.sub;
    if (Q.kind === 'repair') {
      if ((m.fixS = (m.fixS || 0) - dt) <= 0) { m.fixS = .15; m.see = this.findHurt(m, Q.range); } m.fixT = k.sub && m.see?.alive ? m.see : null; const n = m.fixT;
      if (!n) { if (m.fixOn) { m.fixOn = false; if (m.me) S.fixHand(0); } } else { // 줄기를 타고 빛이 흐르고, 닿은 자리에서는 용접 불똥이 튄다
        const snd = m.me ? null : m.pos, v = this.mend(m, n, Q.heal * dt); if (!m.fixOn) { m.fixOn = true; m.fixW = m.fixR = 0; if (m.me) S.fixHand(1); }
        this.center(n, a); c.subVectors(m.eye, a).setY(0).normalize(); if ((m.fixR -= dt) <= 0) { m.fixR = .55; m.fixX = rand(-.8, .8); m.fixY = rand(-.9, 1.2); S.wrench(m.me ? null : n.pos, m.me ? .5 : .3); }
        a.addScaledVector(c, n.cls.r * 1.2); a.x += c.z * m.fixX; a.z -= c.x * m.fixX; a.y += m.fixY;
        if ((m.fixW -= dt) <= 0) {
          m.fixW = .05; if (m.me && this.firstPerson) { this.fwd(m.yaw, m.pitch, d); e.crossVectors(d, UP).normalize(); b.copy(m.eye).addScaledVector(d, 3).addScaledVector(e, -.95).addScaledVector(UP, -.72); } else b.set(0, 0, -.75).applyMatrix4(m.rig.tool.matrixWorld);
          d.subVectors(a, b); const l = d.length(); d.divideScalar(l || 1); this.fx.weld(b, a, d, l, c); S.weld(m.me ? null : n.pos, m.me ? .55 : .35);
        }
        if (v > 0 && n.hp >= n.cls.hp - .01) { this.fx.mended(n.pos, n.cls); if (m.me || n.me) S.fixed(); if (m.me) this.talk.thanks(n); if (m.me) this.on.fixed?.(n); }
      }
    }
    const PD = L.pod || Q; if (PD.kind === 'missile' || PD.kind === 'rocket') { // 미사일은 모든 기체가 Q로 쏜다
      m.lockT = PD.kind === 'missile' ? this.findLock(m, .97) : null;
      if ((k.pod || (k.sub && !L.pod)) && m.subT <= 0 && !m.subQ) { m.subQ = PD.n; m.subW = 0; m.subAt = m.lockT; m.subT = PD.cd; m.spot = 2; m.podO = .45; }
      if (m.subQ && (m.subW -= dt) <= 0) { m.subW = PD.top ? .03 : .09; m.subQ--; this.muzzle(m, b, 1); if (PD.top && this.loft(m, PD, b)) return; c.copy(m.dir); const wall = ray(m.eye, c, reach()); this.hitMech(m.eye, c, wall, m.team, m); e.copy(m.eye).addScaledVector(c, Math.max(14, this.hitT)); d.subVectors(e, b).normalize(); const sp = PD.kind === 'rocket' ? .035 : .1; d.x += rand(-sp, sp); d.y += rand(-sp * .3, sp) + (PD.kind === 'missile' ? .1 : 0); d.z += rand(-sp, sp); d.normalize(); this.shot(PD.kind, b, d, PD.kind === 'rocket' ? 62 : 44, PD.dmg, PD.splash, m, 3.2, m.subAt); if (PD.kind === 'missile' && !m.subAt && this.hitT > 100 && this.hitT < reach() - .1) this.shots[this.shots.length - 1].to = V().copy(m.eye).addScaledVector(c, this.hitT); this.fx.muzzle(b, d, 1); if (m.me) this.on.fire?.(m, PD.kind); S.play('g-rocket', m.me ? null : m.pos, .6, .9); if (m.me) m.shake = Math.max(m.shake, .3); }
    }
  }
  findLock(m, cos) { let best = null, q = cos; for (const t of this.foes(m)) if (t.alive && t.team !== m.team && !(t.zom && this.boss?.alive)) { this.center(t, a); d.subVectors(a, m.eye); const l = d.length(); if (l > 130 - this.haze * 80) continue; const k = d.dot(m.dir) / l; if (k > q && sees(m.eye, a)) { q = k; best = t; } } return best; }
  // 포격형 유도탄: 위로 쏘아 올린 뒤 겨눈 곳 둘레의 적에게 나눠 떨어진다. 머리 위가 막혀 있으면 곧게 쏜다
  loft(m, PD, p) {
    const i = PD.n - 1 - m.subQ; if (i === 0) {
      m.top = ray(p, UP, 14) > 13.5; if (m.top) {
        const far = MAP === 'city' ? 300 : 130, w = ray(m.eye, m.dir, far); this.hitMech(m.eye, m.dir, w, m.team, m); const at = m.topAt = V().copy(m.eye).addScaledVector(m.dir, Math.max(10, this.hitT)); if (m.subAt) this.center(m.subAt, at); else if (this.hitT > far - 1) at.y = Math.max(0, groundAt(at.x, at.z, at.y));
        const L = this.foes(m).filter(t => t !== m.subAt && t.alive && t.team !== m.team && Math.hypot(t.pos.x - at.x, t.pos.z - at.z) < 18).sort((x, y) => x.pos.distanceToSquared(at) - y.pos.distanceToSquared(at)).slice(0, 3); m.topL = m.subAt ? [m.subAt, m.subAt, ...L] : L;
      }
    }
    if (!m.top) return false; const q = i / PD.n * 6.283 + .4; this.fwd(m.yaw, 0, d); d.multiplyScalar(.3); d.x += Math.cos(q) * .24; d.z += Math.sin(q) * .24; d.y = 1; d.normalize();
    this.shot('missile', p, d, 27, PD.dmg, PD.splash, m, 5, m.topL.length ? m.topL[i % m.topL.length] : null); const s = this.shots[this.shots.length - 1]; s.up = .38 + i * .03; s.at = m.topAt; this.fx.muzzle(p, d, 1); if (m.me) { this.on.fire?.(m, 'missile'); m.shake = Math.max(m.shake, .3); } if (i % 2 === 0) S.play('g-rocket', m.me ? null : m.pos, .6, rand(.82, 1)); return true;
  }
  shot(kind, p, dir, sp, dmg, splash, by, t, tgt) { if (this.shots.length < 220) this.shots.push({ kind, p: p.clone(), v: dir.clone().multiplyScalar(sp), sp, dmg, splash, by, t: 12, g: t, age: 0, tgt, sm: 0 }); }
  fly(dt) {
    let n = 0; this.fx.st.length = 0;
    this.shots = this.shots.filter(s => {
      s.t -= dt; s.age += dt; if (s.age > s.g && !s.at) s.tgt = null; /* 유도는 정해진 시간만. 놓친 뒤에는 곧게 날아간다 */ if (s.up > 0) s.up -= dt; else if (s.at) { // 꼭대기에서 몸을 돌려 내리꽂는다
        const T = s.tgt; if (T?.alive) { this.center(T, a); if (!s.lost && (T.boosting || T.jet || T.dT > 0) && a.distanceTo(s.p) < 20) { s.lost = true; s.at = a.clone(); } if (s.lost) a.copy(s.at); } else a.copy(s.at); /* 떨어지기 직전에 부스터를 쓰면 놓친다 */ a.sub(s.p).normalize(); d.copy(s.v).normalize(); const g = Math.acos(clamp(d.dot(a), -1, 1)); s.tr = Math.min(8.5, (s.tr || 3.4) + 6 * dt); s.sp = Math.min(66, s.sp + (g < .9 ? 62 : 6) * dt); s.v.copy(d).lerp(a, Math.min(1, s.tr * dt / (g || 1))).normalize().multiplyScalar(s.sp);
      } else if (s.tgt && s.tgt.alive) { this.center(s.tgt, a).sub(s.p).normalize(); s.v.addScaledVector(a, dt * 190).normalize().multiplyScalar(s.sp); s.sp = Math.min(72, s.sp + 30 * dt); } else if (s.to) { a.copy(s.to).sub(s.p); if (a.length() < 9) s.to = null; s.v.addScaledVector(a.normalize(), dt * 120).setLength(s.sp); s.sp = Math.min(72, s.sp + 30 * dt); } else if (s.kind === 'shell') s.v.y -= 5 * dt; else if (s.age > 1.2 && s.sp < 72) { s.sp = Math.min(72, s.sp + 30 * dt); s.v.setLength(s.sp); }
      const l = s.v.length() * dt; d.copy(s.v).normalize(); const wall = ray(s.p, d, l), h = this.hitMech(s.p, d, wall, s.by.team, s.by), k = this.hitT; e.copy(s.p).addScaledVector(d, k);
      if (h || k < l - 1e-4 || s.t <= 0) {
        if (!h && k < l) { ray(s.p, d, l); this.fx.mark(e.x, e.y, e.z, hitN, s.splash); this.dents.onWall(e, d, s.kind === 'shell' ? 1.7 : 1.2); e.addScaledVector(hitN, .3); }
        if (h) { this.dent(h, s.p, d, e, s.kind === 'shell' ? 1 : .7); this.hurt(h, s.dmg, s.by, e, 'hit'); } const z = s.splash; b.copy(e); const X = this.boss; if (X && X !== h && X.alive && X.team !== s.by.team) { const q = X.dist(b); if (q < z) this.hurt(X, s.dmg * (1 - q / z * .7), s.by, b, 'splash'); } for (const m of this.soft()) if (m !== h && m.alive && m.team !== s.by.team) { this.center(m, a); const q = Math.max(0, a.distanceTo(b) - m.cls.r); if (q < z) this.hurt(m, s.dmg * (1 - q / z * .7), s.by, a, 'splash'); }
        this.smash.blast(b, z + .6, s.dmg, s.by); this.fx.boom(b.x, b.y, b.z, z / 6); S.play('g-boom', b, .8, s.kind === 'shell' ? .75 : 1, .05); const me = this.me; if (me?.alive && me.pos.distanceTo(b) < 14) me.shake = Math.min(1, me.shake + .35); return false;
      }
      s.p.copy(e); if (s.kind !== 'shell') this.fx.trail(s, d, l);
      else if (s.kind === 'shell' && Math.random() < .7) this.fx.add(s.p.x, s.p.y, s.p.z, 0, 0, 0, .35, .14, .45, .6, .55, .5, .3, 0, 0, 1);
      this._q.setFromUnitVectors(a.set(0, 0, -1), d); this._m.compose(s.p, this._q, a.setScalar(s.kind === 'shell' ? .7 : 1)); if (s.kind === 'shell') this.fx.st.push({ a: V().copy(s.p).addScaledVector(d, -Math.min(11, 1 + (s.far = (s.far || 0) + l))), b: V().copy(s.p).addScaledVector(d, .4), w: .34, c: bulletOf(s.by, this)[1] }); this.shell.setMatrixAt(n, this._m); { const C = s.kind === 'shell' ? bulletOf(s.by, this)[1] : MISSILE; this.shell.instanceColor.setXYZ(n, C.r, C.g, C.b); } n++; return true;
    });
    this.shell.count = n; this.shell.instanceMatrix.needsUpdate = this.shell.instanceColor.needsUpdate = true;
  }
  fxMech(m, dt) {
    if (m.rig.stepped) { if (m.me) this.on.step?.(); S.step(m.me ? null : m.pos, m.me ? .34 : .42, HEAVY[m.cls.id], Math.floor(m.rig.phase * 2) & 1); if (!m.me) this.fx.dust(m.pos.x, m.pos.y, m.pos.z, .5); if (m.me) m.shake = Math.max(m.shake, .07); }
    // 부스터: 걸을 때는 작게, 부스터를 쓰면 길게 뿜는다. 등과 다리에서 나온다
    const sv = Math.hypot(m.vel.x, m.vel.z), want = m.boosting || m.jet ? 1 : sv > 2 ? .2 + .16 * Math.min(1, sv / m.cls.speed) : 0; m.th = (m.th || 0) + (want - (m.th || 0)) * Math.min(1, dt * (want > .5 ? 14 : 6));
    if (m.th > .04 && !(m.me && this.firstPerson)) {
      const N = NOZZLE[m.cls.id], T = m.th, o = m.rig.torso.matrixWorld, bx = Math.sin(m.yaw), bz = Math.cos(m.yaw), k = sv > 3 ? .55 : 0; d.set(bx * .8 - m.vel.x / (sv || 1) * k, m.jet ? -2.2 : -.42, bz * .8 - m.vel.z / (sv || 1) * k).normalize(); const R0 = m.team ? 6 : 6, G0 = m.team ? 2.1 : 3.1, B0 = m.team ? .7 : 1.1;
      for (const s of [-1, 1]) { const f = rand(.82, 1.15), L = (.2 + T * T * 1.9) * f, w = N[3] * .82; a.set(s * N[0], N[1], N[2]).applyMatrix4(o); this.fx.flame(a, d, L * 1.15, w * (.9 + T * .5), R0 * .06, G0 * .035, B0 * .03); this.fx.flame(a, d, L, w * (.75 + T * .25), R0 * .13, G0 * .1, B0 * .07); this.fx.flame(a, d, L * .72, w * (.5 + T * .15), .9, .42, .14); this.fx.flame(a, d, L * .42, w * (.32 + T * .1), 1.5, 1.05, .6); if (T > .15) this.fx.add(a.x, a.y, a.z, 0, 0, 0, .035, w * (.8 + T * 1.3), w * .8, 2.6, 1.15, .35, .55 * T, 1, 1); }
      for (const g of m.rig.legs) { a.set(0, -.25, .34).applyMatrix4(g.sh.matrixWorld); const f = rand(.7, 1.2); this.fx.flame(a, d, (.15 + T * 1.2) * f, .24 + T * .2, .8, .16, .05); this.fx.flame(a, d, (.1 + T * .7) * f, .14 + T * .1, 1.6, .5, .15); }
      if (T > .6 && Math.random() < dt * 90) { const s = Math.random() < .5 ? -1 : 1; a.set(s * N[0], N[1], N[2]).applyMatrix4(o); this.fx.add(a.x, a.y, a.z, d.x * rand(8, 18) + rand(-2, 2) + m.vel.x * .3, d.y * rand(6, 14), d.z * rand(8, 18) + rand(-2, 2) + m.vel.z * .3, rand(.2, .5), .1, .03, 6, 3, 1, 1, 1, 1, 1.5, 9); }
    }
    if (m.boosting && m.ground && Math.random() < dt * 26) this.fx.add(m.pos.x + rand(-1, 1), m.pos.y + .3, m.pos.z + rand(-1, 1), rand(-2, 2), 1, rand(-2, 2), .8, .6, 2.2, .55, .46, .38, .3, 0, 0, 2);
    if (m.flame > 0 && m.fp && !(m.me && this.firstPerson)) { this.muzzle(m, a); for (const [l, w, r, g, q] of [[4.6, .75, .5, .14, .03], [3.2, .5, 1.3, .5, .1], [1.7, .3, .9, 1.1, 1.8]]) this.fx.flame(a, m.fd, l * rand(.8, 1.2), w * rand(.85, 1.15), r, g, q); }
    this.ablaze(m, dt);
    if (m.hp < m.cls.hp * .35 && Math.random() < dt * 9 && !(m.me && this.firstPerson)) { this.center(m, a); this.fx.add(a.x + rand(-.5, .5), a.y + .8, a.z + rand(-.5, .5), 0, 3, 0, 1.3, .5, 1.9, .1, .09, .09, .55, 0, 0, 1); }
  }

  // 내구도가 30% 아래면 불이 붙는다. 낮을수록 불붙은 자리가 늘고 커진다. 보이기만 하고 피해는 없다. 화염에 맞은 기체도 잠깐 탄다
  ablaze(m, dt) {
    m.lit = Math.max(0, (m.lit || 0) - dt); const h = m.hp / m.cls.hp, low = h <= .3 ? 1 - h / .3 : -1; if (low < 0 && m.lit <= 0) return; const fp = m.me && this.firstPerson, N = NOZZLE[m.cls.id], k = low < 0 ? 0 : low;
    const P = [[-N[0] - .55, N[1] + .75, .1], [N[0] + .45, N[1] + .1, N[2] * .55], [.15, N[1] + 1, N[2] * .5], [-N[0] * .6, N[1] - .7, -.7]], n = m.lit > 0 ? 4 : low > .72 ? 4 : low > .38 ? 3 : 2;
    for (let i = 0; i < n; i++) { if (Math.random() > dt * (13 + k * 5)) continue; const q = P[(i + m.id) % 4], s = (.46 + k * .3 + (m.lit > 0 ? .25 : 0)) * rand(.7, 1.3) * (m.me ? .72 : 1); // 내 기체는 앞을 가리지 않게 작게
      if (fp) { if (i > 1) continue; this.fwd(m.yaw, m.pitch, d); e.crossVectors(d, UP).normalize(); a.copy(m.eye).addScaledVector(d, 2.6).addScaledVector(e, (i ? 1 : -1) * rand(1.7, 2.6)).addScaledVector(UP, -1.75); } else a.set(q[0] + rand(-.2, .2), q[1], q[2] + rand(-.2, .2)).applyMatrix4(m.rig.torso.matrixWorld);
      this.fx.fire(a.x, a.y, a.z, m.vel.x * .82 + rand(-.3, .3), rand(1, 1.9), m.vel.z * .82 + rand(-.3, .3), rand(.35, .65), s * .75, s * 1.15, .9, .85, 1, .7, -2); }
    if (Math.random() < dt * (3 + k * 9)) { const q = P[m.id % 4]; a.set(q[0], q[1] + .3, q[2]).applyMatrix4(m.rig.torso.matrixWorld); if (!fp) this.fx.add(a.x, a.y, a.z, rand(-1.5, 1.5), rand(2, 5), rand(-1.5, 1.5), rand(.6, 1.2), .06, .02, 6, 2.4, .5, 1, 1, 1, .6, -1); }
  }

  /* ---------- 인공지능 ---------- */
  think(m, dt) {
    const A = m.ai, k = m.ctl, L = LV[this.level], me = m.cls, P = m.pos; A.t -= dt; A.sideT -= dt;
    const od = this.talk.orderFor(m), an = od === 'keep' ? this.talk.anchor() : null, off = an ? Math.hypot(an.x - P.x, an.z - P.z) : 0; // 내가 말한 지시: go 공격, keep 수비
    const want = WANT[me.id], tac = !m.me && !od && this.tac.on;
    if (A.t <= 0) {
      A.t = .16 + Math.random() * .08; let best = null, q = 1e9;
      for (const t of this.foes(m)) { if (!t.alive || t.team === m.team ) continue; if (t.low && t.pos.distanceTo(P) > 30 || this.tac.unseen(m, t)) continue; const r = (t.boss ? Math.max(40, t.dist(m.eye)) : t.pos.distanceTo(P) * (t.mob && !this.boss?.alive ? 1.3 : t.drone && !t.big ? 1.3 : 1)) * (t === A.tgt ? .7 : 1) * (t.hp < t.cls.hp * .4 ? .8 : 1) * (t.mark > 0 ? .75 : 1) * (od || m.me ? 1 : this.tac.share(m, t)) * (od === 'go' && (t.boss || t === this.talk.focus()) ? .35 : 1) + (t.mob && this.boss?.alive ? t.zom && t.pos.distanceTo(P) < 10 ? 0 : 95 : 0); if (r < (t.boss ? 115 - this.haze * 45 : 115 - this.haze * 73) && r < q) { this.center(t, a); if (sees(m.eye, a)) { q = r; best = t; } } }
      if (best) { if (best !== A.tgt) { A.see = L.react * rand(.6, 1.4); A.tgt = best; } A.vis = 1; best.spot = Math.max(best.spot, .5); A.px = best.pos.x; A.pz = best.pos.z; } else { A.vis = 0; if (A.tgt && !A.tgt.alive) A.tgt = null; }
      A.low = m.hp < me.hp * (A.low ? .85 : od === 'go' ? .12 : .3) && this.level > 0 && !(this.wave && m.team);
      if (Math.hypot(P.x - A.lx, P.z - A.lz) < .5) { if (++A.stuck > 6) { A.path = null; A.stuck = 0; A.hop = .5; A.side *= -1; } } else A.stuck = 0; A.lx = P.x; A.lz = P.z; A.re = (A.re || 0) - 1;
      if (!A.path || A.re <= 0) { // 갈 곳 정하기: 수리, 추격, 전선
        const W1 = me.id === 'otter' && !A.low ? this.mechs.reduce((u, v) => { if (!v.alive || v === m || v.team !== m.team) return u; const r = v.pos.distanceTo(P) + v.hp / v.cls.hp * 40; return r < u[0] ? [r, v] : u; }, [80, null])[1] : null;
        let x, z, yy = 0, gl; if (W1 && !(A.way && !od)) { x = W1.pos.x + rand(-6, 6); z = W1.pos.z + rand(-6, 6); yy = W1.pos.y; } else if (A.low) { const p = pads.reduce((u, v) => Math.hypot(v.x - P.x, v.z - P.z) < Math.hypot(u.x - P.x, u.z - P.z) ? v : u); x = p.x; z = p.z; if (Math.hypot(x - P.x, z - P.z) < 3) { A.path = null; A.re = 10; A.hold = 1; } }
        else if (an) { const w = (m.id * 2.4) % 6.283, l = 9 + m.id % 3 * 4; x = an.x + Math.cos(w) * l; z = an.z + Math.sin(w) * l; yy = an.y; if (off < 17) { A.path = null; A.re = 6; A.hold = 1; } }
        else if (od && !this.wave && !(this.boss?.alive && this.boss.team !== m.team)) { const t = this.talk.focus(); x = t ? t.pos.x + rand(-7, 7) : 0; z = t ? t.pos.z + rand(-7, 7) : 0; yy = t ? t.pos.y : 0; }
        else if (!m.me && !od && (gl = this.tac.goal(m, want))) { x = gl.x; yy = gl.y; z = gl.z; }
        else if (this.boss?.alive) { [x, yy, z] = this.bossGoal(m); }
        else if (A.tgt) { x = A.px; z = A.pz; } else if (this.wave && !m.team && this.me.alive) { x = this.me.pos.x + rand(-13, 13); z = this.me.pos.z + rand(-13, 13); yy = this.me.pos.y; } else { const E = this.mechs.filter(t => t.alive && t.team !== m.team), t = E[(m.id * 7 + Math.floor(this.time / 14)) % (E.length || 1)]; x = t ? t.pos.x + rand(-12, 12) : 0; z = t ? t.pos.z + rand(-12, 12) : 0; if (me.id === 'heron' && !this.wave) { x = x * .35 + (m.team ? 26 : -26); } }
        if (!A.hold) { A.path = findPath(P.x, P.z, x, z, P.y, yy); A.i = 1; A.re = an ? 8 : od ? 12 : this.boss ? 30 : A.tgt ? 9 : this.wave ? 14 : 22; } A.hold = 0;
      }
    }
    k.jump = 0; k.boost = 0; k.fire = 0; k.sub = 0; k.pod = 0; k.reload = 0; let gx = 0, gz = 0; let T = A.vis && A.tgt?.alive ? A.tgt : null; if (T && tac && this.tac.quiet(m, T.boss ? 99 : T.pos.distanceTo(P))) T = null; const r = T ? (T.boss ? T.dist(m.eye) + 5 : T.pos.distanceTo(P)) : 0, leash = this.boss?.alive && m.team === this.boss.team && this.boss.pos.distanceTo(P) > (od === 'go' || A.way ? 75 : 40) || off > 24;
    const follow = () => { const p = A.path; if (!p || A.i >= p.length) { A.path = null; return; } cellPos(p[A.i], a); let x = a.x - P.x, z = a.z - P.z, l = Math.hypot(x, z); if (l < 1.7) { A.i++; } gx = x / (l || 1); gz = z / (l || 1); if (!T && p.length - A.i > 9 && m.boost > me.boostMax * .5) A.dash = 1; if (m.boost < me.boostMax * .15) A.dash = 0; if (A.dash) k.boost = 1; };
    if (T && !(T.mob && this.boss?.alive) && !A.low && !leash && r < want * 1.35 && !(P.y > 3 && A.path) && !(tac && this.tac.moving(m))) {
      if (A.sideT <= 0) { A.sideT = rand(.8, 2.4); A.side = Math.random() < .5 ? 1 : -1; A.dash = Math.random() < .35 ? 1 : 0; }
      const rr = Math.hypot(T.pos.x - P.x, T.pos.z - P.z) || 1, ux = (T.pos.x - P.x) / rr, uz = (T.pos.z - P.z) / rr, inw = r > want ? .5 : r < want * .55 ? -.7 : 0; gx = -uz * A.side + ux * inw; gz = ux * A.side + uz * inw; if (!okAt(P.x + gx * 3.5, P.z + gz * 3.5, P.y)) { A.side *= -1; gx = -gx; gz = -gz; if (!okAt(P.x + gx * 3.5, P.z + gz * 3.5, P.y)) gx = gz = 0; } if (A.dash && m.boost > 15) k.boost = 1; if (me.id === 'heron' && r > 40) { gx *= .3; gz *= .3; }
    } else follow();
    if (tac && (gx || gz) && m.ground) { this.tac.apart(m, SEP); const x = gx + SEP.x * .9, z = gz + SEP.z * .9, l = Math.hypot(x, z); if (l > .3 && okAt(P.x + x / l * 3, P.z + z / l * 3, P.y)) { const n = Math.min(1, l); gx = x / l * n; gz = z / l * n; } }
    if (tac && (A.way || A.back > 0) && m.boost > me.boostMax * .35 && !me.lift && !me.dash) k.boost = 1;
    if (me.id === 'rhino' && T && r < 40) k.boost = m.boost > 34 && (r > 15 || Math.random() < dt * .5) ? 1 : 0; if (me.lift) { k.boost = 0; if (T && r > 25 && m.ground && m.boost > 90 && Math.random() < dt * .12) A.hop = 1.2; } if (A.hop > 0) { A.hop -= dt; k.jump = 1; }
    if (me.id === 'otter' && m.see?.alive && (!T || r > 14 || m.see.hp < m.see.cls.hp * .5)) k.sub = 1;
    // 조준: 목표 쪽으로 정해진 속도로만 돌아 사람처럼 늦게 따라온다
    let ty = m.yaw, tp = 0; A.see -= dt;
    if (T) {
      this.center(T, a); a.y -= .3; const M = me.main; if (M.speed) { const q = r / M.speed; a.x += T.vel.x * q; a.z += T.vel.z * q; if (this.level < 2) a.y -= 1; }
      if ((A.wob = (A.wob || 0) - dt) <= 0) { A.wob = rand(.25, .7); A.ex = rand(-1, 1) * L.err; A.ey = rand(-.6, .6) * L.err; } const w = T.me ? 1.15 : .9; ty = Math.atan2(-(a.x - m.eye.x), -(a.z - m.eye.z)) + A.ex * w; tp = Math.atan2(a.y - m.eye.y, Math.hypot(a.x - m.eye.x, a.z - m.eye.z)) + A.ey * w;
    } else if (gx || gz) ty = Math.atan2(-gx, -gz);
    const dy = wrap(ty - m.yaw), st = L.turn * dt * (T ? 1 : 1.4); m.yaw += clamp(dy * Math.min(1, dt * 9), -st, st); m.pitch += clamp((tp - m.pitch) * Math.min(1, dt * 8), -st, st);
    if (me.main.kind === 'laser') k.fire = T || m.chg > 0 ? 1 : 0; // 표적이 있으면 모으고, 겨눠질 때까지 붙들고 있는다
    if (T && A.see <= 0 && Math.abs(dy) < .16) { const M = me.main; if (M.kind === 'gun') { A.burst -= dt; if (A.burst < (od === 'go' ? -.12 : -.5)) A.burst = rand(.5, 1.3); k.fire = A.burst > 0 ? 1 : 0; } else if (M.kind === 'laser') { if (m.chg >= (A.hold ||= rand(.65, 1))) { k.fire = 0; A.hold = 0; } } else if (M.kind === 'flame') k.fire = r < M.range + 1 ? 1 : 0; else if (M.kind === 'rail') { k.sub = r > 30 ? 1 : 0; k.fire = Math.random() < dt * 2.2 ? 1 : 0; } else k.fire = Math.random() < dt * 5 ? 1 : 0;
      if ((me.sub.kind === 'missile' || me.sub.kind === 'rocket') && m.subT <= 0 && Math.random() < dt * .8) k.sub = 1; if (me.pod && m.subT <= 0 && Math.random() < dt * .6) k.pod = 1; }
    if (me.id === 'rhino' && T && r > 13) k.sub = 1; if (!T && !m.siege && m.ammo < me.main.mag * .5) k.reload = 1;
    if (me.siege) { A.sgOff = T && r < 75 ? 0 : (A.sgOff || 0) + dt; if (!m.siege && T && !A.low && !leash && r < (T.boss ? 70 : 60) && r > 14 && m.ground && (!T.boss || !this.boss || T.pos.x < P.x + 8) && (A.sgW = (A.sgW || 0) - dt) <= 0) this.setSiege(m, true); if (m.siege && (A.sgOff > 2.5 || (T && r < 9) || (this.boss && Math.hypot(this.boss.pos.x - P.x, this.boss.pos.z - P.z) < 13))) { this.setSiege(m, false); A.sgW = 5; A.path = null; } if (m.siege) A.stuck = 0; }
    // 바닥 예고를 보면 피한다. 난이도가 높을수록 빨리 알아챈다
    const dg = this.boss?.danger(m); if (dg) { A.dg = (A.dg || 0) + dt; if (A.dg > L.react * 1.3) { gx = dg[0]; gz = dg[1]; if (m.siege) this.setSiege(m, false); if (!me.lift && me.id !== 'turtle' && m.boost > 15) k.boost = 1; } } else A.dg = 0;
    const sn = Math.sin(m.yaw), cs = Math.cos(m.yaw); k.mx = gx * cs - gz * sn; k.mz = gx * sn + gz * cs;
    if (me.nest) { if (!m.dro && m.drT <= 0 && T && r < 80 && m.ground && m.safe <= 0 && !dg && Math.random() < dt * 1.5) k.sub = m.subW0 ? 0 : 1; if (m.dro) m.low = !dg && !m.dro.home; }
  }

  bossGoal(m) {
    const B = this.boss, A = m.ai; if (m.team === B.team) { routeOff(B.s + rand(-12, 26), (Math.random() < .5 ? -1 : 1) * rand(2, 11), a); return [a.x, 0, a.z]; }
    if (Math.random() < .4) { const R = roofs.filter(r => !r.gone && r.y < 10 && Math.abs(r.x - B.pos.x - 18) < 42 && Math.abs(r.z - B.pos.z) < 44); if (R.length) { const r = R[Math.floor(Math.random() * R.length)]; return [r.x + rand(-5, 5), r.y, r.z + rand(-3, 1)]; } }
    routeOff(B.s + rand(8, 48), MAP !== 'city' && Math.random() < .25 ? (Math.random() < .5 ? -1 : 1) * 32 : rand(-11, 11), a); return [a.x, 0, a.z];
  }

  draw(cam, frustum, hideMe) {
    const R = this.R, X = this.dents; R.begin(); X.begin(cam.position); if (this.boss) X.push(this.boss.dents); let n = 0; this.fx.blob.count = 0; const sp = this._sp ||= new THREE.Sphere();
    for (const m of this.mechs) { if (!m.alive || (m.me && hideMe && !this.castMe)) continue; sp.center.copy(m.pos); sp.center.y += 2.5; sp.radius = 7; if (!R.all && !frustum.intersectsSphere(sp)) continue; const bl = m.safe > 0 ? .25 * (1 + Math.sin(this.time * 14)) : 0; m.rig.draw(R, m.me ? R.skin(m.cls.id, this.skin || 0) : m.team, 1 + bl, m.hurt > 0 ? .9 : 0, !m.me && cam.position.distanceToSquared(m.pos) > R.far * R.far); X.push(m.dents); if (n < 40) this.fx.shade(n++, m.pos.x, Math.max(groundAt(m.pos.x, m.pos.z, m.pos.y), 0), m.pos.z, m.cls.r * 3.1); }
    for (const o of this.drones) if (o.big && o.alive && !(o === this.me.pilot && this.pilotFP)) { Nest.draw(this, o); if (n < 40) this.fx.shade(n++, o.pos.x, groundAt(o.pos.x, o.pos.z, o.pos.y), o.pos.z, 5); }
    for (const p of this.debris) { this._m.makeRotationFromEuler(new THREE.Euler(p.r.x, p.r.y, 0)); this._q.setFromRotationMatrix(this._m).multiply(p.q); this._m.compose(p.p, this._q, a.setScalar(1)); R.push(p.cls, p.team, p.n, this._m, .34); }
    R.end(); X.end();
  }
}
