// 사격 연습장: 쏘지 않는 표적이 거리별로 서 있고, 숫자 키로 기체를 바로 바꿔 본다. 끝나는 시간이 없다
import * as THREE from 'three';
import { col } from './geo.js';

const LINE = -60, HOME = [-66, 0]; // 사격선, 내 기체 자리
const F = 0, BE = 1, HE = 2, RH = 3, RE = 4;
// 기체, 거리(m), 좌우, 높이, 움직이는 폭, 걸음 세기
const SET = [[F, 20, -12], [BE, 40, 8], [HE, 60, -4], [RH, 80, 22], [BE, 120, -14], [F, 30, 22, 0, 9, .55], [F, 70, -22, 0, 11, 1], [HE, 40, 36, 8], [F, 80, -38, 14]];
export const COUNT = SET.length + 2;

export function rangeMap({ B, solid, block, container, barrier, STL, HAZ, LAMP, DK }) {
  const plat = (x, z, w, d, h) => { solid(x, z, w, d, h, 0, 1); block(B.wall, x, z, w, d, h, col('#b8b0a4')); for (const s of [-1, 1]) for (let i = 0; i < w; i++) B.prop.box(1, .4, .25, HAZ[i % 2], { x: x - w / 2 + .5 + i, y: h - .2, z: z + s * d / 2, c: 0 }); };
  plat(-20, 36, 14, 10, 8); plat(20, -38, 14, 10, 14); plat(-31, 36, 7, 7, 4); // 높은 표적과, 올라가 볼 단
  for (let i = 0; i < 7; i++) { const z = -42 + i * 14; solid(77, z, 5, 13.6, 11); block(B.side, 77, z, 5, 13.6, 11, col(i % 2 ? '#8f9a98' : '#a3aca8'), 0, col('#6d7476')); } // 총알막이 벽
  for (const s of [-1, 1]) { container(6, s * 50, 0, 2); container(34, s * 50, 0, 3); container(-52, s * 50, 0, 2); container(-80, s * 44, 1, 2); barrier(-46, s * 30, 0); }
  barrier(-50, 14, 1); barrier(-8, -14, 1);
  for (const z of [-32, 32]) for (let x = -40; x <= 60; x += 20) B.prop.cyl(.09, .14, 5, STL, { x, y: 2.5, z, up: 1, n: 6 }).box(.3, 1.2, 2.4, DK, { x, y: 5, z, c: .04 }), B.glow.box(.34, .16, 2, LAMP, { x, y: 5.2, z, c: 0 });
}

// 바닥의 거리 줄과 숫자. 사격선에서 앞을 볼 때 바로 읽힌다
export function rangePaint(x) {
  x.fillStyle = 'rgba(222,168,52,.9)'; x.fillRect(LINE - .3, -34, .6, 68); x.fillStyle = 'rgba(222,168,52,.5)'; for (let i = 0; i < 24; i++) x.fillRect(LINE - 1.8, -34 + i * 2.9, 1.1, 1.5);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 7px "Black Han Sans",sans-serif';
  for (let r = 20; r <= 120; r += 20) { x.fillStyle = 'rgba(236,231,218,.62)'; x.fillRect(LINE + r - .15, -30, .3, 60); for (const z of [-26, 0, 27]) { x.save(); x.translate(LINE + r - 5, z); x.rotate(Math.PI / 2); x.scale(1, 1.5); x.fillText(r, 0, 0); x.restore(); } }
}

export class Range {
  constructor(B) { this.B = B; this.log = []; this.sum = 0; this.dps = 0; this.last = 0; this.keep = null; this.well = 0; }
  team(i) { return i && i <= SET.length ? 1 : 0; }
  setup(m, i) { const s = SET[i - 1]; m.bot = false; if (s) { m.next = s[0]; m.dum = s; m.name = s[3] ? '높은 표적' : s[4] ? '움직이는 표적' : `${s[1]}m 표적`; m.dir1 = 1; } else if (i) { m.next = RE; m.ally = true; m.name = '수리 연습'; } }
  spawn(m) {
    if (m.dum) { const s = m.dum; m.pos.set(LINE + s[1], s[3] || 0, s[2]); m.yaw = Math.PI / 2; } else if (m.ally) { m.pos.set(-50, 0, -22); m.yaw = -Math.PI / 2 - .5; this.well = 0; }
    else { const k = this.keep; if (k) { m.pos.copy(k.p); m.yaw = k.yaw; m.pitch = k.pitch; } else { m.pos.set(HOME[0], 0, HOME[1]); m.yaw = -Math.PI / 2; } }
  }
  after(m) { if (m.dum) m.safe = .3; else if (m.ally) m.hp = m.cls.hp * .3; else if (m.pos.y > .1) m.ground = false; }
  swap() { const B = this.B, m = B.me; B.drones = B.drones.filter(o => o.owner !== m); this.keep = { p: m.pos.clone(), yaw: m.yaw, pitch: m.pitch }; B.spawn(m); this.keep = null; B.on.spawn?.(); }
  died(m) { m.wait = m.me ? 1 : 2; }
  update(dt) {
    const B = this.B, me = B.me; this.sum += me.dealt - this.last; this.last = me.dealt; this.log.push([B.time, this.sum]); while (B.time - this.log[0][0] > 3) this.log.shift(); this.dps = (this.sum - this.log[0][1]) / 3;
    for (const m of B.mechs) {
      if (!m.alive || m.me) continue; m.hp > 0 && m.dum && (m.spot = Math.max(m.spot, 1));
      if (m.ally) { if (m.hp >= m.cls.hp - 1 && (this.well += dt) > 3) { m.hp = m.cls.hp * .3; this.well = 0; } continue; } // 다 고치면 잠시 뒤 다시 다친 상태로
      const s = m.dum, x = LINE + s[1], z = s[2]; if (m.kT > 0) continue; const q = Math.min(1, dt * 1.5); m.pos.x += (x - m.pos.x) * q; // 밀려나도 제자리로
      if (s[4]) { if (Math.abs(m.pos.z - z) > s[4]) m.dir1 = m.pos.z > z ? 1 : -1; m.yaw = m.dir1 > 0 ? 0 : Math.PI; m.ctl.mz = -s[5]; } else { m.pos.z += (z - m.pos.z) * q; if (Math.abs(m.pos.y - (s[3] || 0)) > 2) B.spawn(m); }
    }
  }
}
