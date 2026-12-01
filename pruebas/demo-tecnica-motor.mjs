import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { crearVocabulario } from '../Prototypes/Demo-Tecnica/js/vocabulario.js';
import { crearGuion } from '../Prototypes/Demo-Tecnica/js/guion.js';

const cargar = async ruta => JSON.parse(await readFile(new URL(ruta, import.meta.url), 'utf8'));
const parametros = await cargar('../Prototypes/Demo-Tecnica/parametros.json');
const planos = await cargar('../Prototypes/Demo-Tecnica/planos.json');
assert.equal(typeof globalThis.localStorage, 'undefined');

const vocabulario = crearVocabulario(parametros);
assert.equal(vocabulario.valor('luz.sol.intensidad'), parametros.terminos['luz.sol.intensidad'].valor);
vocabulario.poner('luz.sol.intensidad', 2.75);
assert.equal(vocabulario.numCambios(), 0, 'poner el valor de archivo no cuenta como cambio');
vocabulario.poner('ambiente.activo', 'noche');
assert.equal(vocabulario.ambiente(), 'noche');
assert.equal(vocabulario.valor('luz.sol.intensidad'), parametros.ambientes.noche['luz.sol.intensidad']);
vocabulario.poner('luz.sol.intensidad', 2.2);
assert.equal(vocabulario.textoCambios(), 'ambiente.activo: atardecer → noche\nluz.sol.intensidad: 0,92 → 2,2');
const cambiosAntes = vocabulario.numCambios();
vocabulario.poner('clave.inexistente', 4);
assert.equal(vocabulario.numCambios(), cambiosAntes);
assert.equal(vocabulario.valor('clave.inexistente'), undefined);
vocabulario.deshacer();
assert.equal(vocabulario.numCambios(), 0);

const guion = crearGuion(planos);
guion.pausado = true;
assert.equal(guion.avanzar(5), 0);
assert.equal(guion.t, 0);
guion.pausado = false;
guion.velocidad = 2;
assert.equal(guion.avanzar(12.5), 25);
assert.equal(guion.t, 25);
assert.equal(guion.tramo().id, 'tramo.tierra');
assert.equal(guion.plano().actual.id, 'plano.muralla');
guion.ir(60);
assert.equal(guion.tramo().id, 'tramo.cielo');
assert.equal(guion.plano().actual.id, 'plano.cielo');
guion.ir(179);
assert.equal(guion.tramo().id, 'tramo.calma');
assert.equal(guion.plano().actual.id, 'plano.diorama-final');
guion.ir(0);
assert.equal(guion.tramo().id, 'tramo.llegada');
assert.equal(guion.plano().actual.id, 'plano.diorama');
guion.avanzar(90);
assert.equal(guion.t, 0, 'con bucle vuelve a 0 al completar la duración');
guion.bucle = false;
guion.avanzar(90);
assert.equal(guion.t, planos.duracion);
assert.equal(guion.pausado, true);
guion.ir(-10);
assert.equal(guion.t, 0);
guion.ir(planos.duracion + 10);
assert.equal(guion.t, planos.duracion);

let cursor = 0;
for (const tramo of planos.tramos) {
  assert.equal(tramo.desde, cursor, `${tramo.id} es contiguo y ordenado`);
  assert.ok(tramo.hasta > tramo.desde, `${tramo.id} tiene duración positiva`);
  cursor = tramo.hasta;
  for (const plano of tramo.planos) {
    assert.ok((Array.isArray(plano.posicion) && Array.isArray(plano.mira)) || plano.sigue,
      `${plano.id} define posicion+mira o sigue`);
    assert.ok(plano.en >= tramo.desde && plano.en < tramo.hasta,
      `${plano.id} está dentro de ${tramo.id}`);
  }
}
assert.equal(planos.tramos[0].desde, 0);
assert.equal(cursor, planos.duracion);

console.log('Demo técnica · vocabulario y guion puros, sin localStorage, y coherencia de planos comprobados.');
