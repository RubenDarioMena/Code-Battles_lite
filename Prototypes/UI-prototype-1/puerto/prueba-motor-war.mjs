// Prueba sin pantalla del motor de War del puerto: node Prototypes/UI-prototype-1/puerto/prueba-motor-war.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { crearMotorWar, RETOS, DT } from './motor-war.mjs';

const vendor = new URL('../../../shared/vendor/', import.meta.url);
const acorn = createRequire(import.meta.url)(new URL('acorn-8.11.3.js', vendor).pathname);
const LezerPython = new Function(readFileSync(new URL('lezer-python-1.1.19.js', vendor), 'utf8') + ';return LezerPython;')();

async function jugar(motor, programas, maxPasos = 9000) {
  const p = await motor.preparar(programas);
  if (!p.ok) return { preparar: p };
  const tipos = {}, lecturas = [];
  let r, pasos = 0;
  do {
    r = await motor.avanzar(40);
    pasos += r.pasos;
    r.sucesos.forEach((s) => (tipos[s.tipo] = (tipos[s.tipo] || 0) + 1));
    lecturas.push(...r.lecturas);
  } while (!r.terminada && pasos < maxPasos);
  return { final: motor.final(), estado: motor.estado(), tipos, lecturas, pasos };
}

assert.equal(RETOS.length, 5);
assert.equal(DT, 0.05);

// B1 con el bucle de la pista, en JS: gana.
const b1 = crearMotorWar({ acorn, LezerPython, reto: 1 });
assert.deepEqual(b1.unidades().map((u) => u.id), ['LAU-01']);
assert.match(b1.programaInicial('LAU-01', 'py'), /auto_target/);
const bucleJS = 'while (true) {\n  const pos = autoTarget("crawler", "visual");\n  regularShoot(pos);\n  await esperar(0.5);\n}';
const a = await jugar(b1, { 'LAU-01': { lenguaje: 'js', codigo: bucleJS } });
assert.equal(a.final.fin, 'victoria', JSON.stringify(a.final));
assert.equal(a.estado.derribos, 6);
assert.equal(a.tipos.derribo, 6);
assert(a.lecturas.some((l) => l.linea === 2 && l.maquina === 'LAU-01'), 'las lecturas traen la línea del programa');

// El mismo bucle en Python, con print: gana y la consola trae la línea 3.
const buclePy = 'while True:\n    pos = auto_target("crawler", "visual")\n    print("veo", pos)\n    regular_shoot(pos)\n    await wait(0.5)';
const b = await jugar(b1, { 'LAU-01': { lenguaje: 'py', codigo: buclePy } });
assert.equal(b.final.fin, 'victoria', JSON.stringify(b.final));
assert(b.lecturas.some((l) => l.que === 'print' && l.resultado === 'veo None' && l.linea === 3));

// El programa inicial de B1 (sin bucle) no basta: pierde por brecha.
const c = await jugar(b1, {});
assert.equal(c.final.fin, 'fallo');

// Errores: sintaxis en JS y en Python, con su línea y sin arrancar.
const e1 = await jugar(b1, { 'LAU-01': { lenguaje: 'js', codigo: 'while (true) {\n  regularShoot(\n}' } });
assert.equal(e1.preparar.ok, false);
assert.equal(e1.preparar.error.unidad, 'LAU-01');
assert.equal(e1.preparar.error.linea, 3);
const e2 = await jugar(b1, { 'LAU-01': { lenguaje: 'py', codigo: 'while True\n    pass' } });
assert.equal(e2.preparar.ok, false);
assert.equal(e2.preparar.error.linea, 1);

// B5: dos lanzadores y un sensor; su programa inicial deja pasar dos brechas.
const b5 = crearMotorWar({ acorn, LezerPython, reto: 5 });
assert.deepEqual(b5.unidades().map((u) => u.id), ['LAU-01', 'LAU-02', 'VIB-01']);
const d = await jugar(b5, {});
assert.equal(d.final.fin, 'fallo');
assert(d.estado.derribos > 0 && d.estado.brechas >= 2, JSON.stringify(d.estado));
assert(b5.escena().lanzadores.length === 2);

console.log('motor-war: B1 JS y Python ganan, B1 inicial pierde, errores con línea, B5 con dos lanzadores · OK');
