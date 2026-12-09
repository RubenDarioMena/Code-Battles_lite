// Motor de War para el puerto de juego, sin DOM: funciona en el navegador y en Node.
// Compone solo entradas públicas de paquetes/ (núcleo, reglamento War, anfitrión, lenguaje y app),
// igual que herramientas/partida/jugar.mjs. Acorn y Lezer se inyectan: no hay globales.
import { crearPartida, DT } from '../../../paquetes/nucleo/index.js';
import war, { retos, LAU, TIPOS } from '../../../paquetes/reglas-war/index.js';
import { crearAnfitrion, crearTrabajadorInterprete } from '../../../paquetes/anfitrion/index.js';
import { crearConductor, CMGProveedor } from '../../../paquetes/app/index.js';
import { crearPython, crearJSaPython, instrumentar, revisar, opcionesPython, mensajePython, vocabulario } from '../../../paquetes/lenguaje/index.js';

export { DT, LAU, TIPOS };
export const COLS = 32, ROWS = 18, LINEA_BASE = 3;
export const RETOS = retos.RETOS.map((r, i) => ({ n: i + 1, titulo: r.titulo }));

/**
 * @param {{ acorn: any, LezerPython?: any, reto?: number, semilla?: number }} op
 */
export function crearMotorWar({ acorn, LezerPython, reto: numReto = 1, semilla = 1 }) {
  if (!acorn) throw new Error('motor-war: falta acorn');
  const n = Math.max(1, Math.min(retos.RETOS.length, numReto | 0));
  const reto = retos.normalizar(retos.RETOS[n - 1]);
  const py = LezerPython ? crearPython({ lezer: LezerPython }) : null;
  const aPython = crearJSaPython({ acorn });
  const { PROPS } = vocabulario('war');
  const piezas = { preludioPython: py ? py.preludio : '' };

  let partida = null, anfitrion = null, conductor = null, desde = 0, error = null;
  const cola = [];
  const nueva = () => crearPartida({ reglas: war, escenario: { reto }, semilla });
  let vista = nueva(); // Partida sin programas: da la escena inicial mientras nadie ejecuta.

  const mundo = () => (partida || vista).mundo;
  const objetos = () => [...mundo().programables, ...mundo().sensores].map((e) => e.id.replace(/-/g, '_'));
  let opcPy = null, prov = null;
  const proveedor = () => (prov ||= CMGProveedor.crear({ serie: 'war', sensores: () => mundo().sensores.map((e) => e.id.replace(/-/g, '_')) }));
  const opcionesPy = () => (opcPy ||= opcionesPython(objetos(), proveedor().alias('python'), PROPS));
  const nombresPy = () => new Map(proveedor().funciones().filter((f) => f.nombres && f.nombres.python).map((f) => [f.nombre, f.nombres.python]));

  /** Programa inicial del reto en JS o Python (el Python se traduce del JS del reto). */
  function programaInicial(id, lenguaje = 'js') {
    const js = (reto.inicial[id] || []).join('\n');
    if (lenguaje !== 'py') return js;
    const r = aPython.convertir(js, { nombres: nombresPy(), objetoONulo: ['autoTarget', 'detect'] });
    return r.ok ? r.texto.replace(/\n$/, '') : `# No se pudo pasar a Python: ${r.motivo}\n`;
  }

  /** Revisa y traduce un programa. Devuelve { js } o { error: { linea, mensaje } }. */
  function compilar(texto, lenguaje) {
    if (lenguaje === 'py') {
      if (!py) return { error: { linea: null, mensaje: 'Python no está disponible: falta Lezer.' } };
      const t = py.traducirCache(texto, opcionesPy());
      if (!t.ok) { const d = t.diagnosticos[0] || {}; return { error: { linea: d.linea ?? null, mensaje: d.mensaje || 'Error en Python.' } }; }
      return { js: t.js };
    }
    const err = revisar(texto, acorn);
    return err ? { error: err } : { js: texto };
  }

  function cerrar() {
    try { conductor && conductor.cerrar(); } catch (e) { /* ya cerrado */ }
    try { anfitrion && anfitrion.detener(); } catch (e) { /* ya detenido */ }
    conductor = anfitrion = partida = null;
  }

  return {
    numReto: n, reto, DT,
    /** Lanzadores (programables) y sensores, con sus datos fijos. */
    unidades: () => [
      ...mundo().programables.map((u) => ({ id: u.id, clase: 'lanzador', programable: true, cx: u.cx, cy: u.cy })),
      ...mundo().sensores.map((s) => ({ id: s.id, clase: 'sensor', programable: false, cx: s.cx, cy: s.cy, alcance: s.alcance })),
    ],
    programaInicial,
    compilar,
    /**
     * Prepara una partida nueva con los programas dados: { [id]: { lenguaje: 'js'|'py', codigo } }.
     * Devuelve { ok: true } o { ok: false, error: { unidad, linea, mensaje } } sin arrancar nada.
     */
    async preparar(programas) {
      cerrar();
      error = null; desde = 0; cola.length = 0;
      partida = nueva();
      const m = partida.mundo;
      const crearProg = crearTrabajadorInterprete({ acorn, piezas });
      anfitrion = crearAnfitrion({ reglas: war, piezas, maxOrdenes: 4000,
        crearTrabajador: (fuente, unidad, recibir) => crearProg(fuente, unidad, recibir, 4000),
        contexto: { nombres: [...m.programables, ...m.sensores].map((e) => e.id), tipos: Object.keys(war.api.tipos),
          sensores: Object.keys(war.api.sensores), conf: war.api.conf } });
      for (const u of m.programables) {
        const p = programas[u.id] || { lenguaje: 'js', codigo: programaInicial(u.id) };
        const c = compilar(p.codigo, p.lenguaje);
        if (c.error) { const e = { unidad: u.id, ...c.error }; cerrar(); vista = nueva(); return { ok: false, error: e }; }
        await anfitrion.cargar(u.id, instrumentar(c.js, { serie: 'war', objetos: objetos(), acorn }), { lenguaje: p.lenguaje === 'py' ? 'python' : 'js' });
      }
      conductor = crearConductor({ reglas: war, partida, anfitrion, alSucesos: (l) => cola.push(...l) });
      await conductor.iniciar();
      return { ok: true };
    },
    /** Avanza hasta `pasos` pasos fijos. Devuelve sucesos del mundo y lecturas nuevas de los programas. */
    async avanzar(pasos) {
      if (!conductor) return { pasos: 0, terminada: true, sucesos: [], lecturas: [], error };
      const r = await conductor.avanzar(pasos);
      const reg = anfitrion.registro({ desde });
      desde += reg.eventos.length;
      if (conductor.error && !error) error = conductor.error;
      return { ...r, sucesos: cola.splice(0), lecturas: reg.eventos, error };
    },
    /** Escena plana del reglamento (lo que dibujan las vistas). */
    escena: () => war.escena(mundo()),
    estado() {
      const m = mundo();
      return { t: m.t, derribos: m.derribos, brechas: m.brechas, total: m.total, consumidos: m.consumidos, atascos: m.atascos };
    },
    /** Resultado del reglamento, error de programa o null si sigue. */
    final() {
      if (error) return { fin: 'error', motivo: error.motivo || 'error', mensaje: error.mensaje, linea: error.linea ?? null, unidad: error.unidad ?? null };
      return partida ? partida.evaluar() : null;
    },
    mensajePython: (m) => mensajePython(m, nombresPy()),
    reiniciar() { cerrar(); error = null; vista = nueva(); },
    cerrar,
  };
}
