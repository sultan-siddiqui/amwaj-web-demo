/* Home: the logo in 3D. Its four arcs are the layers of a cable: on load it turns, strips itself and the twelve fibers burst out. Nothing waits for the scroll. */
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

const H = document.documentElement, canvas = document.getElementById('cable'), rtl = H.dir === 'rtl' ? -1 : 1;
/* the mark's eight circles: outer and inner edge of each arc (x, y, r) */
const C = [[151.01, 152.52, 131.21], [144.43, 167.39, 121.82], [161.32, 191.96, 109.02], [148.89, 196.77, 96.99], [163.46, 204.69, 83.54], [154.28, 209.15, 73.94], [167.57, 222.76, 59.73], [160.29, 235.29, 52.19]].map(([x, y, r]) => [(x - 151.01) / 131.21, (152.52 - y) / 131.21, r / 131.21]);
const FIB = ['#1f74e0', '#f5821f', '#2ea84a', '#8c5a34', '#8a93a3', '#ffffff', '#e2362f', '#23232e', '#ffc91f', '#7a4fd0', '#f391b5', '#3cc7d6'];
const LAYER = ['#17181f', '#f4c430', '#c9d2ee', '#3cc7d6'];

function start() {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 860 ? 1.6 : 2)); gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 80), pm = new THREE.PMREMGenerator(gl);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .85;
  const key = new THREE.DirectionalLight('#fff', 1.7); key.position.set(-4, 6, 8); scene.add(key);
  const rig = new THREE.Group(), body = new THREE.Group(); rig.add(body); scene.add(rig);

  const exit = (px, py, c, s, [x, y, r]) => { const dx = px - x, dy = py - y, b = dx * c + dy * s, q = b * b - (dx * dx + dy * dy - r * r); return q < 0 ? 0 : -b + Math.sqrt(q); };
  const LEN = 13, white = new THREE.Color('#f7f8ff');
  const layers = [0, 1, 2, 3].map((k) => {
    const [ix, iy, ir] = C[2 * k + 1], O = [C[0][0], C[0][1], C[0][2] - k * .006], N = 720, ring = [];
    for (let a = 0; a < N; a++) { const t = a / N * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), o = Math.min(exit(ix, iy, c, s, C[2 * k]), exit(ix, iy, c, s, O)); let i = ir; for (let j = k + 1; j < 4; j++) i = Math.max(i, exit(ix, iy, c, s, C[2 * j + 1])); ring.push([o, i, c, s]); }
    let run = [], cur = []; for (let a = 0; a < 2 * N; a++) { const r = ring[a % N]; if (r[0] > r[1]) { cur.push(a % N); if (cur.length > run.length) run = cur; } else cur = []; } run = run.slice(0, N).filter((_, i, l) => i % 5 === 0 || i === l.length - 1);
    /* walls carry true circle normals so the curve shades smoothly; caps are flat */
    const P = (a, e) => [ix + ring[a][e] * ring[a][2], iy + ring[a][e] * ring[a][3]];
    const outer = run.map((a) => P(a, 0)), inner = run.map((a) => P(a, 1)), pos = [], nor = [];
    const owner = (q, list) => list.reduce((m, c) => { const d = Math.abs(Math.hypot(q[0] - c[0], q[1] - c[1]) - c[2]); return d < m[0] ? [d, c] : m; }, [9])[1];
    const wall = (line, list, sign) => { for (let i = 0; i < line.length - 1; i++) { const q0 = line[i], q1 = line[i + 1], c = owner([(q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2], list), nn = (q) => { const x = (q[0] - c[0]) * sign, y = (q[1] - c[1]) * sign, l = Math.hypot(x, y); return [x / l, y / l, 0]; }, n0 = nn(q0), n1 = nn(q1), A = [...q0, 0], B = [...q1, 0], A2 = [...q0, -LEN], B2 = [...q1, -LEN]; [[A, n0], [B2, n1], [B, n1], [A, n0], [A2, n0], [B2, n1]].forEach(([v, n]) => { pos.push(...v); nor.push(...n); }); } };
    wall(outer, [C[2 * k], O], 1); wall(inner, C.filter((_, i) => i % 2 && i > 2 * k), -1);
    const cap = new THREE.ShapeGeometry(new THREE.Shape([...outer, ...inner.slice().reverse()].map((q) => new THREE.Vector2(...q)))).toNonIndexed(), cp = cap.attributes.position.array, cn = cap.attributes.normal.array;
    pos.push(...cp); nor.push(...cn);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const m = new THREE.MeshPhysicalMaterial({ color: white, roughness: .38, clearcoat: .6, clearcoatRoughness: .25, side: THREE.DoubleSide }), mesh = new THREE.Mesh(g, m); mesh.position.z = k * .002; mesh.scale.z = .02; body.add(mesh);
    /* wound yarn and woven tape, drawn on the side walls only */
    const uK = { value: 0 }; if (k === 1 || k === 2) m.onBeforeCompile = (sh) => { sh.uniforms.uK = uK; sh.vertexShader = 'varying vec3 vP;varying float vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vW=1.-abs(normal.z);'); sh.fragmentShader = 'uniform float uK;varying vec3 vP;varying float vW;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\nfloat an=atan(vP.y-(${C[2 * k][1].toFixed(4)}),vP.x-(${C[2 * k][0].toFixed(4)}));` + (k === 1 ? 'float q=an*30.+vP.z*9.;float g=.5+.5*sin(q);float gg=mix(g,.5,clamp(fwidth(q)*.35,0.,1.));diffuseColor.rgb*=mix(1.,.62+.52*gg,uK*vW);' : 'float q=an*34.,q2=vP.z*34.;float g=.5+.5*sin(q)*sin(q2);float gg=mix(g,.5,clamp(max(fwidth(q),fwidth(q2))*.35,0.,1.));diffuseColor.rgb*=mix(1.,.8+.3*gg,uK*vW);')); };
    return { mesh, m, uK, push: 0, col: new THREE.Color(LAYER[k]), out: [0, .75, 1.35, 1.95][k] };
  });

  /* the print line every real cable carries */
  const pc = document.createElement('canvas'); pc.width = 4096; pc.height = 128; const px = pc.getContext('2d'); px.fillStyle = '#fff'; px.font = '700 92px Archivo, Arial'; px.textBaseline = 'middle'; px.fillText('ATC   FIBER OPTIC CABLE   G.652.D   HDPE   MADE IN SAUDI ARABIA   0288 m', 20, 68);
  const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 8;
  const mid = (rtl > 0 ? 47 : 133) * Math.PI / 180, PL = 5.4, PA = .19, pv = [], pu = [], pi = [], PN = 8;
  for (let j = 0; j <= PN; j++) { const v = j / PN, an = mid + rtl * (v - .5) * PA; [0, 1].forEach((u) => { pv.push(Math.cos(an) * 1.003, Math.sin(an) * 1.003, rtl > 0 ? -.2 - u * PL : -.2 - (1 - u) * PL); pu.push(u, v); }); if (j < PN) { const q = j * 2; pi.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pv, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(pu, 2)); pg.setIndex(pi);
  const pm2 = new THREE.MeshBasicMaterial({ map: pt, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), print = new THREE.Mesh(pg, pm2); body.add(print);

  /* twelve fibers */
  const core = C[7], uT = { value: 0 }, uSway = { value: 0 }, fibers = [];
  FIB.forEach((c, i) => {
    const inner = i > 8, a = inner ? (i - 9) / 3 * Math.PI * 2 + .5 : i / 9 * Math.PI * 2, r = core[2] * (inner ? .28 : .68), x = core[0] + Math.cos(a) * r, y = core[1] + Math.sin(a) * r, dx = Math.cos(a + .15), dy = Math.sin(a + .15), f = inner ? .42 : 1;
    const pts = [[x, y, -6], [x, y, 0], [x, y, 2], [x + dx * .10 * f, y + dy * .10 * f, 2.6], [x + dx * .5 * f, y + dy * .45 * f - .10, 3.5], [x + dx * 1.1 * f, y + dy * .95 * f - .42, 4.7], [x + dx * 1.9 * f, y + dy * 1.6 * f - 1.0, 6.2], [x + dx * 3 * f, y + dy * 2.5 * f - 2.1, 8.4]].map((p) => new THREE.Vector3(...p));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), SEG = 170, RAD = 10, g = new THREE.TubeGeometry(curve, SEG, .055, RAD, false), m = new THREE.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: 1, clearcoatRoughness: .15, emissive: c, emissiveIntensity: 0 });
    m.onBeforeCompile = (s) => { s.uniforms.uT = uT; s.uniforms.uS = uSway; s.fragmentShader = 'uniform float uT;uniform float uS;varying float vL;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat pu=fract(vL*2.2-uT*${(.22 + (i % 4) * .05).toFixed(2)}-${(i * .37 % 1).toFixed(2)});totalEmissiveRadiance+=vec3(1.)*smoothstep(.62,.9,pu)*(1.-smoothstep(.9,1.,pu))*.85*uS;`); s.vertexShader = 'uniform float uT;uniform float uS;varying float vL;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvL=uv.x;float k=smoothstep(2.2,6.5,transformed.z)*uS;transformed.x+=sin(uT*.9+transformed.z*1.1+${i.toFixed(1)})*.13*k;transformed.y+=cos(uT*.7+transformed.z*1.2+${(i * 1.7).toFixed(1)})*.13*k;`); };
    const mesh = new THREE.Mesh(g, m); mesh.visible = false; body.add(mesh);
    fibers.push({ mesh, m, per: RAD * 6, SEG, i });
  });

  /* the loose tube the fibers travel in: closes the open side of the mark once the cable is stripped */
  const tubeM = new THREE.MeshPhysicalMaterial({ color: LAYER[3], roughness: .38, clearcoat: .6, side: THREE.DoubleSide }), tube = new THREE.Mesh(new THREE.CylinderGeometry(core[2] * .97, core[2] * .97, LEN, 72, 1, true).rotateX(Math.PI / 2).translate(0, 0, -LEN / 2), tubeM); tube.position.set(core[0], core[1], 0); tube.visible = false; body.add(tube);

  /* the opening plays once by itself */
  const S = { intro: 0, turn: 0, strip: 0, col: 0, grow: 0 }, hero = document.getElementById('dive'), calm = H.classList.contains('still');
  const tags = [...document.querySelectorAll('.tag')], list = document.querySelector('.tags'); let active = -1;
  const show = () => list.classList.add('on');
  if (calm) { Object.assign(S, { intro: 1, turn: 1, strip: 1, col: 1, grow: 1 }); show(); } else {
    gsap.timeline({ delay: .15 }).to(S, { intro: 1, duration: .9, ease: 'power3.out' }, 0).to(S, { turn: 1, duration: 1.5, ease: 'power3.inOut' }, .55).to(S, { col: 1, duration: .9, ease: 'power1.inOut' }, .95)
      .to(S, { strip: 1, duration: 1.3, ease: 'power3.inOut' }, 1.05).to(S, { grow: 1, duration: 1.7, ease: 'power3.out' }, 1.7).add(show, 2.7);
    gsap.from('.dive-copy h1, .dive-copy p, .dive-copy .btns', { y: 46, opacity: 0, duration: 1, stagger: .1, ease: 'power3.out', delay: .1 });
  }
  const pick = (i) => { active = i; tags.forEach((g, j) => { g.classList.toggle('on', j === i); g.querySelector('button').setAttribute('aria-expanded', j === i); }); };
  tags.forEach((g, i) => { g.addEventListener('pointerenter', () => pick(i)); g.addEventListener('pointerleave', () => pick(-1)); const b = g.querySelector('button'); b.addEventListener('focus', () => pick(i)); b.addEventListener('blur', () => pick(-1)); b.addEventListener('click', () => pick(i)); });

  let mx = 0, my = 0, tx = 0, ty = 0, on = true, w = 0, h = 0, lv = 0;
  addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
  const size = () => { w = canvas.clientWidth; h = canvas.clientHeight; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; size(); addEventListener('resize', size);
  const mix = (a, b, t) => a + (b - a) * t, clk = new THREE.Clock(), v3 = new THREE.Vector3(), ang = (rtl > 0 ? 62 : 118) * Math.PI / 180;
  function frame() {
    const t = calm ? 0 : clk.getElapsedTime(), wide = w / h > 1.05, T = S.turn; uT.value = t; uSway.value = S.grow; mx += (tx - mx) * .05; my += (ty - my) * .05;
    /* as the hero leaves, the cable keeps opening; it follows the scroll and never holds it */
    const goal = calm ? 0 : Math.min(1, Math.max(0, scrollY / h)); lv += (goal - lv) * .25;
    layers.forEach((l, k) => { l.push += ((active === k ? .32 : 0) - l.push) * .12; l.mesh.position.z = l.out * S.strip * (1 + lv * .7) + (k ? l.push : 0) + k * .002; l.mesh.scale.z = mix(.02, 1, Math.min(1, T * 1.8)); const c = Math.min(1, Math.max(0, S.col * 2.2 - k * .4)); l.m.color.copy(white).lerp(l.col, c); l.uK.value = c; });
    pm2.opacity = Math.max(0, S.col * 3 - 2) * .92;
    fibers.forEach((f) => { f.mesh.visible = S.grow > .002; f.mesh.geometry.setDrawRange(0, Math.floor(f.SEG * mix(.42, 1, S.grow)) * f.per); });
    tube.visible = S.strip > .3; tube.position.z = mix(-9, layers[3].mesh.position.z - .04, Math.min(1, S.strip * 1.1)); tubeM.color.copy(layers[3].m.color);
    rig.scale.setScalar((wide ? mix(.86, .92, T) : mix(.5, .56, T)) * mix(.6, 1, S.intro));
    body.rotation.set(mix(0, .5, T) + my * .16 + Math.sin(t * .5) * .025 + lv * .25, rtl * mix(0, -.84, T) + mx * .3 + Math.sin(t * .4) * .035, (1 - S.intro) * -1.2 + rtl * mix(0, .1, T));
    rig.position.set(rtl * (wide ? mix(1.25, 1.45, T) : mix(0, .52, T)), (wide ? mix(.1, .28, T) : mix(-.8, -.78, T)) + lv * .5, mix(0, -.9 * S.strip, T) + lv * .8);
    cam.position.set(0, 0, 7.2); cam.lookAt(0, 0, 0); gl.render(scene, cam);
    if (S.grow > .5 && wide) tags.forEach((g, k) => { if (k < 3) { const c = C[2 * k], z = layers[k].mesh.position.z - (k ? .3 : 1.1); v3.set(c[0] + Math.cos(ang) * c[2], c[1] + Math.sin(ang) * c[2], z); } else v3.set(core[0], core[1] - .05, 2.95); body.localToWorld(v3).project(cam); const X = (v3.x + 1) / 2 * w; g.style.transform = `translate(${X.toFixed(1)}px,${((1 - v3.y) / 2 * h).toFixed(1)}px)`; g.classList.toggle('end', X > w - 330); });
    if (on) requestAnimationFrame(frame);
  }
  new IntersectionObserver((e) => { const was = on; on = e[0].isIntersecting; if (on && !was) requestAnimationFrame(frame); }).observe(hero);
  frame(); H.classList.add('gl'); window.__cable = S;
}
try { await document.fonts.load('700 92px Archivo').catch(() => {}); start(); } catch (e) { console.warn('3D unavailable, showing the flat logo', e); }
