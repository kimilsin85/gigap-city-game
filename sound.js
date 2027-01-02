// 소리: 공개 녹음(CC0)을 낮춰 쓰고, 발소리와 부스터는 그 자리에서 합성한다
let ac, out, noise; const rec = {}, loops = {}, last = {};
export const listener = { x: 0, z: 0, yaw: 0 };
export let volume = .7;
export function setVolume(v) { volume = v; if (out) out.gain.value = v; }
export async function startAudio() {
  if (ac) { ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); ac.onstatechange = wake; out = ac.createGain(); out.gain.value = volume;
    const c = ac.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; out.connect(c).connect(ac.destination); ac.resume();
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const list = await (await fetch('./snd.json')).json();
    for (const { n, d } of list) { rec[n] = []; for (const b of d) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); rec[n].push(trim(await ac.decodeAudioData(u.buffer))); } }
    const z = await (await fetch('./laser.json')).json(); for (const k in z) { const b = atob(z[k]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); LZ[k] = await ac.decodeAudioData(u.buffer); }
  } catch (e) { console.warn('소리를 켜지 못했습니다', e); }
}
// 창을 옮기거나 이어폰을 바꾸면 브라우저가 소리를 멈춰 둘 때가 있다. 멈춰 있으면 다시 켠다
const wake = () => { if (ac && ac.state !== 'running' && ac.state !== 'closed' && !document.hidden) ac.resume()?.catch?.(() => {}); };
for (const e of ['pointerdown', 'keydown', 'focus']) addEventListener(e, wake, true); document.addEventListener('visibilitychange', wake); navigator.mediaDevices?.addEventListener?.('devicechange', wake);
function trim(b) { const d = b.getChannelData(0); let k = 0; while (k < d.length && Math.abs(d[k]) < .02) k++; k = Math.max(0, k - 32); const o = ac.createBuffer(1, Math.max(1, d.length - k), b.sampleRate); o.getChannelData(0).set(d.subarray(k)); return o; }
function route(pos, vol) {
  let g = vol, pan = 0; if (pos) { const dx = pos.x - listener.x, dz = pos.z - listener.z, r = Math.hypot(dx, dz); g *= 1 / (1 + Math.pow(r / 22, 1.6)); if (r > 1) pan = (dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw)) / r * .7; }
  if (g < .015 || pos && (live > 44 && g < .14 || live > 64)) return null; /* 한꺼번에 너무 많으면 멀리 있는 작은 소리부터 거른다 */ const a = ac.createGain(); a.gain.value = pan ? g : g * .707; /* 가운데 소리는 좌우 나누기를 생략하고 크기만 맞춘다 */ if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; a.connect(p).connect(out); } else a.connect(out); return a;
}
export function play(n, pos, vol = .7, rate = 1, gap = .03) {
  if (cap || !ac || !rec[n]) return; const t = ac.currentTime; if (t - (last[n] || 0) < gap) return; const a = route(pos, vol); if (!a) return; last[n] = t;
  const s = ac.createBufferSource(); s.buffer = rec[n][Math.floor(Math.random() * rec[n].length)]; s.playbackRate.value = rate * (.95 + Math.random() * .1); s.connect(a); go(s);
}
// 연사를 멈춘 뒤의 울림: 마지막 총성이 울리던 자리(at초)부터 부드럽게 이어 붙인다
export function tail(n, pos, vol, at) {
  if (!ac || !rec[n]) return; const a = route(pos, vol); if (!a) return; const t = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = rec[n][Math.floor(Math.random() * rec[n].length)]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .02); s.connect(g).connect(a); go(s, at);
}
let live = 0; const go = (s, at = 0) => { live++; s.onended = () => { live--; }; s.start(0, at); };
// 합성음은 처음 쓸 때 짧은 녹음 세 벌로 구워 두고 다음부터는 그것을 튼다. 전투 중 소리 계산이 크게 줄어 끊기지 않는다
const baked = {};
// 소리 녹음 장치(OfflineAudioContext)는 만드는 것만으로 화면이 잠깐 멈출 수 있어, 여러 소리를 한 장치에 차례로 담아 한 번에 굽는다
let cap = null;
function bake(L) {
  const sr = ac.sampleRate, G = .05; let n = 0; for (const q of L) { baked[q.key] = []; q.at = n; n += 3 * (q.d + G); } const o = new OfflineAudioContext(1, Math.ceil(sr * n), sr), keep = ac; ac = o;
  try { for (const { f, d, at } of L) for (let i = 0; i < 3; i++) { const t = at + i * (d + G), g = o.createGain(); g.gain.setValueAtTime(1, t); g.gain.setValueAtTime(0, t + d); g.connect(o.destination); f(g, t); } } finally { ac = keep; }
  return o.startRendering().then(b => { const D = b.getChannelData(0); for (const { key, d, at } of L) for (let i = 0; i < 3; i++) { const s = Math.round((at + i * (d + G)) * sr), c = keep.createBuffer(1, Math.ceil(d * sr), sr); c.getChannelData(0).set(D.subarray(s, s + c.length)); baked[key].push(c); } }).catch(() => {});
}
// 전투에서 나는 합성음을 출격 전에 모두 굽는다
export function prebake() {
  if (!ac || cap) return; cap = []; const im = imp, h = hc, Z = { x: listener.x, z: listener.z };
  try { for (const f of [land, clang, burst, whoosh, crash, dronePop, heavyShot]) f(Z); weld(Z, 1); wrench(Z, 1); killSound(); alarm(); fixed(); podReady(); for (const k of ['cannon', 'rail', 'rocket', 'missile', 'mg', 'mc', 'shotgun']) shotBody(k); for (let k = 0; k < 5; k++) { imp = -1; impact(k / 4); } for (let w = 3; w <= 12; w++) stomp(w / 4); for (let n = 2; n <= 10; n++) streak(n); for (const k of ['unlock', 'eject', 'clack', 'lock', 'bolt', 'ready']) mech(k); mech('bolt', .7, 1.25); for (const c of [true, false]) { hc = -1; hitConfirm(c, 50); } } catch (e) { console.warn(e); }
  const L = [...new Map(cap.filter(q => !baked[q.key]).map(q => [q.key, q])).values()]; cap = null; imp = im; hc = h; for (let i = 0; i < L.length; i += 6) bake(L.slice(i, i + 6));
}
function blip(pos, vol, f, key, d = .5) {
  if (!ac) return; if (cap) { if (key) cap.push({ key, f, d }); return; } const B = key && baked[key], a = route(pos, vol); if (!a) return;
  if (B?.length) { const s = ac.createBufferSource(); s.buffer = B[Math.floor(Math.random() * B.length)]; s.connect(a); go(s); return; }
  f(a, ac.currentTime); if (key && !B) bake([{ key, f, d }]);
}
const env = (a, t, v, d) => { const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); g.connect(a); return g; };
const nz = (g, t, d, type, f, q = 1, rate = 1) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; s.playbackRate.value = rate; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(g); s.start(t, Math.random()); s.stop(t + d); return b; };
const osc = (g, t, d, type, f0, f1) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(g); o.start(t); o.stop(t + d); };
// 발소리: 착지 소리를 짧게 줄인 것을 왼발, 오른발로 번갈아. 무거운 기체일수록 크고 낮다
export const step = (pos, v, w = 1, side = 0) => play(side ? 'st-r' : 'st-l', pos, v * (.72 + w * .28), 1.24 - w * .27, .02);
export const land = pos => blip(pos, .9, (a, t) => { osc(env(a, t, 1.2, .4), t, .4, 'sine', 90, 26); nz(env(a, t, .8, .3), t, .3, 'lowpass', 500); }, 'land', 0.45);
export const clang = (pos, v = .4) => blip(pos, v, (a, t) => { for (const f of [410, 1130, 1870]) osc(env(a, t, .22, .14), t, .14, 'triangle', f * (.9 + Math.random() * .2), f * .8); nz(env(a, t, .3, .05), t, .05, 'highpass', 2500); }, 'clang', 0.2);
// 내 총의 몸통 울림. 녹음 위에 겹쳐 묵직하게 한다
export const shotBody = k => blip(null, k === 'rail' ? .5 : .85, (a, t) => {
  if (k === 'laser') return;
  if (k === 'cannon') { osc(env(a, t, 1.3, .55), t, .55, 'sine', 96, 22); nz(env(a, t, .9, .4), t, .4, 'lowpass', 850); nz(env(a, t, .5, .03), t, .03, 'highpass', 1800); nz(env(a, t + .12, .22, .9), t + .12, .9, 'lowpass', 320); }
  else if (k === 'rail') { osc(env(a, t, 1.1, .5), t, .5, 'sine', 92, 22); nz(env(a, t, .5, .035), t, .035, 'highpass', 2200); }
  else if (k === 'rocket' || k === 'missile') { osc(env(a, t, .7, .16), t, .16, 'sine', 120, 36); nz(env(a, t, .3, .25), t, .25, 'bandpass', 1200, .6); }
}, 'body' + k, k === 'cannon' ? 1.1 : .6);
// 맞은 충격: 장갑이 울리는 소리와 낮은 울림
let imp = 0; export const impact = (k, side = 0) => { if (!ac || ac.currentTime - imp < .05) return; imp = ac.currentTime; blip({ x: listener.x + (side * Math.cos(listener.yaw)) * 3, z: listener.z - side * Math.sin(listener.yaw) * 3 }, .35 + k * .55, (a, t) => { osc(env(a, t, 1.1, .16 + k * .2), t, .16 + k * .2, 'sine', 125, 28); nz(env(a, t, .8, .09), t, .09, 'lowpass', 1500); for (const f of [233, 611, 987]) osc(env(a, t, .16 * k + .04, .3), t, .3, 'triangle', f * (.93 + Math.random() * .14), f * .9); if (k > .6) nz(env(a, t + .06, .3, .5), t + .06, .5, 'lowpass', 420); }, 'imp' + Math.round(k * 4), .75); };
export const stomp = w => blip(null, Math.min(.8, .3 * w), (a, t) => { osc(env(a, t, 1.1, .16 + w * .07), t, .16 + w * .07, 'sine', 88, 26); nz(env(a, t, .35, .06), t, .06, 'lowpass', 900); nz(env(a, t + .05, .1, .1), t + .05, .1, 'bandpass', 1500, 2); }, 'stomp' + Math.round(w * 4), 0.5);
let hc = 0; export const hitConfirm = (crit, amt) => { if (!ac || ac.currentTime - hc < (amt >= 30 ? .04 : .07)) return; hc = ac.currentTime; if (amt >= 60) play('hit-h', null, crit ? .9 : .8, crit ? .92 : 1, 0); else if (amt >= 30) play('hit-h', null, .6, 1.12, 0); else if (crit) play('hit-x', null, .62, 1, 0); else play('hit', null, .4 + Math.min(.12, amt / 200), 1, 0); };
// 멀리서도 들리는, 기체에 총알이 박히는 소리
export const thud = (pos, v = .3) => play('hit', pos, v, .92, .05);
// 연속 격파: 이어질수록 음이 높아지고 많아진다
export const streak = n => blip(null, .5, (a, t) => { const k = Math.min(n, 10), f = 392 * 2 ** ((k - 2) / 12); osc(env(a, t, .9, .35), t, .35, 'sine', 120, 42); [0, 4, 7, 12, 16].slice(0, Math.min(5, 1 + k)).forEach((s, i) => { const q = f * 2 ** (s / 12), T = t + .16 + i * .07, g = env(a, T, .3, .3); osc(g, T, .3, 'triangle', q, q); osc(g, T, .16, 'square', q * 2, q * 2); }); });
export const killSound = () => blip(null, .55, (a, t) => { osc(env(a, t, 1.1, .45), t, .45, 'sine', 160, 30); nz(env(a, t, .5, .2), t, .2, 'lowpass', 1800); osc(env(a, t + .05, .3, .12), t + .05, .12, 'square', 780, 780); osc(env(a, t + .15, .3, .2), t + .15, .2, 'square', 1170, 1170); }, 'kill', 0.5);
// 자동 재장전: 잠금 풀림, 사출, 결합, 노리쇠, 준비 신호
export const mech = (k, v = .6, r = 1) => blip(null, v, (a, t) => {
  const clank = (q, f, g) => { nz(env(a, t + q, .8 * g, .05), t + q, .05, 'bandpass', f * r, 1.6); for (const h of [.31, .53, .87]) osc(env(a, t + q, .24 * g, .13), t + q, .13, 'triangle', f * h * r, f * h * r * .93); osc(env(a, t + q, .8 * g, .1), t + q, .1, 'sine', 170, 55); }, hiss = (q, d, g) => { const b = nz(env(a, t + q, g, d), t + q, d, 'highpass', 2400, .7); b.frequency.exponentialRampToValueAtTime(5200, t + q + d); };
  if (k === 'unlock') { clank(0, 1500, .55); clank(.07, 1900, .4); } else if (k === 'eject') { clank(0, 900, .9); hiss(.02, .42, .5); } else if (k === 'lock') { osc(env(a, t, 1.2, .2), t, .2, 'sine', 150, 38); clank(0, 780, 1.1); clank(.055, 1350, .7); hiss(.08, .26, .3); }
  else if (k === 'bolt') { clank(0, 1250, .85); nz(env(a, t + .02, .3, .07), t + .02, .07, 'bandpass', 2600, 2); } else if (k === 'clack') clank(0, 700, .7);
  else { osc(env(a, t, .2, .07), t, .07, 'square', 1320, 1320); osc(env(a, t + .09, .22, .12), t + .09, .12, 'square', 1760, 1760); }
}, 'mech' + k + r, 0.6);
// 급탄 장치 모터. 오르내리는 방향에 따라 음이 오르거나 내린다
export const servo = (d, dir = 1) => blip(null, .34, (a, t) => { if (d < .05) return; const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .8; g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.8, t + .04); g.gain.setValueAtTime(.8, t + d * .85); g.gain.linearRampToValueAtTime(.001, t + d); f.connect(g).connect(a); const [p, q] = dir > 0 ? [150, 265] : [250, 140]; for (const m of [1, 2.01, 5.03]) osc(f, t, d, 'sawtooth', p * m, q * m); nz(g, t, d, 'bandpass', 1800, 4); for (let k = 0; k < d - .02; k += .055) nz(env(a, t + k, .3, .018), t + k, .018, 'bandpass', 2300, 3); });
export const tick = crit => blip(null, .35, (a, t) => osc(env(a, t, .7, .06), t, .06, 'square', crit ? 1900 : 1250, crit ? 1500 : 900));
export const ui = f => blip(null, .25, (a, t) => osc(env(a, t, .6, .1), t, .1, 'triangle', f || 660, (f || 660) * 1.3));
export const rail = pos => blip(pos, .9, (a, t) => { osc(env(a, t, .7, .5), t, .5, 'sawtooth', 1500, 45); nz(env(a, t, .9, .35), t, .35, 'bandpass', 2400, .6); osc(env(a, t, 1, .3), t, .3, 'sine', 120, 30); });
export const burst = pos => blip(pos, .8, (a, t) => { osc(env(a, t, 1, .22), t, .22, 'sine', 120, 34); nz(env(a, t, 1, .32), t, .32, 'bandpass', 1500, .6).frequency.exponentialRampToValueAtTime(350, t + .3); nz(env(a, t, .4, .04), t, .04, 'highpass', 2600); }, 'burst', 0.4);
export const whoosh = pos => blip(pos, .5, (a, t) => { const b = nz(env(a, t, .9, .6), t, .6, 'bandpass', 500, .8); b.frequency.exponentialRampToValueAtTime(2200, t + .5); }, 'whoosh', 0.65);
export const alarm = () => blip(null, .2, (a, t) => { osc(env(a, t, .6, .12), t, .12, 'square', 880, 870); osc(env(a, t + .16, .6, .12), t + .16, .12, 'square', 880, 870); }, 'alarm', 0.35);
// 계속 나는 소리(부스터, 화염, 방패)
export function loop(n, v, type = 'lowpass', f = 420) {
  if (!ac) return; let L = loops[n];
  if (!L) { if (v < .01) return; L = loops[n] = {}; L.g = ac.createGain(); L.g.gain.value = 0; L.g.connect(out); L.s = ac.createBufferSource(); L.s.buffer = noise; L.s.loop = true; L.f = ac.createBiquadFilter(); L.f.type = type; L.f.frequency.value = f; L.s.connect(L.f).connect(L.g); L.s.start(); }
  L.g.gain.setTargetAtTime(v, ac.currentTime, .06);
}

// 레이저 포: 모을수록 높아지는 소리와 발사음
export function laser(pos, q) {
  if (!ac || !LZ.s) return; const a = route(pos, .32 + q * .6); if (!a) return; const s = ac.createBufferSource(); s.buffer = LZ.s; s.playbackRate.value = 1.28 - q * .28 + (Math.random() - .5) * .04; s.connect(a); s.start();
}
const LZ = {}; let hm; // 충전음: 1초 동안 치솟고, 그 뒤로는 놓을 때까지 이어진다
export function hum(q) {
  if (!ac || !LZ.c) return; const t = ac.currentTime;
  if (q > 0 && !hm) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = LZ.c; s.loop = true; s.loopStart = 1.22; s.loopEnd = 2.32; g.gain.value = 1.3; s.connect(g).connect(out); s.start(t, Math.min(1, q)); hm = { s, g }; }
  else if (q <= 0 && hm) { hm.g.gain.setTargetAtTime(0, t, .012); hm.s.stop(t + .08); hm = null; }
}
// 보스 패턴: 레이저 충전음, 포격 경보
export const charge = (pos, t2 = 3) => blip(pos, 1, (a, t) => { osc(env2(a, t, .5, t2), t, t2, 'sawtooth', 55, 420); osc(env2(a, t, .35, t2), t, t2, 'sine', 110, 1300); });
export const siren = () => blip(null, .3, (a, t) => { for (let i = 0; i < 3; i++) osc(env(a, t + i * .28, .5, .24), t + i * .28, .24, 'square', 620, 940); });
export const incoming = pos => blip(pos, .5, (a, t) => osc(env2(a, t, .4, .55), t, .6, 'sine', 1900, 420));
const env2 = (a, t, v, d) => { const g = ac.createGain(); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(v, t + d * .9); g.gain.linearRampToValueAtTime(0, t + d); g.connect(a); return g; };

// 수리: 손이 돌아가는 모터 소리, 용접 지직임, 렌치 조이는 소리, 다 고쳤을 때 알림음
let fh; export function fixHand(on) {
  if (!ac) return; const t = ac.currentTime; if (on && !fh) {
    servo(.22, 1); const g = ac.createGain(), f = ac.createBiquadFilter(), l = ac.createOscillator(), lg = ac.createGain(), o = [[98, 'sawtooth', .5], [197, 'sawtooth', .3], [591, 'triangle', .28]].map(([q, y, v]) => { const s = ac.createOscillator(), w = ac.createGain(); s.type = y; s.frequency.setValueAtTime(q * .6, t); s.frequency.linearRampToValueAtTime(q, t + .3); w.gain.value = v; s.connect(w).connect(f); s.start(); return s; });
    f.type = 'lowpass'; f.frequency.value = 1100; l.frequency.value = 14; lg.gain.value = .035; l.connect(lg).connect(g.gain); l.start(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.13, t + .15); f.connect(g).connect(out); fh = { g, o: [...o, l] };
  } else if (!on && fh) { fh.g.gain.cancelScheduledValues(t); fh.g.gain.setTargetAtTime(0, t, .05); for (const s of fh.o) s.stop(t + .4); fh = null; servo(.16, -1); }
}
export const weld = (pos, v) => blip(pos, v, (a, t) => { for (let i = 0; i < 3; i++) { const q = t + i * .016 + Math.random() * .012; nz(env(a, q, .25 + Math.random() * .55, .018 + Math.random() * .02), q, .04, 'bandpass', 2600 + Math.random() * 3800, 1.2); } if (Math.random() < .25) osc(env(a, t, .12, .05), t, .05, 'square', 2400 + Math.random() * 1200, 900); }, 'weld', 0.15);
export const wrench = (pos, v) => blip(pos, v, (a, t) => { for (let i = 0; i < 5; i++) { const q = t + i * .042; nz(env(a, q, .5, .02), q, .02, 'bandpass', 3000, 3); osc(env(a, q, .4, .03), q, .03, 'square', 330 + i * 22, 180); } const q = t + .23; for (const f of [620, 1480, 2310]) osc(env(a, q, .26, .2), q, .2, 'triangle', f, f * .97); osc(env(a, q, .7, .09), q, .09, 'sine', 170, 60); }, 'wrench', 0.5);
export const fixed = () => blip(null, .75, (a, t) => { [784, 1047, 1568].forEach((f, i) => { const q = t + i * .085; osc(env(a, q, .5, .34), q, .34, 'triangle', f, f); osc(env(a, q, .16, .2), q, .2, 'sine', f * 2, f * 2); }); }, 'fixed', 0.6);

// 들이받기: 낮은 충격, 찌그러지는 쇳소리, 길게 우는 장갑판, 떨어지는 파편
export const crash = (pos, v = 1) => { play('g-boom', pos, .5 * v, .75, .05); blip(pos, .72 * v, (a, t) => {
  osc(env(a, t, 1.5, .42), t, .42, 'sine', 118, 24); osc(env(a, t, .55, .12), t, .12, 'square', 210, 52); nz(env(a, t, 1.1, .16), t, .16, 'lowpass', 1500); nz(env(a, t + .015, .75, .3), t + .015, .3, 'bandpass', 820, 1.1).frequency.exponentialRampToValueAtTime(260, t + .3);
  for (const [f, d] of [[146, .75], [233, .6], [391, .5], [617, .36], [1040, .22]]) osc(env(a, t, .24, d), t, d, 'triangle', f * (.96 + Math.random() * .08), f * .94);
  nz(env(a, t + .06, .3, .34), t + .06, .34, 'bandpass', 2600, 5).frequency.exponentialRampToValueAtTime(1100, t + .4); for (let i = 0; i < 4; i++) { const q = t + .2 + i * .07 + Math.random() * .04; osc(env(a, q, .1, .08), q, .08, 'triangle', 1500 + Math.random() * 1600, 1200); }
}, 'crash', 0.95); };

// 드론 폭발: 녹음한 폭음 위에 터지는 파열음, 낮은 울림, 흩어지는 파편 소리를 겹친다. 삑 소리 나는 음은 쓰지 않는다
export const dronePop = (pos, v = 1) => { play('g-boom', pos, .8 * v, .92, .02); play('g-boombig', pos, .4 * v, 1.45, .05); blip(pos, .7 * v, (a, t) => {
  nz(env(a, t, 1.3, .045), t, .045, 'highpass', 1500); nz(env(a, t, 1.2, .24), t, .24, 'lowpass', 1300).frequency.exponentialRampToValueAtTime(180, t + .24); osc(env(a, t, 1.1, .3), t, .3, 'sine', 105, 27);
  nz(env(a, t + .05, .4, .75), t + .05, .75, 'lowpass', 420); for (let i = 0; i < 7; i++) { const q = t + .12 + Math.random() * .5; nz(env(a, q, .16 + Math.random() * .22, .035), q, .035, 'bandpass', 900 + Math.random() * 2600, 2.2); }
}, 'pop', 1); };

// 제로사이트 저격포: 대포처럼 묵직한 한 방. 터지는 충격, 가슴을 미는 저음, 건물 사이로 길게 남는 메아리
export const heavyShot = pos => { play('g-boombig', pos, .7, .82, .02); play('g-boom', pos, .6, .62, .02); blip(pos, .8, (a, t) => {
  nz(env(a, t, 1.1, .05), t, .05, 'highpass', 1100); nz(env(a, t, 1.3, .3), t, .3, 'lowpass', 1100).frequency.exponentialRampToValueAtTime(130, t + .3); osc(env(a, t, 1.3, .5), t, .5, 'sine', 84, 21);
  for (const [q, v, d, f] of [[.16, .34, .7, 480], [.38, .2, .9, 330], [.66, .11, 1.1, 230]]) nz(env(a, t + q, v, d), t + q, d, 'lowpass', f);
  nz(env(a, t + .1, .16, .05), t + .1, .05, 'bandpass', 1500, 2); osc(env(a, t + .1, .16, .12), t + .1, .12, 'triangle', 240, 170);
}, 'heavy', 1.85); };
// 미사일이 다시 채워졌을 때: 발사관에 탄이 물리는 짧은 쇳소리 두 번
export const podReady = () => blip(null, .5, (a, t) => { for (const [q, f] of [[0, 900], [.11, 1350]]) { nz(env(a, t + q, .9, .06), t + q, .06, 'bandpass', f, 1.4); osc(env(a, t + q, .7, .1), t + q, .1, 'sine', 180, 60); for (const h of [.4, .7]) osc(env(a, t + q, .22, .14), t + q, .14, 'triangle', f * h, f * h * .94); } }, 'pod', 0.3);

export const bakedKeys = () => Object.entries(baked).map(([k, v]) => k + ':' + v.length);
