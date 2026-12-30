// 화면, 입력, 계기판, 렉 측정
import * as THREE from 'three';
import { CLASSES, MechRenderer, Rig } from './mechs.js';
import { buildWorld, buildSky, SUN, W, D, MAP, boxes, pads, ray, groundAt, forest } from './world.js';
import { TOTAL } from './boss.js';
import { Storm, stormSoon } from './mars.js';
import { Feel } from './feel.js';
import { FX, BULLET } from './fx.js';
import { Battle } from './battle.js';
import { Builder, col } from './geo.js';
import { GUN as NG, DRONE as ND, BACK as NB, BLAST } from './nest.js';
import * as S from './sound.js';

const $ = i => document.getElementById(i), clamp = (x, l, h) => Math.max(l, Math.min(h, x)), store = { get(k, d) { try { return JSON.parse(localStorage.getItem('dock7-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('dock7-' + k, JSON.stringify(v)); } catch { /* 저장이 막힌 곳 */ } } };
const fail = t => { $('err').hidden = false; $('err').textContent = t; };
const isTouch = matchMedia('(pointer:coarse)').matches; Builder.fine = !isTouch && store.get('q', 'auto') !== 'low'; if (isTouch) document.body.classList.add('touch');

/* ---------- 렌더러 ---------- */
let gl; try { gl = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { fail('이 브라우저에서 3D 화면(WebGL)을 켤 수 없습니다. 크롬이나 엣지의 하드웨어 가속 설정을 확인해 주세요.'); throw e; }
// 색 보정: 채도를 낮추고 누런 먼지빛을 더한다. 화면 후처리 없이 재질 계산 끝에서 하므로 비용이 거의 없다
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) { color = ACESFilmicToneMapping( color ); float l = dot( color, vec3( .3, .59, .11 ) ); color = mix( vec3( l ), color, .8 ); color *= mix( vec3( .95, .99, .97 ), vec3( 1.05, 1.0, .88 ), smoothstep( 0., .7, l ) ); return clamp( color, 0., 1. ); }`);
gl.toneMapping = THREE.CustomToneMapping; gl.toneMappingExposure = 1.02; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.autoClear = false; gl.info.autoReset = false;
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#b5a680', .0044);
const cam = new THREE.PerspectiveCamera(72, 1, .3, 700); cam.rotation.order = 'YXZ';
const sun = new THREE.DirectionalLight('#ffe6b8', 3.9); sun.position.copy(SUN).multiplyScalar(130); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -96, right: 96, top: 74, bottom: -74, near: 10, far: 270 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12; const sky = new THREE.HemisphereLight('#c2c4b0', '#6f6450', .95); scene.add(sun, sun.target, sky); scene.environmentIntensity = .7;
const vm = new THREE.Scene(), vcam = new THREE.PerspectiveCamera(60, 1, .05, 20), vsun = new THREE.DirectionalLight('#ffe2bf', 2.8); vm.add(vsun, new THREE.HemisphereLight('#a9bfd8', '#7a5c49', .9)); vm.environmentIntensity = .8;

/* ---------- 화질 ---------- */
// 자동 화질: 끊기면 한 단계씩 낮추고, 여유가 이어지면 되돌린다. 올렸다가 바로 끊기면 다음에는 더 오래 기다린다
// 단계마다 [해상도, 움직이는 그림자를 몇 장마다 새로 그릴지(0은 끔)]
const LAD = isTouch ? [[1, 0], [.85, 0], [.7, 0], [.6, 0]] : [[1, 1], [.88, 2], [.76, 3], [.68, 0], [.6, 0]];
const Q = { mode: store.get('q', 'auto'), scale: 1, dyn: true, sh: 1, lv: 0, t: 0, n: 0, bad: 0, good: 0, need: 12, up: 0, f0: 0, hold: 0 };
function autoLv(k) { Q.lv = k; const dyn = Q.dyn; Q.scale = LAD[k][0]; Q.sh = LAD[k][1]; Q.dyn = Q.sh > 0; if (dyn !== Q.dyn) shadowMode(); else gl.shadowMap.autoUpdate = Q.sh === 1; resize(); }
function autoQ(ms) { // 0.5초마다 평균을 본다. 그림을 그리기 전에 불러야 화면이 깜박이지 않는다
  if (ms > 250) { Q.t = Q.n = 0; return; } Q.t += ms; Q.n++; if (Q.t < 500) return; const a = Q.t / Q.n, s = Q.t / 1000; Q.t = Q.n = 0; Q.up += s; if (Q.hold > 0) { Q.hold -= s; return; }
  Q.bad = a > 20 ? Q.bad + 1 : 0; Q.good = a < 17.6 ? Q.good + s : 0;
  if (Q.bad >= 2) { Q.bad = Q.good = 0; if (Q.lv === 0) Q.f0 = a; if (Q.lv < LAD.length - 1) { if (Q.up < 10 && Q.last > 0) Q.need = Math.min(120, Q.need * 2); Q.last = -1; Q.up = 0; autoLv(Q.lv + 1); } else if (Q.f0 && a > Q.f0 * .93) { Q.hold = 180; Q.f0 = 0; autoLv(0); } } // 끝까지 낮춰도 그대로면 화질 탓이 아니므로 되돌린다
  else if (Q.good >= Q.need && Q.lv > 0) { Q.good = 0; Q.up = 0; Q.last = 1; autoLv(Q.lv - 1); }
}
function quality(m) { Q.mode = m; store.set('q', m); if (R) R.far = m === 'low' ? 14 : 34; Q.scale = m === 'low' ? .6 : m === 'mid' ? .85 : 1; Q.dyn = m === 'high' || (m === 'auto' && !isTouch); Q.sh = Q.dyn ? 1 : 0; Q.lv = Q.t = Q.n = Q.bad = Q.good = Q.hold = 0; Q.need = 12; shadowMode(); resize(); }
function shadowMode() { R?.shadows(Q.dyn); gl.shadowMap.autoUpdate = Q.dyn; gl.shadowMap.needsUpdate = true; }
function resize() { const w = innerWidth, h = innerHeight; const px = clamp(devicePixelRatio || 1, 1, 2); gl.setPixelRatio(Math.min(px, Math.sqrt(5.2e6 / (w * h))) * Q.scale); gl.setSize(w, h, false); cam.aspect = vcam.aspect = w / h; cam.updateProjectionMatrix(); vcam.updateProjectionMatrix(); frameFit(); }
addEventListener('resize', resize);

/* ---------- 불러오기 ---------- */
let R, fx, B, pick = clamp(store.get('pick', 0), 0, 6), feel, state = 'load', show, showT = 0;
const cockpit = new THREE.Group(), pilL = new THREE.Group(), pilR = new THREE.Group(), armR = new THREE.Mesh(), armL = new THREE.Mesh(), vsR = new THREE.Mesh(), vsL = new THREE.Mesh(), vsT = new THREE.Mesh(); armL.add(vsT); vsT.visible = false; cockpit.add(pilL, pilR); vm.add(cockpit, armR, armL, vsR, vsL);
let T0, hullMat, mode = store.get('mode', 'tdm'); const STAGE = { dock: [-38, 3], gangnam: [-80, -2], park: [-52, -7], mars: [-60, 2], tokyo: [-52, 1], range: [-66, 0] };
const MAPS = { dock: '폐항구', gangnam: '강남', park: '여의도 공원', mars: '화성 도시', tokyo: '도쿄', range: '사격 연습장' }, CAN = { tdm: ['dock', 'tokyo', 'park', 'mars'], attack: ['gangnam', 'tokyo', 'park', 'mars'], escort: ['gangnam', 'tokyo', 'park', 'mars'], wave: ['gangnam', 'tokyo', 'park', 'mars'], range: ['range'] }, mapSel = store.get('maps', {}), mapOf = m => CAN[m].includes(mapSel[m]) ? mapSel[m] : CAN[m][0];
// 여의도 공원의 나무와 풀 그림은 그 맵을 고를 때만 받는다
let parkP; const parkRes = () => parkP ||= Promise.all([...['leaf', 'bark', 'grass', 'grass_n'].map(k => new THREE.TextureLoader().loadAsync(`./tex/${k}.webp`).then(t => { T0[k] = t; })), fetch('./trees.json').then(r => r.json()).then(j => { T0.trees = j; })]).catch(e => { parkP = null; throw e; });
// 화성도 고를 때만 그림을 받는다
let marsP; const marsRes = () => marsP ||= Promise.all(['mars', 'mars_n', 'cliff', 'cliff_n'].map(k => new THREE.TextureLoader().loadAsync(`./tex/${k}.webp`).then(t => { T0[k] = t; }))).catch(e => { marsP = null; throw e; }), needs = id => id === 'park' ? parkRes() : id === 'mars' ? marsRes() : id === 'tokyo' ? document.fonts?.load('40px "Dela Gothic One"', '東').catch(() => 0) : 0;
let storm = null; let mapN = 0; async function goMap(id) { const n = ++mapN; $('bGo').disabled = true; $('bGo').textContent = '맵 준비 중'; try { await needs(id); await new Promise(r => setTimeout(r, 30)); if (n === mapN) setMap(id); } catch (e) { console.warn(e); if (n === mapN) { mapSel[mode] = CAN[mode][0]; setMode(mode); setMap(mapOf(mode)); } } if (n === mapN) { $('bGo').textContent = '출격'; $('bGo').disabled = false; } }
// 맵을 바꾼다. 하늘, 안개, 빛 색도 맵에 맞춘다
function setMap(id) {
  if (MAP === id) return; const g = id === 'gangnam', p = id === 'park', a = id === 'mars', o = id === 'tokyo'; if (storm) storm.base = null; buildSky(gl, scene, g ? 1 : p ? .45 : 0, a ? 1 : 0, o ? 1 : 0); vm.environment = scene.environment; buildWorld(scene, T0, Math.min(16, gl.capabilities.getMaxAnisotropy()), id); radMap = null;
  scene.fog.color.set(g ? '#98a19a' : '#b5a680'); scene.fog.density = g ? .0046 : .0044; sun.color.set(g ? '#f2ecd8' : '#ffe6b8'); sun.intensity = g ? 3.3 : 3.9; sky.color.set(g ? '#c0ccca' : '#c2c4b0'); sky.groundColor.set(g ? '#66645c' : '#6f6450'); sky.intensity = g ? 1.15 : .95; if (p) { scene.fog.color.set('#b3ac90'); scene.fog.density = .0042; sun.color.set('#ffeac2'); sun.intensity = 4; sky.color.set('#c6cdb8'); sky.groundColor.set('#6a6444'); sky.intensity = 1.2; } if (a) { scene.fog.color.set('#c98d66'); scene.fog.density = .0042; sun.color.set('#ffe9d6'); sun.intensity = 4.1; sky.color.set('#e0b49a'); sky.groundColor.set('#8a4c34'); sky.intensity = 1.15; storm ||= new Storm(scene); } if (o) { scene.fog.color.set('#b98a7c'); scene.fog.density = .0038; sun.color.set('#ffc48c'); sun.intensity = 4; sky.color.set('#c4b4c6'); sky.groundColor.set('#6a5650'); sky.intensity = 1.15; } if (storm) storm.lines.visible = storm.sky.visible = a; fx && (fx.gm = a ? .42 : 1);
  const r = g || p || a || o ? 78 : 96, t = g || p || a || o ? 70 : 74; Object.assign(sun.shadow.camera, { left: -r, right: r, top: t, bottom: -t }); sun.shadow.camera.updateProjectionMatrix(); shX = 1e9; sunAt(0, 0); show.m.pos.set(STAGE[id][0], 0, STAGE[id][1]);
}
// 긴 맵에서는 그림자 범위가 카메라를 따라다닌다. 화소 단위로 끊어 옮겨 가장자리가 떨리지 않게 한다
let shX = 1e9, shZ = 0; const sR = new THREE.Vector3(), sU = new THREE.Vector3(), sP = new THREE.Vector3();
function sunAt(x, z) {
  if (MAP === 'dock' || MAP === 'range') { if (shX === 1e9) { shX = 0; sun.target.position.set(0, 0, 0); sun.position.copy(SUN).multiplyScalar(130); gl.shadowMap.needsUpdate = true; } return; }
  if (Math.hypot(x - shX, z - shZ) < 14) return; shX = x; shZ = z; sR.set(0, 1, 0).cross(SUN).normalize(); sU.copy(SUN).cross(sR); sP.set(x, 0, z); const q = 156 / 2048, u = sP.dot(sR), v = sP.dot(sU); sP.addScaledVector(sR, Math.round(u / q) * q - u).addScaledVector(sU, Math.round(v / q) * q - v); sun.target.position.copy(sP); sun.position.copy(sP).addScaledVector(SUN, 130); gl.shadowMap.needsUpdate = true;
}
async function load() {
  show = { m: { pos: new THREE.Vector3() } }; const names = ['ground', 'ground_n', 'wall', 'wall_n', 'container', 'container_n', 'siding', 'siding_n', 'paint', 'hull', 'hull_n', 'hull_r', 'hull2', 'hull2_n', 'hull2_r', 'facade', 'facade_n', 'glass', 'glass_n'], tl = new THREE.TextureLoader(), tex = {}; let n = 0;
  await Promise.all([...names.map(k => tl.loadAsync(`./tex/${k}.webp`).then(t => { tex[k] = t; $('bGo').textContent = `불러오는 중 ${Math.round(++n / names.length * 100)}%`; })), document.fonts?.load('40px "Black Han Sans"', '7가').catch(() => 0)]);
  T0 = tex; let first = mapOf(mode); try { await needs(first); } catch { first = CAN[mode][0]; } setMap(first);
  for (const k of ['hull', 'hull_n', 'hull_r']) tex[k].anisotropy = gl.capabilities.getMaxAnisotropy(); tex.hull2.anisotropy = tex.hull2_n.anisotropy = 4; tex.hull.colorSpace = tex.hull2.colorSpace = THREE.SRGBColorSpace;
  const mat = hullMat = new THREE.MeshStandardMaterial({ map: tex.hull, normalMap: tex.hull_n, roughnessMap: tex.hull_r, metalnessMap: tex.hull_r, vertexColors: true, roughness: 1, metalness: .8 }); const fine = mat.clone(); fine.map = tex.hull2; fine.normalMap = tex.hull2_n; fine.roughnessMap = fine.metalnessMap = tex.hull2_r; R = new MechRenderer(scene, mat, { falcon: fine }); fx = new FX(scene); fx.cam = cam; fx.wall = ray; fx.gm = MAP === 'mars' ? .42 : 1; B = new Battle(scene, fx, R, mat); B.firstPerson = true;
  // 조종석 틀
  const pil = s => { const b = new Builder(.6), d = col('#2a2c30'), g = col('#4a4640'); b.box(.1, 1.9, .16, d, { rz: s * .2, x: s * .02, c: .02 }).box(.035, 1.9, .05, g, { rz: s * .2, x: -s * .055, z: .02, c: .01 }).box(.3, .34, .2, d, { x: s * .14, y: -.62, c: .04 }).box(.36, .1, .2, d, { x: s * .02, y: .72, rz: -s * .3, c: .02 }); for (let i = 0; i < 3; i++) b.box(.035, .035, .02, col(['#ffcf4a', '#7dffc0', '#ff6a4d'][i], 1.4), { x: s * (.05 + i * .06), y: -.56, z: .1, c: 0 }); return new THREE.Mesh(b.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .3 })); };
  pilL.add(pil(-1)); pilR.add(pil(1)); armR.material = armL.material = vsR.material = vsL.material = mat; vsT.material = mat; vsT.geometry = R.geo.otter0.tool; vsR.geometry = R.geo.rhino0.shR; vsL.geometry = R.geo.rhino0.shL; setView(tp); feel = new Feel(vm, scene, armR, armL, cockpit, mat, { arcs: $('arcs'), cracks: $('cracks'), white: $('white'), hitm: $('hitm'), ring: $('ring') }); feel.touch = isTouch; feel.flash.visible = true; feel.brass.count = feel.spark.count = 1; for (const k in feel.mags) feel.mags[k].visible = true;
  const all = R.all; R.all = true; quality(Q.mode); setPick(pick);
  // 첫 발에서 끊기지 않게 모든 그림을 미리 한 번 그려 둔다
  fx.add(0, 5, 0, 0, 0, 0, .1, 1, 1, 1, 1, 1, .01); fx.tracer(new THREE.Vector3(0, 5, 0), new THREE.Vector3(1, 0, 0), 1, BULLET.me); fx.lance(new THREE.Vector3(0, 5, 0), new THREE.Vector3(1, 0, 0), 1, .1, .1); fx.mark(0, -5, 0, new THREE.Vector3(0, 1, 0), 1); fx.shade(0, 0, -9, 0, 1); B.shell.count = 1; for (const m of [B.dents.wall, B.dents.body]) m.setMatrixAt(0, new THREE.Matrix4().setPosition(0, -5, 0)), m.count = 1; for (const k in R.inst) R.inst[k].count = 1, R.inst[k].visible = true; armR.geometry = R.geo.falcon0.armR; fx.update(.001); gl.compile(scene, cam); gl.compile(vm, vcam); gl.clear(); gl.render(scene, cam); gl.render(vm, vcam); R.all = all; B.shell.count = 0; B.dents.clear();
  hooks(); state = 'menu'; for (const b of ['bGo', 'bTest']) $(b).disabled = false; $('bGo').textContent = '출격';
}
function frameFit() { const t = Math.tan(vcam.fov * Math.PI / 360) * 1.15, w = t * vcam.aspect; pilL.position.set(-w - .02, 0, -1.15); pilR.position.set(w + .02, 0, -1.15); }

/* ---------- 메뉴 ---------- */
$('pick').innerHTML = CLASSES.map((c, i) => `<button data-i="${i}"><em>No.${i + 1}</em><b>${c.name}</b><span>${c.type}</span></button>`).join(''); const info = c => `<h2>${c.name}</h2><b class="ty">${c.type}</b><p>${c.desc}</p><p class="pk"><b>${c.perk.name}</b> ${c.perk.text}</p><div class="st">${[['내구', c.hp / 540], ['속도', c.speed / 13], ['부스터', c.boostMax / 110], ['화력', c.power]].map(([n, v]) => `<div>${n}<i style="--w:${v * 100}%"></i></div>`).join('')}</div>`;
function setPick(i) { pick = i; $('info').innerHTML = info(CLASSES[i]) + (isTouch ? '' : `<p class="key"><kbd>오른쪽 클릭</kbd>${CLASSES[i].pod ? '' : ' <kbd>Q</kbd>'} ${SUBKEY[CLASSES[i].id]}${CLASSES[i].pod ? ' &nbsp; <kbd>Q</kbd> 유도탄 2발' : ''}</p>`); store.set('pick', i); for (const b of $('pick').children) b.setAttribute('aria-pressed', b.dataset.i == i); show = new Rig(CLASSES[i]); show.m = { cls: CLASSES[i], pos: new THREE.Vector3(...(p => [p[0], 0, p[1]])(STAGE[MAP || 'dock'])), vel: new THREE.Vector3(), yaw: 2.95, pitch: 0, ground: true, landT: .1, gd: 0 }; if (B?.me) B.me.next = i; }
$('pick').onclick = e => { const b = e.target.closest('button'); if (b) { S.startAudio(); S.ui(); setPick(+b.dataset.i); } };
for (const [id, k, d] of [['oLv', 'lv', '1'], ['oN', 'n', '5'], ['oS', 'sens', '1'], ['oV', 'vol', '.7']]) { $(id).value = store.get(k, d); if (!$(id).value) { $(id).value = d; store.set(k, $(id).value); } /* 없어진 인원을 골라 둔 경우 */ $(id).addEventListener('input', () => { store.set(k, $(id).value); if (id === 'oV') S.setVolume(+$(id).value); }); } S.setVolume(+$('oV').value);
const BNAME = { taesan: '태산', asura: '아수라' }, who = () => mode === 'attack' ? $('oB').value : 'taesan', jo = (w, x, y) => w + ((w.charCodeAt(w.length - 1) - 44032) % 28 ? x : y); $('oB').value = store.get('boss', 'taesan'); if (!$('oB').value) $('oB').value = 'taesan'; $('oB').addEventListener('input', () => { store.set('boss', $('oB').value); setMode(mode); });
const LVN = ['쉬움', '보통', '어려움'], bestOf = () => store.get('wave', {})[+$('oLv').value] || 0; $('oLv').addEventListener('change', () => { if (mode === 'wave') setMode(mode); });
function setMode(m) { mode = m; $('oN').parentElement.hidden = m === 'wave' || m === 'range'; $('oB').parentElement.hidden = m !== 'attack'; $('oLv').parentElement.hidden = $('map').hidden = m === 'range'; store.set('mode', m); for (const b of $('mode').children) b.setAttribute('aria-pressed', b.dataset.m === m); $('map').innerHTML = CAN[m].map(k => `<button data-k="${k}" aria-pressed="${k === mapOf(m)}">${MAPS[k]}</button>`).join(''); $('sub').textContent = { dock: '폐항구 7번 부두. ', gangnam: '강남대로. ', park: '여의도 공원. ', mars: '화성 도시. ', tokyo: '도쿄 붉은 탑 아래. ', range: '사격 연습장. ' }[mapOf(m)] + (m === 'range' ? '쏘지 않는 표적으로 기체를 익혀 보세요' : m === 'tdm' ? '상대 팀을 먼저 정해진 수만큼 격파하면 승리' : m === 'wave' ? `우리 팀 5대로 몰려오는 적을 버티세요. ${bestOf() ? `최고 기록 ${bestOf()}단계 (${LVN[+$('oLv').value]})` : '몇 단계까지 막을 수 있을까요?'}` : m === 'attack' ? who() === 'asura' ? '여섯 팔의 최종 AI 아수라가 도착하기 전에 파괴하면 승리' : '거대 병기 태산이 도착하기 전에 파괴하면 승리' : '거대 병기 태산을 목적지까지 지키면 승리'); }
$('map').onclick = e => { const b = e.target.closest('button'); if (!b || state !== 'menu') return; S.ui(); mapSel[mode] = b.dataset.k; store.set('maps', mapSel); setMode(mode); goMap(mapOf(mode)); };
$('mode').onclick = e => { const b = e.target.closest('button'); if (!b || state !== 'menu') return; S.ui(); setMode(b.dataset.m); goMap(mapOf(mode)); }; setMode(mode);
// 조준점 모양: 십자가, 점, 원
const CROSS = ['cross', 'dot', 'circle']; let crossK = store.get('cross', 'cross'); function setCross(k) { crossK = CROSS.includes(k) ? k : 'cross'; store.set('cross', crossK); $('cross').dataset.k = crossK; for (const b of $('oC').children) b.setAttribute('aria-pressed', b.dataset.k === crossK); } $('oC').onclick = e => { const b = e.target.closest('button'); if (b) { S.ui(); setCross(b.dataset.k); } }; setCross(crossK);
$('oQ').value = Q.mode; $('oQ').onchange = () => quality($('oQ').value);
$('bGo').onclick = () => begin();
 $('bTest').onclick = () => begin(true); // 배포용으로 숨김. 주소 끝에 ?lag 를 붙이거나 메뉴에서 Shift+L로 다시 보인다
if (/[?&]lag\b/.test(location.search)) $('bTest').hidden = false; addEventListener('keydown', e => { if (e.code === 'KeyL' && e.shiftKey && state === 'menu') $('bTest').hidden = !$('bTest').hidden; });

let radMap; let match = 0, bench = null, tp = store.get('view3', true), zoomK = 0, shakeT = 0, dead = null;
function begin(test) {
  match++; S.startAudio(); const wv = mode === 'wave' && !test, rg = mode === 'range' && !test, n = test ? 16 : wv ? 5 : +$('oN').value; recNew(); waveN = 0; B.start({ size: n, level: +$('oLv').value, cls: pick, wave: wv, range: rg, limit: test ? 999 : wv || rg ? 1e9 : mode === 'tdm' ? 300 : 480, goal: test ? 999 : rg ? 1e9 : n * 5, auto: !!test, boss: mode === 'tdm' || mode === 'wave' || mode === 'range' ? null : mode, bossMat: hullMat, who: who() }); radMap = bigBase = null; showMap(false); $('hud').classList.toggle('bossm', mode === 'attack' || mode === 'escort'); $('hud').classList.toggle('wavem', wv || rg); stW = 0; if (B.boss) { gl.compile(scene, cam); set('bRole', mode === 'attack' ? B.boss.name + ' 파괴' : '태산 호위'); } bench = test ? { t: -3, f: [] } : null; dead = null;
  $('menu').hidden = $('over').hidden = true; $('hud').hidden = false; $('touch').hidden = !isTouch || !!test; $('feed').innerHTML = ''; delete cache.goal; $('goal').textContent = test ? '렉 측정 중' : B.boss ? '' : `${B.goal}대 격파`; $('tip').textContent = ''; state = 'play'; hudSpawn(); if (!test) { grab(); const rc = isTouch ? '보조 버튼' : '오른쪽 클릭'; tip(pick === 3 ? `${isTouch ? '부스터' : 'Shift'}를 누를 때마다 짧게 치고 나갑니다\n왼쪽이나 오른쪽 이동과 함께 누르면 옆으로 피합니다` : MAP === 'mars' && mode === 'tdm' && pick < 5 ? '중력이 약해 높이 뜁니다\n점프로 돔 지붕과 착륙장에 올라가 노리세요' : pick === 4 ? `${isTouch ? '사격 버튼' : '왼쪽 클릭'}을 누르고 있으면 충전, 놓으면 푸른 레이저 발사\n다친 아군을 보고 ${rc}을 누르고 있으면 수리합니다` : pick === 6 ? `구석에 숨어 ${rc}으로 드론을 분리하세요\n드론이 터지면 5초 뒤 새 드론이 준비됩니다` : pick === 5 ? `${rc}으로 시즈 모드, 다시 누르면 해제\n기관총 500발이 보스에게 2배 피해` : pick === 2 ? `${isTouch ? '부스터' : 'Shift'}를 누르고 있으면 떠오릅니다\n높은 곳에 올라가 노리세요` : mode === 'attack' && who() === 'asura' ? '아수라의 가슴 붉은 동력로를 맞히면 2배 피해\n팔을 부수면 그 팔의 공격이 사라집니다' : mode === 'attack' ? `태산의 등 위 푸른 동력로를 맞히면 2배 피해\n${{ park: '잔디 언덕과 카페 옥상', mars: '돔 지붕과 착륙장, 통신탑' }[MAP] || '건물 2층과 옥상'}에서 노리세요` : mode === 'escort' ? '태산 곁에 아군이 없으면 걸음이 느려집니다\n앞길의 적을 치우세요' : (isTouch ? '부스터로 빠르게 이동' : 'Shift로 부스터') + ', 적 뒤쪽 엔진을 맞히면 1.5배 피해', 7); if (wv) tip('곧 적이 몰려옵니다\n재출격 10번을 팀이 함께 씁니다', 6); if (rg) tip('숫자 1~7을 누르면 기체가 바로 바뀝니다\n표적은 쏘지 않고, 부서지면 다시 나옵니다', 8); }
  if (isTouch) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => 0);
}
function toMenu() { state = 'menu'; release(); $('menu').hidden = false; $('hud').hidden = $('touch').hidden = $('over').hidden = true; for (const k of ['boost', 'flame', 'sh', 'wind', 'rotor']) S.loop(k, 0); S.hum(0); S.fixHand(0); B.mechs.length = B.shots.length = B.debris.length = 0; B.shell.count = 0; B.over = true; B.boss?.dispose(); B.boss = null; B.wave?.clear(); B.wave = B.range = null; B.air.clear(); $('streak').hidden = true; setPick(pick); shX = 1e9; }

/* ---------- 입력 ---------- */
const K = {}, mouse = { l: 0, r: 0 }, T = { x: 0, y: 0, fire: 0, sub: 0, boost: 0, jump: 0, re: 0 }; let locked = false, noLock = false, okLock = false; // okLock: 한 번이라도 마우스를 가둔 적이 있으면, 잠깐 거절돼도 다음 클릭에 다시 가둔다
const lockFail = () => { if (!okLock) noLock = true; else if (state === 'play') tip('화면을 클릭하면 다시 조준합니다', 3); };
function grab() { if (isTouch) return; try { const p = $('gl').requestPointerLock?.(); p?.catch?.(lockFail); } catch { lockFail(); } }
function release() { if (document.pointerLockElement) document.exitPointerLock(); for (const k in K) K[k] = 0; mouse.l = mouse.r = 0; }
document.addEventListener('pointerlockchange', () => { locked = !!document.pointerLockElement; if (locked) { noLock = false; okLock = true; } else if (state === 'play' && !bench) pause(); });
document.addEventListener('pointerlockerror', () => { lockFail(); if (noLock && state === 'play') tip('마우스를 가둘 수 없는 화면입니다. 화살표 키로도 돌아볼 수 있습니다', 5); });
function look(dx, dy) { let m = B?.me; if (state !== 'play' || !m?.alive || m.bot) return; const o = m.pilot; if (o) { const s = .0021 * +$('oS').value; o.yaw -= dx * s; o.pitch = clamp(o.pitch - dy * s, -1.3, .95); return; } if (wreckT > 0) return; const s = .0021 * +$('oS').value * (1 - zoomK * .74); m.yaw -= dx * s; const p = m.pitch; m.pitch = clamp(p - dy * s, -.95, .95); if (m.rc > 0 && m.pitch < p) m.rc = Math.max(0, m.rc - p + m.pitch); /* 직접 눌러 잡은 반동은 다시 내려가지 않는다 */ }
addEventListener('mousemove', e => { if (locked || noLock) look(clamp(e.movementX, -300, 300), clamp(e.movementY, -300, 300)); });
$('gl').addEventListener('mousedown', e => { if (isTouch) return; if (state === 'play' && !locked && !noLock && !bench) return grab(); e.button === 2 ? mouse.r = 1 : e.button === 0 && (mouse.l = 1); });
addEventListener('mouseup', e => { e.button === 2 ? mouse.r = 0 : mouse.l = 0; }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { for (const k in K) K[k] = 0; mouse.l = mouse.r = 0; });
addEventListener('keydown', e => {
  if (e.code === 'Escape' && state === 'menu') $('set').hidden = true; if (e.target.matches?.('select,input') && state === 'menu') return; if (state === 'play' && ['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; K[e.code] = 1;
  if (state !== 'play') { if (e.code === 'Escape' && state === 'pause') resume(); return; }
  if (e.code === 'KeyV') setView(!tp); if (e.code === 'KeyH' && state === 'play' && B.me) { helpOn = !helpOn; store.set('help', helpOn); help(); if (!helpOn) tip('H를 누르면 조작 안내가 다시 나옵니다', 2); } if (e.code === 'KeyP' || (e.code === 'Escape' && !locked)) bench ? toMenu() : pause(); if (e.code === 'KeyM' && !bench) showMap($('bmap').hidden); if (e.code === 'Tab') board(true); if (/^Digit[1-7]$/.test(e.code) && B.me) { B.me.next = pick = +e.code[5] - 1; store.set('pick', pick); if (!B.me.alive) deadTip(); else if (B.range) { B.range.swap(); tip(`${CLASSES[pick].name} ${CLASSES[pick].type}`, 2); } else tip(`다음 출격: ${CLASSES[pick].name}`, 2); }
});
addEventListener('keyup', e => { K[e.code] = 0; if (e.code === 'Tab' && state === 'play') $('over').hidden = true; });
if (isTouch) {
  const st = $('stick'), knob = st.firstElementChild; let sid = null, lid = null, lx = 0, ly = 0;
  const mv = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 50, y = (e.clientY - r.top - r.height / 2) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } T.x = x; T.y = y; knob.style.transform = `translate(${x * 40}px,${y * 40}px)`; };
  st.onpointerdown = e => { sid = e.pointerId; st.setPointerCapture(sid); mv(e); }; st.onpointermove = e => e.pointerId === sid && mv(e); st.onpointerup = st.onpointercancel = () => { sid = null; T.x = T.y = 0; knob.style.transform = ''; };
  const drag = el => { el.addEventListener('pointerdown', e => { lid = e.pointerId; lx = e.clientX; ly = e.clientY; }); el.addEventListener('pointermove', e => { if (e.pointerId !== lid) return; look((e.clientX - lx) * 2.6, (e.clientY - ly) * 2.4); lx = e.clientX; ly = e.clientY; }); }; drag($('gl')); drag($('tFire'));
  for (const [id, k] of [['tFire', 'fire'], ['tSub', 'sub'], ['tBoost', 'boost'], ['tJump', 'jump'], ['tRe', 're']]) { const b = $(id); b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); T[k] = 1; b.classList.add('on'); }); for (const v of ['pointerup', 'pointercancel']) b.addEventListener(v, () => { T[k] = 0; b.classList.remove('on'); }); }
  $('tPause').onclick = () => pause(); $('tView').onclick = () => setView(!tp);
}
let wreckT = 0, wreck = null, qHold = 0, fHold = 0; // 드론이 터진 자리를 잠깐 보여 주고, 누르고 있던 키가 본체로 이어지지 않게 한다
function control() {
  const m = B.me, k = m.ctl; if (m.bot) return; if (!K.KeyQ) qHold = 0; if (!mouse.l && !T.fire) fHold = 0;
  const o = m.pilot; if (o || wreckT > 0) { const z = v => { for (const n in v) v[n] = 0; }; z(k); k.sub = mouse.r || T.sub || K.KeyE; if (o) { const c = o.ctl; c.mx = clamp((K.KeyD || 0) - (K.KeyA || 0) + T.x, -1, 1); c.mz = clamp((K.KeyS || 0) - (K.KeyW || 0) + T.y, -1, 1); c.up = (K.Space || T.jump ? 1 : 0) - (K.ShiftLeft || K.ShiftRight || T.boost ? 1 : 0); c.fire = (mouse.l || T.fire) && !fHold; c.reload = K.KeyR || T.re; c.boom = K.KeyQ && !qHold; } return; } const x = K.KeyD - 0 || 0; const ds = m.cls.dash && (K.ShiftLeft || K.ShiftRight); k.mx = clamp(x - (K.KeyA || 0) + (ds ? (K.ArrowRight || 0) - (K.ArrowLeft || 0) : 0), -1, 1) + T.x; k.mz = (K.KeyS || 0) - (K.KeyW || 0) + T.y; k.jump = K.Space || T.jump; k.boost = K.ShiftLeft || K.ShiftRight || T.boost; k.fire = (mouse.l || T.fire) && !fHold; k.sub = mouse.r || T.sub || K.KeyE; k.pod = K.KeyQ && !qHold; k.reload = K.KeyR || T.re;
}

/* ---------- 알림창 ---------- */
const card = h => { $('card').className = ''; $('card').innerHTML = h; $('over').hidden = false; };
function pause() { if (state !== 'play') return; state = 'pause'; release(); for (const k of ['boost', 'flame', 'sh', 'wind', 'rotor']) S.loop(k, 0); S.hum(0); S.fixHand(0); card(`<h2>일시정지</h2><p>마우스 감도와 화질은 메뉴에서 바꿀 수 있습니다.</p><div class="row"><button class="pri" id="cGo">계속하기</button><button id="cM">메뉴로</button></div>`); $('cGo').onclick = resume; $('cM').onclick = toMenu; }
function resume() { state = 'play'; $('over').hidden = true; last = performance.now(); grab(); }
function rows() { return `<table><thead><tr><th>조종사</th><th>기체</th><th>격파</th><th>파괴됨</th><th>피해</th><th>수리</th></tr></thead><tbody>${B.mechs.filter(m => !B.wave || !m.team).sort((p, q) => q.kills - p.kills || q.dealt - p.dealt).slice(0, 10).map(m => `<tr class="${m.me ? 'me' : ''}"><td class="${m.team ? 'b' : 'a'}">${m.name}</td><td>${m.cls.name}</td><td>${m.kills}</td><td>${m.deaths}</td><td>${Math.round(m.dealt)}</td><td>${Math.round(m.fixed)}</td></tr>`).join('')}</tbody></table>`; }
function board() { if (B.range) return card(`<h2>사격 연습장</h2><p>숫자 1~7로 기체를 바로 바꿉니다. 사격선에서 표적까지의 거리가 바닥에 적혀 있습니다.</p>`); card(`<h2>${B.wave ? `${Math.max(1, B.wave.n)}단계` : `${B.score[0]} 대 ${B.score[1]}`}</h2><p>${B.wave ? `재출격이 ${B.wave.lives}번 남았습니다. 다 쓰고 내 기체가 부서지면 끝납니다.` : B.boss ? (mode === 'attack' ? `${jo(B.boss.name, '이', '가')} 도착하기 전에 파괴하면 이깁니다.` : '태산이 목적지에 도착하면 이깁니다.') : `먼저 ${B.goal}대를 격파하는 팀이 이깁니다.`}</p>${rows()}`); }
// 한 판의 내 기록: 연속 격파는 파괴되지 않고 이어 간 격파 수
let run = 0, rec = {}, streakT = 0, snapT = 0; const snap = document.createElement('canvas'); snap.width = 960; snap.height = 412;
function recNew() { run = 0; streakT = snapT = 0; $('streak').hidden = true; rec = { best: 0, crit: 0, boss: 0, last: 0, snap: 0, pick: 0 }; }
function gotKill(m) {
  run++; const n = run; if (n >= rec.best) { rec.best = n; snapT = .12; } if (m.boss) { rec.last = 1; snapT = .12; } if (n < 2 || m.boss) return tip(`${m.name} 격파`, 1.6);
  const e = $('streak'), [t, w] = n >= 10 ? [4, '전설의 조종사'] : n >= 7 ? [4, '막을 수 없습니다'] : n >= 5 ? [3, '전장을 지배합니다'] : n >= 3 ? [2, '기세를 탔습니다'] : [1, '']; tip('', 0); e.className = 't' + t; e.firstElementChild.textContent = `${n}연속 격파!`; e.lastElementChild.textContent = `${m.name} 격파${w ? '. ' + w : ''}`; e.hidden = false; void e.offsetWidth; e.classList.add('go'); streakT = 2.4; S.streak(n);
}
// 가장 길게 이어 간 순간의 화면을 결과 카드에 쓴다. 그린 직후에만 옮길 수 있다
function snapNow() { snapT = 0; rec.snap = 1; const c = $('gl'), w = snap.width, h = snap.height, k = Math.max(w / c.width, h / c.height), sw = w / k, sh = h / k; try { snap.getContext('2d').drawImage(c, (c.width - sw) / 2, (c.height - sh) * .55, sw, sh, 0, 0, w, h); } catch { rec.snap = 0; } }
const LVX = [1, 1.2, 1.5];
function grade(m, r, lv, sec, win) { // 점수는 판 전체, 등급은 1분에 번 점수로 매긴다
  const base = m.kills * 100 + m.dealt * .1 + m.fixed * .15 + Math.max(0, r.best - 1) * 50 + r.last * 500, per = base * LVX[lv] / Math.max(1, sec / 60) * (win ? 1.15 : 1) * (mode === 'tdm' ? 1 : 1.3);
  return { pt: Math.round((base + (win ? 300 : 0)) * LVX[lv] / 10) * 10, per, g: per >= GR[0] ? 'S' : per >= GR[1] ? 'A' : 'B' };
}
const GR = [480, 280]; let waveN = 0; // 통과한 단계
function banner(t, h, s, go) { const e = $('streak'); tip('', 0); e.className = 't' + t; e.firstElementChild.textContent = h; e.lastElementChild.textContent = s; e.hidden = false; void e.offsetWidth; e.classList.add('go'); streakT = 2.4; }
function finish() {
  let [p, q] = B.score, my = match; const X = B.boss, why = X ? (B.killed ? `${jo(X.name, '을', '를')} 파괴했습니다` : B.left <= 0 ? '시간이 다 되었습니다' : `${jo(X.name, '이', '가')} 목적지에 도착했습니다`) + `. ${X.name}의 남은 내구도 ${Math.ceil(X.hp / X.cls.hp * 100)}%` : `${p} 대 ${q}`; if (X) { p = B.won ? 1 : 0; q = 1 - p; tip(B.killed ? X.name + ' 파괴' : why, 4); }
  if (!rec.snap && !snapT) snapT = .05; const lv = B.level, sec = B.time, wv = B.wave, old = wv ? store.get('wave', {}) : null, top = wv ? old[lv] || 0 : 0; if (wv && waveN > top) store.set('wave', { ...old, [lv]: waveN });
  setTimeout(() => {
    if (state !== 'play' || my !== match) return; state = 'end'; showMap(false); release(); const m = B.me, win = wv ? waveN > 0 : p > q, r = grade(m, rec, lv, sec, win && !wv), f = v => Math.round(v).toLocaleString('ko-KR'), n = B.mechs.length / 2; if (wv) { r.pt += Math.round(waveN * 300 * LVX[lv]); r.g = waveN >= 10 ? 'S' : waveN >= 5 ? 'A' : 'B'; } const four = m.fixed > 200 ? ['고친 양', f(m.fixed)] : ['약점 명중', f(rec.crit)];
    card(`<div class="shot"><b class="tt">기갑도시</b><div class="hd"><div><h2 class="${win ? 'a' : p < q ? 'b' : ''}">${wv ? (waveN ? `${waveN}단계 통과` : '1단계에서 멈춤') : win ? '승리' : p < q ? '패배' : '무승부'}</h2><p>${wv ? `${wv.n}단계에서 무너졌습니다. ${waveN > top ? '새 최고 기록입니다!' : `최고 기록 ${top}단계`}` : why}</p></div><div class="sc"><span class="gr ${r.g}">${r.g}</span><div class="pt"><b>${f(r.pt)}점</b><span>${m.cls.name} ${m.cls.type}<br>${MAPS[MAP]}, ${{ tdm: '팀 데스매치', attack: '보스 파괴', escort: '보스 호위', wave: '생존' }[mode]}${wv ? '' : ` ${n} 대 ${n}`}, ${['쉬움', '보통', '어려움'][lv]}</span></div></div></div></div><div class="in"><div class="nums">${[['격파', m.kills], ['최고 연속 격파', rec.best], ['파괴됨', m.deaths], ['준 피해', f(m.dealt)], four].map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div><div class="row"><button class="pri" id="cA">다시 하기</button><button id="cM">기체 바꾸기</button></div><details><summary>모든 조종사 기록 보기</summary>${rows()}</details></div>`); $('card').className = 'res'; if (rec.snap) $('card').querySelector('.shot').prepend(snap); $('cA').onclick = () => begin(); $('cM').onclick = toMenu;
  }, X && B.killed ? 4600 : 1800);
}
let tipT = 0; function tip(s, t = 3) { $('tip').textContent = s; tipT = t; }
function deadTip() { $('tip').textContent = `${dead ? dead + '에게 파괴되었습니다' : '파괴되었습니다'}\n다음 기체: ${CLASSES[pick].name}${B.wave ? `, 남은 재출격 ${B.wave.lives}번` : ''} ${isTouch ? '' : ' (숫자 1~7로 변경)'}`; tipT = 99; }

/* ---------- 계기판 ---------- */
const RC = isTouch ? '보조 버튼' : '오른쪽 클릭'; let podR = null, ramT = 0, critT = 0, hitA = 0, dmgSum = 0, dmgT = 0, hurtA = 0, hudT = 0; const cache = {}, set = (i, v) => { if (cache[i] !== v) { cache[i] = v; $(i).textContent = v; } }, bar = (i, v) => { v = v.toFixed(3); if (cache[i] !== v) { cache[i] = v; $(i).style.transform = `scaleX(${v})`; } };
const marks = Array.from({ length: 30 }, () => { const d = document.createElement('div'); d.innerHTML = '<span></span><em><i></i></em>'; d.hidden = true; $('marks').append(d); return d; }), rad = $('radar').getContext('2d'), P = new THREE.Vector3();
// PC 조작 안내: 지금 탄 기체에 맞춰 키를 보여 준다. H로 끄고 켠다
const SUBKEY = { falcon: '유도탄 발사', bear: '로켓 일제사격', heron: '조준경 (누르고 있기)', rhino: '방패 켜기, 끄기', otter: '아군 수리 (누르고 있기)', turtle: '시즈 모드 켜기, 끄기', proxy: '드론 분리, 돌아오기' }; let helpOn = store.get('help', true);
function help() { const c = B.me.cls; if (B.me.pilot) { $('help').innerHTML = [['왼쪽 클릭', '드론 기관총', 1], ['Q', `자폭 (반경 ${BLAST.r}m)`, 1], ['오른쪽 클릭, E', '본체로 돌아가기', 1], ['W, A, S, D', '날아서 이동'], ['Space', '올라가기'], ['Shift', '내려가기'], ['R', '장전'], ['V', '1인칭 전환'], ['H', '안내 끄기']].map(([k, t, on]) => `<div${on ? ' class="on"' : ''}><dt>${k.split(', ').map(x => `<kbd>${x}</kbd>`).join('')}</dt><dd>${t}</dd></div>`).join(''); $('help').hidden = isTouch || !helpOn; return; } $('help').hidden = isTouch || !helpOn; $('help').innerHTML = [[c.pod ? '오른쪽 클릭, E' : '오른쪽 클릭, E, Q', SUBKEY[c.id], 1], ...(c.pod ? [['Q', '유도탄 2발 발사', 1]] : []), ['왼쪽 클릭', c.main.kind === 'laser' ? '누르면 충전, 놓으면 발사' : '사격'], ['Shift', c.lift ? '위로 떠오르기' : c.dash ? '순간 부스터' : '부스터'], ...(c.dash ? [['A, D, Shift', '좌우로 피하기']] : []), ['Space', '점프, 길게 누르면 상승'], ['R', '장전'], ['V', '1인칭 전환'], ['M', '전체 맵'], ['1~7', B.range ? '기체 바로 바꾸기' : '다음 출격 기체'], ['H', '안내 끄기']].map(([k, t, on]) => `<div${on ? ' class="on"' : ''}><dt>${k.split(', ').map(x => `<kbd>${x}</kbd>`).join('')}</dt><dd>${t}</dd></div>`).join(''); }
function hudWeap() { const m = B.me, c = m.cls, o = m.pilot, W = c.pod || c.sub; set('mName', o ? '대형 드론 조종 중' : `${c.name} ${c.type}`); set('sName', o ? '본체로 돌아가기' : c.sub.name); set('pNm', o ? '자폭' : W.kind === 'rocket' ? '로켓' : '유도탄'); $('pod').querySelector('.g').innerHTML = $('podX').innerHTML = o ? '' : '<i></i>'.repeat(W.n); podR = null; $('boW').hidden = !c.boostMax || !!o; }
function hudSpawn() { wreckT = 0; $('hud').classList.remove('dr'); help(); const c = B.me.cls; set('wName', c.main.name); hudWeap(); armR.material = armL.material = R.fine[c.id] || hullMat; armR.geometry = R.geo[c.id + 0].armR; armL.geometry = R.geo[c.id + 0].armL; $('tip').textContent = ''; dead = null; feel.clear(); set('pkN', c.perk.name); }
function hooks() {
  const ASU = { slam: '내려치기 예고\n붉은 원 밖으로 피하세요', cross: '교차 광선 충전 중\n골목이나 건물 뒤로 피하세요', blades: '칼날이 날아옵니다\n붉은 선이 닿은 자리에서 피하세요' };
  B.on = { arm(X, n, k, by) { tip(`${by?.me ? k + '을 파괴했습니다' : k + ' 파괴'}\n${n ? `남은 팔 ${n}개` : '모든 팔을 부쉈습니다'}`, 3); if (by?.me) S.streak(3); }, pattern: (X, k) => { const f = X.team === 1; tip(ASU[k] ? ASU[k] : k === 'rage' && X.arms ? '아수라 폭주, 공격이 빨라집니다\n가슴 동력로를 집중 공격하세요' : k === 'laser' ? f ? '도로 레이저 충전 중\n골목이나 건물 뒤로 피하세요' : '태산이 도로 레이저를 쏩니다' : k === 'bomb' ? f ? '포격 예고\n붉은 원 밖으로 피하세요' : '태산이 포격을 퍼붓습니다' : f ? '태산 폭주, 공격이 빨라집니다\n등 위 동력로를 집중 공격하세요' : '태산 폭주, 공격이 빨라집니다', 3.2); },
    hit(a, crit, m) { hitA = 1; if (crit) { critT = .5; rec.crit++; } dmgSum = dmgT > 0 ? dmgSum + a : a; dmgT = .9; $('hitm').classList.toggle('crit', crit); feel.hit(a, crit, m, !bench && a >= 40); }, step() { feel.step(B.me); }, land(v) { feel.land(v, B.me); }, boost(r) { feel.boost(B.me, r); }, fire(m, k) { feel.fire(m, k); },
    nest(k, o, mine) { qHold = fHold = 1;
      if (k === 'go') { help(); hudWeap(); $('hud').classList.add('dr'); tip('왼쪽 클릭 기관총, Q 자폭\nSpace로 올라가고 Shift로 내려갑니다', 4); return; } if (k === 'ready') { S.podReady(); return tip(`드론 준비 완료\n${RC}으로 분리`, 2.4); } if (k === 'wait') { const m = B.me; return tip(m.drT > 0 ? `새 드론을 준비하고 있습니다. ${Math.ceil(m.drT)}초` : m.dro ? '드론이 돌아오는 중입니다' : '땅에 내려와야 드론을 분리합니다', 1.6); } if (k === 'dock') return tip('드론이 본체에 내려앉았습니다', 1.4);
      hudWeap(); $('hud').classList.remove('dr'); help(); if (k === 'home') return tip('드론이 본체로 돌아옵니다', 2); if (mine) { wreck = o; wreckT = 1; } tip(k === 'boom' ? `드론 자폭\n${NB}초 뒤 새 드론을 부를 수 있습니다` : `드론이 파괴되었습니다\n${NB}초 뒤 새 드론을 부를 수 있습니다`, 3);
    },
    hurt(a, by, o) { if (!o && B.me.pilot) { hurtA = Math.min(1, hurtA + .2); $('hurt').style.setProperty('--x', 0); $('hurt').style.setProperty('--y', 1); if (tipT < 1) tip('본체가 공격받고 있습니다', 1.6); S.alarm(); return; } const m = o || B.me, x = by.pos.x - m.pos.x, z = by.pos.z - m.pos.z, l = Math.hypot(x, z) || 1, r = (x * Math.cos(m.yaw) - z * Math.sin(m.yaw)) / l, f = (-x * Math.sin(m.yaw) - z * Math.cos(m.yaw)) / l; hurtA = Math.min(1, hurtA + a / 55 + .07); $('hurt').style.setProperty('--x', r); $('hurt').style.setProperty('--y', -f); feel.hurt(a, r, f, by); if (m.hp < m.cls.hp * .3) S.alarm(); },
    ram(o, p, x, z) { const m = B.me; if (p.me) { ramT = .9; feel.ram(true, 0); } else feel.ram(false, -(x * Math.cos(m.yaw) - z * Math.sin(m.yaw))); },
    fixed(n) { tip(`${n.name} 수리 완료`, 1.4); },
    kill(m, by) { const d = document.createElement('div'), n = x => { const s = document.createElement('span'); s.className = (x.team ? 'b' : 'a') + (x.me ? ' me' : ''); s.textContent = x.name; return s; }; d.append(by ? n(by) : '', by ? ' 격파 ' : '', n(m)); $('feed').prepend(d); if ($('feed').children.length > 5) $('feed').lastChild.remove(); setTimeout(() => d.remove(), 6000); if (m.me) { run = 0; dead = by?.name; m.ready = true; deadTip(); } else if (by?.me || by?.owner?.me) { if (m.drone) tip(`${m.name} 격파`, 1.6); else if (!bench) gotKill(m); if (by.me) feel.kill(m); if (bench) feel.stop = 0; } },
    wave(n, k, w) { banner(k ? 4 : 2, `${n}단계`, k === 'boss' ? '태산이 나타났습니다' : k === 'chief' ? `대장 ${w} 등장` : `적 ${B.wave.left}대가 몰려옵니다`); if (k === 'boss') set('bRole', '태산 파괴'); k ? S.siren() : S.streak(3); },
    clear(n) { waveN = n; banner(3, `${n}단계 통과`, '쉬는 동안 기체를 수리합니다'); S.streak(5); }, prep() { gl.compile(scene, cam); },
    stage(X) { tip(X.team ? `${jo(X.name, '이', '가')} 주저앉았습니다. 지금 집중 사격` : '태산이 멈췄습니다. 지켜 주세요', 4); }, spawn() { hudSpawn(); }, end() { if (!bench) finish(); },
  };
}
// 속도선: 실제 움직이는 방향대로 주변이 뒤로 흐르게 긋는다. 조준하는 가운데는 비워 둔다
const spL = Array.from({ length: 72 }, () => ({ t: 0, l: 0 })), spV = new THREE.Vector3(), spQ = new THREE.Quaternion(); let spK = 0;
function speedLines(dt) {
  const m = B.me, el = $('speed'), up = m.cls.lift && m.jet && m.ctl.boost, on = m.alive && !m.pilot && state === 'play' && !m.zoom && (m.boosting || up), want = on ? (m.cls.dash ? 1 : .8) : 0; spK += (want - spK) * Math.min(1, dt * (want > spK ? 22 : 7)); el.hidden = spK < .03; if (el.hidden) return;
  const w = innerWidth, h = innerHeight, a = w / h, x = el.getContext('2d'); if (el.width !== w || el.height !== h) { el.width = w; el.height = h; } x.clearRect(0, 0, w, h);
  spV.copy(m.vel).applyQuaternion(spQ.copy(cam.quaternion).invert()); const f = Math.tan(cam.fov * .00873), v = spV.length() || 1, vx = spV.x / v, vy = spV.y / v, vz = -spV.z / v;
  for (const p of spL) {
    if ((p.t += dt) >= p.l) { if (!on) continue; p.t = 0; p.l = .09 + Math.random() * .12; do { p.x = (Math.random() * 2 - 1) * a; p.y = Math.random() * 2 - 1; } while (Math.hypot(p.x / a, p.y) < .5); p.d = .5 + Math.random() * .9; p.w = 1.4 + Math.random() * 3; }
    const fx = (-vx / f + p.x * vz) / p.d, fy = (-vy / f + p.y * vz) / p.d, k = p.t / p.l, s0 = k * .45 - .2, s1 = s0 + .16 + .3 * spK, H = h / 2, X = q => w / 2 + (p.x + fx * q) * H, Y = q => H - (p.y + fy * q) * H, x0 = X(s0), y0 = Y(s0), x1 = X(s1), y1 = Y(s1), l = Math.hypot(x1 - x0, y1 - y0); if (l < 12) continue;
    const nx = (y1 - y0) / l * p.w, ny = -(x1 - x0) / l * p.w; x.fillStyle = `rgba(255,250,238,${(.9 * spK * Math.sin(k * 3.1416)).toFixed(3)})`; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1 + nx, y1 + ny); x.lineTo(x1 - nx, y1 - ny); x.fill();
  }
}
function hud(dt) {
  speedLines(dt); if (streakT > 0 && (streakT -= dt) <= 0) $('streak').hidden = true; if (snapT > 0) snapT = Math.max(.001, snapT - dt); const m = B.me, c = m.cls; hitA = Math.max(0, hitA - dt * 5); dmgT -= dt; hurtA = Math.max(0, hurtA - dt * 2.4); if (tipT > 0 && (tipT -= dt) <= 0) $('tip').textContent = '';
  $('hitm').style.opacity = hitA; $('dmg').style.opacity = clamp(dmgT * 3, 0, 1); if (dmgT > 0) set('dmg', (ramT > 0 ? '충돌 ' : critT > 0 ? '약점 ' : '') + Math.round(dmgSum)); critT -= dt; ramT -= dt; $('dmg').classList.toggle('ram', ramT > 0); $('dmg').classList.toggle('crit', critT > 0); $('hurt').style.opacity = hurtA;
  const o = m.pilot, G = o ? NG : B.gun(m), Y = o || m; if (o) { set('dcA', `고도 ${Math.max(0, Math.round(o.pos.y - groundAt(o.pos.x, o.pos.z, o.pos.y)))}m`); set('dcB', `본체 ${Math.round(o.pos.distanceTo(m.pos))}m`); set('hp', Math.max(0, Math.ceil(o.hp))); bar('hpB', o.hp / ND.hp); set('sCd', RC); }
  if (!o) { set('hp', Math.ceil(m.hp)); bar('hpB', m.hp / c.hp); } set('wName', G.name); if (c.boostMax) bar('boB', clamp(m.boost / c.boostMax, 0, 1)); set('am', Y.reT > 0 ? '장전' : Y.ammo); bar('amB', Y.reT > 0 ? clamp(1 - Y.reT / G.reload, 0, 1) : Y.ammo / G.mag); $('right').classList.toggle('re', Y.reT > 0); $('right').classList.toggle('few', Y.reT <= 0 && Y.ammo <= G.mag * .2); set('amM', Y.reT > 0 ? '' : '/ ' + G.mag); if (!o) set('sCd', c.nest ? m.drT > 0 ? Math.ceil(m.drT) + '초 뒤 준비' : m.dro ? '돌아오는 중' : RC : c.sub.cd ? (m.subT > 0 ? Math.ceil(m.subT) + '초' : '준비') : c.siege ? (m.siege ? '해제하기' : RC) : c.sub.kind === 'zoom' ? RC : c.sub.kind === 'repair' ? (m.fixT ? '수리 중' : m.see ? `${m.see.name} 수리 가능` : '다친 아군 없음') : m.gd > .65 ? '방어 중' : m.shield ? '공격 중, 열림' : RC);
  { const W = c.pod || c.sub, rdy = m.alive && (o || m.subT <= 0), lk = rdy && !o && wreckT <= 0 && !!m.lockT, E = $('pod'); E.style.setProperty('--t', m.alive ? o ? 1 : clamp(1 - m.subT / W.cd, 0, 1).toFixed(3) : 0); set('pCd', rdy ? (lk ? '조준됨, 발사!' : '준비 완료') : m.alive ? Math.ceil(m.subT) + '초' : '출격 대기'); for (const e of [E, $('podX')]) { e.classList.toggle('rdy', rdy && (e === E || wreckT <= 0)); e.classList.toggle('lk', lk); }
    if (rdy && podR === false && !o) { E.classList.remove('pop'); void E.offsetWidth; E.classList.add('pop'); S.podReady(); } podR = rdy; }
  { const on = { falcon: m.haste > 0, bear: m.still > .5, heron: B.mechs.some(f => f.team && f.alive && f.mark > 0), rhino: m.heal > 0, turtle: m.siege, proxy: !!m.dro, otter: B.mechs.some(f => !f.team && f.alive && f.heal > 0 && f.pos.distanceTo(m.pos) < 12) }[c.id]; $('pkN').classList.toggle('on', !!on); if (c.nest) set('pkN', o ? `본체 내구도 ${Math.ceil(m.hp)}` : c.perk.name); if (c.id === 'otter') set('pkN', `${c.perk.name}, 드론 ${(m.dr || []).filter(o => o?.alive).length}/2`); }
  set('sA', B.score[0]); set('sB', B.score[1]); const X = B.boss; if (X) { bar('bHp', X.hp / X.cls.hp); bar('bGoB', clamp(X.s / TOTAL, 0, 1)); set('bNum', Math.ceil(X.hp / X.cls.hp * 100) + '%'); set('bSt', !X.alive ? '파괴됨' : X.stall > 0 ? '멈춤' : X.pat?.k === 'laser' ? '도로 레이저' : X.pat && X.arms ? { slam: '여섯 팔 내려치기', cross: '교차 광선', blades: '칼날 고리' }[X.pat.k] : X.pat ? '포격' : X.mad ? '폭주' : X.alone ? '호위 없음, 느려짐' : B.wave ? '' : `목적지까지 ${Math.max(0, Math.round(TOTAL - X.s))}m`); } const s = Math.max(0, Math.ceil(B.left)); set('clock', bench ? Math.max(0, Math.ceil(25 - bench.t)) + '초' : B.range ? '연습' : B.wave ? B.wave.rest > 0 ? `다음 단계 ${Math.ceil(B.wave.rest)}초` : `${B.wave.n}단계` : `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`); if (B.wave) { set('goal', `${B.wave.rest > 0 ? '' : `남은 적 ${B.wave.left}, `}재출격 ${B.wave.lives}번`); $('hud').classList.toggle('bossm', !!B.boss); } else if (B.range) set('goal', `초당 피해 ${Math.round(B.range.dps)}, 격파 ${B.me.kills}`);
  $('cross').hidden = wreckT > 0 || tpv() && !m.alive || m.zoom || !m.alive; const spr = ((o ? NG : c.main).spread || .012) * 500 + 5 + (o ? o.kick || 0 : m.rig.kick) * 7 + Math.hypot(m.vel.x, m.vel.z) * .25; $('cross').style.setProperty('--g', spr.toFixed(1) + 'px'); $('scope').hidden = !m.zoom || !m.alive;
  if (m.lockT && m.alive && !o && wreckT <= 0 && (!c.pod || m.subT <= 0)) { toScreen(B.center(m.lockT, P)); $('lock').hidden = P.z > 1; $('lock').style.transform = `translate(${P.x}px,${P.y}px)`; } else $('lock').hidden = true;
  if ((hudT -= dt) > 0) return; hudT = .066; $('left').querySelector('.hp').classList.toggle('low', o ? o.hp < ND.hp * .3 : m.hp < c.hp * .3);
  const t = m.alive ? B.hitMech(Y.eye, Y.dir, ray(Y.eye, Y.dir, 200 - B.haze * 150), 0, m) : null; $('foe').hidden = !t; $('cross').classList.toggle('foe', !!t); if (t) { $('foe').firstElementChild.textContent = `${t.name} (${t.cls.name})`; $('foe').querySelector('i').style.transform = `scaleX(${t.hp / t.cls.hp})`; if (t.boss) { const g = B.hitPart?.startsWith('arm') && t.arms?.[+B.hitPart[3]]; $('foe').firstElementChild.textContent = t.name + (B.hitPart === 'core' ? ', 동력로 (2배)' : g ? `, ${g.o.n} (남은 ${Math.max(1, Math.ceil(g.hp / g.max * 100))}%)` : ''); } }
  if (m.alive && c.id === 'otter' && m.ctl.sub && !m.fixT && !m.see && tipT <= 0) tip('앞쪽 26m 안에 다친 아군이 없습니다', 1.2);
  let n = 0; const mk = [], X2 = B.boss; $('bMark').hidden = true; if (X2?.alive) { P.copy(X2.body); P.y += 7; const r = Math.round(X2.pos.distanceTo(Y.pos)); toScreen(P); if (P.z < 1) { $('bMark').hidden = false; set('bMark', `${X2.name} ${r}m`); $('bMark').style.color = X2.team ? '#ff8a70' : '#a5f3d6'; $('bMark').style.transform = `translate(${clamp(P.x, 50, innerWidth - 50).toFixed(0)}px,${clamp(P.y, 172, innerHeight - 190).toFixed(0)}px) translate(-50%,-100%)`; } }
  for (const f of B.mechs) { if ((f.team && f.mark <= 0) || (f.me && !o) || !f.alive || n >= marks.length) continue; P.copy(f.pos); P.y += f.me ? 3.6 : f.cls.h + 1.2; toScreen(P); const e = marks[n]; if (P.z > 1 || P.x < 0 || P.x > innerWidth) continue; e.hidden = false; const h = f.hp / f.cls.hp, fix = !f.team && m.cls.id === 'otter'; e.firstChild.textContent = f.team ? `${f.chief ? '대장' : '표적'} ${Math.round(f.pos.distanceTo(m.pos))}m` : fix ? `${f.name} ${Math.ceil(h * 100)}%${f === m.fixT ? ' 수리 중' : ''}` : f.me ? `본체 ${Math.round(f.pos.distanceTo(o.pos))}m` : f.name; e.className = f.team ? 'foe' : fix ? `fx ${f === m.fixT ? 'on' : h < .35 ? 'lo' : h < .7 ? 'mid' : ''}` : ''; if (fix) { e.lastChild.firstChild.style.width = Math.max(3, h * 100) + '%'; if (f === m.fixT) P.y = Math.max(P.y, 130); for (const [x, y] of mk) if (Math.abs(x - P.x) < 74 && Math.abs(y - P.y) < 32) P.y = y - 32; mk.push([P.x, P.y]); } e.style.transform = `translate(${P.x.toFixed(0)}px,${P.y.toFixed(0)}px) translate(-50%,-100%)`; n++; } for (; n < marks.length; n++) marks[n].hidden = true;
  drawRadar(Y); if (!$('bmap').hidden) drawMap(m);
}
const toScreen = p => { p.project(cam); p.x = (p.x + 1) / 2 * innerWidth; p.y = (1 - p.y) / 2 * innerHeight; return p; };
function drawRadar(m) {
  if (!radMap) { radMap = document.createElement('canvas'); radMap.width = W * 8; radMap.height = D * 8; const x = radMap.getContext('2d'); x.scale(4, 4); x.translate(W, D); x.fillStyle = 'rgba(24,18,20,.72)'; x.fillRect(-W, -D, W * 2, D * 2); x.fillStyle = 'rgba(235,220,200,.55)'; for (const b of boxes) if (b.y1 !== 30) { x.globalAlpha = b.ramp ? .25 : b.y0 > 1 ? .22 : 1; x.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); } x.globalAlpha = 1; x.fillStyle = '#7dffc0'; for (const p of pads) { x.fillRect(p.x - 1, p.z - 4, 2, 8); x.fillRect(p.x - 4, p.z - 1, 8, 2); } }
  const x = rad; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 320, 320); x.save(); x.beginPath(); x.arc(160, 160, 143, 0, 7); x.clip(); x.fillStyle = 'rgba(24,18,20,.5)'; x.fillRect(0, 0, 320, 320); x.translate(160, 160); x.rotate(m.yaw); x.scale(3, 3); x.translate(-m.pos.x, -m.pos.z); x.drawImage(radMap, -W, -D, W * 2, D * 2);
  for (const f of B.drones) { if (f === m) continue; x.fillStyle = f.team ? '#ffb03c' : '#4fd9a8'; x.fillRect(f.pos.x - 1.3, f.pos.z - 1.3, 2.6, 2.6); } for (const f of B.mechs) { if (!f.alive || (f.me && m === f) || (f.team && f.spot <= 0)) continue; x.fillStyle = f.team ? '#ff5a3c' : f.me ? '#ffcf4a' : '#4fd9a8'; x.beginPath(); x.arc(f.pos.x, f.pos.z, 2.6, 0, 7); x.fill(); } if (B.boss?.alive) { x.fillStyle = B.boss.team ? '#ff5a3c' : '#4fd9a8'; x.save(); x.translate(B.boss.pos.x, B.boss.pos.z); x.rotate(-B.boss.yaw); x.fillRect(-4, -7, 8, 14); x.restore(); } x.restore(); x.setTransform(1, 0, 0, 1, 160, 160); x.strokeStyle = 'rgba(13,19,21,.8)'; x.lineWidth = 15; x.beginPath(); x.arc(0, 0, 150, 0, 7); x.stroke(); x.strokeStyle = '#54e6b4'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 143, 0, 7); x.stroke(); x.lineWidth = 7; for (let i = 0; i < 24; i++) { x.beginPath(); x.arc(0, 0, 152, i * .2618 - (i % 6 ? .012 : .05), i * .2618 + (i % 6 ? .012 : .05)); x.stroke(); } x.fillStyle = '#ffcf4a'; x.beginPath(); x.moveTo(0, -11); x.lineTo(8, 9); x.lineTo(0, 5); x.lineTo(-8, 9); x.fill();
}

// 전체 맵(M): 위가 북쪽으로 고정. 적은 발견했어도 그리지 않고 나와 아군만 표시한다
let bigBase = null; const bmc = $('bmc'), bmx = bmc.getContext('2d');
function showMap(v) { $('bmap').hidden = !v; if (v) { set('bmN', MAPS[MAP]); drawMap(B.me); } }
function drawMap(m) {
  const k = Math.min(innerWidth * .9 / (W * 2), innerHeight * .64 / (D * 2)), q = Math.min(2, devicePixelRatio || 1), w = Math.round(W * 2 * k * q), h = Math.round(D * 2 * k * q), s = k * q, x = bmx;
  if (!bigBase || bigBase.width !== w || bigBase.height !== h) {
    bigBase = document.createElement('canvas'); bmc.width = bigBase.width = w; bmc.height = bigBase.height = h; bmc.style.width = w / q + 'px'; const b = bigBase.getContext('2d'); b.scale(s, s); b.translate(W, D);
    for (const o of boxes.filter(o => o.y1 !== 30).sort((p, r) => p.y1 - r.y1)) { const t = clamp(o.y1 / 14, 0, 1); b.globalAlpha = o.ramp ? .45 : o.y0 > 1 ? .35 : .95; b.fillStyle = `rgb(${96 + t * 104 | 0},${88 + t * 98 | 0},${82 + t * 88 | 0})`; b.fillRect(o.x0, o.z0, o.x1 - o.x0, o.z1 - o.z0); }
    b.globalAlpha = 1; b.fillStyle = '#7dffc0'; const r = 5 / k; for (const p of pads) { b.fillRect(p.x - r * .3, p.z - r, r * .6, r * 2); b.fillRect(p.x - r, p.z - r * .3, r * 2, r * .6); }
  }
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.drawImage(bigBase, 0, 0);
  const arrow = (f, r, c) => { x.setTransform(q, 0, 0, q, (f.pos.x + W) * s, (f.pos.z + D) * s); x.rotate(-f.yaw); x.fillStyle = c; x.strokeStyle = '#1a1416'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -r); x.lineTo(r * .75, r * .8); x.lineTo(0, r * .42); x.lineTo(-r * .75, r * .8); x.closePath(); x.stroke(); x.fill(); }, name = (f, t, dy, c) => { x.setTransform(q, 0, 0, q, (f.pos.x + W) * s, (f.pos.z + D) * s); x.font = '600 13px "Gigap Sans","Malgun Gothic",sans-serif'; const l = x.measureText(t).width / 2, e = f.pos.x * k + W * k; x.textAlign = 'center'; const ox = clamp(e, l + 4, W * 2 * k - l - 4) - e, oy = (f.pos.z + D) * k + dy < 14 ? 24 : dy; x.lineWidth = 3; x.strokeStyle = 'rgba(20,14,16,.9)'; x.strokeText(t, ox, oy); x.fillStyle = c; x.fillText(t, ox, oy); };
  const X = B.boss; if (X?.alive && !X.team) { x.setTransform(s, 0, 0, s, (X.pos.x + W) * s, (X.pos.z + D) * s); x.rotate(-X.yaw); x.fillStyle = '#4fd9a8'; x.fillRect(-4, -7, 8, 14); name(X, '태산', -14, '#cfe7ff'); }
  const al = B.mechs.filter(f => !f.team && !f.me && f.alive); for (const f of al) arrow(f, 9, '#4fd9a8'); for (const f of al) name(f, f.name, -13, '#cfe7ff'); if (m.alive) { arrow(m, 13, '#ffcf4a'); name(m, '나', 27, '#ffe39a'); }
}

/* ---------- 카메라 ---------- */
const tpv = () => (tp && !B.me.zoom) || !B.me.alive, UPV = new THREE.Vector3(0, 1, 0), aimP = new THREE.Vector3(), piv = new THREE.Vector3(); let tpClose = false, tpD = 7.4;
function setView(v) { tp = v; store.set('view3', v); document.body.classList.toggle('tp', tp); }
const A = new THREE.Vector3(), C = new THREE.Vector3(); let deadA = 0, sway = 0, swayP = 0, py = 0, pp = 0;
// 드론 시점: 드론 뒤 위에서 본다. V를 누르면 드론 앞머리에서 본다. 터진 뒤에는 그 자리를 잠깐 본다
let drD = 8.4;
function droneCam(dt, m, o) {
  const live = o === m.pilot; m.shake = Math.max(0, m.shake - dt * 2.6); shakeT += dt * 40; const sh = (m.shake * m.shake * .05 + m.shake * .008) * feel.amount, sx = Math.sin(shakeT * 1.3) * sh, sy = Math.sin(shakeT * 1.7 + 2) * sh; zoomK = 0; if (Math.abs(cam.fov - 74) > .05) { cam.fov += (74 - cam.fov) * Math.min(1, dt * 8); cam.updateProjectionMatrix(); }
  B.aimP = null; tpClose = false; B.fwd(o.yaw, o.pitch, C); const fp = B.pilotFP;
  if (fp) { cam.position.set(o.pos.x, o.pos.y + 1, o.pos.z).addScaledVector(C, Math.min(1.7, ray(o.eye, C, 2.2) - .4)); }
  else { piv.set(o.pos.x - o.vel.x * .03, o.pos.y + .9, o.pos.z - o.vel.z * .03); piv.y += Math.max(.2, Math.min(2.1, ray(o.eye, UPV, 2.6) - .4)); drD += ((live ? 7.2 : 13) - drD) * Math.min(1, dt * 4); C.negate(); const l = Math.max(.5, Math.min(drD, ray(piv, C, drD + .5) - .5)); C.negate(); cam.position.copy(piv).addScaledVector(C, -l); const gy = groundAt(cam.position.x, cam.position.z, cam.position.y + 1) + .5; if (cam.position.y < gy) cam.position.y = gy; }
  if (live) { A.copy(cam.position).addScaledVector(C, fp ? 1 : 8.5); const w = ray(A, C, 260); B.hitMech(A, C, w, 0, m); aimP.copy(A).addScaledVector(C, Math.max(6, B.hitT)); B.aimP = aimP; }
  const q = feel.update(dt, Object.create(m, { pos: { value: o.pos }, yaw: { value: o.yaw } }), Math.min(1.25, vcam.aspect * .62), .3); feel.tp = true; py = m.yaw; pp = m.pitch; cam.rotation.set(o.pitch + sy + q.p, o.yaw + sx + q.y, o.tz * .25 + sx * .5 + q.r); vsT.visible = vsR.visible = vsL.visible = false;
}
function camera(dt) {
  const m = B.me; if (wreckT > 0) wreckT -= dt; if (m.alive && (m.pilot || (wreckT > 0 && wreck))) return droneCam(dt, m, m.pilot || wreck); m.shake = Math.max(0, m.shake - dt * 2.6); shakeT += dt * 40; const sh = (m.shake * m.shake * .05 + m.shake * .008) * feel.amount, sx = Math.sin(shakeT * 1.3) * sh, sy = Math.sin(shakeT * 1.7 + 2) * sh; zoomK += ((m.zoom ? 1 : 0) - zoomK) * Math.min(1, dt * 14);
  const fov = (72 + (m.boosting ? 9 : 0)) * (1 - zoomK) + 17 * zoomK; if (Math.abs(cam.fov - fov) > .05) { cam.fov += (fov - cam.fov) * (m.zoom || zoomK > .05 ? 1 : Math.min(1, dt * 8)); cam.updateProjectionMatrix(); }
  if (!m.alive) { deadA += dt * .3; cam.position.set(m.pos.x + Math.sin(deadA) * 13, m.pos.y + 8, m.pos.z + Math.cos(deadA) * 13); cam.lookAt(m.pos.x, m.pos.y + 1.5, m.pos.z); A.copy(m.pos).setY(m.pos.y + 3); C.subVectors(cam.position, A); const l = C.length(); C.divideScalar(l); const o = ray(A, C, l); if (o > 7) cam.position.copy(A).addScaledVector(C, o - .5); else { cam.position.set(m.pos.x + Math.sin(deadA) * 1.5, m.pos.y + 15, m.pos.z + Math.cos(deadA) * 1.5); cam.lookAt(m.pos.x, m.pos.y, m.pos.z); } return; }
  const g = m.rig, bob = Math.abs(Math.sin(g.phase * 6.283)) * .16 * (g.amp || 0), sd = Math.sin(g.phase * 6.283) * .07 * (g.amp || 0);
  B.aimP = null; tpClose = false;
  if (tpv()) { // 기체 바로 뒤 위에서 내려다본다. 조준점은 머리 바로 위에 온다
    B.fwd(m.yaw, m.pitch, C); const top = m.cls.h - m.cls.eye + .65, up = Math.min(top, ray(m.eye, UPV, top + .4) - .4); piv.copy(m.eye); piv.y += Math.max(.2, up) + g.crouch * .45; piv.x -= m.vel.x * .028; piv.z -= m.vel.z * .028;
    tpD += (((m.cls.r > 1.8 ? 6.5 : 5.7) + (m.boosting ? .3 : 0)) - tpD) * Math.min(1, dt * 5); C.negate(); const l = Math.max(.4, Math.min(tpD, ray(piv, C, tpD + .5) - .5)); C.negate(); cam.position.copy(piv).addScaledVector(C, -l); const gy = groundAt(cam.position.x, cam.position.z, cam.position.y + 1) + .5; if (cam.position.y < gy) cam.position.y = gy; tpClose = l < 2.9;
    if (!m.bot) { A.copy(cam.position).addScaledVector(C, l + 1.5); const w = ray(A, C, 260); B.hitMech(A, C, w, 0, m); aimP.copy(A).addScaledVector(C, Math.max(7, B.hitT)); B.aimP = aimP; }
  }
  else cam.position.set(m.eye.x + Math.cos(m.yaw) * sd, m.eye.y - bob, m.eye.z - Math.sin(m.yaw) * sd);
  const base = [m.pitch + sy, m.yaw + sx, g.tilt * .5 + sx * .5];
  // 팔과 조종석
  const k = Math.min(1, dt * 12); let dy = m.yaw - py; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); sway += (clamp(dy / Math.max(dt, .004) * .02, -.09, .09) - sway) * k; swayP += (clamp((m.pitch - pp) / Math.max(dt, .004) * .02, -.07, .07) - swayP) * k; py = m.yaw; pp = m.pitch;
  const w = Math.min(1.25, vcam.aspect * .62), id = m.cls.id, sc = { falcon: .34, bear: .3, heron: .27, rhino: .32, otter: .33, turtle: .29, proxy: .36 }[id];
  feel.tp = tpv(); armR.scale.setScalar(sc); armR.position.set(w * .46 + sd * .5 + sway, -.42 - bob * .25 + swayP * .4, -.42 + g.kick * .13); if (m.chg > 0) armR.position.add(A.set(Math.random() - .5, Math.random() - .5, 0).multiplyScalar(m.chg * .006)); armR.rotation.set(g.kick * .04, .05 + sway * .6, sx * 2);
  armL.scale.setScalar(sc); const shd = g.sh || 0; armL.position.set(-w * .52 - sd * .5 + sway, (id === 'rhino' ? -.56 - shd * .12 : id === 'falcon' ? -.42 : -.5) - bob * .25 + swayP * .4, -.42); armL.rotation.set(0, -.05 + sway * .6, 0); if (id === 'falcon') armL.position.z += g.kick * .13; armR.position.y -= shd * .42;
  if (vsT.visible = id === 'otter') { const f = g.fx || 0, q = g.ft || 0; vsT.position.copy(g.tool.position); vsT.rotation.z = g.tool.rotation.z; armL.position.x += f * w * .13; armL.position.y += f * .13; armL.position.z -= f * (.06 + Math.sin(q * 10.5) * .035); armL.rotation.y -= f * .1; armL.rotation.x += f * .1; armL.rotation.z = Math.sin(q * 21) * .012 * f; }
  for (const [o, s] of [[vsR, 1], [vsL, -1]]) if (o.visible = id === 'rhino' && armR.visible) { o.scale.setScalar(sc); o.position.set(s * (w * .98 + (.35 - w * .98) * shd) + sway, -.62 - shd * .16 - bob * .25 + swayP * .4, -.75 - shd * .55); o.rotation.set(0, s * -1.15 * (1 - shd), 0); }
  cockpit.position.set(sx * 1.2, sy * 1.2 - bob * .08, 0); cockpit.rotation.z = -g.tilt * .15; const q = feel.update(dt, m, w, sc); cam.rotation.set(base[0] + q.p, base[1] + q.y, base[2] + q.r); cam.position.addScaledVector(m.dir, -Math.min(.5, q.back)); cam.position.y += q.dip; if (feel.killT > 0 && !m.zoom) { cam.fov -= feel.killT * 7 * dt * 12; cam.updateProjectionMatrix(); } vsun.position.copy(SUN).applyAxisAngle(A.set(0, 1, 0), -m.yaw);
}


/* ---------- 메뉴 화면 ---------- */
$('bSet').onclick = () => { S.ui(); $('set').hidden = false; }; $('bX').onclick = () => { $('set').hidden = true; }; $('set').onclick = e => { if (e.target === $('set')) $('set').hidden = true; };
/* ---------- 반복 ---------- */
let stW = 0; const fr = new THREE.Frustum(), M4 = new THREE.Matrix4(); let last = performance.now(), fN = 0, fT = 0, fW = 0, shN = 0;
function step(dt) {
  if (state === 'play' && feel) dt = feel.time(dt);
  if (state === 'menu') { showT += dt; const n = innerWidth < 701, d = n ? 13 : 11.2, a = 2.5 + Math.sin(showT * .25) * .35, q = show.m; cam.fov = 50; cam.updateProjectionMatrix(); cam.position.set(q.pos.x - Math.sin(a) * d, 2.2, q.pos.z - Math.cos(a) * d); cam.lookAt(q.pos.x, n ? 1.2 : 1.55, q.pos.z); if (!n) cam.rotateY(-.03); q.gd = clamp((q.gd || 0) + (showT % 6 > 3.4 ? dt : -dt) / .3, 0, 1); show.update(q, dt); }
  else if (state === 'play' || state === 'end') {
    let r = Math.min(dt, .1); while (r > 1e-4) { const h = Math.min(r, 1 / 40); if (!B.me.bot) { const v = .9 * h * 2; const ds = B.me.cls.dash && (K.ShiftLeft || K.ShiftRight); if (K.ArrowLeft && !ds) look(-v * 480, 0); if (K.ArrowRight && !ds) look(v * 480, 0); if (K.ArrowUp) look(0, -v * 300); if (K.ArrowDown) look(0, v * 300); control(); } B.pilotFP = !!B.me.pilot && !tp; B.firstPerson = !tpv() && !B.me.pilot; B.update(h); r -= h; }
    const m = B.me; const lo = m.pilot || (wreckT > 0 && m.alive ? wreck : m); S.listener.x = lo.pos.x; S.listener.z = lo.pos.z; S.listener.yaw = lo.yaw; S.loop('rotor', m.pilot && m.alive && state === 'play' ? .16 + Math.min(.12, m.pilot.vel.length() * .006) : 0, 'bandpass', 260); const al = m.alive && state === 'play'; S.hum(al ? m.chg : 0); if (!al || !m.fixT) S.fixHand(0); $('chg').hidden = !al || m.chg <= 0; if (m.chg > 0) { $('chg').style.setProperty('--t', m.chg.toFixed(3)); $('chg').classList.toggle('full', m.chg >= 1); } S.loop('boost', al && (m.boosting || m.jet) ? .4 : 0, 'lowpass', 480); S.loop('flame', al && m.flame > 0 ? .4 : 0, 'bandpass', 900);
    camera(dt); cam.updateMatrixWorld(); hud(dt);
  }
  if (MAP === 'mars' && storm && state !== 'pause') { const pl = state === 'play' || state === 'end'; storm.update(Math.min(dt, .1), pl ? B.haze : 0, cam, scene, sun, fx); S.loop('wind', pl ? .05 + B.haze * .5 : 0, 'bandpass', 380); if (state === 'play' && !bench) { const w = B.haze > .02 ? 2 : stormSoon(B.time) ? 1 : 0; if (w !== stW) { if (w === 1) tip('모래 폭풍이 다가옵니다\n곧 앞이 잘 보이지 않습니다', 4); else if (w === 0 && stW === 2) tip('모래 폭풍이 지나갔습니다', 3); stW = w; } } }
  if (state !== 'pause') fx.update(Math.min(dt, .1)); if (forest) { forest.far = Q.mode === 'low' ? 24 : 32; forest.update(cam, Math.min(dt, .1)); }
}
function draw() {
  sunAt(cam.position.x, clamp(cam.position.z, -20, 20));
  cam.updateMatrixWorld(); fr.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const inGame = state !== 'menu', fp = inGame && !tpv() && !B.me.pilot && !(wreckT > 0 && B.me.alive);
  if (inGame) B.draw(cam, fr, fp || (tpClose && B.me.alive && !B.me.pilot)); else { R.begin(); B.dents.begin(); show.draw(R, 0, 1, 0); fx.shade(0, show.m.pos.x, 0, show.m.pos.z, 5.5); R.end(); }
  gl.info.reset(); gl.clear(); gl.render(scene, cam); if (snapT === .001) snapNow(); if (fp && !tp && zoomK < .5) { gl.clearDepth(); gl.render(vm, vcam); }
}
function loop(t) {
  requestAnimationFrame(loop); const ms = t - last; last = t; if (state === 'load' || document.hidden) return; const dt = clamp(ms / 1000, .001, .25); if (Q.mode === 'auto' && state === 'play' && !bench) autoQ(ms); if (Q.sh > 1 && ++shN % Q.sh === 0) gl.shadowMap.needsUpdate = true; step(dt); draw(); if (ms > 400) return;
  fN++; fT += ms; fW = Math.max(fW, ms);
  if (fT > 1000) { const f = Math.round(1000 / (fT / fN)); set('fps', `${f} FPS, 최장 ${Math.round(fW)}ms${Q.mode === 'auto' && Q.lv ? `, 화질 ${Math.round(Q.scale * 100)}%` : ''}`); fN = fT = fW = 0; }
  if (bench && state === 'play') { bench.t += dt; if (bench.t > 0) bench.f.push(ms); if (bench.t > 25) benchEnd(); }
}
function benchEnd() {
  const f = bench.f.slice().sort((a, b) => b - a), avg = 1000 * f.length / f.reduce((a, b) => a + b, 0), k = Math.max(1, Math.ceil(f.length / 100)), low = 1000 * k / f.slice(0, k).reduce((a, b) => a + b, 0), g = gl.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'), gpu = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '알 수 없음';
  const v = avg >= 55 && low >= 40 ? '렉 없이 돌아갑니다. 웹 3D로 계속 만들어도 됩니다.' : avg >= 40 ? '할 만하지만 가끔 끊깁니다. 화질을 낮추거나 인원을 줄이면 됩니다.' : '끊김이 큽니다. 브라우저 하드웨어 가속을 확인하고, 켜져 있다면 설치형이나 2.5D를 검토합니다.';
  state = 'end'; bench = null; const txt = `렉 측정: 평균 ${avg.toFixed(0)} FPS, 하위 1% ${low.toFixed(0)} FPS, 최장 ${f[0].toFixed(0)}ms, 해상도 ${gl.domElement.width}x${gl.domElement.height}, 그림자 ${Q.dyn ? '실시간' : '고정'}, ${gpu}`;
  card(`<h2>렉 측정 결과</h2><p></p><div class="nums"><div><b>${avg.toFixed(0)}</b><span>평균 FPS</span></div><div><b>${low.toFixed(0)}</b><span>가장 느린 1% 구간 FPS</span></div><div><b>${f[0].toFixed(0)}ms</b><span>가장 길게 멈춘 순간</span></div></div><p id="cT" style="user-select:text"></p><div class="row"><button class="pri" id="cC">결과 복사</button><button id="cM">메뉴로</button></div>`); $('card').querySelector('p').textContent = v; $('cT').textContent = txt; $('cM').onclick = toMenu; $('cC').onclick = () => navigator.clipboard.writeText(txt).then(() => { $('cC').textContent = '복사했습니다'; }).catch(() => { $('cC').textContent = '위 글을 직접 복사해 주세요'; });
}
load().then(() => { if (!window.__manual) requestAnimationFrame(loop); }).catch(e => { console.error(e); fail('게임 파일을 불러오지 못했습니다. 새로고침해 주세요. (' + e.message + ')'); });
window.__g = { grade, GR, get rec() { return rec; }, get storm() { return storm; }, sun, scene, gotKill, finish, get feel() { return feel; }, get hull() { return hullMat; }, step, draw, K, mouse, gl, cam, get B() { return B; }, get fx() { return fx; }, get state() { return state; }, setMode, setMap, begin, setPick, goMap, get forest() { return forest; }, set tp(v) { setView(v); }, Q, quality, autoQ, benchFrames: () => bench, benchEnd };
