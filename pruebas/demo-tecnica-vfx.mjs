import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { crearVFX } from '../Prototypes/Demo-Tecnica/js/vfx.js';
import { crearActores } from '../Prototypes/Demo-Tecnica/js/actores.js';
import { crearSucesos, DT } from '../Prototypes/Demo-Tecnica/js/sucesos.js';
import { montarEscena } from '../Prototypes/Demo-Tecnica/js/escena/montaje.js';

const vendor = new URL('../shared/vendor/three-r180/', import.meta.url);
const demo = new URL('../Prototypes/Demo-Tecnica/', import.meta.url);
registerHooks({ resolve(id, ctx, next) {
  return id === 'three' ? { url: new URL('three.module.min.js', vendor).href, shortCircuit: true } : next(id, ctx);
} });
const THREE = await import('three');
const { GLTFLoader } = await import(new URL('loaders/GLTFLoader.js', vendor));
const leer = f => readFile(new URL(f, demo));
const json = async f => JSON.parse(await leer(f));
const d = await json('escena.json');
const catalogo = await json('parametros.json');
const p = Object.fromEntries(Object.entries(catalogo.terminos).map(([k, v]) => [k, v.valor]));
const guion = crearSucesos(p, await json('planos.json'), d.unidades);
const archivos = ['escena.json', d.kit.colocaciones, 'vfx/explosion-tierra.json', 'vfx/explosion-aerea.json'];
const rutas = new Map();
for (const f of archivos) rutas.set(f, 'data:application/json;base64,' + (await leer(f)).toString('base64'));
const atlasEstela = { columnas: 16, filas: 4, cuadros: 16, orden: 'una fila por semilla',
  px: 256, fps: 16, duracion_s: 1, encuadre_m: 8, ancla: [.5, .5], bucle: false };
const bufEstela = 'data:application/json,' + encodeURIComponent(JSON.stringify(atlasEstela));
const atlasReales = new Map();
for (const nombre of ['explosion-tierra', 'explosion-aerea', 'incendio', 'estela']) {
  const meta = await json('vfx/' + nombre + '.json').catch(error => {
    if (error.code === 'ENOENT' && ['incendio', 'estela'].includes(nombre)) return null;
    throw error;
  });
  if (!meta) continue;
  const png = await leer('vfx/' + nombre + '.png').catch(error => {
    if (error.code === 'ENOENT' && ['incendio', 'estela'].includes(nombre)) return null;
    throw error;
  });
  if (!png) continue;
  assert.equal(png.toString('ascii', 12, 16), 'IHDR');
  assert.equal(png.readUInt32BE(16), meta.px * meta.columnas);
  assert.equal(png.readUInt32BE(20), meta.px * meta.filas);
  atlasReales.set('vfx/' + nombre + '.json', 'data:application/json,' + encodeURIComponent(JSON.stringify(meta)));
}
const ruta = f => rutas.get(f) ?? 'data:ausente';
const renderer = { shadowMap: {}, capabilities: { maxTextureSize: 4096, getMaxAnisotropy: () => 8 } };

globalThis.self = globalThis;
const loader = new GLTFLoader().register(() => ({ name: 'QA_vfx', loadTexture: async () => new THREE.Texture() }));
const cache = new Map();
function cargarGLB(f) {
  if (!cache.has(f)) {
    const dir = fileURLToPath(new URL('.', new URL(f, demo)));
    cache.set(f, leer(f).then(b => loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), dir)));
  }
  return cache.get(f);
}
const escena = new THREE.Scene();
const mundo = await montarEscena({ THREE, renderer, escena, parametros: p, ruta, cargarGLB });
const actores = crearActores({ THREE, mundo, guion, dt: DT });
actores.aplicar(p);
const opciones = { THREE, escena, mundo, sucesos: guion, dt: DT, renderer };
async function instancia(rutaAtlas) {
  const ancla = new THREE.Group();
  mundo.anclas.vfx.add(ancla);
  const efecto = await crearVFX({ ...opciones, ancla, ruta: rutaAtlas });
  efecto.aplicar(p);
  return { efecto, ancla };
}
const a = await instancia(ruta);
actores.actualizar(75); // Ya hay actores ocultos y pivotes animados al crear la segunda instancia.
const b = await instancia(ruta);
const conEstela = await instancia(f => f === 'vfx/estela.json' ? bufEstela : atlasReales.get(f) ?? ruta(f));
const conAtlas = await instancia(f => atlasReales.get(f) ?? ruta(f));

function visible(raiz) {
  const lista = [];
  raiz.traverseVisible(o => {
    if (o.isMesh || (o.isPointLight && o.intensity > 0)) lista.push(o);
  });
  return lista;
}
function estado({ ancla, efecto }) {
  ancla.updateMatrixWorld(true);
  return {
    conteo: efecto.medir(),
    objetos: visible(ancla).map(o => [
      o.userData.vocabulario, o.matrixWorld.toArray(),
      ...(o.isPointLight ? [o.intensity, o.distance] : []),
      ...(o.isInstancedMesh ? [Array.from(o.instanceMatrix.array.subarray(0, o.count * 16)),
        Array.from(o.geometry.attributes.datosVFX?.array.subarray(0, o.count * 4) ?? [])] : []),
      ...(o.material?.uniforms?.opacidad ? [o.material.uniforms.opacidad.value] : []),
    ]),
  };
}
const tiempos = [0, 28, 79, 101, 134, 179.9, 0];
for (const s of guion.sucesos) if (['impacto', 'derribo', 'detonacion', 'impacto-muralla'].includes(s.tipo)) {
  tiempos.push(s.paso * DT, s.paso * DT + .16, s.paso * DT + 2.2);
}
const estados = new Map();
for (const t of tiempos) {
  actores.actualizar(t);
  a.efecto.actualizar(t);
  estados.set(t, estado(a));
}
for (const t of tiempos.slice().reverse()) {
  actores.actualizar(t);
  b.efecto.actualizar(t);
  assert.deepEqual(estado(b), estados.get(t), 'mismo estado visible al buscar ' + t);
}

let min = Infinity, peor, roturas = 0, sueloMuestras = 0;
const v = new THREE.Vector3();
for (const s of guion.sucesos) {
  if (s.tipo !== 'derribo' && s.tipo !== 'detonacion') continue;
  const originales = new Set();
  mundo.unidades.get(s.unidad).traverse(o => { if (o.isMesh) originales.add(o.geometry); });
  const derribo = s.paso * DT;
  for (const edad of [.02, .29, .66, 1.12, 2, 5, 7.9]) {
    a.efecto.actualizar(derribo + edad);
    a.ancla.updateMatrixWorld(true);
    const fragmentos = visible(a.ancla).filter(o => o.userData.vocabulario === 'destruccion.piezas' && o.userData.unidad === s.unidad);
    assert.ok(fragmentos.length > 1, s.unidad + ' se separa en varias mallas');
    for (const o of fragmentos) {
      assert.ok(originales.has(o.geometry), s.unidad + ' conserva la malla del GLB');
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        const h = mundo.alturaEn(v.x, v.z);
        if (v.y - h < min) {
          min = v.y - h;
          peor = { unidad: s.unidad, edad, malla: o.name, vertice: v.toArray(), h, matriz: o.matrixWorld.toArray() };
        }
        sueloMuestras++;
      }
    }
  }
  roturas++;
}
assert.ok(min >= -.02, 'vértice bajo terreno: ' + JSON.stringify(peor));

const obus = guion.sucesos.find(s => s.tipo === 'disparo' && s.datos.arma === 'obus');
const tObus = obus.paso * DT + .8;
function cabeza(ancla) {
  return visible(ancla).find(o => o.userData.vocabulario === 'vfx.estela' && o.renderOrder === 3);
}
for (const x of [a, conEstela, conAtlas]) {
  x.efecto.actualizar(tObus);
  const matriz = new THREE.Matrix4();
  cabeza(x.ancla).getMatrixAt(0, matriz);
  assert.ok(matriz.elements[13] > mundo.alturaEn(matriz.elements[12], matriz.elements[14]) + 4, 'el obús sube en parábola');
  const traza = visible(x.ancla).find(o => o.userData.vocabulario === 'vfx.estela' && o.renderOrder === 1);
  assert.ok(traza.count > 1, 'estela visible también sin atlas');
}
const trazaAtlas = visible(conEstela.ancla).find(o => o.userData.vocabulario === 'vfx.estela' && o.renderOrder === 1);
assert.ok(trazaAtlas.geometry.attributes.datosVFX.getY(0) > 0, 'cuadros de atlas con una fila por semilla');

let quemaduras = 0, incendios = 0;
for (const s of guion.sucesos.filter(s => s.tipo === 'impacto-muralla')) {
  a.efecto.actualizar(s.paso * DT + .08);
  const visibles = visible(a.ancla);
  quemaduras = Math.max(quemaduras, visibles.filter(o => o.userData.vocabulario === 'vfx.quemadura').length);
  incendios = Math.max(incendios, visibles.find(o => o.userData.vocabulario === 'vfx.incendio')?.count ?? 0);
  for (const o of visibles.filter(o => o.isMesh && o.userData.vocabulario.startsWith('vfx.'))) {
    assert.equal(o.material.depthTest, true);
    assert.equal(o.material.depthWrite, false);
  }
}
assert.ok(quemaduras > 0 && incendios > 0, 'el asedio mancha e incendia la muralla');
assert.ok(a.ancla.getObjectByName('vfx.quemadura').geometry.attributes.position.count > 0, 'la quemadura usa los triángulos del muro');
if (atlasReales.has('vfx/incendio.json')) {
  const fuego = conAtlas.ancla.getObjectByName('vfx.incendio');
  const datos = fuego.geometry.attributes.datosVFX;
  for (const s of guion.sucesos.filter(s => s.tipo === 'impacto-muralla')) {
    conAtlas.efecto.actualizar(s.paso * DT + 1);
    if (fuego.count) break;
  }
  assert.ok(fuego.count && datos.getX(0) >= 0 && datos.getY(0) > 0, 'el incendio persistente usa cuadros del atlas horneado');
}

const tAire = guion.sucesos.find(s => s.tipo === 'derribo' && guion.porId.get(s.unidad).vuelo).paso * DT + .03;
a.efecto.actualizar(tAire);
// Feedback del autor (6 dic.): el dron estalla en el aire mientras se desarma; su impacto no repite la explosión en el suelo.
assert.ok(visible(a.ancla).some(o => o.userData.vocabulario === 'vfx.explosion-aerea' && o.count), 'el dron estalla en el aire');
assert.ok(!visible(a.ancla).some(o => o.userData.vocabulario === 'vfx.explosion-tierra' && o.count), 'sin explosión en el suelo');
const alta = a.efecto.medir();
a.efecto.aplicar({ ...p, 'calidad.render': 'media' });
a.efecto.actualizar(tAire);
assert.ok(a.efecto.medir().particulas < alta.particulas);
// Con una sola explosión ambas calidades caben en el tope de luces de «media».
assert.ok(a.efecto.medir().luces <= alta.luces);
assert.equal(a.efecto.medir().piezas, alta.piezas);
a.efecto.aplicar({ ...p, 'vfx.destello.intensidad': 0, 'destruccion.piezas.vida': .01 });
a.efecto.actualizar(tAire);
assert.equal(a.efecto.medir().luces, 0);
// Feedback del autor (6 dic.): tras hundirse las pequeñas solo quedan en el campo las piezas grandes,
// y donde se hundieron brota la materia reciclable.
a.efecto.actualizar(tAire + 2);
const minimo = p['destruccion.restos.tamano'];
const quedan = [];
a.ancla.traverseVisible(o => { if (o.userData.vocabulario === 'destruccion.piezas' && o.userData.tamano !== undefined) quedan.push(o.userData.tamano); });
assert.ok(quedan.length > 0 && quedan.every(t => t >= minimo), 'solo quedan las piezas grandes');
assert.equal(a.efecto.medir().piezas, quedan.length);
assert.ok(visible(a.ancla).some(o => o.userData.vocabulario === 'destruccion.materia'), 'queda materia reciclable');
a.efecto.aplicar({ ...p, 'destruccion.restos.tamano': 99, 'destruccion.piezas.vida': .01 });
a.efecto.actualizar(tAire + 2);
assert.equal(a.efecto.medir().piezas, 0, 'con un tamaño mínimo enorme todo se hunde');

for (const x of [a, b, conEstela, conAtlas]) {
  x.efecto.destruir();
  x.efecto.destruir();
  assert.equal(x.ancla.children.length, 0);
  assert.deepEqual(x.efecto.medir(), { particulas: 0, luces: 0, piezas: 0 });
}
console.log('Demo técnica · VFX deterministas, ' + roturas + ' roturas GLB, ' + sueloMuestras +
  ' vértices sobre terreno, estelas, quemaduras y calidad comprobadas.');
