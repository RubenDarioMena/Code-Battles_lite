/* Motor de fábrica compartido por Campaign y Campaign-V2 (ticket 04.3).
 * Sin DOM ni reloj real: paso fijo y estado en datos planos (se guarda tal cual en los checkpoints).
 * Cada campaña aporta su catálogo (piezas, recetas, máquinas, robots…) y su nivel; el motor no conoce ninguno.
 *
 * Tres clases de órdenes, como en el resto del juego:
 *   encargos (tardan y se esperan): pickUp, deliver, goTo · modos (al instante): start, stop,
 *   setRecipe, light, request · lecturas (no avanzan el reloj): count y las propiedades.
 *
 * Mecánicas opcionales (solo se activan si el catálogo o la unidad las declaran):
 *   - `alcance` en un obrero: brazo anclado; solo opera lo que queda a esa distancia de su base.
 *   - `zona: n` en una máquina: acepta n tarimas con piezas y toma de ellas lo que pide la receta.
 *   - `salidaTarima` en una máquina: deja lo que produce sobre una tarima vacía en su salida.
 *   - `entregaA` en una máquina: entrega lo que produce directamente a esa unidad (la bodega).
 *   - `umbral` en una máquina: solo arranca si sus kW caben enteros en la energía libre.
 *   - `colocar(id, x, y, giro)`: el jugador mueve puestos, máquinas y brazos dentro de la losa; `giro` (cuartos de vuelta)
 *     lleva el punto de trabajo alrededor del centro. `probarColocar` da el mismo resultado y el punto, sin tocar el mundo.
 *   - `sub` en una receta: subproductos que salen con la pieza por la misma salida (recortes de chapa). La máquina
 *     solo arranca si caben todas las piezas del ciclo: si nadie retira los recortes, se bloquea.
 *   - `masa` en las piezas: ninguna receta puede crear masa; lo que falta es pérdida (`m.perdida`, kg) y
 *     `masaEnPlanta(m)` suma lo que hay para las pruebas de conservación.
 *   - `ritmo` en una máquina: multiplica su velocidad de trabajo (sierra y láser con la misma receta). */
import { adjuntarSucesos, anotarSuceso } from '../../../paquetes/nucleo/index.js';
import { crearMasa } from './masa.js';

export const r2 = v => Math.round(v * 100) / 100;

/** @param {any} cat catálogo de la campaña */
export function crearEstado(cat) {
  const { VERSION, PIEZAS, RECETAS, MAQUINAS, ROBOT, BANDA, COSTE, PEDIDO, ARSENAL, TORRETA, LUCES, TARIMA_CAP, HITO_MAESTRO } = cat;
  const RADIO = cat.RADIO ?? {};
  const esMaquina = e => !!e && Object.hasOwn(MAQUINAS, e.clase);
  const esRobot = e => !!e && Object.hasOwn(ROBOT, e.clase);
  const esLugar = e => !!e && (e.clase === "lugar" || e.clase === "bahia");
  const { conMasa, conMasaReceta, perdidaDe, masaEnPlanta } = crearMasa(cat, { esMaquina, esRobot });
  // Piezas que deja un ciclo: la principal y sus subproductos.
  const huecos = R => 1 + Object.values(R.sub || {}).reduce((a, n) => a + n, 0);

  // ---------- Estado ----------
  function estadoInicial(def) {
    const unidades = def.unidades.map(d => {
      const u = JSON.parse(JSON.stringify(d));
      if (esRobot(u)) Object.assign(u, { carga: null, tarea: null, rumbo: 0, st: { encargos: 0, metros: 0 } });
      if (esRobot(u) && u.alcance) u.base = { x: u.cx, y: u.cy };
      if (esMaquina(u)) Object.assign(u, {
        receta: MAQUINAS[u.clase].recetas[0], marcha: true, entrada: {}, salida: [], proceso: null, cambio: null, enVilo: false,
        luz: null, hechos: 0, st: { ciclos: 0, tTrabajo: 0, tBloqueo: 0, tSinMaterial: 0 },
      });
      if (esMaquina(u) && MAQUINAS[u.clase].zona) Object.assign(u, { zona: [], sinEnergia: false });
      if (esMaquina(u) && MAQUINAS[u.clase].salidaTarima) u.tarimaSalida = null;
      if (esMaquina(u) && MAQUINAS[u.clase].umbral) u.sinEnergia = false;
      if (u.clase === "banda") Object.assign(u, { cx: (u.x0 + u.x1) / 2, cy: (u.y0 + u.y1) / 2, largo: Math.hypot(u.x1 - u.x0, u.y1 - u.y0), marcha: false, piezas: [], st: { movidos: 0 } });
      if (esLugar(u)) u.tarima = null;
      if (u.clase === "bahia") u.pedidos = [];
      if (u.clase === "pad") u.maquina = null;
      if (u.clase === "arsenal") Object.assign(u, { misiles: def.bodegaInicial ?? 0, porBanda: 0, aMano: 0 });
      if (u.clase === "torreta") Object.assign(u, { misiles: 0, yaw: 0, lanzados: 0 });
      return u;
    });
    const e = {
      version: VERSION, nivel: def.clave, rev: def.revision, t: 0, hito: 0, completado: false, hitosT: [],
      presupuesto: def.presupuesto, gastado: 0, ingresado: 0,
      unidades, tarimas: [], sigTarima: 1, sigMisil: 1, tSuministro: 0, salva: null,
      misiles: [], explosiones: [], producidos: {}, pedidos: 0,
    };
    if (conMasa) e.perdida = 0;
    const porId = Object.fromEntries(unidades.map(u => [u.id, u]));
    for (const u of unidades) {
      if (esMaquina(u) && u.pad) { const p = porId[u.pad]; p.maquina = u.id; u.cx = p.cx; u.cy = p.cy; }
      if (u.tarimaInicial) {
        // `tarimaInicial: true` deja una tarima vacía; `{ pieza, n }`, una tarima ya cargada.
        const carga = typeof u.tarimaInicial === "object" ? Array(u.tarimaInicial.n).fill(u.tarimaInicial.pieza) : [];
        const t = { id: `T${e.sigTarima++}`, piezas: carga, en: u.id };
        e.tarimas.push(t);
        if (esMaquina(u)) u.tarimaSalida = t.id; else u.tarima = t.id;
      }
    }
    for (const g of (def.hitos[0].alEmpezar || {}).entregas || []) {
      const l = porId[g.lugar], t = { id: `T${e.sigTarima++}`, piezas: Array(g.n).fill(g.pieza), en: l.id };
      e.tarimas.push(t); l.tarima = t.id;
    }
    return e;
  }
  // Lo que se guarda: el estado tal cual, sin tareas a medias (al volver no hay programas esperándolas).
  const CAMPOS = ["version", "nivel", "rev", "t", "hito", "completado", "hitosT", "presupuesto", "gastado", "ingresado", "unidades", "tarimas", "sigTarima", "sigMisil", "tSuministro", "producidos", "pedidos", "baseHito", "perdida"];
  function serializar(m) {
    const e = JSON.parse(JSON.stringify(Object.fromEntries(CAMPOS.filter(k => m[k] !== undefined).map(k => [k, m[k]]))));
    for (const u of e.unidades) if (esRobot(u)) {
      u.tarea = null;
      // Un brazo sin tarea vuelve a su base: al restaurar no queda a medio camino.
      if (u.base) { u.cx = u.base.x; u.cy = u.base.y; }
    }
    return e;
  }

  function crear(def, guardado) {
    const valido = !!guardado && guardado.version === VERSION && guardado.nivel === def.clave && guardado.rev === def.revision && Array.isArray(guardado.unidades);
    const m = valido ? { ...serializar(guardado), salva: null, misiles: [], explosiones: [] } : estadoInicial(def);
    Object.assign(m, {
      serie: "campaign", def, activo: false, fin: null, energia: { max: def.energia, uso: 0, factor: 1 },
      // Colecciones que la aplicación común espera de cualquier mundo.
      lanzadores: [], sensores: [], reparadores: [], enemigos: [], pendientes: [], colaReparar: [], derribados: [],
      eventos: [], uso: {}, consolas: { log: 0, info: 0, warn: 0, error: 0 },
    });
    indexar(m);
    adjuntarSucesos(m);
    return m;
  }
  // Presencia y encendido salen del hito: las estaciones existen apagadas y se encienden al llegar su hito.
  function indexar(m) {
    const def = m.def, con = new Set(Object.keys(def.inicial));
    m.porId = {};
    for (const u of m.unidades) {
      const desde = u.desde ?? 0;
      u.presente = !(u.clase === "obrero" || u.clase === "banda") || m.hito >= desde;
      u.encendida = m.hito >= desde;
      m.porId[u.id] = u;
    }
    m.maquinas = m.unidades.filter(u => u.presente);
    m.programables = m.maquinas.filter(u => con.has(u.id) && u.encendida);
    m.robots = m.maquinas.filter(esRobot);
    m.estaciones = m.maquinas.filter(esMaquina);
    m.lotes = m.unidades.filter(u => u.clase === "lugar" && u.tipo === "lot");
    m.banda = m.unidades.find(u => u.clase === "banda");
    m.bahia = m.unidades.find(u => u.clase === "bahia");
    m.arsenal = m.unidades.find(u => u.clase === "arsenal");
    m.torretas = m.unidades.filter(u => u.clase === "torreta");
    m.tarimaPorId = Object.fromEntries(m.tarimas.map(t => [t.id, t]));
  }

  // ---------- Lecturas comunes ----------
  const contar = (lista, pieza) => { let n = 0; for (const p of lista) if (p === pieza) n++; return n; };
  const tarimaDe = (m, l) => l && l.tarima ? m.tarimaPorId[l.tarima] : null;
  const totalEntrada = q => Object.values(q.entrada).reduce((a, n) => a + n, 0);
  function capSalida(q) { return MAQUINAS[q.clase].salida; }
  // Piezas sobre las tarimas de la zona de entrada y sobre la tarima de salida.
  const piezasZona = (m, q) => (q.zona || []).flatMap(id => m.tarimaPorId[id]?.piezas ?? []);
  const piezasSalida = (m, q) => q.tarimaSalida ? m.tarimaPorId[q.tarimaSalida]?.piezas ?? [] : [];
  function salidaLlena(m, q) {
    const c = MAQUINAS[q.clase];
    if (c.entregaA) { const d = m.porId[c.entregaA]; return !d || (d.clase === "arsenal" && d.misiles >= ARSENAL.cap); }
    const t = q.tarimaSalida && m.tarimaPorId[q.tarimaSalida];
    const n = huecos(RECETAS[q.receta]);
    if (n === 1) {
      if (t && t.piezas.length < TARIMA_CAP) return false;
      return q.salida.length >= capSalida(q);
    }
    // Con subproductos, el ciclo necesita sitio para todas sus piezas entre la tarima y la salida.
    return (t ? TARIMA_CAP - t.piezas.length : 0) + Math.max(0, capSalida(q) - q.salida.length) < n;
  }
  function estadoMaquina(q, m = null) {
    if (!q.encendida) return "off";
    if (q.enVilo) return "moving";
    if (q.cambio) return "changeover";
    if (q.proceso) return "working";
    if (!q.marcha) return "stopped";
    if (m ? salidaLlena(m, q) : q.salida.length + huecos(RECETAS[q.receta]) - 1 >= capSalida(q)) return "blocked";
    if (q.sinEnergia) return "no_power";
    return "idle";
  }
  // Cuántas piezas de ese tipo hay en un lugar. null: el lugar no existe (0: existe y no tiene).
  function cuantos(m, id, pieza) {
    const e = m.porId[id];
    if (!e || !e.presente) return null;
    if (esLugar(e)) { const t = tarimaDe(m, e); return t ? contar(t.piezas, pieza) : 0; }
    if (esMaquina(e)) return contar(e.salida, pieza) + (e.entrada[pieza] || 0) + contar(piezasZona(m, e), pieza) + contar(piezasSalida(m, e), pieza);
    if (e.clase === "banda") return contar(e.piezas.map(x => x.pieza), pieza);
    if (e.clase === "arsenal" || e.clase === "torreta") return pieza === "missile" ? e.misiles : 0;
    if (esRobot(e)) return e.carga === pieza ? 1 : 0;
    return 0;
  }
  const enLotes = (m, pieza) => m.lotes.reduce((a, l) => a + (cuantos(m, l.id, pieza) || 0), 0);
  function valorMeta(m, meta) {
    if (meta.tipo === "en") return cuantos(m, meta.lugar, meta.pieza) || 0;
    if (meta.tipo === "lotes") return enLotes(m, meta.pieza);
    if (meta.tipo === "banda") return m.arsenal.porBanda;
    if (meta.tipo === "tarima") return tarimaDe(m, m.porId[meta.lugar]) ? 1 : 0;
    // Piezas fabricadas desde que empezó el hito.
    if (meta.tipo === "hechos") return (m.producidos[meta.pieza] || 0) - ((m.baseHito || {})[meta.pieza] || 0);
    return 0;
  }
  // Las metas del hito en curso (o del último, ya cumplido, al terminar el nivel).
  function metas(m) {
    const h = m.def.hitos[m.hito];
    return h.metas.map(meta => { const valor = valorMeta(m, meta); return { ...meta, valor, cumplida: m.completado || valor >= meta.n }; });
  }

  // Lo que ven los programas al despertar. Datos planos: viaja a los workers.
  function instantanea(m) {
    const u = {};
    for (const e of m.maquinas) {
      let d;
      if (e.clase === "obrero") d = { k: "robot", cargo: e.carga, busy: !!e.tarea };
      else if (e.clase === "montacargas") d = { k: "carretilla", cargo: e.carga ? (e.carga.tipo === "tarima" ? "pallet" : e.carga.id) : null, busy: !!e.tarea };
      else if (esMaquina(e)) {
        const c = MAQUINAS[e.clase], tiene = { ...e.entrada }, sale = [...e.salida, ...piezasSalida(m, e)];
        for (const p of piezasZona(m, e)) tiene[p] = (tiene[p] || 0) + 1;
        d = { k: "maquina", on: e.encendida, input: Object.values(tiene).reduce((a, n) => a + n, 0), output: sale.length, outputFull: salidaLlena(m, e), state: estadoMaquina(e, m),
          recipe: e.cambio ? e.cambio.a : e.receta, made: e.hechos, running: e.marcha, recetas: c.recetas, tiene, sale };
      } else if (esLugar(e)) {
        const t = tarimaDe(m, e);
        d = { k: e.clase, pallet: !!t, items: t ? t.piezas.length : 0, free: t ? TARIMA_CAP - t.piezas.length : 0, tiene: t ? [...t.piezas] : [] };
        if (e.clase === "bahia") d.pending = e.pedidos.length;
      } else if (e.clase === "pad") d = { k: "pad", free: !e.maquina, machine: e.maquina };
      else if (e.clase === "pila") d = { k: "pila" };
      else if (e.clase === "banda") d = { k: "banda", on: e.encendida, items: e.piezas.length, running: e.marcha, state: !e.encendida ? "off" : e.marcha ? "running" : "stopped" };
      else if (e.clase === "arsenal") d = { k: "arsenal", missiles: e.misiles, received: e.porBanda + e.aMano + (e.porMaquina || 0) };
      else if (e.clase === "torreta") d = { k: "torreta", missiles: e.misiles };
      else if (e.clase === "control") d = { k: "control", on: e.encendida, power: { used: m.energia.uso, max: m.energia.max }, budget: m.presupuesto, milestone: m.def.hitos[m.hito].clave };
      if (d) { if (Object.hasOwn(m.def.inicial, e.id)) d.prog = true; u[e.id] = d; }
    }
    return { t: r2(m.t), u, maestro: m.hito >= HITO_MAESTRO ? "CTL-01" : null, presupuesto: m.presupuesto, coste: COSTE, piezas: Object.keys(PIEZAS), luces: LUCES };
  }
  return { esMaquina, esRobot, esLugar, conMasa, conMasaReceta, perdidaDe, masaEnPlanta, huecos, crear, serializar, indexar, contar, tarimaDe, totalEntrada, capSalida, piezasZona, piezasSalida, salidaLlena, estadoMaquina, cuantos, enLotes, valorMeta, metas, instantanea };
}
