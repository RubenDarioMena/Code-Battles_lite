// Code Battle · Maqueta — arranque, bucle y calidad. La escena la monta js/escena/montaje.js (Astra);
// la fábrica viva, js/fabrica-viva.js; el guion técnico, js/sucesos.js y js/actores.js.
// Contrato: docs/demo-tecnica/CONTRATO.md.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ruta, rutaRepo, leerJSON } from './ruta.js';
import { crearVocabulario, legible } from './vocabulario.js';
import { crearPanel } from './panel.js';
import { crearGuion, reloj } from './guion.js';
import { crearCamara } from './camara.js';
import { crearSenalar } from './senalar.js';
import { crearSucesos, DT } from './sucesos.js';
import { crearActores } from './actores.js';
import { crearRayos } from './rayo.js';
import { crearSingularidad } from './singularidad.js';
import { crearVFX } from './vfx.js';
import { leerRig } from '../../../paquetes/rig/index.js';

const $ = id => document.getElementById(id);
const lienzo = $('lienzo');

async function moduloOpcional(relativa) {
  // Si una pieza falla al cargar, la demo arranca sin ella. Sin sondeo HEAD: raw.githack responde 403 a HEAD.
  try {
    return await import(relativa);
  } catch (e) {
    console.info('Demo · sin', relativa, e.message);
    return null;
  }
}

const [parametros, planos, escenaJSON] = await Promise.all([
  leerJSON(ruta('parametros.json')), leerJSON(ruta('planos.json')), leerJSON(ruta('escena.json')).catch(() => null),
]);
const voc = crearVocabulario(parametros);
const guion = crearGuion(planos);
let p = voc.resueltos();

/** Valores efectivos para el motor y el montaje: el preset «media» recorta sombras y densidad (PLAN §8). */
function efectivos(v) {
  if (v['calidad.render'] !== 'media') return v;
  return { ...v, 'calidad.sombras.tamano': Math.min(1024, v['calidad.sombras.tamano'] ?? 1024), 'calidad.densidad-pixeles': Math.min(1, v['calidad.densidad-pixeles'] ?? 1) };
}

// ---------- Render ----------
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.AgXToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const escena = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(p['camara.fov'] ?? 30, 1, .2, 2500);
camara.position.set(200, 260, 330);
camara.lookAt(200, 0, 104);

const cargador = new GLTFLoader();
const cacheGLB = new Map();
/** Carga compartida por ruta relativa a la demo (o absoluta). */
function cargarGLB(relativa) {
  const url = /^(https?:|\/)/.test(relativa) ? relativa : ruta(relativa);
  if (!cacheGLB.has(url)) cacheGLB.set(url, cargador.loadAsync(url));
  return cacheGLB.get(url);
}

// ---------- Escena (Astra) y fábrica viva ----------
const anclasVacias = { fabrica: new THREE.Group(), vfx: new THREE.Group() };
let mundo = null, fabrica = null;
const montaje = await moduloOpcional('./escena/montaje.js');
if (montaje?.montarEscena) {
  try {
    mundo = await montaje.montarEscena({ THREE, renderer, escena, parametros: efectivos(p), ruta, rutaRepo, cargarGLB });
  } catch (e) {
    console.error('Demo · el montaje de la escena falló', e);
  }
}
if (!mundo) {
  escena.add(anclasVacias.fabrica, anclasVacias.vfx);
  anclasVacias.fabrica.position.set(103, 0, 22);
}
const anclas = mundo?.anclas ?? anclasVacias;
const viva = await moduloOpcional('./fabrica-viva.js');
if (viva?.montarFabricaViva) {
  try {
    fabrica = await viva.montarFabricaViva({ THREE, ancla: anclas.fabrica, cargarGLTFLoader: async () => GLTFLoader, cargarGLB, parametros: p, ruta, rutaRepo });
  } catch (e) {
    console.error('Demo · la fábrica viva falló', e);
  }
}

// ---------- Guion técnico: actores y sucesos ----------
/** Rig de la torreta esfera (mismo GLB y mapa de controles que Campaign-V2). Sin él, la torreta usa el animador simple. */
const rigs = {};
const glbTorreta = escenaJSON?.modelos?.['unidad.torreta']?.glb;
if (mundo && glbTorreta) {
  try {
    rigs['unidad.torreta'] = { rig: leerRig((await cargarGLB(glbTorreta)).parser.json),
      mapa: { raiz: 'TorretaObservacion', azimut: 'azimut', inclinacion: 'inclinacion', hojas: 'hojas', extension: 'extension' } };
  } catch (e) { console.info('Demo · torreta sin rig', e.message); }
}
/** Unidades de escena.json con su altura sobre el terreno (las que van sobre la muralla). */
const iniciales = () => (escenaJSON?.unidades ?? []).map(u => {
  const obj = mundo?.unidades?.get(u.id);
  return obj ? { ...u, z: Math.max(0, obj.position.y - mundo.alturaEn(u.x, u.y)) } : u;
});
let sucesos = null, actores = null, rayos = null, singularidad = null, vfx = null, firmaGuion = '';
/** VFX de la porción 4 (Sol): se montan de forma asíncrona y se descartan si el guion cambió entretanto. */
function montarVFX(s) {
  vfx?.destruir();
  vfx = null;
  crearVFX({ THREE, escena, ancla: anclas.vfx, mundo, sucesos: s, dt: DT, ruta, renderer })
    .then(n => { if (s !== sucesos) { n.destruir(); return; } vfx = n; n.aplicar(efectivos(p)); pedirCuadro(); })
    .catch(e => console.error('Demo · los VFX fallaron', e));
}
const firmaDe = v => JSON.stringify(Object.keys(v).filter(k => k.startsWith('unidad.') || k === 'vfx.singularidad.radio-final').sort().map(k => v[k]));
function rehacerGuion(v) {
  if (!mundo) return;
  const firma = firmaDe(v);
  if (firma === firmaGuion) return;
  firmaGuion = firma;
  sucesos = crearSucesos(v, planos, iniciales());
  actores = crearActores({ THREE, mundo, guion: sucesos, dt: DT, rigs });
  actores.aplicar(v);
  rayos?.destruir(); singularidad?.destruir();
  rayos = crearRayos({ THREE, ancla: anclas.vfx, sucesos, dt: DT, mundo });
  singularidad = crearSingularidad({ THREE, renderer, ancla: anclas.vfx, sucesos, dt: DT, mundo });
  rayos.aplicar(efectivos(v));
  singularidad?.aplicar(efectivos(v));
  montarVFX(sucesos);
}
rehacerGuion(p);

// ---------- Cámara, señalar y panel ----------
const cam = crearCamara({
  THREE, camara, lienzo, guion,
  alCambiarModo: modo => {
    $('camara').textContent = modo === 'guion' ? 'Guion' : 'Libre · volver';
    $('camara').setAttribute('aria-pressed', String(modo === 'libre'));
    pedirCuadro();
  },
});
cam.usarUnidades(mundo?.unidades);

const panel = crearPanel(voc, { contenedor: $('terminos'), filtro: $('filtro'), contador: $('n-cambios') });
function abrirVocabulario(si = true) {
  $('vocabulario').hidden = !si;
  $('abrir-vocabulario').setAttribute('aria-pressed', String(si));
}
function mostrarFicha({ clave, objeto }) {
  const t = voc.terminos[clave];
  $('ficha-nombre').textContent = objeto?.userData?.nombre ?? objeto?.name ?? clave;
  $('ficha-clave').textContent = clave;
  abrirVocabulario(true);
  const hayFila = panel.mostrar(clave);
  $('ficha-describe').textContent = t?.describe
    ?? (clave === 'desconocido' ? 'Objeto sin clave en el Vocabulario.'
      : hayFila ? 'Sus parámetros están resaltados en el panel.'
        : `Sin parámetros propios en parametros.json; el panel muestra su grupo «${clave.split('.')[0]}».`);
  $('ficha').hidden = false;
}
const senalar = crearSenalar({
  THREE, camara, lienzo, pista: $('pista'),
  raices: () => [mundo?.raiz ?? escena, anclas.fabrica].filter(Boolean),
  alElegir: mostrarFicha,
});

// ---------- Parámetros del motor ----------
let ratioActual = 0;
function aplicarMotor(v) {
  const e = efectivos(v);
  const ratio = Math.min(devicePixelRatio || 1, e['calidad.densidad-pixeles'] ?? 1.5);
  if (ratio !== ratioActual) { ratioActual = ratio; renderer.setPixelRatio(ratio); redimensionar(); }
  if (!mundo) {
    renderer.toneMappingExposure = v['luz.exposicion'] ?? 1;
    if (v['cielo.fondo']) escena.background = new THREE.Color(v['cielo.fondo']);
  }
  guion.bucle = v['guion.bucle'] ?? true;
  cam.aplicar(v);
  $('titulo').textContent = v['interfaz.titulo'] ?? 'Code Battle · Maqueta';
  document.title = $('titulo').textContent;
  const raiz = document.documentElement.style;
  if (v['interfaz.papel.color']) raiz.setProperty('--papel', v['interfaz.papel.color']);
  if (v['interfaz.tinta.color']) raiz.setProperty('--tinta', v['interfaz.tinta.color']);
  if (v['cielo.fondo']) raiz.setProperty('--fondo', v['cielo.fondo']);
}
voc.alCambiar(v => {
  p = v;
  aplicarMotor(v);
  mundo?.aplicar?.(efectivos(v)); // el montaje lleva sol, sombras, exposición, fondo y materiales
  fabrica?.aplicar?.(v);
  rehacerGuion(v);
  actores?.aplicar(v);
  rayos?.aplicar(efectivos(v));
  singularidad?.aplicar(efectivos(v));
  vfx?.aplicar(efectivos(v));
  $('ambiente').value = voc.ambiente();
  pedirCuadro();
});

// ---------- Chips flotantes (id de cada unidad) ----------
const chips = new Map();
const v3 = new THREE.Vector3();
// Los chips se ocultan si la muralla tapa a su unidad (pedido de Astra, segunda pasada). Rayo de cámara a la unidad
// contra las mallas de muralla: ~0,4 ms para 46 unidades gracias a las esferas envolventes.
const rayoChip = new THREE.Raycaster(), dirChip = new THREE.Vector3();
let tapan = null;
function tapada(o) {
  tapan ??= mundo.raiz.children.filter(c => /^muralla\./.test(c.userData?.vocabulario ?? ''));
  o.getWorldPosition(dirChip);
  dirChip.y += 1;
  dirChip.sub(camara.position);
  const dist = dirChip.length();
  rayoChip.set(camara.position, dirChip.divideScalar(dist));
  rayoChip.far = dist;
  return rayoChip.intersectObjects(tapan, false).length > 0;
}
function actualizarChips() {
  const unidades = mundo?.unidades;
  if (!unidades) return;
  const escala = p['unidad.chips.escala'] ?? 1;
  const w = lienzo.clientWidth, h = lienzo.clientHeight;
  for (const [id, o] of unidades) {
    let chip = chips.get(id);
    if (!chip) {
      chip = document.createElement('span');
      chip.className = 'chip';
      $('chips').append(chip);
      chips.set(id, chip);
    }
    const texto = o.userData?.chip ?? id.toUpperCase();
    if (chip.textContent !== texto) chip.textContent = texto;
    o.getWorldPosition(v3);
    const dist = v3.distanceTo(camara.position);
    v3.y += o.userData?.alturaChip ?? 2.2;
    v3.project(camara);
    const visible = o.visible && v3.z > -1 && v3.z < 1 && dist < 60 * escala && !tapada(o);
    if (chip.hidden !== !visible) chip.hidden = !visible;
    if (!visible) continue;
    chip.style.left = ((v3.x + 1) / 2 * w).toFixed(1) + 'px';
    chip.style.top = ((1 - v3.y) / 2 * h).toFixed(1) + 'px';
    const tam = (0.72 * escala).toFixed(2) + 'rem';
    if (chip.style.fontSize !== tam) chip.style.fontSize = tam;
  }
}

// ---------- Interfaz ----------
let ancho = 0, alto = 0;
function redimensionar() {
  const w = innerWidth, h = innerHeight;
  if (w === ancho && h === alto && renderer.getPixelRatio() === ratioActual && lienzo.width === Math.floor(w * ratioActual)) return;
  ancho = w; alto = h;
  renderer.setSize(w, h, false);
  camara.aspect = w / h;
  camara.updateProjectionMatrix();
  pedirCuadro();
}
addEventListener('resize', () => { ancho = 0; redimensionar(); });

function pausar(si = !guion.pausado) {
  if (!si && guion.t >= guion.duracion) guion.ir(0); // reproducir al final empieza de nuevo
  guion.pausado = si;
  $('reproducir').textContent = si ? '▶' : '❚❚';
  $('reproducir').setAttribute('aria-label', si ? 'Reproducir' : 'Pausa');
  $('reproducir').title = si ? 'Reproducir (espacio)' : 'Pausa (espacio)';
  pedirCuadro();
}
guion.alSuceso(tipo => { if (tipo === 'fin') pausar(true); pedirCuadro(); });
$('reproducir').addEventListener('click', () => pausar());
$('velocidad').addEventListener('change', e => { guion.velocidad = Number(e.target.value); });
$('linea').max = guion.duracion;
$('linea').addEventListener('input', e => guion.ir(Number(e.target.value)));
$('camara').addEventListener('click', () => cam.alternar());
for (const a of voc.ambientes()) $('ambiente').append(new Option(a[0].toUpperCase() + a.slice(1), a));
$('ambiente').value = voc.ambiente();
$('ambiente').addEventListener('change', e => voc.poner('ambiente.activo', e.target.value));
function alternarSenalar(si = !senalar.activo) {
  senalar.activo = si;
  $('senalar').setAttribute('aria-pressed', String(si));
}
$('senalar').addEventListener('click', () => alternarSenalar());
$('abrir-vocabulario').addEventListener('click', () => abrirVocabulario($('vocabulario').hidden));
for (const b of document.querySelectorAll('[data-cerrar]')) {
  b.addEventListener('click', () => {
    if (b.dataset.cerrar === 'vocabulario') abrirVocabulario(false); else $(b.dataset.cerrar).hidden = true;
  });
}
$('copiar').addEventListener('click', async () => {
  const texto = voc.textoCambios() || '(sin cambios)';
  try { await navigator.clipboard.writeText(texto); $('copiar').firstChild.textContent = 'Copiado '; }
  catch { prompt('Copia los cambios:', texto); }
  setTimeout(() => { $('copiar').firstChild.textContent = 'Copiar cambios '; }, 1400);
});
$('deshacer').addEventListener('click', () => voc.deshacer());
addEventListener('keydown', e => {
  // Los controles enfocados conservan su tecla (Espacio activa botones y resúmenes).
  if (e.target.closest?.('input, select, textarea, button, summary, a, [contenteditable]')) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === ' ') { e.preventDefault(); pausar(); }
  else if (e.key === 'c' || e.key === 'C') cam.alternar();
  else if (e.key === 's' || e.key === 'S') alternarSenalar();
  else if (e.key === 'v' || e.key === 'V') abrirVocabulario($('vocabulario').hidden);
  else if (e.key === 'Escape') { alternarSenalar(false); $('ficha').hidden = true; }
});

// ---------- Bucle ----------
// Se dibuja solo si algo cambió: guion en marcha, cámara movida, parámetros, tamaño o gesto.
let pendiente = true;
function pedirCuadro() { pendiente = true; }
lienzo.addEventListener('pointermove', pedirCuadro);
lienzo.addEventListener('wheel', pedirCuadro, { passive: true });

aplicarMotor(p);
redimensionar();
$('carga').hidden = true;
if (!mundo) $('tramo').textContent = 'Escena pendiente (js/escena/montaje.js)';
let anterior = performance.now(), cuadros = 0, ventana = anterior, tramoMostrado = null, relojMostrado = '', fpsMostrado = '';
const matrizPrevia = new THREE.Matrix4();
const PASO_MAX = 1 / 20;
function cuadro(ahora) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(PASO_MAX, (ahora - anterior) / 1000);
  anterior = ahora;
  const dg = guion.avanzar(dt * (p['guion.velocidad'] ?? 1));
  cam.actualizar();
  camara.updateMatrixWorld();
  const camaraMovida = !camara.matrixWorld.equals(matrizPrevia);
  if (!(dg > 0 || camaraMovida || pendiente)) return;
  pendiente = false;
  matrizPrevia.copy(camara.matrixWorld);

  actores?.actualizar(guion.t);
  vfx?.actualizar(guion.t);
  rayos?.actualizar(guion.t);
  singularidad?.actualizar(guion.t);
  mundo?.actualizar?.(dg, guion.t);
  fabrica?.actualizar?.(dg, guion.t);
  if (!singularidad?.render(escena, camara)) renderer.render(escena, camara);
  senalar.actualizar(ahora);
  actualizarChips();

  if (Number($('linea').value) !== guion.t) $('linea').value = guion.t;
  const r = reloj(guion.t);
  if (r !== relojMostrado) { relojMostrado = r; $('reloj').textContent = r; }
  const tramo = guion.tramo();
  if (mundo && tramo !== tramoMostrado) { tramoMostrado = tramo; $('tramo').textContent = tramo.describe; }
  cuadros++;
  if (ahora - ventana >= 500) {
    const f = Math.round(cuadros * 1000 / (ahora - ventana)) + ' fps';
    if (f !== fpsMostrado) { fpsMostrado = f; $('fps').textContent = f; }
    cuadros = 0;
    ventana = ahora;
  }
}
requestAnimationFrame(cuadro);

// Depuración y pruebas de navegador.
window.demo = {
  THREE, escena, camara, renderer, voc, guion, cam, senalar, legible,
  get mundo() { return mundo; }, get fabrica() { return fabrica; }, get sucesos() { return sucesos; }, get actores() { return actores; }, get rayos() { return rayos; }, get singularidad() { return singularidad; }, get vfx() { return vfx; },
  pedirCuadro,
};

if (new URLSearchParams(location.search).has('aceptacion')) import('./aceptacion.js');
