import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { crearSucesos, DT, poseEn } from '../Prototypes/Demo-Tecnica/js/sucesos.js';

const cargar = async ruta => JSON.parse(await readFile(new URL(ruta, import.meta.url), 'utf8'));
const [archivo, planos, escena] = await Promise.all([
  cargar('../Prototypes/Demo-Tecnica/parametros.json'),
  cargar('../Prototypes/Demo-Tecnica/planos.json'),
  cargar('../Prototypes/Demo-Tecnica/escena.json'),
]);
const parametros = Object.fromEntries(Object.entries(archivo.terminos).map(([k, v]) => [k, v.valor]));

function comprobar(p) {
  const a = crearSucesos(p, planos, escena.unidades);
  const b = crearSucesos(p, planos, escena.unidades);
  assert.equal(JSON.stringify(a.sucesos), JSON.stringify(b.sucesos), 'sucesos deterministas');
  assert.equal(JSON.stringify(a.actores), JSON.stringify(b.actores), 'actores deterministas');

  const limite = planos.duracion / DT;
  for (let i = 0; i < a.sucesos.length; i++) {
    const s = a.sucesos[i];
    assert.ok(s.paso >= 0 && s.paso <= limite, `paso dentro del guion: ${s.tipo}`);
    if (i) assert.ok(a.sucesos[i - 1].paso <= s.paso, 'sucesos ordenados por paso');
  }
  for (const muerte of a.sucesos.filter(s => ['derribo', 'devorado'].includes(s.tipo))) {
    const actor = a.porId.get(muerte.unidad);
    assert.ok(actor, `actor de muerte ${muerte.unidad}`);
    const antes = a.sucesos.filter(s => s.paso <= muerte.paso);
    assert.ok(antes.some(s =>
      (s.tipo === 'disparo' && s.datos?.objetivo === actor.id) ||
      (s.tipo === 'impacto' && s.unidad === actor.id) ||
      s.tipo === 'singularidad'), `causa previa de ${muerte.tipo}: ${actor.id}`);
    assert.ok(!a.sucesos.some(s => s.tipo === 'disparo' && s.unidad === actor.id && s.paso > muerte.paso),
      `sin disparos tras morir: ${actor.id}`);
  }
  for (const actor of a.actores) for (let t = 0; t <= 180; t += .5) {
    const q = poseEn(actor, t);
    assert.ok(Number.isFinite(q.x) && Number.isFinite(q.y), `${actor.id} posición finita en ${t}`);
    if (t < actor.nace || (t >= actor.muere && !(actor.renace != null && t >= actor.renace))) {
      assert.equal(q.vivo, false, `${actor.id} muerto fuera de su vida en ${t}`);
    }
    assert.ok(q.x >= 0 && q.x <= 400 && q.y >= 0 && q.y <= 208, `${actor.id} dentro del mapa en ${t}: ${q.x},${q.y}`);
  }
  const vivos = (t, clave) => a.actores.some(x => x.bando === 'ataque' && (!clave || x.clave === `unidad.${clave}`) && poseEn(x, t).vivo);
  assert.ok(a.actores.some(x => x.bando === 'ataque' && ['unidad.arana', 'unidad.oruga'].includes(x.clave) && poseEn(x, 40).vivo), 'atacantes terrestres en t=40');
  assert.ok(vivos(65, 'dron'), 'drones en t=65');
  assert.ok(vivos(100, 'tanque'), 'tanques en t=100');
  assert.ok(!vivos(160), 'sin atacantes vivos en t=160');
}

comprobar(parametros);
for (const velocidad of [.4, 2.5]) comprobar({ ...parametros, 'unidad.oruga.velocidad': velocidad });
console.log('Demo técnica · sucesos, actores, poses, tramos y velocidades comprobados.');
