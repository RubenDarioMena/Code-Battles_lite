import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../shared/vendor/three-r180/three.module.min.js';
import { crearFabricaCV2 } from '../paquetes/vista-3d/index.js';
import { montarFabricaViva } from '../Prototypes/Demo-Tecnica/js/fabrica-viva.js';

const prohibidos = [];
const prohibir = nombre => class {
  constructor() { prohibidos.push(nombre); throw new Error(nombre); }
};
const threeExterno = { ...THREE, ...Object.fromEntries(['WebGLRenderer', 'Scene', 'PerspectiveCamera', 'DirectionalLight', 'HemisphereLight'].map(nombre => [nombre, prohibir(nombre)])) };
const ancla = new THREE.Group(), ajeno = new THREE.Group();
ancla.position.set(103, 4, 22);
ancla.add(ajeno);
const vista = crearFabricaCV2({ escena: null, seleccionadas: new Set() }, {
  THREE: threeExterno, montarEn: ancla, altoLosa: .8,
  mapa: { losa: { x0: 70, x1: 103, y0: 42, y1: 62 }, pasillo: { x0: 72, x1: 102, y0: 49, y1: 54 } }, reglas: {},
});
assert.equal(vista.planta.parent, ancla);
assert.deepEqual(vista.planta.position.toArray(), [0, 0, 0]);
const losa = vista.planta.children.find(objeto => objeto.userData.losa);
assert.deepEqual([losa.position.x, losa.position.z], [86.5, 52]);
assert.ok(Math.abs(losa.position.y + losa.scale.y / 2 - .8) < 1e-9);
for (const grupo of vista.planta.children.filter(objeto => objeto.isGroup)) assert.equal(grupo.position.y, .8);
let disposiciones = 0;
losa.geometry.addEventListener('dispose', () => disposiciones++);
vista.destruir();
assert.equal(disposiciones, 1);
assert.deepEqual(ancla.children, [ajeno]);

const urlPlantas = new URL('../Prototypes/Campaign-V2/datos/plantas-demo.json', import.meta.url);
const datos = await readFile(urlPlantas, 'utf8');
const fetchOriginal = globalThis.fetch;
const fabricaEn = (ancla, velocidad) => montarFabricaViva({
  THREE: threeExterno, ancla, parametros: velocidad,
  cargarGLTFLoader() { throw new Error('El modo externo no carga el paisaje'); },
});
const medirEstado = fabrica => fabrica.medir({ estado: true });
try {
  globalThis.fetch = async url => {
    assert.equal(url.href, urlPlantas.href);
    return new Response(datos);
  };
  const parametros = { 'fabrica.velocidad': 1 };
  const primera = await fabricaEn(ancla, parametros);
  const segunda = await fabricaEn(new THREE.Group(), { 'fabrica.velocidad': 2 });
  const inicial = medirEstado(primera).estado;
  assert.equal(inicial.hito, 6);
  assert.deepEqual(inicial.unidades.map(unidad => unidad.id), JSON.parse(datos).hitos.h6.fabrica.unidades.map(unidad => unidad.id));
  const ids = new Set();
  ancla.children[1].traverse(objeto => {
    assert.match(objeto.userData.vocabulario, /^fabrica\./);
    ids.add(objeto.userData.vocabulario);
  });
  for (const clave of ['fabrica.losa', 'fabrica.prensa', 'fabrica.robot.bot-01', 'fabrica.tarima']) assert.ok(ids.has(clave), clave);
  assert.ok(primera.medir().triangulos > 0 && primera.medir().mallas > 0);

  let tarimaEnMovimiento = false;
  for (let cuadro = 0; cuadro < 600; cuadro++) {
    primera.actualizar(.1, cuadro / 10);
    segunda.actualizar(.025, cuadro / 20);
    segunda.actualizar(.025, cuadro / 20 + .025);
    if (!tarimaEnMovimiento) tarimaEnMovimiento = medirEstado(primera).estado.tarimas.some(tarima => tarima.en === 'FRK-01');
  }
  const alMinuto = medirEstado(primera);
  assert.equal(alMinuto.pasos, 1200);
  assert.equal(alMinuto.vueltas, 0);
  assert.deepEqual(alMinuto.estado, medirEstado(segunda).estado);
  assert.ok(alMinuto.estado.producidos.shell > 0 && alMinuto.estado.producidos.nose > inicial.producidos.nose);
  assert.ok(alMinuto.estado.unidades.find(unidad => unidad.id === 'BOT-01').st.metros > 0);
  assert.ok(tarimaEnMovimiento);

  const pausa = { 'fabrica.velocidad': 0 };
  primera.aplicar(pausa);
  primera.actualizar(30, 90);
  assert.equal(primera.medir().pasos, 1200);
  primera.aplicar(parametros);
  primera.actualizar(30, 120);
  assert.equal(primera.medir().vueltas, 1);
  assert.equal(primera.medir().pasos, 0);
  assert.deepEqual(medirEstado(primera).estado, inicial);
  primera.actualizar(60, 180);
  assert.deepEqual(medirEstado(primera).estado, alMinuto.estado);
  primera.destruir();
  segunda.destruir();
  assert.deepEqual(ancla.children, [ajeno]);
  assert.deepEqual(prohibidos, []);
} finally {
  globalThis.fetch = fetchOriginal;
}
console.log('Demo técnica · fábrica externa sin renderer; H6 produce y mueve tarimas, determinista a 60 s y con reinicio a 90 s.');
