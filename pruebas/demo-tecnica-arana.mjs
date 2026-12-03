// Araña de la demo técnica: IK de las patas, marcha planificada y salto hacia delante (js/arana/).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { dosHuesos, puntaDosHuesos, resolverPata, puntaPata } from '../Prototypes/Demo-Tecnica/js/arana/ik.js';
import { PATAS, GRUPO, planearMarcha, pieEn, faseSalto } from '../Prototypes/Demo-Tecnica/js/arana/marcha.js';
import { crearSucesos, poseEn, SALTO } from '../Prototypes/Demo-Tecnica/js/sucesos.js';

const vendor = new URL('../shared/vendor/three-r180/', import.meta.url);
const demo = new URL('../Prototypes/Demo-Tecnica/', import.meta.url);
registerHooks({ resolve(id, ctx, next) {
  return id === 'three' ? { url: new URL('three.module.min.js', vendor).href, shortCircuit: true } : next(id, ctx);
} });
const THREE = await import('three');
const { GLTFLoader } = await import(new URL('loaders/GLTFLoader.js', vendor));
const { crearAnimadorArana, leerEsqueleto, apoyosArana, registrarArana } = await import('../Prototypes/Demo-Tecnica/js/arana/animador.js');

// ---------- 1. IK analítico ----------
{
  const reposo = dosHuesos(.29, .42, .4068, -.248);
  assert.ok(Math.abs(reposo.rodilla * 180 / Math.PI + 97.9) < .5, 'el IK reproduce la rodilla de reposo del GLB');
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const pata = { cadera: [.19, .278, -.062], giroReposo: .176, desvio: .035, l1: .29, l2: .42, holgura: 1.2 };
  for (let i = 0; i < 500; i++) {
    const [dx, dy] = [.2 + azar() * .45, -.45 + azar() * .5];
    if (Math.hypot(dx, dy) > .7 || Math.hypot(dx, dy) < .15) continue;
    const r = dosHuesos(.29, .42, dx, dy), [x, y] = puntaDosHuesos(.29, .42, r.femur, r.rodilla);
    assert.ok(r.alcanza && Math.hypot(x - dx, y - dy) < 1e-9, 'dos huesos alcanza el objetivo');
    assert.ok(r.rodilla < 0 && Math.sin(r.femur) * .29 > dy, 'rodilla doblada hacia arriba');
    const ang = .176 + (azar() - .5) * 1.6, rad = .035 + dx;
    const objetivo = [.19 + rad * Math.cos(ang), .278 + dy, -.062 - rad * Math.sin(ang)];
    const sol = resolverPata(pata, objetivo), punta = puntaPata(pata, sol);
    assert.ok(Math.hypot(...punta.map((v, k) => v - objetivo[k])) < 1e-9, 'la pata completa alcanza el objetivo');
  }
  const lejos = resolverPata(pata, [3, 0, 0]);
  assert.equal(lejos.alcanza, false, 'un objetivo inalcanzable se marca');
}

// ---------- 2. El GLB y su esqueleto ----------
globalThis.self = globalThis;
const loader = new GLTFLoader().register(() => ({ name: 'QA_arana', loadTexture: async () => new THREE.Texture() }));
const bin = await readFile(new URL('modelos/arana.glb', demo));
const gltf = await loader.parseAsync(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength), '');
/** Como montaje.js: un grupo con el GLB apoyado en y = 0. */
function plantilla() {
  const base = new THREE.Group(), fuente = gltf.scene.clone(true);
  fuente.position.y -= new THREE.Box3().setFromObject(fuente, true).min.y;
  base.add(fuente);
  return base;
}
const esq = leerEsqueleto(THREE, plantilla());
assert.equal(esq.patas.length, 8, 'ocho patas con coxa, fémur, rodilla y pie');
for (const p of esq.patas) {
  assert.ok(Math.abs(p.datos.l1 - .29) < 1e-3 && Math.abs(p.datos.l2 - .42) < 1e-3, `largos de ${p.id}`);
  assert.ok(Math.abs(p.femur.position.y) < 1e-6 && Math.abs(p.rodilla.position.y) < 1e-6 && Math.abs(p.pie.position.y) < 1e-6, `cadena alineada en ${p.id}`);
}
const pies = esq.patas.map(p => p.apoyo);

// ---------- 3. Marcha y salto sobre terrenos de prueba ----------
const V = .9, H = 1 / 60;
function rutaBanco() {
  const pts = [[0, 0], [8, 0], [8, 6], [8, 6, 1.5], [14, 6]];
  const puntos = [{ t: 1, x: 0, y: 0 }];
  let t = 1;
  for (const [x, y, espera = 0] of pts.slice(1)) {
    const u = puntos[puntos.length - 1];
    t += Math.hypot(x - u.x, y - u.y) / V;
    puntos.push({ t, x, y });
    if (espera) puntos.push({ t: t += espera, x, y });
  }
  const dur = Math.sqrt(8 * .9 / 9.81), tS = t + SALTO.asentar + SALTO.agacharse;
  puntos.push({ t: tS, x: 14, y: 6 }, { t: tS + dur, x: 17.5, y: 6 });
  return { id: 'banco', clave: 'unidad.arana', nace: 0, muere: 1e9, puntos,
    saltos: [{ t: tS, dur, altura: .9, agacharse: SALTO.agacharse, recuperar: SALTO.recuperar }] };
}
const actor = rutaBanco();
const salto = actor.saltos[0];
const plan = planearMarcha(actor, pies);
assert.equal(JSON.stringify(planearMarcha(actor, pies).pasos), JSON.stringify(plan.pasos), 'la marcha horneada es determinista');
for (let t = 0; t < salto.t + salto.dur + 2; t += H) {
  const estados = PATAS.map((id, j) => pieEn(plan, j, t));
  const fase = faseSalto(actor.saltos, t);
  if (fase?.tipo === 'aire') assert.ok(estados.every(e => e.fase === 'aire'), `todas las patas al aire en el vuelo (${t.toFixed(2)})`);
  else {
    assert.ok(estados.filter(e => e.fase === 'apoyo').length >= 4, `al menos cuatro apoyos andando (${t.toFixed(2)})`);
    const enPaso = [0, 1].map(g => estados.some((e, j) => e.fase === 'paso' && GRUPO[PATAS[j]] === g));
    assert.ok(!(enPaso[0] && enPaso[1]), `los dos grupos del tetrápodo no vuelan a la vez (${t.toFixed(2)})`);
  }
  if (fase?.tipo === 'agacha' || fase?.tipo === 'recupera') assert.ok(estados.every(e => e.fase !== 'paso'), 'quieta al agacharse y al amortiguar');
}
const pasosPorPata = plan.pasos.map(l => l.filter(p => !p.aire).length);
assert.ok(Math.min(...pasosPorPata) >= 40 && Math.max(...pasosPorPata) - Math.min(...pasosPorPata) <= 2, `pasos repartidos: ${pasosPorPata}`);

const TERRENOS = {
  ondulado: (x, y) => .22 * Math.sin(x * .8) * Math.cos(y * .6) + .05 * x,
  // Como la maqueta de papel: terrazas planas con escalones verticales de 0,45 m.
  terrazas: (x, y) => .45 * Math.floor((x + .3 * y) / 2.6),
};
const giroDe = r => -r - Math.PI / 2;
for (const [nombre, alturaEn] of Object.entries(TERRENOS)) {
  const obj = plantilla(), raiz = new THREE.Group();
  raiz.add(obj);
  const anim = crearAnimadorArana({ THREE, obj, actor, alturaEn });
  registrarArana(obj, anim);
  const poner = t => {
    const q = poseEn(actor, t);
    obj.position.set(q.x, alturaEn(q.x, q.y) + (q.z ?? 0), q.y);
    obj.rotation.y = giroDe(q.rumbo);
    anim.actualizar(t, q);
    return q;
  };
  const anterior = new Map();
  let medidas = 0, cima = 0;
  const cuerpo = obj.getObjectByName('cuerpo'), w = new THREE.Vector3();
  for (let t = 0; t < salto.t + salto.dur + 2; t += H) {
    const q = poner(t);
    for (const pie of apoyosArana(obj)) {
      medidas++;
      assert.ok(Math.abs(pie.base - alturaEn(pie.x, pie.z)) < .002, `${nombre}: pie ${pie.pata} sobre el suelo en ${t.toFixed(2)} (${pie.base - alturaEn(pie.x, pie.z)})`);
      const clave = pie.pata + ':' + pie.objetivo.join(',');
      const antes = anterior.get(pie.pata);
      if (antes?.clave === clave) assert.ok(Math.hypot(pie.x - antes.x, pie.z - antes.z, pie.base - antes.base) < .002, `${nombre}: el pie ${pie.pata} no resbala`);
      anterior.set(pie.pata, { clave, x: pie.x, z: pie.z, base: pie.base });
    }
    if (faseSalto(actor.saltos, t)?.tipo === 'aire') {
      assert.equal(apoyosArana(obj).length, 0, `${nombre}: sin apoyos en el vuelo`);
      cuerpo.getWorldPosition(w);
      cima = Math.max(cima, w.y - alturaEn(q.x, q.y));
    }
  }
  assert.ok(medidas > 6000, `${nombre}: apoyos medidos`);
  assert.ok(cima > .75, `${nombre}: el cuerpo sube en el salto (${cima.toFixed(2)} m)`);
  // Saltar en la línea de tiempo da la misma pose que llegar reproduciendo.
  const leer = () => { const out = []; obj.traverse(n => out.push(...n.quaternion.toArray(), ...n.position.toArray())); return out; };
  poner(salto.t - .1); const directa = leer();
  for (let t = salto.t - 2; t <= salto.t - .1; t += H) poner(t);
  poner(salto.t - .1);
  assert.ok(leer().every((v, i) => Math.abs(v - directa[i]) < 1e-9), `${nombre}: pose idéntica al saltar en el tiempo`);
}

// ---------- 4. Guion: las arañas que llegan al vado saltan ----------
const cargar = async f => JSON.parse(await readFile(new URL(f, demo), 'utf8'));
const [catalogo, planos, escena] = await Promise.all(['parametros.json', 'planos.json', 'escena.json'].map(cargar));
const p = Object.fromEntries(Object.entries(catalogo.terminos).map(([k, v]) => [k, v.valor]));
const guion = crearSucesos(p, planos, escena.unidades);
const saltarinas = guion.actores.filter(a => a.saltos);
assert.deepEqual(saltarinas.map(a => a.id), ['arana-2', 'arana-4', 'arana-6'], 'saltan las arañas que llegan al vado');
for (const a of saltarinas) {
  const [s] = a.saltos;
  const antes = poseEn(a, s.t - .05), medio = poseEn(a, s.t + s.dur / 2), despues = poseEn(a, s.t + s.dur + .05);
  assert.ok(a.muere > s.t + s.dur + s.recuperar, `${a.id} vive todo el salto`);
  assert.ok(Math.abs(medio.z - p['unidad.arana.salto-altura']) < 1e-9 && !antes.z && !despues.z, `${a.id}: parábola solo en el vuelo`);
  const avance = Math.hypot(despues.x - antes.x, despues.y - antes.y);
  assert.ok(Math.abs(avance - p['unidad.arana.salto-distancia']) < .05, `${a.id} avanza ${avance.toFixed(2)} m en el salto`);
  assert.ok(Math.abs(Math.cos(antes.rumbo - medio.rumbo) - 1) < 1e-9, `${a.id} salta hacia delante`);
  assert.equal(poseEn(a, s.t - SALTO.agacharse - .1).vel, 0, `${a.id} se para antes de agacharse`);
}
const mas = crearSucesos({ ...p, 'unidad.arana.salto-distancia': 5 }, planos, escena.unidades).porId.get('arana-2');
const [sm] = mas.saltos;
assert.ok(Math.abs(Math.hypot(poseEn(mas, sm.t + sm.dur).x - poseEn(mas, sm.t).x, poseEn(mas, sm.t + sm.dur).y - poseEn(mas, sm.t).y) - 5) < .05, 'la distancia del salto sale del Vocabulario');
console.log(`Demo técnica · araña: IK analítico, marcha en tetrápodo (${pasosPorPata.join('/')} pasos), apoyos exactos en terreno ondulado y en terrazas, salto y guion comprobados.`);
