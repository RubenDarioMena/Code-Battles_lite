// QA geométrica sin WebGL. Node 22.15+. GLTFLoader lee mallas y animaciones
// reales. Las imágenes y la rasterización pertenecen a la prueba de navegador.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
const vendor = new URL('../../../../shared/vendor/three-r180/', import.meta.url);
registerHooks({ resolve(id, ctx, next) {
  return id === 'three' ? { url: new URL('three.module.min.js', vendor).href, shortCircuit: true } : next(id, ctx);
} });
const THREE = await import('three');
const { GLTFLoader } = await import(new URL('loaders/GLTFLoader.js', vendor));
const { montarEscena } = await import('./montaje.js');
const raizDemo = new URL('../../', import.meta.url);
const json = async ruta => JSON.parse(await readFile(new URL(ruta, raizDemo), 'utf8'));
const d = await json('escena.json'), catalogo = await json('parametros.json');
const datos = new Map();
for (const f of ['escena.json', d.kit.colocaciones]) datos.set(f, 'data:application/json,' + encodeURIComponent(JSON.stringify(await json(f))));
globalThis.self = globalThis;
const loader = new GLTFLoader().register(() => ({
  name: 'QA_geometria_local', loadTexture: async () => new THREE.Texture()
}));
async function cargarGLB(f) {
  const url = new URL(f, raizDemo);
  const b = await readFile(url);
  return loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), fileURLToPath(new URL('.', url)));
}
const escena = new THREE.Scene();
const p = Object.fromEntries(Object.entries(catalogo.terminos).map(([k, v]) => [k, v.valor]));
const renderer = { shadowMap: {}, capabilities: { maxTextureSize: 4096, getMaxAnisotropy: () => 8 } };
const obra = await montarEscena({ THREE, renderer, escena, parametros: p, ruta: f => datos.get(f), cargarGLB });
const { raiz, sol, alturaEn, unidades, plantillas, anclas } = obra;
assert.equal(raiz.parent, escena);
assert.equal(anclas.fabrica.position.x, 103);
assert.equal(anclas.fabrica.position.z, 22);
const terrenos = [], sombras = [];
raiz.traverse(n => {
  if (n.isLight && n.castShadow) sombras.push(n);
  if (!n.isMesh) return;
  assert(n.userData.vocabulario && n.castShadow && n.receiveShadow, n.name);
  if (n.name.startsWith('terreno-')) terrenos.push(n);
});
assert.deepEqual(sombras, [sol]);
assert.equal(terrenos.length, 16);
assert.equal(obra.medir().instancias, 1296);
assert.equal(unidades.size, 9);
assert.equal(plantillas.size, 9);
const ray = new THREE.Raycaster();
ray.ray.direction.set(0, -1, 0);
escena.updateMatrixWorld(true);
function alturaPorRayo(x, z) {
  ray.ray.origin.set(x, 100, z);
  const hit = ray.intersectObjects(terrenos, false)[0];
  assert(hit, `Sin terreno en ${x}, ${z}`);
  return hit.point.y;
}
let errorAltura = 0;
for (let i = 1; i <= 192; i++) {
  const x = (i * 83.7) % 400, z = (i * 43.3) % 208;
  errorAltura = Math.max(errorAltura, Math.abs(alturaEn(x, z) - alturaPorRayo(x, z)));
}
assert(errorAltura < .0001, `Altura: ${errorAltura}`);
const v = new THREE.Vector3(), matriz = new THREE.Matrix4();
let errorApoyos = 0;
raiz.traverse(n => {
  if (!n.isInstancedMesh) return;
  const pos = n.geometry.attributes.position;
  const indices = n.geometry.userData.verticesApoyo ?? Array.from({ length: pos.count }, (_, i) => i)
    .filter(i => pos.getY(i) < n.geometry.boundingBox.min.y + .005);
  for (let j = 0; j < n.count; j++) {
    n.getMatrixAt(j, matriz);
    for (const i of indices) {
      v.fromBufferAttribute(pos, i).applyMatrix4(matriz);
      errorApoyos = Math.max(errorApoyos, Math.abs(v.y - alturaEn(v.x, v.z)));
    }
  }
});
assert(errorApoyos < .02, `Apoyo del decorado o la muralla: ${errorApoyos}`);
for (const u of d.unidades) {
  const obj = unidades.get(u.id), copia = plantillas.get(u.clave)();
  assert.notEqual(obj.children[0], copia.children[0]);
  let menor = Infinity;
  obj.traverse(n => {
    if (!n.isMesh) return;
    const pos = n.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(n.matrixWorld);
      menor = Math.min(menor, v.y - alturaEn(v.x, v.z));
    }
  });
  console.log(`${u.id}: altura libre ${menor.toFixed(4)} m`);
  assert(Math.abs(menor - (u.pose ? p[u.pose.altura] : 0)) <= .02, u.id);
}
for (const [id, nodos] of Object.entries({
  'oruga-1': ['proa','centro','popa','motor','arma','electronica','oruga-izq','oruga-der','oruga_i','oruga_d'],
  'dron-1': ['rotor_1','rotor_2','rotor_3','rotor_4'],
  'tanque-1': ['torreta','elevacion','boca'], 'whl-1': ['aro','nucleo','iman_1','iman_2','pata_i1','rodilla_d2']
})) for (const n of nodos) assert(unidades.get(id).getObjectByName(n), n);
const transporte = unidades.get('transporte-1');
assert.equal(transporte.animations[0].name, 'ciclo');
assert.equal(transporte.animations[0].duration, 2);
const mixer = new THREE.AnimationMixer(transporte);
mixer.clipAction(transporte.animations[0]).play();
mixer.update(.75);
obra.aplicar({ ...p, ...catalogo.ambientes.noche, 'maqueta.decorado.densidad': 0 });
assert.equal(obra.medir().instancias, 28);
assert.equal(sol.intensity, catalogo.ambientes.noche['luz.sol.intensidad']);
obra.aplicar(p);
obra.actualizar(1 / 60, .75);
console.log({ ...obra.medir(), errorAltura, errorApoyos });
if (process.argv.includes('--con-fabrica')) {
  const { montarFabricaViva } = await import('../fabrica-viva.js');
  const estado = await json('../Campaign-V2/datos/plantas-demo.json');
  const viva = await montarFabricaViva({
    THREE, ancla: anclas.fabrica, parametros: p,
    rutaRepo: () => 'data:application/json,' + encodeURIComponent(JSON.stringify(estado))
  });
  const u = unidades.get('transporte-1'), base = u.position.y;
  obra.actualizar(1/60, 1);
  const losa = anclas.fabrica.getObjectByProperty('isMesh', true);
  assert(losa && u.position.y > base);
  const pie = new THREE.Box3().setFromObject(u, true).min.y;
  const rayo = new THREE.Raycaster(new THREE.Vector3(u.position.x, 100, u.position.z), new THREE.Vector3(0, -1, 0));
  escena.updateMatrixWorld(true);
  const choque = rayo.intersectObject(anclas.fabrica, true).find(h => h.object.userData.vocabulario === 'fabrica.losa');
  assert(choque && Math.abs(pie - choque.point.y) < .02);
  viva.destruir();
  obra.actualizar(1/60, 2);
  assert(Math.abs(u.position.y - base) < .00001);
  console.log('H6 montado y retirado. Pie del transporte sobre la losa a', pie.toFixed(3), 'm.');
}
