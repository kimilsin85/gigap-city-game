// 각진 기계 부품과 건물을 쌓아 하나의 메시로 합치는 도구
import * as THREE from 'three';

const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();

// 장갑판 그림판에서 판 하나의 위치: [x, y, 너비, 높이] / 2048
const SQ = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i % 4 * 512, (i >> 2) * 512, 512, 512]), WD = [[0, 1024, 1024, 512], [1024, 1024, 1024, 512]], ST = [[0, 1536, 1024, 256], [1024, 1536, 1024, 256], [0, 1792, 1024, 256]];
const ORD = [0, 2, 5, 4, 7, 2, 0, 5, 6, 4, 2, 1, 5, 0, 3]; // 글자 있는 판은 드물게

export class Builder {
  constructor(uvScale = 0.35) { this.p = []; this.n = []; this.u = []; this.c = []; this.uvScale = uvScale; this.hull = false; this.occ = []; this.k = 0; this.tile = 1; }

  // 볼록 다각형 한 면. col은 색 하나 또는 꼭짓점별 색 배열
  face(pts, col, uvs, nor) {
    _a.subVectors(pts[1], pts[0]); _b.subVectors(pts[2], pts[0]); _n.crossVectors(_a, _b);
    if (_n.lengthSq() < 1e-12) return;
    _n.normalize();
    const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z), s = this.uvScale;
    const uv = this.hull ? q => [.75 + ((q.x + q.z) * .1 % .2), .06 + (q.y * .05 % .05)] : q => ay > ax && ay > az ? [q.x * s, q.z * s] : ax > az ? [q.z * s, q.y * s] : [q.x * s, q.y * s];
    for (let i = 1; i < pts.length - 1; i++) for (const k of [0, i, i + 1]) {
      const q = pts[k], c = Array.isArray(col) ? col[k] : col, t = uvs ? uvs[k] : uv(q);
      this.p.push(q.x, q.y, q.z); nor ? this.n.push(nor[k].x, nor[k].y, nor[k].z) : this.n.push(_n.x, _n.y, _n.z); this.u.push(t[0], t[1]); this.c.push(c.r, c.g, c.b);
    }
  }

  // 판 크기에 맞는 그림을 골라 정확히 맞춰 붙인다. 글자가 뒤집히지 않게 바깥에서 본 오른쪽을 기준으로 한다
  plate(q, c) {
    _a.subVectors(q[1], q[0]); _b.subVectors(q[3], q[0]); const l1 = _a.length(), l2 = _b.length(); if (Math.min(l1, l2) < .16 || Math.max(l1, l2) < .3) return this.face(q, c);
    const n = new THREE.Vector3().crossVectors(_a, _b).normalize(), up = Math.abs(n.y) > .8 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0), r = new THREE.Vector3().crossVectors(up, n).normalize(); up.crossVectors(n, r);
    const U = q.map(p => p.dot(r)), V = q.map(p => p.dot(up)), u0 = Math.min(...U), v0 = Math.min(...V), w = Math.max(...U) - u0, h = Math.max(...V) - v0, tall = h > w * 1.4, asp = tall ? h / w : w / h, i = this.k++;
    const R = asp < 1.4 ? SQ[ORD[i % ORD.length]] : asp < 2.9 ? WD[i % 2] : ST[i % 3];
    this.face(q, c, q.map((p, j) => { let a = (U[j] - u0) / w, b = (V[j] - v0) / h; if (tall) [a, b] = [b, 1 - a]; return [(R[0] + 2 + a * (R[2] - 4)) / 2048, 1 - (R[1] + 2 + (1 - b) * (R[3] - 4)) / 2048]; }));
  }

  // 넓은 장갑면을 크기가 다른 덧판으로 나눠 붙인다. 판 사이 홈은 어둡게, 판 모서리는 밝게. 일부 판에는 방열 살, 볼트, 손잡이를 얹는다
  armor(q, c) {
    const l1 = (q[0].distanceTo(q[1]) + q[3].distanceTo(q[2])) / 2, l2 = (q[0].distanceTo(q[3]) + q[1].distanceTo(q[2])) / 2, lum = c.r + c.g + c.b, fine = Builder.fine, Z = this.tile;
    if (Math.min(l1, l2) < (fine ? .17 : .24) * Z || Math.max(l1, l2) < (fine ? .36 : .5) * Z || lum < .3 || lum > 2.6) return this.plate(q, c);
    const n = new THREE.Vector3().crossVectors(_a.subVectors(q[1], q[0]), _b.subVectors(q[3], q[0])).normalize(), seed = this.k * 7 + 3, rnd = i => { const x = Math.sin(seed * 12.99 + i * 78.23) * 43758.5; return x - Math.floor(x); };
    const at = (u, v, h) => new THREE.Vector3().copy(q[0]).multiplyScalar((1 - u) * (1 - v)).addScaledVector(q[1], u * (1 - v)).addScaledVector(q[2], u * v).addScaledVector(q[3], (1 - u) * v).addScaledVector(n, h);
    this.face(q, tint(c, .26));
    const flip = l2 > l1, L = flip ? l2 : l1, W = flip ? l1 : l2, rows = Math.max(1, Math.round(W / (fine ? .36 : .42) / Z)), g = .013 * Z; let id = 0;
    const P = (a, b, k) => flip ? at(b, a, k) : at(a, b, k), put = (f, k, t) => { if (flip) f.reverse(); t ? this.plate(f, k) : this.face(f, k); };
    // 판 위에 솟은 작은 덩어리. 바닥은 생략한다
    const lump = (A, B, C, D, h0, h1, w, k, e, t) => {
      const lo = [P(A, C, h0), P(B, C, h0), P(B, D, h0), P(A, D, h0)], u = w / L, v = w / W, hi = [P(A + u, C + v, h1), P(B - u, C + v, h1), P(B - u, D - v, h1), P(A + u, D - v, h1)];
      for (let j = 0; j < 4; j++) { const m = (j + 1) % 4; put([lo[j], lo[m], hi[m], hi[j]], e); } put(hi, k, t);
    };
    for (let r = 0; r < rows; r++) {
      const cuts = [0], m = Math.max(1, Math.round(L / (fine ? .4 : .5) / Z)); for (let x = 0; x < m - 1; x++) cuts.push((x + 1 + (rnd(r * 9 + x) - .5) * .6) / m); cuts.push(1);
      for (let i = 0; i < cuts.length - 1; i++) {
        const z = rnd(40 + id++), h = (.018 + (z * 3 | 0) * (fine ? .02 : .012)) * Z, A = cuts[i] + g / L, B = cuts[i + 1] - g / L, C = r / rows + g / W, D = (r + 1) / rows - g / W, k = tint(c, .84 + rnd(80 + id) * .34), e = tint(c, 1.5), kind = rnd(120 + id);
        lump(A, B, C, D, 0, h, .022 * Z, k, e, true); if (!fine) continue;
        const du = (B - A) * L, dv = (D - C) * W, U = x => A + (B - A) * x, V = x => C + (D - C) * x; if (Math.min(du, dv) < .2 * Z) continue;
        if (kind < .24) for (let j = 0; j < 3; j++) lump(U(.2), U(.8), V(.2 + j * .22), V(.34 + j * .22), h, h + .032 * Z, .008 * Z, tint(c, .5), tint(c, 1.2)); // 방열 살
        else if (kind < .42) for (const a of [.14, .86]) lump(U(a) - .025 * Z / L, U(a) + .025 * Z / L, V(.14), V(.86), h, h + .022 * Z, .008 * Z, tint(c, 1.25), tint(c, .9)); // 보강 띠
        else if (kind < .56) lump(U(.3), U(.7), V(.3), V(.7), h, h + .035 * Z, .018 * Z, tint(c, .62), tint(c, 1.6)); // 점검 덮개
      }
    }
  }

  // 모서리를 깎은 상자. o: {x,y,z, rx,ry,rz, c:깎는 폭, tx,tz:윗면 비율, sx,sz:윗면 밀림}
  box(w, h, d, col, o = {}) {
    const c = Math.min(o.c ?? 0.06, w * .45, h * .45, d * .45), H = [w / 2, h / 2, d / 2];
    const m = mat(o), tx = o.tx ?? 1, tz = o.tz ?? 1;
    const P = (x, y, z) => {
      const t = y / h + .5;
      return new THREE.Vector3(x * (1 + (tx - 1) * t) + (o.sx || 0) * t, y, z * (1 + (tz - 1) * t) + (o.sz || 0) * t).applyMatrix4(m);
    };
    // v(축, 부호들): 해당 축 면에 붙은 꼭짓점
    const v = (ax, s) => { const q = [0, 1, 2].map(i => s[i] * (i === ax ? H[i] : H[i] - c)); return P(q[0], q[1], q[2]); };
    // 깎은 면이 안쪽을 보고 있으면 뒤집는다
    const mid = P(0, 0, 0), out = (q, k) => { _a.subVectors(q[1], q[0]); _b.subVectors(q[2], q[0]); _n.crossVectors(_a, _b); this.face(_n.dot(_v.subVectors(q[0], mid)) < 0 ? q.reverse() : q, k); };
    const edge = c > .001 ? tint(col, this.hull ? 1.5 : 1.12) : col;
    for (let ax = 0; ax < 3; ax++) for (const s of [1, -1]) {
      const i = (ax + 1) % 3, j = (ax + 2) % 3;
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const g = []; g[ax] = s; g[i] = a; g[j] = b; return v(ax, g); });
      this[this.hull ? 'armor' : 'face'](s > 0 ? q : q.reverse(), col);
    }
    if (this.hull && col.r + col.g + col.b < 3) this.occ.push([m.clone().invert(), H[0] * .92, H[1] * .92, H[2] * .92]);
    if (c <= .001) return this;
    for (let ax = 0; ax < 3; ax++) { // 모서리 12개
      const i = (ax + 1) % 3, j = (ax + 2) % 3;
      for (const si of [1, -1]) for (const sj of [1, -1]) {
        const g = e => { const r = []; r[ax] = e; r[i] = si; r[j] = sj; return r; };
        const q = [v(i, g(-1)), v(j, g(-1)), v(j, g(1)), v(i, g(1))];
        if (this.hull && c > .13 * this.tile && Builder.fine) { _a.subVectors(q[1], q[0]); _b.subVectors(q[2], q[0]); _n.crossVectors(_a, _b); this.armor(_n.dot(_v.subVectors(q[0], mid)) < 0 ? q.reverse() : q, tint(col, 1.15)); } else out(q, edge);
      }
    }
    for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) {
      const g = [x, y, z], q = [v(0, g), v(1, g), v(2, g)];
      out(q, edge);
    }
    return this;
  }

  // 원기둥(축은 기본 z). r1 앞쪽(-z) 반지름, r2 뒤쪽 반지름
  cyl(r1, r2, len, col, o = {}) {
    const n = (o.n ?? 12) + (this.hull ? 6 : 0), w0 = mat({ rx: o.rx, ry: o.ry, rz: o.rz }), m = mat(o), up = o.up, R = (a, r, z) => {
      const q = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z);
      if (up) q.set(q.x, -q.z, q.y); // 세워진 원기둥: 앞쪽이 위
      return q.applyMatrix4(m);
    };
    const f = [], b = [], dark = o.cap ?? tint(col, .55);
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.28318, e = (i + 1) / n * 6.28318, L = len / 2;
      const s = [R(a, r1, -L), R(a, r2, L), R(e, r2, L), R(e, r1, -L)].reverse(), N = t => { const q = new THREE.Vector3(Math.cos(t), Math.sin(t), 0); if (up) q.set(q.x, 0, q.y); return q.applyMatrix4(w0); }, nn = this.hull ? [N(e), N(e), N(a), N(a)] : undefined; // 옆면을 매끈한 원통으로 보이게 한다
      if (this.hull && len > .25) { const t = ST[2], A = i / n, E = (i + 1) / n, uv = (x, y) => [(t[0] + x * t[2]) / 2048, 1 - (t[1] + 14 + y * (t[3] - 28)) / 2048]; this.face(s, col, [uv(E, 0), uv(E, 1), uv(A, 1), uv(A, 0)], nn); } else this.face(s, col, undefined, nn);
      f.push(R(-a, r1, -L)); b.push(R(a, r2, L));
    }
    if (r1 > .001) this.face(f, dark); if (r2 > .001) this.face(b, o.cap2 ?? dark);
    return this;
  }

  // 옆모습 [z, y, 너비 비율]을 양옆으로 밀어 만든 매끈한 껍데기. 옆면은 k만큼 오므리고 가운데 띠의 폭은 m
  // o: {x,y,z,rx,ry,rz, k:옆면 크기, m:띠 비율, s:한쪽만 밀기}
  shell(pr, w, c, o = {}) {
    const M = mat(o), k = o.k ?? .72, m = o.m ?? .6, cz = pr.reduce((a, p) => a + p[0], 0) / pr.length, cy = pr.reduce((a, p) => a + p[1], 0) / pr.length, hull = this.hull;
    const ring = (x, q) => pr.map(p => new THREE.Vector3(x * w * (p[2] ?? 1), cy + (p[1] - cy) * q, cz + (p[0] - cz) * q).applyMatrix4(M)), R = [ring(-1, k), ring(-m, 1), ring(m, 1), ring(1, k)], mid = new THREE.Vector3(0, cy, cz).applyMatrix4(M);
    const put = (q, t) => { q = q.filter((p, i) => p.distanceToSquared(q[(i + 1) % q.length]) > 1e-6); if (q.length < 3) return; _a.subVectors(q[1], q[0]); _b.subVectors(q[2], q[0]); _n.crossVectors(_a, _b); if (_n.dot(_v.copy(q[0]).add(q[2]).multiplyScalar(.5).sub(mid)) < 0) q.reverse(); hull && q.length === 4 ? this.plate(q, t) : this.face(q, t); };
    const E = tint(c, 1.28), n = pr.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; { const t0 = this.tile; this.tile = .8; const q = [R[1][i], R[1][j], R[2][j], R[2][i]]; if (hull && w > .24) { _a.subVectors(q[1], q[0]); _b.subVectors(q[2], q[0]); _n.crossVectors(_a, _b); if (_n.dot(_v.copy(q[0]).add(q[2]).multiplyScalar(.5).sub(mid)) < 0) q.reverse(); this.armor(q, c); } else put(q, c); this.tile = t0; } put([R[0][i], R[0][j], R[1][j], R[1][i]], E); put([R[2][i], R[2][j], R[3][j], R[3][i]], E); }
    put(R[0].slice(), tint(c, .86)); put(R[3].slice(), tint(c, .86)); return this;
  }
  // 두 점을 잇는 가는 막대. 빛나는 선, 배관, 이음새에 쓴다
  bar(a, b, w, h, c) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); return this.box(w, h, l, c, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, rx: Math.atan2(d[1], -d[2]), ry: Math.asin(-d[0] / l), c: 0 }); }

  // 양쪽 대칭으로 같은 부품을 붙인다
  both(fn) { fn(1); fn(-1); return this; }

  // 부품 틈새에 그늘을 미리 구워 넣는다. 게임 중에는 비용이 없다
  shade() {
    const D = []; for (let i = 0; i < 14; i++) { const y = 1 - (i + .5) / 7, r = Math.sqrt(1 - y * y), a = i * 2.4; D.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)); }
    const p = new THREE.Vector3(), n = new THREE.Vector3(), o = new THREE.Vector3(), d = new THREE.Vector3(), memo = new Map();
    for (let i = 0; i < this.p.length; i += 3) {
      if (this.c[i] + this.c[i + 1] + this.c[i + 2] > 3) continue; const key = [0, 1, 2].map(j => (this.p[i + j] * 14 / this.tile | 0) + ',' + (this.n[i + j] * 4 | 0)).join(); let k = memo.get(key);
      if (k === undefined) {
        n.set(this.n[i], this.n[i + 1], this.n[i + 2]); p.set(this.p[i], this.p[i + 1], this.p[i + 2]).addScaledVector(n, .04); let hit = 0, all = 0;
        for (const e of D) { const w = e.dot(n); if (w < .1) continue; all += w; for (const [m, hx, hy, hz] of this.occ) { o.copy(p).applyMatrix4(m); d.copy(e).transformDirection(m); let t0 = 0, t1 = 1.1; for (const [a, b, h] of [[o.x, d.x, hx], [o.y, d.y, hy], [o.z, d.z, hz]]) { if (Math.abs(b) < 1e-5) { if (Math.abs(a) > h) t1 = -1; continue; } const u = (-h - a) / b, v = (h - a) / b; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } if (t1 > t0) { hit += w; break; } } }
        k = 1 - .72 * hit / all; memo.set(key, k);
      }
      for (let j = 0; j < 3; j++) this.c[i + j] *= k;
    }
  }

  geometry() {
    if (this.occ.length) this.shade();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return g;
  }
}

Builder.fine = true; // 손전화에서는 끈다: 판 수를 줄여 가볍게

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1);
function mat(o) {
  _e.set(o.rx || 0, o.ry || 0, o.rz || 0);
  return new THREE.Matrix4().compose(_v.set(o.x || 0, o.y || 0, o.z || 0).clone(), _q.setFromEuler(_e), _one);
}
export const col = (hex, k = 1) => { const c = new THREE.Color(hex); c.r *= k; c.g *= k; c.b *= k; return c; };
export const tint = (c, k) => new THREE.Color(c.r * k, c.g * k, c.b * k);
