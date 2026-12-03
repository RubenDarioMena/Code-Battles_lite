// Banco de la araña (arana.html): la araña de la maqueta sola, de cerca, con sus dos animaciones (caminar y
// saltar hacia delante) sobre tres terrenos de prueba. Usa el mismo planificador, IK y animador que el guion,
// así que lo que se ajusta aquí es lo que se ve en la demo. Los marcadores enseñan cómo decide los pasos:
// cada pie sigue clavado (verde) hasta que su sitio ideal bajo el cuerpo (anillo) se aleja demasiado, y
// entonces da un paso hacia donde ese sitio estará a mitad de su apoyo (ámbar).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ruta } from '../ruta.js';
import { poseEn, SALTO } from '../sucesos.js';
import { crearAnimadorArana } from './animador.js';
import { PATAS, pieEn, idealEn, faseSalto } from './marcha.js';

const $ = id => document.getElementById(id);
const giroDe = rumbo => -rumbo - Math.PI / 2;
const coma = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------- Terrenos (x este, y sur, en metros; la araña mide ~1,2 m de pata a pata) ----------
const AREA = { x0: -9, x1: 9, y0: -7, y1: 9 };
const ESCALON = .45, ANCHO_TERRAZA = 2.6;
const nivelTerraza = (x, y) => { const k = Math.floor((x + .3 * y) / ANCHO_TERRAZA); return Math.abs((((k % 4) + 4) % 4) - 2); };
const TERRENOS = {
  plano: () => 0,
  ondulado: (x, y) => .22 * Math.sin(x * .8) * Math.cos(y * .6),
  // Como la maqueta de papel: terrazas planas con escalones verticales que suben y bajan.
  terrazas: (x, y) => ESCALON * nivelTerraza(x, y),
};

/** Recorta un polígono [x, y][] con el semiplano a·x + b·y ≥ c (Sutherland–Hodgman). */
function recortar(poligono, a, b, c) {
  const dentro = ([x, y]) => a * x + b * y >= c;
  const corte = (p, q) => { const k = (c - a * p[0] - b * p[1]) / (a * (q[0] - p[0]) + b * (q[1] - p[1])); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
  const out = [];
  poligono.forEach((p, i) => {
    const q = poligono[(i + 1) % poligono.length];
    if (dentro(p)) { out.push(p); if (!dentro(q)) out.push(corte(p, q)); } else if (dentro(q)) out.push(corte(p, q));
  });
  return out;
}

const papel = new THREE.MeshStandardMaterial({ color: '#e9dfc6', roughness: .95 });
const canto = new THREE.MeshStandardMaterial({ color: '#c4ae86', roughness: .95 });
function mallaTerreno(nombre) {
  const grupo = new THREE.Group();
  const { x0, x1, y0, y1 } = AREA;
  if (nombre === 'terrazas') {
    const rect = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    for (let k = -6; k <= 6; k++) {
      let banda = recortar(rect, 1, .3, k * ANCHO_TERRAZA);
      banda = recortar(banda, -1, -.3, -(k + 1) * ANCHO_TERRAZA);
      if (banda.length < 3) continue;
      const alto = ESCALON * Math.abs((((k % 4) + 4) % 4) - 2);
      const forma = new THREE.Shape(banda.map(([x, y]) => new THREE.Vector2(x, -y)));
      const geo = new THREE.ExtrudeGeometry(forma, { depth: alto + 1, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, -1, 0);
      const malla = new THREE.Mesh(geo, [papel, canto]);
      malla.receiveShadow = true;
      grupo.add(malla);
    }
  } else {
    const geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0, 180, 160);
    geo.rotateX(-Math.PI / 2);
    geo.translate((x0 + x1) / 2, 0, (y0 + y1) / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, TERRENOS[nombre](pos.getX(i), pos.getZ(i)));
    geo.computeVertexNormals();
    const malla = new THREE.Mesh(geo, papel);
    malla.receiveShadow = true;
    grupo.add(malla);
  }
  return grupo;
}

// ---------- Recorridos de cada animación (mismas reglas que el guion: se para, se agacha, salta, amortigua) ----------
function recorrido(tramos, v) {
  const puntos = [], saltos = [];
  let t = 0, x = 0, y = 0;
  for (const p of tramos) {
    if (p.desde) { [x, y] = p.desde; puntos.push({ t, x, y }); } else if (p.espera) { t += p.espera; puntos.push({ t, x, y }); } else if (p.a) {
      t += Math.hypot(p.a[0] - x, p.a[1] - y) / v; [x, y] = p.a; puntos.push({ t, x, y });
    } else if (p.salto) {
      t += SALTO.asentar + SALTO.agacharse; puntos.push({ t, x, y });
      const dur = Math.sqrt(8 * p.altura / 9.81);
      saltos.push({ t, dur, altura: p.altura, agacharse: SALTO.agacharse, recuperar: SALTO.recuperar });
      t += dur; [x, y] = p.salto; puntos.push({ t, x, y });
      t += SALTO.recuperar; puntos.push({ t, x, y });
    }
  }
  return { id: 'banco', clave: 'unidad.arana', nace: 0, muere: Infinity, puntos, saltos, duracion: t + 1 };
}
function actorDe(clip, v, d, altura) {
  if (clip === 'caminar') return recorrido([{ desde: [-5, -3] }, { espera: .8 }, { a: [5, -3] }, { a: [5, 3] }, { espera: 1 }, { a: [-5, 3] }, { a: [-5, -3] }, { espera: .6 }], v);
  if (clip === 'saltar') return recorrido([{ desde: [-6, 1] }, { espera: 1 }, { a: [-d / 2, 1] }, { salto: [d / 2, 1], altura }, { a: [6, 1] }, { espera: 1.2 }], v);
  return recorrido([{ desde: [-6, -3] }, { espera: .8 }, { a: [1, -3] }, { a: [1, 1] }, { salto: [1, 1 + d], altura }, { a: [-5, 1 + d] }, { espera: 1.2 }], v);
}

// ---------- Escena ----------
const lienzo = $('lienzo');
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.AgXToneMapping;
const escena = new THREE.Scene();
escena.background = new THREE.Color('#14181f');
const camara = new THREE.PerspectiveCamera(38, 1, .05, 200);
camara.position.set(-8.6, 1.9, -.6);
const control = new OrbitControls(camara, lienzo);
control.target.set(-6, .3, -3);
control.maxPolarAngle = Math.PI * .48;
control.minDistance = .8;
control.maxDistance = 30;
escena.add(new THREE.HemisphereLight('#fff4e0', '#3a3026', 1.1));
const sol = new THREE.DirectionalLight('#ffe2b8', 2.6);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 });
sol.shadow.bias = -.0004;
sol.shadow.normalBias = .02;
escena.add(sol, sol.target);
sol.position.set(8, 14, 5);

const gltf = await new GLTFLoader().loadAsync(ruta('modelos/arana.glb'));
const arana = new THREE.Group();
const fuente = gltf.scene;
fuente.position.y -= new THREE.Box3().setFromObject(fuente, true).min.y;
fuente.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
arana.add(fuente);
escena.add(arana);

// Marcadores del IK: disco por pie (apoyo, destino del paso o del aterrizaje) y anillo en su sitio ideal.
const marcas = new THREE.Group();
const COLOR = { apoyo: '#3d8b5a', paso: '#d99a2b', aire: '#4b86c9' };
const discos = PATAS.map(() => new THREE.Mesh(new THREE.CircleGeometry(.05, 20).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: COLOR.apoyo, polygonOffset: true, polygonOffsetFactor: -4 })));
const anillos = PATAS.map(() => new THREE.Mesh(new THREE.RingGeometry(.055, .072, 28).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: '#6b5f52', polygonOffset: true, polygonOffsetFactor: -4 })));
marcas.add(...discos, ...anillos);
escena.add(marcas);

// ---------- Estado del banco ----------
let terreno = null, alturaEn = TERRENOS.terrazas, actor = null, animador = null;
let t = 0, reproduciendo = true;
const valor = id => Number($(id).value);
function rehacerTerreno() {
  if (terreno) { escena.remove(terreno); terreno.traverse(n => n.geometry?.dispose()); }
  alturaEn = TERRENOS[$('terreno').value];
  terreno = mallaTerreno($('terreno').value);
  escena.add(terreno);
  rehacerAnimacion();
}
function rehacerAnimacion() {
  actor = actorDe($('clip').value, valor('velocidad-marcha'), valor('salto-distancia'), valor('salto-altura'));
  animador = crearAnimadorArana({ THREE, obj: arana, actor, alturaEn });
  animador.configurar({ 'unidad.arana.zancada': valor('zancada'), 'unidad.arana.altura-paso': valor('altura-paso') });
  $('linea').max = String(actor.duracion);
  t = Math.min(t, actor.duracion);
}
for (const id of ['velocidad-marcha', 'zancada', 'altura-paso', 'salto-distancia', 'salto-altura']) {
  const salida = document.querySelector(`output[for="${id}"]`);
  const unidad = id === 'velocidad-marcha' ? ' m/s' : ' m';
  const mostrar = () => { salida.textContent = coma(valor(id), 2) + unidad; };
  mostrar();
  $(id).addEventListener('input', () => { mostrar(); rehacerAnimacion(); });
}
$('clip').addEventListener('change', () => { t = 0; rehacerAnimacion(); });
$('terreno').addEventListener('change', rehacerTerreno);
$('linea').addEventListener('input', () => { t = Number($('linea').value); });
function alternar() {
  reproduciendo = !reproduciendo;
  $('reproducir').textContent = reproduciendo ? '❚❚' : '▶';
  $('reproducir').setAttribute('aria-label', reproduciendo ? 'Pausa' : 'Reproducir');
}
$('reproducir').addEventListener('click', alternar);
addEventListener('keydown', e => { if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT') { e.preventDefault(); alternar(); } });
rehacerTerreno();

// ---------- Cuadro ----------
const seguido = new THREE.Vector3(), delta = new THREE.Vector3();
function poner(tiempo) {
  const q = poseEn(actor, tiempo);
  arana.position.set(q.x, alturaEn(q.x, q.y) + (q.z ?? 0), q.y);
  arana.rotation.y = giroDe(q.rumbo);
  animador.actualizar(tiempo, q);
  const plan = animador.plan;
  let apoyadas = 0;
  PATAS.forEach((_, j) => {
    const pie = pieEn(plan, j, tiempo);
    const [x, y] = pie.fase === 'apoyo' ? [pie.x, pie.y] : [pie.paso.x1, pie.paso.y1];
    if (pie.fase === 'apoyo') apoyadas++;
    discos[j].position.set(x, alturaEn(x, y) + .004, y);
    discos[j].material.color.set(COLOR[pie.fase]);
    const [ix, iy] = idealEn(plan, j, tiempo);
    anillos[j].position.set(ix, alturaEn(ix, iy) + .004, iy);
  });
  const fase = faseSalto(actor.saltos, tiempo);
  const texto = { agacha: 'Se agacha y estira las patas', aire: 'En el aire', recupera: 'Amortigua la caída' }[fase?.tipo]
    ?? (q.vel > 0 ? `Andando · ${apoyadas} patas apoyadas` : 'Quieta · se asienta');
  $('estado').textContent = `${$('clip').selectedOptions[0].text} · ${texto}`;
  return q;
}
let anterior = performance.now();
function cuadro(ahora) {
  const dt = Math.min(.1, (ahora - anterior) / 1000);
  anterior = ahora;
  if (reproduciendo) { t += dt * Number($('ritmo').value); if (t > actor.duracion) t = 0; }
  $('linea').value = String(t);
  $('reloj').textContent = coma(t) + ' s';
  const q = poner(t);
  marcas.visible = $('ver-ik').checked;
  if ($('seguir').checked) {
    seguido.set(q.x, alturaEn(q.x, q.y) + .3 + (q.z ?? 0) * .7, q.y);
    delta.subVectors(seguido, control.target).multiplyScalar(1 - Math.exp(-dt * 5));
    control.target.add(delta);
    camara.position.add(delta);
  }
  sol.target.position.copy(control.target);
  sol.position.copy(control.target).add(new THREE.Vector3(8, 14, 5));
  control.update();
  renderer.render(escena, camara);
  requestAnimationFrame(cuadro);
}
function ajustar() {
  const w = lienzo.clientWidth, h = lienzo.clientHeight;
  renderer.setSize(w, h, false);
  camara.aspect = w / h;
  camara.updateProjectionMatrix();
}
addEventListener('resize', ajustar);
ajustar();
window.banco = { ir: v => { t = v; }, pausar: () => { if (reproduciendo) alternar(); }, get t() { return t; }, get actor() { return actor; }, camara, control };
requestAnimationFrame(cuadro);
