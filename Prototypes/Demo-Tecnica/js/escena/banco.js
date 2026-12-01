import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { montarEscena } from './montaje.js';

const base = new URL('../../', import.meta.url);
const origen = /(^|\.)githack\.com$/.test(base.hostname) ? new URL(base.pathname, 'https://raw.githubusercontent.com') : base;
const ruta = relativa => new URL(relativa, origen).href;
const [catalogo, secuencia] = await Promise.all(['parametros.json', 'planos.json'].map(async f => (await fetch(ruta(f))).json()));
const ambiente = document.querySelector('#ambiente');
const parametros = () => ({
  ...Object.fromEntries(Object.entries(catalogo.terminos).map(([k, v]) => [k, v.valor])),
  ...catalogo.ambientes[ambiente.value]
});
const escena = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('canvas'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const loader = new GLTFLoader(), cache = new Map();
function cargarGLB(f) {
  if (!cache.has(f)) cache.set(f, loader.loadAsync(ruta(f)));
  return cache.get(f);
}
const obra = await montarEscena({ THREE, renderer, escena, ruta, cargarGLB, parametros: parametros() });
const camara = new THREE.PerspectiveCamera(36, 1, .06, 1600);
const control = new OrbitControls(camara, renderer.domElement);
control.maxPolarAngle = Math.PI * .49;
control.minDistance = .6;
const planos = secuencia.tramos.flatMap(t => t.planos);
const selector = document.querySelector('#plano');
for (const p of planos) selector.add(new Option(p.id, p.id));
function encuadrar() {
  const p = planos.find(p => p.id === selector.value) ?? planos[0];
  camara.fov = p.fov;
  if (p.sigue) {
    const unidad = [...obra.unidades.values()].find(u => u.userData.vocabulario === p.sigue);
    if (!unidad) return;
    control.target.copy(unidad.position);
    control.target.y += .45;
    camara.position.copy(unidad.position).add(new THREE.Vector3(-p.distancia, p.altura, p.distancia * .5));
  } else {
    control.target.fromArray(p.mira);
    camara.position.fromArray(p.posicion);
  }
  camara.updateProjectionMatrix();
  control.update();
}
function ajustar() {
  const { clientWidth: w, clientHeight: h } = renderer.domElement;
  renderer.setSize(w, h, false);
  camara.aspect = w / h;
  camara.updateProjectionMatrix();
}
selector.onchange = encuadrar;
ambiente.onchange = () => obra.aplicar(parametros());
window.addEventListener('resize', ajustar);
ajustar();
encuadrar();
const { instancias } = obra.medir();
document.querySelector('#estado').textContent = `${obra.unidades.size} unidades · ${instancias} instancias`;
let anterior = 0;
renderer.setAnimationLoop(ms => {
  obra.actualizar((ms - anterior) / 1000, ms / 1000);
  anterior = ms;
  renderer.render(escena, camara);
});
