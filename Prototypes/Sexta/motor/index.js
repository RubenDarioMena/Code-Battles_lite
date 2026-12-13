import { crearEstado, r2 } from './estado.js';
import { anotarSuceso } from '../../../paquetes/nucleo/index.js';
/** @param {any} cat catálogo de la campaña */
export function crearMotor(cat) {
  const { VERSION, PIEZAS, RECETAS, MAQUINAS, ROBOT, BANDA, COSTE, PEDIDO, ARSENAL, TORRETA, LUCES, TARIMA_CAP, HITO_MAESTRO } = cat;
  const RADIO = cat.RADIO ?? {};
  const { esMaquina, esRobot, esLugar, conMasa, conMasaReceta, perdidaDe, masaEnPlanta, huecos, crear, serializar, indexar, contar, tarimaDe, totalEntrada, capSalida, piezasZona, piezasSalida, salidaLlena, estadoMaquina, cuantos, enLotes, valorMeta, metas, instantanea } = crearEstado(cat);
  // ---------- Simulación ----------
  function conectar(m, hooks = {}) {
    const def = m.def;
    const registrar = hooks.registrar || (() => {}), terminarOriginal = hooks.terminarOrden || (() => {});
    function terminarOrden(unidad, encargo, resultado) {
      anotarSuceso(m, "encargo-terminado", unidad, { encargo, resultado });
      return terminarOriginal(unidad, encargo, resultado);
    }
    const puntoDe = l => {
      if (!l || !l.presente) return null;
      if (esMaquina(l)) { if (l.enVilo) return null; const p = l.pad ? m.porId[l.pad] : l; return { x: p.ax ?? p.cx, y: p.ay ?? p.cy }; }
      return l.ax == null ? null : { x: l.ax, y: l.ay };
    };
    // El brazo se acerca hasta tocar el objeto (no a su punto de trabajo del pasillo) sin salir de su alcance.
    function puntoBrazo(r, l) {
      if (!l || !l.presente || (esMaquina(l) && l.enVilo)) return null;
      const dx = r.base.x - l.cx, dy = r.base.y - l.cy, d = Math.hypot(dx, dy);
      if (d > r.alcance + 1e-9) return "fuera";
      const toque = Math.min(d, 0.9);
      return d < 1e-9 ? { x: l.cx, y: l.cy } : { x: l.cx + dx / d * toque, y: l.cy + dy / d * toque };
    }

    // --- Encargos de los robots ---
    function iniciarOrden(id, encargo) {
      const r = m.porId[id], [lugarId, pieza] = encargo.args, l = m.porId[lugarId];
      const ya = res => { terminarOrden(id, encargo.id, res); return res; };
      if (!esRobot(r) || !r.presente) return ya("no_disponible");
      if (r.tarea) return ya("ocupado");
      r.st.encargos++;
      if (encargo.verbo === "pickUp" && r.carga) return ya("manos_llenas");
      if (encargo.verbo === "deliver" && !r.carga) return ya("manos_vacias");
      const p = r.alcance ? puntoBrazo(r, l) : puntoDe(l);
      if (p === "fuera") return ya("fuera_de_alcance");
      if (!p) return ya(esMaquina(l) && l.enVilo ? "no_disponible" : "rechazado");
      const op = encargo.verbo === "goTo" ? 0 : ROBOT[r.clase].op;
      r.tarea = { id: encargo.id, verbo: encargo.verbo, lugar: lugarId, pieza: pieza ?? null, x: p.x, y: p.y, x0: r.cx, y0: r.cy, fase: "ir", op, op0: op };
      return null;
    }
    function cancelarTareas() { for (const r of m.robots) { r.tarea = null; if (r.base) { r.cx = r.base.x; r.cy = r.base.y; } } }

    function resolver(r, t) {
      const l = m.porId[t.lugar];
      if (t.verbo === "goTo") return "ok";
      if (!l || !l.presente || (esMaquina(l) && l.enVilo)) return "no_disponible";
      return r.clase === "obrero" ? (t.verbo === "pickUp" ? obreroRecoge(r, l, t.pieza) : obreroEntrega(r, l))
        : (t.verbo === "pickUp" ? montacargasRecoge(r, l) : montacargasEntrega(r, l));
    }
    function obreroRecoge(r, l, pieza) {
      if (esLugar(l)) {
        const t = tarimaDe(m, l);
        if (!t) return "sin_tarima";
        const i = pieza ? t.piezas.lastIndexOf(pieza) : t.piezas.length - 1;
        if (i < 0) return "viaje_vacio";
        r.carga = t.piezas.splice(i, 1)[0]; return "ok";
      }
      if (esMaquina(l)) {
        const i = pieza ? l.salida.lastIndexOf(pieza) : l.salida.length - 1;
        if (i >= 0) { r.carga = l.salida.splice(i, 1)[0]; return "ok"; }
        // Lo que la máquina dejó en su tarima de salida también se puede retirar.
        const ts = l.tarimaSalida && m.tarimaPorId[l.tarimaSalida];
        if (ts) { const k = pieza ? ts.piezas.lastIndexOf(pieza) : ts.piezas.length - 1; if (k >= 0) { r.carga = ts.piezas.splice(k, 1)[0]; return "ok"; } }
        // Una pieza que quedó en la entrada (por ejemplo, tras cambiar de receta) también se puede retirar.
        if (pieza && l.entrada[pieza] > 0 && !l.proceso) { l.entrada[pieza]--; r.carga = pieza; return "ok"; }
        return "viaje_vacio";
      }
      return "rechazado";
    }
    function cabeEnMaquina(q, pieza) {
      const c = MAQUINAS[q.clase], R = RECETAS[q.receta];
      if (!R.entra[pieza]) return "rechazado";
      if (c.ranuras) {
        const clase = PIEZAS[pieza].clase;
        let usadas = 0; for (const [p, n] of Object.entries(q.entrada)) if (PIEZAS[p].clase === clase) usadas += n;
        return usadas < c.ranuras[clase] ? "ok" : "lleno";
      }
      return totalEntrada(q) < c.entrada ? "ok" : "lleno";
    }
    function obreroEntrega(r, l) {
      const pieza = r.carga;
      if (esLugar(l)) {
        const t = tarimaDe(m, l);
        if (!t) return "sin_tarima";
        if (t.piezas.length >= TARIMA_CAP) return "lleno";
        t.piezas.push(pieza); r.carga = null; return "ok";
      }
      if (esMaquina(l)) {
        if (!l.encendida) return "no_disponible";
        const res = cabeEnMaquina(l, pieza);
        if (res !== "ok") return res;
        l.entrada[pieza] = (l.entrada[pieza] || 0) + 1; r.carga = null; return "ok";
      }
      if (l.clase === "banda") {
        if (pieza !== "missile" || !l.encendida) return "rechazado";
        const ultimo = l.piezas[l.piezas.length - 1];
        if (ultimo && ultimo.s < BANDA.paso) return "lleno";
        l.piezas.push({ pieza, s: 0 }); r.carga = null; anotarSuceso(m, "misil-banda", l.id, { desde: r.id }); return "ok";
      }
      if (l.clase === "arsenal") {
        if (pieza !== "missile") return "rechazado";
        if (l.misiles >= ARSENAL.cap) return "lleno";
        l.misiles++; l.aMano++; cobrar(); anotarSuceso(m, "misil-arsenal", l.id, { desde: r.id, misiles: l.misiles }); r.carga = null; return "ok";
      }
      return "rechazado";
    }
    const conTarimas = q => !!(MAQUINAS[q.clase].zona || MAQUINAS[q.clase].salidaTarima);
    function montacargasRecoge(r, l) {
      if (esLugar(l)) {
        const t = tarimaDe(m, l);
        if (!t) return "viaje_vacio";
        l.tarima = null; t.en = r.id; r.carga = { tipo: "tarima", id: t.id }; return "ok";
      }
      if (l.clase === "pila") {
        const t = { id: `T${m.sigTarima++}`, piezas: [], en: r.id };
        m.tarimas.push(t); m.tarimaPorId[t.id] = t; r.carga = { tipo: "tarima", id: t.id }; return "ok";
      }
      // Máquina con tarimas: el montacargas se lleva la tarima de salida (con lo que haya fabricado).
      if (esMaquina(l) && conTarimas(l)) {
        if (!l.tarimaSalida) return "viaje_vacio";
        const t = m.tarimaPorId[l.tarimaSalida];
        l.tarimaSalida = null; t.en = r.id; r.carga = { tipo: "tarima", id: t.id }; return "ok";
      }
      if (esMaquina(l)) {
        if (MAQUINAS[l.clase].peso > ROBOT.montacargas.cargaMax) return "muy_pesado";
        if (l.proceso || l.cambio) return "ocupado";
        if (l.pad) m.porId[l.pad].maquina = null;
        l.pad = null; l.enVilo = true; r.carga = { tipo: "maquina", id: l.id }; return "ok";
      }
      return "rechazado";
    }
    function montacargasEntrega(r, l) {
      const c = r.carga;
      if (c.tipo === "tarima") {
        const t = m.tarimaPorId[c.id];
        if (esLugar(l)) {
          if (l.tarima) return "ocupado";
          l.tarima = t.id; t.en = l.id; r.carga = null; return "ok";
        }
        if (l.clase === "pila") {
          if (t.piezas.length) return "rechazado";
          m.tarimas.splice(m.tarimas.indexOf(t), 1); delete m.tarimaPorId[t.id]; r.carga = null; return "ok";
        }
        // Máquina con tarimas: una tarima vacía va a su salida; una con piezas, a su zona de entrada.
        if (esMaquina(l) && conTarimas(l)) {
          if (!l.encendida) return "no_disponible";
          const cm = MAQUINAS[l.clase];
          if (!t.piezas.length) {
            if (!cm.salidaTarima) return "rechazado";
            if (l.tarimaSalida) return "ocupado";
            l.tarimaSalida = t.id; t.en = l.id; r.carga = null; return "ok";
          }
          if (!cm.zona) return "rechazado";
          if (!t.piezas.some(p => RECETAS[l.receta].entra[p])) return "rechazado";
          if (l.zona.length >= cm.zona) return "ocupado";
          l.zona.push(t.id); t.en = l.id; r.carga = null; return "ok";
        }
        return "rechazado";
      }
      if (l.clase !== "pad") return "rechazado";
      if (l.maquina) return "ocupado";
      const q = m.porId[c.id];
      l.maquina = q.id; q.pad = l.id; q.cx = l.cx; q.cy = l.cy; q.enVilo = false; r.carga = null; return "ok";
    }

    // --- Modos: se aplican al instante ---
    function aplicarModo(id, verbo, args) {
      const e = m.porId[id];
      if (!e || !e.presente) return "no_disponible";
      if ((esMaquina(e) || e.clase === "banda") && !e.encendida) return "apagada";
      if (verbo === "start" || verbo === "stop") { e.marcha = verbo === "start"; return "ok"; }
      if (verbo === "light") { e.luz = args[0] === "off" ? "off" : args[0]; return "ok"; }
      if (verbo === "setRecipe") {
        const destino = e.cambio ? e.cambio.a : e.receta;
        if (destino === args[0]) return "ok";
        if (e.proceso || e.cambio) return "ocupado";
        e.cambio = { a: args[0], falta: MAQUINAS[e.clase].cambio, total: MAQUINAS[e.clase].cambio };
        return "ok";
      }
      if (verbo === "request") {
        const pieza = args[0], coste = COSTE[pieza];
        if (e.pedidos.length >= PEDIDO.cola) return "ocupado";
        if (m.presupuesto < coste) return "sin_fondos";
        m.presupuesto -= coste; m.gastado += coste; m.pedidos++;
        const antes = e.pedidos[e.pedidos.length - 1];
        e.pedidos.push({ pieza, n: PEDIDO.n, pide: m.t, llega: r2(Math.max(m.t, antes ? antes.llega : 0) + PEDIDO.espera) });
        return "ok";
      }
      return "rechazado";
    }
    // Los programas dejaron de correr: las luces vuelven a su cableado (el sensor de salida).
    function soltarLuces() { for (const q of m.estaciones) q.luz = null; }

    // --- Colocar: el jugador mueve un puesto, una máquina o un brazo dentro de la losa ---
    const movible = u => (u.clase === "lugar" && u.tipo === "lot") || (esMaquina(u) && !u.pad) || (esRobot(u) && !!u.alcance);
    // Girar solo tiene sentido con punto de trabajo: el giro lo lleva alrededor del centro, y con él el frente de la
    // máquina o la tarima. Un brazo anclado no tiene frente.
    const girable = u => !!u && u.ax != null;
    // Cuartos de vuelta en el sentido de las agujas del reloj, visto desde arriba (x al este, y al sur):
    // (dx, dy) → (−dy, dx). Devuelve el punto de trabajo tras colocar en (x, y), sin tocar el mundo.
    function puntoGirado(u, x, y, giro) {
      if (!girable(u)) return { giro: 0, ax: null, ay: null };
      const g = ((Math.trunc(giro) || 0) % 4 + 4) % 4;
      let dx = u.ax - (u.base ? u.base.x : u.cx), dy = u.ay - (u.base ? u.base.y : u.cy);
      for (let k = 0; k < g; k++) [dx, dy] = [-dy, dx];
      return { giro: g, ax: r2(x + dx), ay: r2(y + dy) };
    }
    // Por qué no se puede colocar ahí, o null si se puede. La vista lo pregunta para pintar el fantasma.
    function motivoColocar(u, x, y, giro) {
      const losa = def.mapa?.losa;
      if (!u || !u.presente || !movible(u)) return "no_movible";
      if (!Number.isFinite(x) || !Number.isFinite(y)) return "fuera_de_losa";
      const rad = e => RADIO[e.clase] ?? 1;
      if (losa && (x < losa.x0 + rad(u) || x > losa.x1 - rad(u) || y < losa.y0 + rad(u) || y > losa.y1 - rad(u))) return "fuera_de_losa";
      // El punto de trabajo, girado o no, también ha de quedar en la losa: es donde se para el obrero.
      const p = puntoGirado(u, x, y, giro);
      if (losa && p.ax != null && (p.ax < losa.x0 || p.ax > losa.x1 || p.ay < losa.y0 || p.ay > losa.y1)) return "fuera_de_losa";
      if ((esMaquina(u) && (u.proceso || u.cambio || u.enVilo)) || (esRobot(u) && (u.tarea || u.carga))) return "ocupado";
      for (const o of m.unidades) {
        // Un brazo anclado que aún no ha llegado (su hito `desde`) ya reserva su base: aparecería dentro de la pieza.
        const reserva = o.presente || (esRobot(o) && !!o.alcance);
        if (o === u || !reserva || o.clase === "torreta" || o.clase === "banda" || (esRobot(o) && !o.alcance)) continue;
        const ox = o.base ? o.base.x : o.cx, oy = o.base ? o.base.y : o.cy;
        if (Math.hypot(ox - x, oy - y) < (rad(u) + rad(o)) * 0.75) return "ocupado";
      }
      return null;
    }
    // Lo que respondería `colocar` y dónde quedaría el punto de trabajo (null sin él), para el fantasma del colocador.
    function probarColocar(id, x, y, giro = 0) {
      const u = m.porId[id], p = u ? puntoGirado(u, x, y, giro) : { ax: null, ay: null };
      return { resultado: motivoColocar(u, x, y, giro) ?? "ok", ax: p.ax, ay: p.ay };
    }
    function colocar(id, x, y, giro = 0) {
      const u = m.porId[id], motivo = motivoColocar(u, x, y, giro);
      if (motivo) return motivo;
      const p = puntoGirado(u, x, y, giro);
      const dx = x - (u.base ? u.base.x : u.cx), dy = y - (u.base ? u.base.y : u.cy);
      u.cx += dx; u.cy += dy;
      if (p.giro) { u.ax = p.ax; u.ay = p.ay; } else if (u.ax != null) { u.ax += dx; u.ay += dy; }
      if (u.base) { u.base.x = x; u.base.y = y; u.cx = x; u.cy = y; }
      anotarSuceso(m, "colocada", id, p.giro ? { x: r2(x), y: r2(y), giro: p.giro } : { x: r2(x), y: r2(y) });
      return "ok";
    }

    // --- Paso fijo ---
    function cobrar() { m.presupuesto += ARSENAL.pago; m.ingresado += ARSENAL.pago; }
    function pasoRobot(r, dt) {
      const t = r.tarea;
      if (!t) return;
      if (t.fase === "ir") {
        const dx = t.x - r.cx, dy = t.y - r.cy, d = Math.hypot(dx, dy), mov = ROBOT[r.clase].vel * dt;
        if (d > mov + 1e-9) { r.cx += dx / d * mov; r.cy += dy / d * mov; r.rumbo = Math.atan2(dy, dx); r.st.metros += mov; return; }
        r.cx = t.x; r.cy = t.y; r.st.metros += d; t.fase = "op";
        if (t.op > 1e-9) return;  // la operación empieza en el paso siguiente
      } else t.op -= dt;
      if (t.op <= 1e-9) { r.tarea = null;
        const carga = r.carga, resultado = resolver(r, t);
        if (resultado === "ok" && (t.verbo === "pickUp" || t.verbo === "deliver"))
          anotarSuceso(m, t.verbo === "pickUp" ? "recogida" : "entrega", r.id,
            { lugar: t.lugar, carga: t.verbo === "pickUp" ? r.carga : carga });
        terminarOrden(r.id, t.id, resultado); }
    }
    // Cuántas piezas de cada tipo puede tomar la máquina: su entrada y las tarimas de su zona.
    function disponible(q, p) {
      let n = q.entrada[p] || 0;
      for (const id of q.zona || []) { const t = m.tarimaPorId[id]; if (t) n += contar(t.piezas, p); }
      return n;
    }
    function tiene(q, R) { for (const [p, n] of Object.entries(R.entra)) if (disponible(q, p) < n) return false; return true; }
    function tomar(q, R) {
      for (const [p, n] of Object.entries(R.entra)) {
        let falta = n;
        const deEntrada = Math.min(falta, q.entrada[p] || 0);
        if (deEntrada) { q.entrada[p] -= deEntrada; falta -= deEntrada; }
        for (const id of q.zona || []) {
          const t = m.tarimaPorId[id];
          while (falta && t) { const i = t.piezas.lastIndexOf(p); if (i < 0) break; t.piezas.splice(i, 1); falta--; }
        }
      }
      // La tarima que se vacía en la zona se retira sola y deja sitio a la siguiente.
      if (q.zona) for (const id of [...q.zona]) {
        const t = m.tarimaPorId[id];
        if (t && !t.piezas.length) { q.zona.splice(q.zona.indexOf(id), 1); m.tarimas.splice(m.tarimas.indexOf(t), 1); delete m.tarimaPorId[id]; }
      }
    }
    const usoAhora = () => m.estaciones.reduce((a, q) => a + (q.proceso ? MAQUINAS[q.clase].kw : 0), 0);
    function sacar(q, pieza) {
      const c = MAQUINAS[q.clase];
      if (c.entregaA) {
        const d = m.porId[c.entregaA];
        d.misiles++; d.porMaquina = (d.porMaquina || 0) + 1; cobrar();
        anotarSuceso(m, "misil-arsenal", d.id, { desde: q.id, misiles: d.misiles });
        return;
      }
      const t = q.tarimaSalida && m.tarimaPorId[q.tarimaSalida];
      if (t && t.piezas.length < TARIMA_CAP) t.piezas.push(pieza); else q.salida.push(pieza);
    }
    function pasoMaquina(q, dt, factor) {
      if (!q.encendida || q.enVilo) return;
      // Lo que esperaba en la salida cae sobre la tarima de salida en cuanto la hay.
      const ts = q.tarimaSalida && m.tarimaPorId[q.tarimaSalida];
      if (ts) while (q.salida.length && ts.piezas.length < TARIMA_CAP) ts.piezas.push(q.salida.shift());
      if (q.cambio) {
        q.cambio.falta -= dt;
        if (q.cambio.falta <= 1e-9) { q.receta = q.cambio.a; q.cambio = null; }
        return;
      }
      if (q.proceso) {
        q.proceso.prog += dt * factor * (MAQUINAS[q.clase].ritmo ?? 1); q.st.tTrabajo += dt;
        const R = RECETAS[q.proceso.receta];
        if (q.proceso.prog >= R.t - 1e-9) {
          sacar(q, R.sale); q.hechos++; q.st.ciclos++; q.proceso = null;
          m.producidos[R.sale] = (m.producidos[R.sale] || 0) + 1;
          for (const [p, n] of Object.entries(R.sub || {})) for (let i = 0; i < n; i++) { sacar(q, p); m.producidos[p] = (m.producidos[p] || 0) + 1; }
          // La masa que no sale en ninguna pieza es pérdida registrada (escoria, humo), nunca materia que desaparece.
          if (m.perdida !== undefined && conMasaReceta(R)) m.perdida += perdidaDe(R);
          anotarSuceso(m, "produccion", q.id, R.sub ? { pieza: R.sale, hechos: q.hechos, sub: { ...R.sub } } : { pieza: R.sale, hechos: q.hechos });
        }
      }
      if (!q.proceso && q.marcha) {
        const R = RECETAS[q.receta], c = MAQUINAS[q.clase];
        if (salidaLlena(m, q)) q.st.tBloqueo += dt;
        else if (!tiene(q, R)) q.st.tSinMaterial += dt;
        else if (c.umbral && usoAhora() + c.kw > m.energia.max + 1e-9) { q.sinEnergia = true; q.st.tSinEnergia = (q.st.tSinEnergia || 0) + dt; }
        else {
          if (c.umbral) q.sinEnergia = false;
          tomar(q, R);
          q.proceso = { receta: q.receta, prog: 0 };
        }
      }
    }
    function pasoBanda(b, dt, factor) {
      if (!b || !b.presente || !b.marcha) return;
      const avance = BANDA.vel * dt * factor, ars = m.arsenal;
      for (let i = 0; i < b.piezas.length; i++) {
        const lim = i === 0 ? b.largo : b.piezas[i - 1].s - BANDA.paso;
        b.piezas[i].s = Math.max(b.piezas[i].s, Math.min(lim, b.piezas[i].s + avance));
      }
      if (b.piezas.length && b.piezas[0].s >= b.largo - 1e-9 && ars.misiles < ARSENAL.cap) {
        b.piezas.shift(); ars.misiles++; ars.porBanda++; b.st.movidos++; cobrar();
        anotarSuceso(m, "misil-arsenal", ars.id, { desde: b.id, misiles: ars.misiles });
      }
      // La banda toma sola los misiles terminados de la ensambladora.
      const asm = m.porId["ASM-01"], ultimo = b.piezas[b.piezas.length - 1];
      if (asm && asm.encendida && (!ultimo || ultimo.s >= BANDA.paso)) {
        const k = asm.salida.indexOf("missile");
        if (k >= 0) { asm.salida.splice(k, 1); b.piezas.push({ pieza: "missile", s: 0 }); anotarSuceso(m, "misil-banda", b.id, { desde: asm.id }); }
      }
    }
    function pasoBahia(b) {
      if (!b) return;
      const p = b.pedidos[0];
      if (!p || m.t < p.llega - 1e-9 || b.tarima) return;
      b.pedidos.shift();
      const t = { id: `T${m.sigTarima++}`, piezas: Array(p.n).fill(p.pieza), en: b.id };
      m.tarimas.push(t); m.tarimaPorId[t.id] = t; b.tarima = t.id;
      anotarSuceso(m, "entrega-pedido", b.id, { pieza: p.pieza, n: p.n, tarima: t.id });
      registrar(b.id, null, `entrega: ${p.n} × ${p.pieza}`, "ok", "sensor");
      if (hooks.entrega) hooks.entrega(b, p);
    }
    // La bodega abastece a las torretas de la muralla: el consumidor militar de la fábrica.
    function pasoArsenal(dt) {
      const ars = m.arsenal;
      if (!ars || m.hito < 5 || !ars.misiles || (m.salva && !m.salva.hecha) || !m.torretas.length) return;
      m.tSuministro += dt;
      if (m.tSuministro < ARSENAL.suministro) return;
      const t = [...m.torretas].sort((a, b) => a.misiles - b.misiles)[0];
      if (t && t.misiles < TORRETA.cap) { t.misiles++; ars.misiles--; m.tSuministro = 0; anotarSuceso(m, "suministro", t.id, { desde: ars.id, misiles: t.misiles }); }
    }
    function pasoSalva() {
      const s = m.salva;
      for (const mi of m.misiles) if (!mi.hecho && m.t >= mi.t0 + mi.dur - 1e-9) { mi.hecho = true; m.explosiones.push({ t0: m.t, x: mi.x1, y: mi.y1, z: mi.z1 }); anotarSuceso(m, "explosion", null, { misil: mi.id, x: mi.x1, y: mi.y1, z: mi.z1 }); }
      if (m.misiles.some(mi => mi.hecho)) m.misiles = m.misiles.filter(mi => !mi.hecho);
      if (m.explosiones.length) m.explosiones = m.explosiones.filter(x => m.t - x.t0 < 0.8);
      if (!s || s.hecha || m.t < s.sig - 1e-9) return;
      const con = m.torretas.filter(t => t.misiles > 0);
      if (!con.length) { s.hecha = true; if (hooks.salva) hooks.salva(s); return; }
      const t = con[s.n % con.length], d = def.mapa.dianas[s.n % def.mapa.dianas.length];
      t.misiles--; t.lanzados++; t.yaw = Math.atan2(d.y - t.cy, d.x - t.cx);
      const dist = Math.hypot(d.x - t.cx, d.y - t.cy);
      m.misiles.push({ id: m.sigMisil++, x0: t.cx, y0: t.cy, z0: TORRETA.alto, x1: d.x, y1: d.y, z1: 0, t0: m.t, dur: dist / TORRETA.vel, arco: 2.5 });
      anotarSuceso(m, "disparo", t.id, { misil: m.sigMisil - 1, x: d.x, y: d.y });
      s.n++; s.sig = m.t + TORRETA.cadencia;
    }
    // Salva de prueba: las torretas disparan a las dianas lo que les dio la bodega.
    function salva() {
      if (m.salva && !m.salva.hecha) return false;
      if (!m.torretas.some(t => t.misiles > 0)) return false;
      m.salva = { sig: m.t + 1, n: 0, hecha: false };
      return true;
    }

    // `sinHitos`: la planta sigue (por ejemplo durante una batalla) sin cumplir ni cambiar de hito.
    function paso(dt, { sinHitos = false } = {}) {
      m.t += dt;
      for (const r of m.robots) pasoRobot(r, dt);
      for (const r of m.robots) if (r.carga && r.carga.tipo === "maquina") { const q = m.porId[r.carga.id]; q.cx = r.cx; q.cy = r.cy; }
      let uso = 0;
      for (const q of m.estaciones) if (q.proceso) uso += MAQUINAS[q.clase].kw;
      const b = m.banda;
      if (b && b.presente && b.marcha && b.piezas.length) uso += BANDA.kw;
      const factor = uso > m.energia.max ? m.energia.max / uso : 1;
      m.energia.uso = uso; m.energia.factor = factor;
      for (const q of m.estaciones) pasoMaquina(q, dt, factor);
      pasoBanda(b, dt, factor);
      pasoBahia(m.bahia);
      pasoArsenal(dt);
      pasoSalva();
      if (!sinHitos) evaluar();
    }

    // --- Hitos ---
    function empezarHito(n) {
      indexar(m);
      // Solo los niveles con metas «hechos» guardan la producción con la que empezó el hito.
      if (def.hitos.some(h => h.metas.some(x => x.tipo === "hechos"))) m.baseHito = { ...m.producidos };
      const al = def.hitos[n].alEmpezar || {};
      for (const g of al.entregas || []) {
        const b = m.porId[g.lugar], antes = b.pedidos[b.pedidos.length - 1];
        b.pedidos.push({ pieza: g.pieza, n: g.n, pide: m.t, llega: r2(Math.max(m.t, antes ? antes.llega : 0) + PEDIDO.programada), programada: true });
      }
    }
    function evaluar() {
      if (m.completado || !metas(m).every(x => x.cumplida)) return;
      const hecho = m.hito;
      m.hitosT[hecho] = r2(m.t);
      m.presupuesto += def.premioHito; m.ingresado += def.premioHito;
      if (hecho + 1 < def.hitos.length) { m.hito = hecho + 1; empezarHito(m.hito); }
      else { m.completado = true; salva(); }
      anotarSuceso(m, "hito", null, { hecho, siguiente: m.completado ? null : m.hito, completado: m.completado });
      if (hooks.hito) hooks.hito({ hecho, siguiente: m.completado ? null : m.hito, completado: m.completado });
    }
    // Nada puede cambiar ya: sin tareas, procesos, cambios, pedidos, banda en marcha ni salva.
    function quieto() {
      if (m.robots.some(r => r.tarea) || m.misiles.length || (m.salva && !m.salva.hecha) || (m.bahia && m.bahia.pedidos.length)) return false;
      for (const q of m.estaciones) {
        if (q.proceso || q.cambio) return false;
        // Una máquina que espera energía cuenta como quieta: nada la desbloquea si las demás están paradas.
        if (q.encendida && !q.enVilo && q.marcha && !salidaLlena(m, q) && tiene(q, RECETAS[q.receta])
          && !(MAQUINAS[q.clase].umbral && usoAhora() + MAQUINAS[q.clase].kw > m.energia.max + 1e-9)) return false;
      }
      const b = m.banda;
      if (b && b.presente && b.marcha) {
        if (b.piezas.some((x, i) => x.s < (i === 0 ? b.largo : b.piezas[i - 1].s - BANDA.paso) - 1e-6)) return false;
        if (b.piezas.length && m.arsenal.misiles < ARSENAL.cap) return false;
        const asm = m.porId["ASM-01"]; if (asm && asm.salida.includes("missile")) return false;
      }
      if (m.hito >= 5 && m.arsenal && m.arsenal.misiles && m.torretas.some(t => t.misiles < TORRETA.cap)) return false;
      return true;
    }
    return { paso, iniciarOrden, cancelarTareas, aplicarModo, soltarLuces, evaluar, salva, quieto, colocar, probarColocar, empezarHito,
      instantanea: () => instantanea(m), metas: () => metas(m), cuantos: (id, pieza) => cuantos(m, id, pieza) };
  }

  return { VERSION, crear, serializar, indexar, instantanea, metas, cuantos, enLotes, estadoMaquina, totalEntrada,
    capSalida, tarimaDe, esMaquina, esRobot, conectar, piezasZona, piezasSalida, salidaLlena, masaEnPlanta };
}
