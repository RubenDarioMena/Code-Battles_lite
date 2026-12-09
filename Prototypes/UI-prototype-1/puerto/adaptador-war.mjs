// Adaptador «war» para el navegador: motor real de War detrás del contrato CB.sim / CB.juego del puerto.
// Traduce sucesos y lecturas del motor a los sucesos de la interfaz; no toca el DOM salvo en el mapa.
import { crearMotorWar, DT, LAU, TIPOS, RETOS } from './motor-war.mjs';
import { montarMapaWar } from './mapa-war.mjs';

const VELOCIDADES = [0.25, 0.5, 1, 2, 4];
const TIC_MS = 100;

/** Carga un script clásico de shared/vendor una sola vez. */
function script(src, global) {
  if (window[global]) return Promise.resolve(window[global]);
  return new Promise((ok, mal) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => (window[global] ? ok(window[global]) : mal(new Error(`${src} no definió ${global}`)));
    s.onerror = () => mal(new Error(`No se pudo cargar ${src}`));
    document.head.append(s);
  });
}

const nombreTipo = (t) => (TIPOS[t] ? TIPOS[t].nombre : t);
const coma = (v) => String(Math.round(v * 10) / 10).replace('.', ',');

/** @param {{ reto: number, base: string }} op */
export async function crear({ reto: numReto = 1, base }) {
  const vendor = new URL('../../../shared/vendor/', base);
  const [acorn, LezerPython] = await Promise.all([
    script(new URL('acorn-8.11.3.js', vendor).href, 'acorn'),
    script(new URL('lezer-python-1.1.19.js', vendor).href, 'LezerPython'),
  ]);
  const motor = crearMotorWar({ acorn, LezerPython, reto: numReto });
  const reto = motor.reto;
  const unidadesMotor = motor.unidades();
  const lanzadores = unidadesMotor.filter((u) => u.programable);
  const total = reto.oleadas.reduce((a, o) => a + o.n, 0);
  // Tiempo estimado para la barra: última salida + cruzar el mapa con el enemigo más lento que haya.
  const finEstimado = Math.ceil(Math.max(...reto.oleadas.map((o) => o.t + (o.n - 1) * o.cada + 30 / TIPOS[o.tipo].vel)) + 3);

  // ---------- Programas: uno por lanzador y lenguaje ----------
  const textos = {};
  let lang = 'js';
  const programa = (id, l = lang) => {
    const k = l === 'py' ? 'py' : 'js';
    textos[id] ??= {};
    return (textos[id][k] ??= motor.programaInicial(id, k));
  };

  // ---------- Estado con la forma de CB.sim ----------
  const oyentes = [];
  const s = { estado: 'parado', t: 0, fin: finEstimado, vel: 1, derribos: 0, brechas: 0, linea: 0, lineas: {}, arreglado: false,
    ejecuciones: 0, eventos: [], unidades: {}, resultado: null };
  const avisar = (ev, motivo) => oyentes.forEach((fn) => fn(s, ev || null, motivo || ''));
  function unidadesIniciales() {
    s.unidades = {};
    for (const u of unidadesMotor) s.unidades[u.id] = u.programable ? { vida: LAU.cargador, estado: 'Listo' } : { vida: 1, estado: 'Vigilando' };
  }
  function reiniciar() {
    Object.assign(s, { t: 0, fin: finEstimado, derribos: 0, brechas: 0, linea: 0, lineas: {}, eventos: [], resultado: null });
    unidadesIniciales();
    repetidos.clear();
  }
  unidadesIniciales();

  const estadoLanzador = (l) => (l.atascado ? 'Atascado' : l.sinMisiles ? 'Sin misiles' : l.modo === 'burst' ? 'Ráfaga' : l.modo === 'regular' ? 'Disparando' : 'Quieto');
  const repetidos = new Map();
  /** Lecturas del programa → sucesos de consola (las de sensor solo mueven la línea). */
  function lectura(l) {
    if (l.linea) { s.lineas[l.maquina] = l.linea; s.linea = l.linea; }
    const consola = l.que === 'console.log' || l.que === 'print';
    if (!consola && l.clase !== 'warn' && l.clase !== 'error') return null;
    const txt = consola ? `${l.maquina}: ${l.resultado}` : `${l.maquina}: ${l.que} → ${l.resultado}`;
    const clave = `${l.maquina}|${l.que}|${l.resultado}`, antes = repetidos.get(clave);
    repetidos.set(clave, l.t);
    if (!consola && antes != null && l.t - antes < 4) return null; // el mismo aviso cada medio segundo no aporta
    return { t: l.t, tipo: l.clase === 'error' ? 'error' : consola ? 'info' : 'aviso', txt, linea: l.linea || 0, u: null };
  }
  /** Sucesos del mundo → sucesos de la interfaz. */
  function suceso(x) {
    const t = x.paso * DT, d = x.datos || {};
    switch (x.tipo) {
      case 'derribo': return { t, tipo: 'derribo', txt: `${d.por} derriba ${nombreTipo(d.tipo)} ${x.unidad}.`, linea: s.lineas[d.por] || 0 };
      case 'brecha': return { t, tipo: 'error', txt: `Brecha: ${nombreTipo(d.tipo)} ${x.unidad} cruzó la línea de la base.`, linea: 0 };
      case 'aparece': return { t, tipo: 'info', txt: `Aparece ${nombreTipo(d.tipo)} ${x.unidad} en el carril ${Math.floor(d.y)}.`, linea: 0 };
      case 'atasco': return { t, tipo: 'aviso', txt: `${x.unidad} se atasca: ${coma(d.tReparar || 0)} s de reparación.`, linea: s.lineas[x.unidad] || 0 };
      case 'sin-misiles': return { t, tipo: 'aviso', txt: `${x.unidad} se queda sin misiles y espera suministro.`, linea: s.lineas[x.unidad] || 0 };
      default: return null;
    }
  }
  function procesar(r) {
    const nuevos = [...r.sucesos.map(suceso), ...r.lecturas.map(lectura)].filter(Boolean).sort((a, b) => a.t - b.t);
    const e = motor.estado();
    s.t = e.t; s.derribos = e.derribos; s.brechas = e.brechas;
    if (s.t > s.fin) s.fin = Math.ceil(s.t + 5);
    for (const l of motor.escena().lanzadores) s.unidades[l.id] = { vida: l.misiles, estado: estadoLanzador(l) };
    for (const ev of nuevos) { s.eventos.push(ev); avisar(ev, 'suceso'); }
    return nuevos;
  }

  function terminar() {
    parar();
    const f = motor.final() || { fin: 'fallo', mensaje: 'La partida terminó sin resultado.' };
    const gano = f.fin === 'victoria';
    const resumen = `Derribos ${s.derribos} de ${total}. Brechas ${s.brechas} (máximo ${reto.metas.brechasMax ?? '—'}).`;
    const lineaErr = f.linea || (f.unidad && s.lineas[f.unidad]) || 1;
    s.resultado = gano
      ? { gano, titulo: `B${numReto} superado`, resumen, causa: 'Ningún enemigo pasó más de lo permitido.', idea: numReto < 5 ? `Prueba el reto B${numReto + 1}.` : 'Prueba a escribir el mismo programa en Python.', linea: 1 }
      : f.fin === 'error'
        ? { gano, titulo: 'El programa se detuvo', resumen, causa: `${f.unidad || 'Programa'}, línea ${lineaErr}: ${f.mensaje}`, idea: 'Corrige esa línea y vuelve a ejecutar.', linea: lineaErr }
        : { gano, titulo: 'Aún no', resumen, causa: f.mensaje || f.motivo || 'No se cumplió la meta.', idea: reto.pista, linea: 1 };
    if (f.fin === 'error') { const ev = { t: s.t, tipo: 'error', txt: s.resultado.causa, linea: lineaErr }; s.eventos.push(ev); avisar(ev, 'suceso'); }
    s.estado = 'fin';
    avisar(null, 'fin');
  }

  // ---------- Reloj: pasos fijos de DT, dosificados por velocidad ----------
  let reloj = null, acum = 0, ocupado = false, generacion = 0, preparando = false;
  const parar = () => { clearInterval(reloj); reloj = null; };
  async function tic() {
    if (ocupado || s.estado !== 'corriendo') return;
    acum += (TIC_MS / 1000) * s.vel;
    const pasos = Math.min(80, Math.floor(acum / DT + 1e-9));
    if (!pasos) return;
    acum -= pasos * DT;
    ocupado = true;
    const g = generacion;
    const r = await motor.avanzar(pasos);
    ocupado = false;
    if (g !== generacion) return; // se detuvo o reinició mientras avanzaba
    procesar(r);
    if (r.terminada || r.error) terminar(); else avisar(null, 'tic');
  }
  const correr = () => { parar(); acum = 0; reloj = setInterval(tic, TIC_MS); };

  /** Partida nueva con los programas actuales. Devuelve false si un programa no compila. */
  async function preparar() {
    generacion++;
    parar();
    reiniciar();
    s.ejecuciones++;
    s.estado = 'parado';
    avisar(null, 'reset');
    const progs = {};
    for (const l of lanzadores) progs[l.id] = { lenguaje: lang === 'py' ? 'py' : 'js', codigo: programa(l.id) };
    const g = generacion;
    preparando = true;
    const r = await motor.preparar(progs).finally(() => (preparando = false));
    if (g !== generacion) return false;
    if (!r.ok) {
      const e = r.error, msg = lang === 'py' ? motor.mensajePython(e.mensaje) : e.mensaje;
      s.lineas[e.unidad] = e.linea || 0; s.linea = e.linea || 0;
      s.resultado = { gano: false, titulo: 'El programa no arranca', resumen: `${e.unidad}, línea ${e.linea ?? '—'}.`, causa: msg, idea: 'Corrige esa línea y vuelve a ejecutar.', linea: e.linea || 1 };
      const ev = { t: 0, tipo: 'error', txt: `${e.unidad}, línea ${e.linea ?? '—'}: ${msg}`, linea: e.linea || 0 };
      s.eventos.push(ev); avisar(ev, 'suceso');
      s.estado = 'fin'; avisar(null, 'fin');
      return false;
    }
    procesar(await motor.avanzar(0));
    return true;
  }

  const sim = {
    estado: s,
    velocidades: VELOCIDADES,
    on(fn) { oyentes.push(fn); fn(s, null, 'inicio'); },
    async iniciar() {
      if (s.estado === 'pausa') return sim.reanudar();
      if (s.estado === 'corriendo' || preparando) return;
      if (!(await preparar())) return;
      s.estado = 'corriendo';
      avisar(null, 'estado');
      correr();
    },
    reanudar() { if (s.estado !== 'pausa') return; s.estado = 'corriendo'; avisar(null, 'estado'); correr(); },
    pausar() { if (s.estado !== 'corriendo') return; s.estado = 'pausa'; parar(); avisar(null, 'estado'); },
    alternar() { if (s.estado === 'corriendo') sim.pausar(); else if (s.estado === 'pausa') sim.reanudar(); else sim.iniciar(); },
    detener() { generacion++; parar(); motor.reiniciar(); reiniciar(); s.estado = 'parado'; avisar(null, 'reset'); },
    async reintentar() { sim.detener(); await sim.iniciar(); },
    /** Avanza hasta el siguiente suceso que no sea informativo (o 3 s) y se queda en pausa. */
    async paso() {
      if (preparando) return;
      if (s.estado === 'parado' || s.estado === 'fin') { if (!(await preparar())) return; }
      parar();
      s.estado = 'pausa';
      const g = generacion;
      for (let i = 0; i < 60; i++) {
        const r = await motor.avanzar(1);
        if (g !== generacion) return;
        const nuevos = procesar(r);
        if (r.terminada || r.error) return terminar();
        if (nuevos.some((e) => e.tipo !== 'info')) break;
      }
      avisar(null, 'estado');
    },
    mas() { s.vel = VELOCIDADES[Math.min(VELOCIDADES.length - 1, VELOCIDADES.indexOf(s.vel) + 1)]; avisar(null, 'vel'); },
    menos() { s.vel = VELOCIDADES[Math.max(0, VELOCIDADES.indexOf(s.vel) - 1)]; avisar(null, 'vel'); },
    velocidad(v) { if (VELOCIDADES.includes(+v)) s.vel = +v; avisar(null, 'vel'); },
    arreglar() { /* War no tiene «aplicar la idea»: se corrige el programa a mano */ },
  };

  // ---------- Escenario con la forma que lee la interfaz ----------
  const maquinaLanzador = (u) => ({ id: u.id, clase: 'Lanzador', grupo: 'combate', forma: '●',
    que: `Lanza misiles a un lugar. Cargador de ${LAU.cargador}; el suministro repone uno por segundo.`,
    vitales: [['Misiles', `u:${u.id}:vida`], ['Estado', `u:${u.id}:estado`]],
    ordenes: ['autoTarget(tipo, sensor)', 'regularShoot(lugar)', 'burstFire(lugar)', 'stopFire()'],
    lecturas: ['missiles', 'mode', 'failureRate'], prog: 'Tu programa · JS' });
  const maquinaSensor = (u) => ({ id: u.id, clase: 'Sensor de vibración', grupo: 'combate', forma: '◇',
    que: `Detecta lo que pisa el suelo a ${u.alcance} casillas, también con niebla.`,
    vitales: [['Estado', `u:${u.id}:estado`]], ordenes: [`${u.id.replace('-', '_')}.detect(tipo)`], lecturas: ['readings'], prog: null });

  // ---------- Expresiones para la ventana Vigilar (leen la escena real del motor) ----------
  const lanz = (id) => (motor.escena().lanzadores || []).find((l) => l.id === id) || {};
  const vigilables = {
    t: () => (window.CB && window.CB.fmt ? window.CB.fmt(s.t) : `${s.t.toFixed(1)} s`),
    derribos: () => `${s.derribos} / ${total}`,
    brechas: () => `${s.brechas} / ${reto.metas.brechasMax || 0}`,
    'enemies.length': () => String((motor.escena().enemigos || []).length),
    'enemies[0].hp': () => { const e = (motor.escena().enemigos || [])[0]; return e ? `${e.hp} / ${e.hpMax}` : 'undefined'; },
  };
  lanzadores.forEach((u) => {
    vigilables[`${u.id}.missiles`] = () => String(lanz(u.id).misiles ?? '—');
    vigilables[`${u.id}.mode`] = () => JSON.stringify(lanz(u.id).modo ?? null);
    vigilables[`${u.id}.jammed`] = () => String(!!lanz(u.id).atascado);
  });
  const vigilar = [`${lanzadores[0].id}.missiles`, `${lanzadores[0].id}.mode`, 'enemies.length', 'derribos'];

  return {
    id: 'war',
    nombre: `War · B${numReto} ${reto.titulo}`,
    sim,
    capacidades: { arreglar: false, paso: true, lenguajes: ['js', 'py'], ejecutaProgramas: true },
    escenario: {
      mision: { hito: `B${numReto}`, titulo: reto.titulo, texto: reto.objetivo, pista: reto.pista,
        metas: { derribos: total - (reto.metas.brechasMax || 0), brechas: reto.metas.brechasMax || 0, total }, aprenderas: [reto.leccion] },
      unidades: unidadesMotor.map((u) => u.programable
        ? { id: u.id, tipo: 'Lanzador', rol: 'Defensa', forma: '●', vida: LAU.cargador, vidaMax: LAU.cargador, estado: 'Listo', programa: 'Tu programa', arma: `regularShoot / burstFire · cargador ${LAU.cargador}` }
        : { id: u.id, tipo: 'Sensor', rol: 'Rastreo', forma: '◇', vida: 1, vidaMax: 1, estado: 'Vigilando', programa: '—', arma: 'Sin arma' }),
      maquinas: unidadesMotor.map((u) => (u.programable ? maquinaLanzador(u) : maquinaSensor(u))),
      vigilables,
      vigilar,
      siguiente: RETOS.length > numReto ? { motor: 'war', variante: numReto + 1, texto: `Seguir a B${numReto + 1}` } : null,
    },
    programa: (id, l) => (lanzadores.some((u) => u.id === id) ? programa(id, l) : programa(lanzadores[0].id, l)),
    ponerPrograma(id, l, texto) { const k = l === 'py' ? 'py' : 'js'; (textos[id] ??= {})[k] = String(texto); },
    restaurarPrograma(id, l) { const k = l === 'py' ? 'py' : 'js'; delete (textos[id] || {})[k]; return programa(id, k); },
    usarLenguaje(l) { lang = l === 'py' ? 'py' : 'js'; },
    mapa: { montar: (el, op) => montarMapaWar(el, { ...op, escena: () => motor.escena(), estado: () => s, cols: 32, rows: 18 }) },
  };
}
