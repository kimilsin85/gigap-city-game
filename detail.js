// 디테일 시안: 큰 장갑면 + 드러난 관절, 유압 실린더, 배관, 겹 분사구. 앞은 -z
import * as THREE from 'three';
import { Builder, col, tint } from './geo.js';
const PI = Math.PI, H = PI / 2, FR = col('#23272c', 1.35), FR2 = col('#343a41', 1.3), ST = col('#9aa2a8', 1.35), SX = col('#c3c9cc', 1.5), RU = col('#131517', 1.2), TUBE = col('#54281a'), NOZ = col('#24130c'), HOT = col('#c4501c', 1.6), TI = col('#6e6a64', 1.35);
const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
// 장갑 한 면: 어두운 틈 위에 모서리를 깎은 판을 얹는다
function skin(b, q, c, h = .02, g = .011) {
  const l = i => q[i].distanceTo(q[(i + 1) % 4]), mn = Math.min(Math.max(l(0), l(2)), Math.max(l(1), l(3))); if (Math.min(l(0), l(1), l(2), l(3)) < .05 || mn < .13) return b.face(q, c);
  A.subVectors(q[1], q[0]); B.subVectors(q[3], q[0]); const n = new THREE.Vector3().crossVectors(A, B).normalize(), C = new THREE.Vector3(); for (const p of q) C.addScaledVector(p, .25);
  const inn = (d, up) => q.map((p, i) => { const u = q[(i + 1) % 4], v = q[(i + 3) % 4], a = new THREE.Vector3().subVectors(u, p), e = new THREE.Vector3().subVectors(v, p), la = a.length(), le = e.length(); return p.clone().addScaledVector(a, Math.min(.4, d / la)).addScaledVector(e, Math.min(.4, d / le)).addScaledVector(n, up); });
  const lo = inn(g, 0), hi = inn(g + h * .9, h); b.face(q, tint(c, .22)); b.v = (b.v || 0) + 1; const t = tint(c, .9 + ((b.v * 37) % 10) * .024);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.face([lo[i], lo[j], hi[j], hi[i]], tint(c, 1.65)); } b.plate(hi, t);
}
function M4(o) { return new THREE.Matrix4().compose(new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new THREE.Vector3(1, 1, 1)); }
// 옆모습을 밀어 만든 장갑. 가운데와 비탈 사이에 닳아 밝은 모서리가 생긴다
function plate(b, pr, w, c, o = {}) {
  const M = M4(o), k = o.k ?? .74, m = o.m ?? .55, e = Math.min(.028 / w, (1 - m) * .3), cz = pr.reduce((a, p) => a + p[0], 0) / pr.length, cy = pr.reduce((a, p) => a + p[1], 0) / pr.length, ring = (x, q) => pr.map(p => new THREE.Vector3(x * w * (p[2] ?? 1), cy + (p[1] - cy) * q, cz + (p[0] - cz) * q).applyMatrix4(M));
  const q1 = 1 - (1 - k) * e / (1 - m), R = [ring(-1, k), ring(-m - e, q1), ring(-m, 1), ring(m, 1), ring(m + e, q1), ring(1, k)], mid = new THREE.Vector3(0, cy, cz).applyMatrix4(M), n = pr.length;
  const put = (q, t, f) => { const a = q.filter((p, i) => p.distanceToSquared(q[(i + 1) % q.length]) > 1e-6); if (a.length < 3) return; A.subVectors(a[1], a[0]); B.subVectors(a[2], a[0]); N.crossVectors(A, B); if (N.dot(B.copy(a[0]).add(a[2]).multiplyScalar(.5).sub(mid)) < 0) a.reverse(); f && a.length === 4 ? skin(b, a, t, o.h, o.g) : b.face(a, t); };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; put([R[2][i], R[2][j], R[3][j], R[3][i]], c, 1); for (const [p, q] of [[0, 1], [4, 5]]) put([R[p][i], R[p][j], R[q][j], R[q][i]], tint(c, 1.1), w * (1 - m) > .09); for (const [p, q] of [[1, 2], [3, 4]]) put([R[p][i], R[p][j], R[q][j], R[q][i]], tint(c, 1.5)); }
  for (const [r, s] of [[R[0], -1], [R[5], 1]]) { const C = new THREE.Vector3(); for (const p of r) C.addScaledVector(p, 1 / n); const x = new THREE.Vector3(s, 0, 0).transformDirection(M), i2 = r.map(p => p.clone().lerp(C, .1).addScaledVector(x, .012)); for (let i = 0; i < n; i++) put([r[i], r[(i + 1) % n], i2[(i + 1) % n], i2[i]], tint(c, 1.4)); { const q = i2.slice(), nn = new THREE.Vector3(); A.subVectors(q[1], q[0]); B.subVectors(q[2], q[0]); nn.crossVectors(A, B); if (nn.dot(B.copy(q[0]).sub(mid)) < 0) q.reverse(); b.plate(q, tint(c, .95)); } }
  const zs = pr.map(p => p[0]), ys = pr.map(p => p[1]), z0 = Math.min(...zs), z1 = Math.max(...zs), y0 = Math.min(...ys), y1 = Math.max(...ys); b.occ.push([M.clone().multiply(new THREE.Matrix4().makeTranslation(0, (y0 + y1) / 2, (z0 + z1) / 2)).invert(), w * .7, (y1 - y0) * .3, (z1 - z0) * .32]); return b;
}
const lath = (b, p, prof, dir, n = 10) => { let z = 0; for (let i = 0; i < prof.length - 1; i++) { const [r1, z1, c, cap] = prof[i], [r2, z2] = prof[i + 1], len = z2 - z1, mid = (z1 + z2) / 2; if (len > .001) { const D = new THREE.Vector3(...dir); b.cyl(r1, r2, len, c, { x: p[0] + D.x * mid, y: p[1] + D.y * mid, z: p[2] + D.z * mid, ...rot(D), n: n - 6, cap: cap ?? c, cap2: prof[i][4] ?? c }); } } return b; };
const rot = D => ({ rx: Math.atan2(-D.y, D.z), ry: Math.asin(Math.max(-1, Math.min(1, D.x))) }); // +z를 D로
const rod = (b, p, q, r, c, n = 8, r2 = r) => { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(); d.divideScalar(l); b.cyl(r, r2, l, c, { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, z: (p[2] + q[2]) / 2, ...rot(d), n: n - 6 }); return b; };
const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
// 유압 실린더: 굵은 통, 광나는 봉, 양 끝 고리
const ram = (b, p, q, r) => { rod(b, p, mix(p, q, .56), r, FR2, 9); rod(b, mix(p, q, .5), mix(p, q, .58), r * 1.25, ST, 9); rod(b, mix(p, q, .56), q, r * .55, SX, 8); return b; };
const hose = (b, pts, r, c = RU) => { const C = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), k = (pts.length - 1) * 3; let a = C.getPoint(0).toArray(); for (let i = 1; i <= k; i++) { const e = C.getPoint(i / k).toArray(); rod(b, a, e, r, i % 3 === 0 ? FR2 : c, 6); a = e; } return b; };
// 회전 관절: 바깥 고리, 어두운 홈, 안쪽 고리, 볼트
const joint = (b, x, y, z, r, len, P, lit) => { b.cyl(r * .86, r * .86, len, FR, { x, y, z, ry: H, n: 8 }); for (const s of [1, -1]) { const X = x + s * len / 2; b.cyl(r, r, .07, ST, { x: X, y, z, ry: H, n: 10, cap: TI, cap2: TI }).cyl(r * .72, r * .72, .02, RU, { x: X + s * .045, y, z, ry: H, n: 8, cap: RU, cap2: RU }).cyl(r * .5, r * .5, .05, lit ? P.n : ST, { x: X + s * .05, y, z, ry: H, n: 6, cap: lit ? P.n : TI, cap2: lit ? P.n : TI }).cyl(r * .3, r * .3, .06, FR2, { x: X + s * .065, y, z, ry: H, n: 2, cap: FR2, cap2: FR2 }); } return b; };
const vent = (b, x, y, z, w, h, n, o = {}) => { const m = M4({ x, y, z, ...o }), P = (a, c, d) => new THREE.Vector3(a, c, d).applyMatrix4(m).toArray(); b.box(w, h, .05, RU, { x, y, z, ...o, c: 0 }); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5; b.bar(P(-w * .46, t * h * .9, .035), P(w * .46, t * h * .9, .035), h / n * .42, .05, ST); } for (const s of [1, -1]) { b.bar(P(-w * .52, s * h * .54, .03), P(w * .52, s * h * .54, .03), .035, .09, FR2).bar(P(s * w * .52, -h * .54, .03), P(s * w * .52, h * .54, .03), .035, .09, FR2); } return b; };
// 겹 분사구: 목, 종 모양 바깥, 안쪽 고리, 달아오른 속
const nozzle = (b, p, d, r, P) => { lath(b, p, [[r * .72, -r * 1.7, FR], [r * .72, -r * .9, ST], [r * .84, -r * .75, FR2], [r * .84, -r * .6, FR2], [r * 1.05, 0, TI], [r * 1.05, 0, TI]].slice(0, 5), d, 12); const D = new THREE.Vector3(...d), at = (t, r1, r2, l, c, k) => b.cyl(r1, r2, l, c, { x: p[0] + D.x * t, y: p[1] + D.y * t, z: p[2] + D.z * t, ...rot(D), n: 6, cap: k, cap2: k }); at(.012, r * 1.1, r * 1.1, .05, ST, RU); at(.04, r * .84, r * .84, .012, TUBE, NOZ); at(.05, r * .52, r * .52, .012, HOT, TUBE); at(.06, r * .3, r * .22, .06, FR, FR); return b; };
const bolt = (b, x, y, z, r, D) => b.cyl(r, r, .03, SX, { x, y, z, ...rot(new THREE.Vector3(...D)), n: 0, cap: SX, cap2: SX });

// 기관포 팔
const gun = (b, P, s) => {
  joint(b, s * .02, 0, 0, .3, .44, P); b.box(.26, .3, 1.35, FR, { x: s * .25, y: -.16, z: -.62, c: .06 }).box(.36, .4, .42, FR2, { x: s * .25, y: -.16, z: -1.22, c: .07 });
  plate(b, [[-1.38, .02, .75], [-1.0, .22], [-.3, .34], [.34, .28], [.6, .02, .8], [.42, -.12], [-1.25, -.1, .8]], .31, P.a, { x: s * .27, y: 0, m: .5 });
  plate(b, [[-.7, .1, .7], [-.2, .2], [.3, .14, .8], [.2, 0], [-.6, 0]], .16, P.b, { x: s * .27, y: .3, m: .5 }); b.bar([s * .27, .515, -.36], [s * .27, .47, .14], .1, .02, P.y);
  plate(b, [[-1.0, .02, .7], [-.5, .15], [.3, .12], [.4, -.04], [-.8, -.12, .8]], .05, P.b, { x: s * .6, y: -.06, m: .5, h: .015 }); b.bar([s * .665, -.02, -.72], [s * .665, .02, .12], .03, .04, P.n);
  b.box(.3, .3, .55, FR2, { x: s * .25, y: -.46, z: -.42, c: .05 }); plate(b, [[-.34, .1, .8], [.3, .1], [.36, -.32, .8], [-.18, -.42, .8]], .2, P.a, { x: s * .25, y: -.55, z: -.42 }); vent(b, s * .456, -.62, -.42, .34, .2, 3, { ry: s * H });
  hose(b, [[s * .1, -.5, -.3], [s * .02, -.62, -.75], [s * .12, -.36, -1.2]], .04); hose(b, [[s * .4, -.5, -.2], [s * .5, -.44, -.8], [s * .4, -.26, -1.25]], .032); ram(b, [s * .06, .1, -.05], [s * .06, .02, -1.05], .055);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; b.cyl(.043, .043, 1.4, ST, { x: s * .25 + Math.cos(a) * .115, y: -.16 + Math.sin(a) * .115, z: -2.05, n: 1, cap: RU }); }
  b.cyl(.07, .07, 1.3, FR, { x: s * .25, y: -.16, z: -2.0, n: 1 }); for (const [z, r, l, c] of [[-1.5, .23, .16, FR2], [-1.62, .19, .07, P.n], [-2.05, .185, .09, TI], [-2.1, .2, .03, ST], [-2.6, .19, .16, FR2], [-2.7, .2, .035, ST]]) b.cyl(r, r, l, c, { x: s * .25, y: -.16, z, n: 8, cap: FR2 });
};
export const FALCON = {
  hips(b, P) {
    b.box(.62, .42, .66, FR, { c: .1 }).cyl(.3, .36, .34, FR2, { up: 1, y: .16, n: 6 }); for (let i = 0; i < 3; i++) b.cyl(.36 - i * .015, .36 - i * .015, .05, ST, { up: 1, y: .08 + i * .1, n: 6 });
    b.both(s => { joint(b, s * .7, 0, 0, .34, .46, P, 1); plate(b, [[-.62, .3, .6], [-.1, .44], [.45, .36], [.72, -.1, .8], [.2, -.66, .5], [-.4, -.4, .7]], .1, P.a, { x: s * 1.02, rz: s * .16 }); plate(b, [[-.34, .1, .7], [.3, .12], [.42, -.12, .8], [-.2, -.2, .7]], .06, P.b, { x: s * 1.16, y: .02, rz: s * .16, h: .018 });
      ram(b, [s * .3, .14, .34], [s * .62, -.42, .36], .06); b.box(.24, .3, .16, FR2, { x: s * .32, y: -.06, z: .4, c: .03 }); });
    plate(b, [[-.8, .2, .55], [-.35, .34], [-.28, -.5, .35], [-.62, -.62, .3], [-.86, -.1, .5]], .36, P.b); b.bar([0, .08, -.9], [0, -.42, -.79], .06, .04, P.n); plate(b, [[.3, .24], [.62, .16, .8], [.66, -.4, .5], [.34, -.5, .5]], .3, P.a); vent(b, 0, -.1, .69, .3, .26, 4, { rx: -.05 });
  },
  torso(b, P) {
    b.box(.46, .46, 1.1, FR, { y: .42, z: .3, c: .08 }).cyl(.3, .36, .3, FR2, { up: 1, y: .1, n: 6 }); b.both(s => { ram(b, [s * .36, .02, .16], [s * .42, .62, -.24], .055); hose(b, [[s * .24, .0, .4], [s * .42, .26, .56], [s * .34, .62, .5]], .05); });
    // 몸: 큰 면을 셋으로 나눠 겹친다
    plate(b, [[-2.05, .7, .16], [-1.5, 1.0, .5], [-.95, 1.28, .62], [-.9, .66, .62], [-1.35, .5, .42]], .8, P.a, { m: .5, k: .8 });
    plate(b, [[-1.02, 1.22, .92], [-.5, 1.54, .94], [.1, 1.62], [.02, .5, .94], [-.4, .4, .9], [-.95, .6, .88]], .62, P.a, { m: .55, k: .84 });
    plate(b, [[.06, 1.56, .94], [.6, 1.64], [1.15, 1.26, .92], [1.0, .62, .88], [.1, .52, .9]], .64, P.a, { m: .55, k: .84 });
    // 조종석 덮개: 테를 두른 검은 유리
    plate(b, [[-1.5, 1.06, .46], [-.6, 1.62, .7], [.22, 1.76, .62], [.14, 1.5, .8], [-.62, 1.28, 1]], .43, RU, { m: .55, k: .9, h: .012, g: .008 }); b.both(s => b.bar([s * .24, 1.12, -1.42], [s * .32, 1.67, -.56], .035, .04, ST).bar([s * .32, 1.67, -.56], [s * .28, 1.79, .2], .035, .04, ST)).bar([-.3, 1.655, -.55], [.3, 1.655, -.55], .04, .04, ST);
    plate(b, [[-1.98, .6, .3], [-1.0, .62, .8], [-.42, .3, .8], [-1.25, .22, .5]], .48, P.b, { m: .55 }); vent(b, 0, .3, -.86, .44, .3, 4, { rx: 1.18 });
    b.cyl(.09, .1, .2, FR2, { y: .56, z: -1.98, n: 6 }).cyl(.06, .06, .03, P.n, { y: .56, z: -2.09, n: 4, cap: P.n });
    b.both(s => {
      b.bar([s * .06, .86, -1.96], [s * .43, 1.13, -1.2], .07, .05, P.n).bar([s * .45, 1.16, -1.16], [s * .62, 1.22, -.5], .05, .035, P.n);
      // 흡입구와 어깨 관절
      b.box(.34, .44, .7, FR2, { x: s * .76, y: .92, z: -.1, c: .06 }); vent(b, s * .78, .96, -.5, .3, .36, 5, { ry: PI }); joint(b, s * 1.02, .95, -.05, .33, .3, P);
      // 어깨 장갑 두 겹
      plate(b, [[-.8, .12, .55], [-.3, .4], [.5, .46], [1.0, .3], [1.2, -.05, .8], [.4, -.3, .8], [-.55, -.2, .6]], .3, P.b, { x: s * 1.06, y: 1.2, z: .1, rz: -s * .24 });
      plate(b, [[-.45, .06, .6], [.0, .2], [.6, .18], [.85, 0, .7], [.5, -.06], [-.3, -.06]], .2, P.a, { x: s * 1.17, y: 1.6, z: .1, rz: -s * .24 }); b.bar([s * 1.24, 1.8, .12], [s * 1.24, 1.78, .66], .09, .025, P.y).bar([s * 1.4, 1.2, -.3], [s * 1.4, 1.2, .85], .035, .035, P.n); for (const z of [-.2, .3, .8]) bolt(b, s * 1.37, 1.34, z, .035, [s * .97, .24, 0]);
      // 칼날 날개: 뿌리 관절, 겹판
      b.cyl(.13, .13, .24, ST, { x: s * .6, y: 1.5, z: .72, ry: H, n: 4 }); plate(b, [[-.5, 0], [.55, .05], [1.5, 1.05, .3], [1.05, 1.02, .3]], .09, P.a, { x: s * .56, y: 1.46, z: .5, rz: -s * .42, m: .4, k: .86, h: .016 }); plate(b, [[-.2, .02], [.42, .06], [.95, .6, .5], [.6, .56, .5]], .13, P.b, { x: s * .56, y: 1.47, z: .56, rz: -s * .42, m: .4, h: .016 }); b.bar([s * .64, 1.58, .14], [s * 1.04, 2.44, 1.5], .03, .035, P.n);
      plate(b, [[-.1, 0], [.4, 0], [1.15, .62, .3], [.95, .62, .3]], .065, P.y, { x: s * .86, y: 1.3, z: .88, rz: -s * .75, m: .35, h: .014 });
      // 주 분사구와 자세 분사구
      nozzle(b, [s * .42, .65, 1.6], [0, -.06, .998], .32, P); plate(b, [[.75, .36, .8], [1.38, .4], [1.5, .3], [.8, .16]], .3, P.a, { x: s * .42, y: .72, m: .6 }); nozzle(b, [s * .3, 1.22, 1.36], [0, .22, .975], .15, P); nozzle(b, [s * .86, .72, .78], [s * .5, -.5, .707], .13, P);
      hose(b, [[s * .16, .84, 1.06], [s * .1, .62, 1.36], [s * .22, .46, 1.14]], .045); hose(b, [[s * .66, 1.06, .7], [s * .74, .86, 1.06], [s * .62, .7, 1.14]], .04); rod(b, [s * .5, 1.6, .72], [s * .56, 2.3, .98], .016, ST, 6);
    });
    b.box(.5, .56, .44, FR2, { y: 1.06, z: 1.08, c: .07 }); vent(b, 0, 1.1, 1.32, .3, .36, 5, { rx: 0 }); plate(b, [[.4, 1.62, .9], [.9, 1.6], [1.36, 1.34, .7], [1.2, 1.24], [.5, 1.44]], .2, P.b, { m: .55 }); b.bar([0, 1.7, .56], [0, 1.65, .9], .08, .03, P.y).cyl(.17, .2, .1, TI, { y: .56, z: 1.2, n: 6, cap2: RU });
  },
  armR(b, P) { gun(b, P, 1); },
  armL(b, P) {
    gun(b, P, -1); b.box(.16, .36, .4, FR2, { x: -.27, y: .42, z: -.12, c: .04 }).cyl(.11, .11, .4, ST, { x: -.27, y: .42, z: -.12, ry: H, n: 4 }); plate(b, [[-.86, .24, .95], [-.4, .3], [.2, .28], [.62, .04, .7], [.3, -.22], [-.86, -.23, .95]], .36, P.b, { x: -.3, y: .72, m: .72, k: .86 }).box(.62, .44, .08, RU, { x: -.3, y: .72, z: -.86, c: .02 });
    for (const x of [-.45, -.15]) for (const y of [.61, .83]) b.cyl(.105, .105, .1, ST, { x, y, z: -.92, n: 6, cap: RU }).cyl(.07, .02, .02, TUBE, { x, y, z: -.975, n: 2, cap: TUBE }); b.bar([-.67, .74, -.7], [-.67, .74, .1], .03, .045, P.n).bar([-.3, 1.05, -.42], [-.3, 1.03, .1], .13, .03, P.y); vent(b, -.3, .74, .5, .34, .2, 3, {});
  },
  thigh(b, P, L) {
    const a = L.a; b.box(.22, a, .28, FR, { y: -a / 2, c: .05 }); joint(b, 0, -a, 0, .27, .5, P, 1); plate(b, [[-.36, .1, .8], [.02, .24], [.32, .16, .8], [.38, -a * .42], [.24, -a * .66, .85], [-.34, -a * .6, .85]], .34, P.a, { m: .5 });
    plate(b, [[-.44, -a * .12, .7], [-.34, -a * .02], [-.28, -a * .6], [-.38, -a * .78, .6]], .2, P.b, { m: .5, h: .018 }); ram(b, [0, -a * .3, .4], [0, -a * 1.02, .32], .07); b.both(s => { b.bar([s * .345, -.1, -.02], [s * .345, -a * .5, -.02], .03, .045, P.n); hose(b, [[s * .2, -a * .5, .26], [s * .3, -a * .78, .3], [s * .16, -a * 1.05, .22]], .034); bolt(b, s * .33, -a * .56, .14, .04, [s, 0, 0]); });
  },
  shin(b, P, L) {
    const l = L.b; b.box(.18, l, .22, FR, { y: -l / 2, c: .04 });
    plate(b, [[-.3, .44, .4], [-.54, .1, .8], [-.52, -.2, .9], [-.3, -.4, .5], [-.22, .1, .8]], .24, P.a, { m: .5 }); b.bar([0, .28, -.45], [0, -.1, -.56], .05, .03, P.y);   // 무릎 덮개
    plate(b, [[-.34, -.3, .8], [-.22, -.12, .85], [.1, -.08, .85], [.14, -l * .5], [-.02, -l * .86, .8], [-.36, -l * .86, .7], [-.44, -l * .5]], .32, P.b, { m: .45 });
    b.both(s => { plate(b, [[-.18, -.16, .8], [.3, -.14, .8], [.46, -l * .34], [.4, -l * .64], [.16, -l * .74, .7], [-.12, -l * .5]], .07, P.a, { x: s * .34, m: .5, h: .02 }); b.bar([s * .43, -.3, .12], [s * .43, -l * .5, .24], .03, .04, P.n); ram(b, [s * .15, -.2, .2], [s * .13, -l * .92, .12], .045); });
    nozzle(b, [0, -l * .33, .5], [0, -.5, .866], .16, P); vent(b, 0, -.16, .3, .22, .16, 3, { rx: -.1 }); b.bar([0, -.46, -.47], [0, -l * .78, -.41], .05, .035, P.n); plate(b, [[-.44, -l * .74, .8], [.12, -l * .74, .9], [.2, -l * .94], [-.5, -l * .94]], .3, P.a, { m: .6, h: .02 }); joint(b, 0, -l, 0, .17, .36, P);
  },
  foot(b, P) {
    b.box(.26, .24, .44, FR, { y: -.06, c: .05 }); b.both(s => { ram(b, [s * .17, .12, .12], [s * .19, -.2, -.42], .04);
      plate(b, [[-1.0, -.32, .45], [-.82, -.2, .7], [-.5, -.06], [-.12, .04], [-.06, -.32]], .17, P.b, { x: s * .21, ry: -s * .14, m: .5, h: .02 }); plate(b, [[-1.06, -.36, .5], [.1, -.36], [.1, -.27], [-.92, -.27, .6]], .19, FR2, { x: s * .21, ry: -s * .14, h: .012 }); plate(b, [[-.52, -.05, .8], [-.2, .06], [-.2, -.05], [-.5, -.14]], .12, P.a, { x: s * .21, y: .04, ry: -s * .14, h: .014 }); });
    plate(b, [[0, 0], [.14, -.02], [.6, -.24, .6], [.66, -.36, .5], [.06, -.36]], .15, P.b, { h: .02 }); joint(b, 0, -.02, .1, .13, .3, P);
  },
};
