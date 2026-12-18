/* Tablero cenital. El vector y las cámaras ortográficas comparten los datos
 * dibujados en píxeles. Ninguna animación añade estado a las reglas del juego. */
(() => {
  "use strict";
  const TAU = Math.PI * 2, oscuro = "#081118", acero = "#516775", hueso = "#f3e9ce";
  const turquesa = "#36b9b6", luz = "#88ffeb", naranja = "#ff754f";
  const material = { cobre: "#ffac57", silicio: "#67d7ff" };
  const reducir = matchMedia("(prefers-reduced-motion: reduce)");

  function encuadre(w, h, estado, angulo = 0) {
    const filas = estado.rows * Math.cos(angulo);
    const arriba = Math.min(56, h * .19), abajo = Math.min(40, h * .14);
    const T = Math.min(w / (estado.cols + .55), (h - arriba - abajo) / filas);
    return { T, ox: (w - T * estado.cols) / 2, oy: arriba + (h - arriba - abajo - filas * T) / 2 };
  }

  function dibujar(c, estado, off, visor, reglas) {
    const { mundo: m, col, seleccionadas, cols, rows } = estado;
    const { alcance, radioDe, LINEA_BASE, MISIL, TIPOS } = reglas;
    const cv = c.canvas, w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 3);
    if (cv.width !== Math.round(w * dpr)) cv.width = Math.round(w * dpr);
    if (cv.height !== Math.round(h * dpr)) cv.height = Math.round(h * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    const geo = encuadre(w, h, estado), T = visor ? visor.escala() : geo.T;
    if (!visor) estado.geo2 = geo;
    const punto = (x, y, z = 0) => visor ? visor.proyectar(x, z, y, w, h) : { x: geo.ox + T * x, y: geo.oy + T * y };
    const t = m.t + off, animar = !reducir.matches;
    const origen = punto(0, 0), fin = punto(cols, rows), pasoY = (fin.y - origen.y) / rows;
    c.save();
    c.lineJoin = c.lineCap = "round";
    function pintar(fondo, borde, grosor = 1) {
      if (fondo) { c.fillStyle = fondo; c.fill(); }
      if (borde) { c.strokeStyle = borde; c.lineWidth = grosor; c.stroke(); }
    }
    function caja(x, y, a, b, r, ...tinta) {
      c.beginPath(); c.roundRect(x, y, a, b, r); pintar(...tinta);
    }
    function disco(x, y, r, ...tinta) {
      c.beginPath(); c.arc(x, y, r, 0, TAU); pintar(...tinta);
    }
    function trazo(x, y, u, v, color, grosor = 1) {
      c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); pintar(null, color, grosor);
    }
    function aro(p, r, color, grosor = 1.5, avance = 1) {
      c.beginPath(); c.ellipse(p.x, p.y, T * r, pasoY * r, 0, -Math.PI / 2, TAU * (avance - .25));
      if (reglas.vista === "glaciar") pintar(null, "#0a164caa", grosor + 2);
      pintar(null, color, grosor);
    }
    function placa(p, dy, texto, color, tam = 11, ancho = Infinity) {
      c.font = 'bold ' + tam + 'px monospace'; c.textAlign = "center"; c.textBaseline = "middle";
      const a = Math.min(ancho, c.measureText(texto).width + 8), y = p.y + dy;
      const x = Math.max(a / 2, Math.min(w - a / 2, p.x));
      caja(x - a / 2, y - tam * .68, a, tam * 1.36, 3, "#071117f5");
      c.fillStyle = color; c.fillText(texto, x, y + .5, Math.max(1, a - 5));
    }
    // Piezas dibujadas a mano en un espacio de 100 unidades por casilla.
    function pieza(p, giro, tam, dibujo) {
      c.save(); c.translate(p.x, p.y); c.rotate(giro); c.scale(tam / 100, tam / 100);
      dibujo(); c.restore();
    }
    function ruedas(largo, ancho, n) {
      for (const lado of [-1, 1]) {
        const y = lado * ancho;
        caja(-largo, y - 9, largo * 2, 18, 8, oscuro, acero, 2);
        for (let i = 0; i < n; i++) {
          const x = (i + .5) * 2 * largo / n - largo;
          caja(x - 6, y - 7, 12, 14, 2, "#394650");
          trazo(x - 4, y - 6, x + 4, y - 6, "#839099", 2);
        }
      }
    }
    function transporte(r) {
      ruedas(37, 26, 4);
      caja(-42, -23, 84, 46, 8, hueso, oscuro, 3);
      caja(-36, -18, 41, 36, 5, turquesa);
      caja(32, -16, 12, 32, 4, oscuro);
      for (const y of [-10, 10]) disco(39, y, 4, luz);
      disco(8, 0, 14, acero, oscuro, 3);
      trazo(8, 0, -24, 0, oscuro, 15); trazo(8, 0, -24, 0, hueso, 9);
      disco(8, 0, 6, turquesa);
      for (const lado of [-1, 1]) trazo(-21, lado * 11, -34, lado * 11, oscuro, 5);
      if (r.carga) caja(-39, -13, 26, 26, 3, material[r.carga], oscuro, 3);
    }
    function edificio(e) {
      caja(-45, -41, 90, 88, 9, oscuro, "#45606c", 2);
      caja(-44, -45, 88, 84, 8, "#25666c", oscuro, 2);
      caja(-38, -39, 76, 72, 5, "#253741");
      for (const x of [-39, 29]) {
        caja(x, -35, 10, 64, 3, hueso);
        for (const y of [-28, 22]) disco(x + 5, y, 2.5, acero);
      }
      if (e.tipo === "bodega") {
        const tapada = e.oculto && !m.revelado;
        for (let i = -1; i <= 1; i++) caja(-26, -12 + i * 13, 52, 10, 2, tapada ? acero : "#415563");
        if (!tapada) Object.keys(e.stock).forEach((k, i) => {
          const x = Object.keys(e.stock).length === 1 ? 0 : i * 25 - 12;
          if (!e.stock[k]) return;
          caja(x - 11, -17, 22, 22, 3, material[k], oscuro, 2);
          trazo(x, -16, x, 4, "#ffffff99", 3);
        });
      } else {
        const color = material[e.acepta];
        disco(0, -6, 25, oscuro, acero, 3); disco(0, -6, 19, null, color, 4);
        pieza({ x: 0, y: -6 }, e.procesando && animar ? t * 3 : 0, 100, () => {
          for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); caja(2, -5, 12, 7, 2, hueso); }
        });
        disco(0, -6, 5, color);
      }
    }
    function lanzador() {
      ruedas(66, 42, 6);
      caja(-72, -39, 144, 78, 10, turquesa, oscuro, 5);
      caja(-61, -31, 115, 62, 7, hueso);
      disco(-19, 0, 31, acero, oscuro, 5);
      caja(-36, -26, 92, 52, 6, hueso, oscuro, 4);
      caja(-28, -19, 28, 38, 4, turquesa);
      for (const y of [-16, 0, 16]) {
        caja(8, y - 6, 58, 12, 4, oscuro);
        caja(16, y - 3, 55, 6, 2, "#ffcd61");
      }
      caja(73, -25, 8, 50, 3, luz);
    }
    function enemigo(e) {
      const color = t - e.golpeT < .2 ? "#fff9c4" : TIPOS[e.tipo].frio ? "#80dbff" : naranja;
      if (TIPOS[e.tipo].suelo) {
        ruedas(52, 32, 6);
        caja(-54, -30, 106, 60, 8, color, oscuro, 4);
        for (const y of [-14, 14]) disco(28, y, 11, "#973f34", hueso, 3);
        caja(-56, -8, 44, 16, 4, oscuro); disco(-12, 0, 18, hueso, oscuro, 3);
      } else {
        trazo(0, -40, 0, 40, color, 12);
        for (const y of [-40, 40]) {
          disco(0, y, 19, oscuro, color, 6);
          trazo(-10, y, 10, y, hueso, 4);
        }
        c.beginPath(); c.moveTo(-56, 0); c.lineTo(8, -28); c.lineTo(46, 0); c.lineTo(8, 28); c.closePath();
        pintar(color, oscuro, 4); disco(6, 0, 10, oscuro);
      }
    }
    function suelo() {
      c.fillStyle = col.bg; c.fillRect(0, 0, w, h);
      const { x, y } = origen;
      caja(x, y, cols * T, rows * T, 3, "#111e26");
      if (!m.robot) caja(x, y, LINEA_BASE * T, rows * T, 0, "#19303a");
      for (let i = 0; i <= cols; i++) trazo(x + i * T, y, x + i * T, fin.y, "#22333e");
      for (let j = 0; j <= rows; j++) trazo(x, y + j * T, fin.x, y + j * T, "#22333e");
      for (let i = 0; i <= cols; i += m.robot ? 1 : 4) {
        for (let j = 0; j <= rows; j += m.robot ? 1 : 3) {
          const p = punto(i, j);
          trazo(p.x - 2, p.y, p.x + 2, p.y, "#49616c"); trazo(p.x, p.y - 2, p.x, p.y + 2, "#49616c");
        }
      }
    }
    if (!visor) suelo();
    caja(origen.x, origen.y, fin.x - origen.x, fin.y - origen.y, 1, null, "#495f69");
    // Primero los efectos del mundo. Las cifras de carga y los indicadores de puntería van encima.
    if (reglas.fx) window.EFECTOS.dibujar(c, estado, off, reglas.vista, visor, MISIL.radio);
    if (m.robot) factory();
    else war();
    c.restore();

    function factory() {
      const r = m.robot, p = punto(r.cx, r.cy), tarea = r.tarea;
      const tam = Math.max(9, Math.min(13, T * .17));
      for (const e of m.entidades) {
        const a = punto(e.cx, e.cy), d = punto(e.puerta.x + .5, e.puerta.y + .5);
        if (!visor) {
          pieza(a, 0, T, () => edificio(e));
          c.setLineDash([4, 4]); caja(d.x - T * .25, d.y - T * .25, T * .5, T * .5, 4, null, "#7199a5"); c.setLineDash([]);
        }
        pieza(d, Math.atan2(a.y - d.y, a.x - d.x), T, () => {
          trazo(22, -8, 31, 0, luz, 4); trazo(22, 8, 31, 0, luz, 4);
        });
        if (seleccionadas.has(e.id)) aro(a, .56, col.sel, 2);
        const oculta = e.oculto && !m.revelado;
        if (!seleccionadas.has(e.id)) placa(a, -.47 * pasoY - (a.y - punto(e.cx, e.cy, .55).y), e.id, hueso, tam, T);
        if (e.tipo === "bodega") {
          if (oculta) placa(a, 0, "?", hueso, tam * 1.6);
          else {
            const mats = Object.keys(e.stock);
            mats.forEach((k, i) => placa({ ...a, x: a.x + (i - (mats.length - 1) / 2) * T * .48 },
              .36 * pasoY, (T > 52 ? k === "cobre" ? "Cu " : "Si " : "") + e.stock[k], material[k], tam, T / mats.length));
          }
        } else {
          placa(a, .36 * pasoY, e.entrada + "/" + e.cap, material[e.acepta], tam, T);
          if (e.procesando) aro(a, .51, material[e.acepta], 3, Math.min(1, e.progreso / e.tProceso));
          if (e.suelo.length) placa(d, .37 * pasoY, "×" + e.suelo.length, col.bad, tam);
        }
      }
      if (tarea && tarea.wps.length) {
        c.save();
        c.beginPath(); c.rect(0, 0, w, h); c.moveTo(p.x + T * .48, p.y);
        c.arc(p.x, p.y, T * .48, 0, TAU); c.clip("evenodd");
        c.setLineDash([5, 6]); c.lineDashOffset = animar ? -t * 24 : 0;
        c.beginPath(); c.moveTo(p.x, p.y);
        for (const wp of tarea.wps) { const q = punto(wp.x + .5, wp.y + .5); c.lineTo(q.x, q.y); }
        pintar(null, luz, 2); c.restore();
      }
      if (!visor) {
        const sig = tarea?.wps[0] || m.porId[tarea?.lugar];
        pieza(p, sig ? Math.atan2(sig.y - r.y, sig.x - r.x) : 0, T, () => transporte(r));
      }
      if (seleccionadas.has("R1")) aro(p, .52, col.sel, 1.8);
      if (tarea && !tarea.wps.length) aro(p, .47, luz, 3, 1 - Math.max(0, tarea.op) / (tarea.op0 || .5));
      if (r.carga) disco(p.x + .33 * T, p.y - .33 * pasoY, Math.max(5, T * .11), material[r.carga], oscuro, 2);
    }

    function war() {
      const base = punto(LINEA_BASE, 0);
      if (m.def.niebla) caja(origen.x, origen.y, fin.x - origen.x, fin.y - origen.y, 0, "#becdd717");
      c.setLineDash([5, 5]); trazo(base.x, base.y, base.x, fin.y, col.bad, 2); c.setLineDash([]);
      for (let i = 0; i <= cols; i += 4) placa(punto(i, 0), -8, i, "#9bb3bc", 10);
      const sel = m.porId[estado.seleccion];
      c.save(); c.beginPath(); c.rect(origen.x, origen.y, fin.x - origen.x, fin.y - origen.y); c.clip();
      if (sel) {
        const p = punto(sel.cx, sel.cy);
        if (sel.clase === "lanzador") {
          aro(p, alcance("visual"), col["s-visual"]);
          c.setLineDash([6, 5]); aro(p, alcance("thermal"), col["s-termico"]); c.setLineDash([]);
        } else if (sel.clase === "vibracion") aro(p, sel.alcance, col["s-vibra"]);
      }
      c.restore();
      for (const e of m.maquinas) {
        const p = punto(e.cx, e.cy);
        if (!visor) pieza(p, e.yaw || 0, T, () => {
          if (e.clase === "lanzador") lanzador();
          if (e.clase === "vibracion") {
            disco(0, 0, 52, acero, oscuro, 6); disco(0, 0, 36, oscuro, luz, 8); disco(0, 0, 14, luz);
          }
          if (e.clase === "deposito") {
            caja(-67, -82, 134, 164, 15, "#293a44", hueso, 6);
            for (const y of [-40, 0, 40]) {
              caja(-50, y - 10, 100, 20, 10, "#f3c45c");
              trazo(24, y - 9, 24, y + 9, oscuro, 6);
            }
          }
          if (e.clase === "reparador") {
            caja(-39, -39, 78, 78, 15, turquesa, oscuro, 5);
            trazo(-23, 0, 23, 0, hueso, 14); trazo(0, -23, 0, 23, hueso, 14);
          }
        });
        if (visor && e.clase === "lanzador" && !e.atascado) {
          // En planta el techo de Salva oculta los tubos. Marcar la boca y el rumbo real.
          pieza(punto(e.cx, e.cy, .87), e.yaw, T, () => {
            caja(-24, -20, 67, 40, 6, "#20343d", hueso, 3);
            for (const y of [-12, 0, 12]) trazo(-10, y, 42, y, "#ffbf50", 6);
            trazo(55, -17, 76, 0, oscuro, 13); trazo(55, 17, 76, 0, oscuro, 13);
            trazo(55, -17, 76, 0, luz, 7); trazo(55, 17, 76, 0, luz, 7);
          });
        }
        if (e.atascado) placa(p, 0, "!", col.bad, 15);
        if (seleccionadas.has(e.id) || e.atascado) aro(p, radioDe(e) + .08, e.atascado ? col.bad : col.sel, 2);
        if (e.lugar && !e.atascado && e.modo !== "idle") {
          const a = e.lugar, q = punto(a.x, a.y, a.z || 0);
          if (!visor) aro(q, .43, col.accent);
          if (reglas.vista === "glaciar") {
            aro(q, .43, "#eefaff");
            trazo(q.x - .6 * T, q.y, q.x + .6 * T, q.y, oscuro, 3);
            trazo(q.x, q.y - .6 * T, q.x, q.y + .6 * T, oscuro, 3);
          }
          trazo(q.x - .6 * T, q.y, q.x + .6 * T, q.y, col.accent);
          trazo(q.x, q.y - .6 * T, q.x, q.y + .6 * T, col.accent);
          if (a.z > .05) placa(q, -T * .75, "↑" + a.z, col.accent);
        }
      }
      for (const e of m.enemigos) {
        const p = punto(e.x + e.vx * off, e.y + e.vy * off, e.z);
        if (!visor) pieza(p, 0, T, () => enemigo(e));
        else if (!TIPOS[e.tipo].suelo) {
          // Los dos rotores separan el perfil aéreo de las orugas incluso a 11 px.
          const centro = punto(e.x + e.vx * off, e.y + e.vy * off, e.z + .38);
          const borde = TIPOS[e.tipo].frio ? "#91e4ff" : "#ff966b";
          for (const lado of [-1, 1]) disco(centro.x, centro.y + lado * pasoY * .46, T * .17, oscuro, borde, Math.max(1, T * .06));
          trazo(centro.x - T * .27, centro.y, centro.x + T * .03, centro.y, hueso, Math.max(1, T * .1));
        }
        if (seleccionadas.has(e.id) || t - e.golpeT < .2) aro(p, .69, col.sel, 2);
        if (TIPOS[e.tipo].suelo) {
          const paso = Math.min(T / e.hpMax, 6);
          for (let k = 0; k < e.hpMax; k++) caja(p.x - paso * (e.hpMax / 2 - k), p.y - .6 * T, paso - .4, 3, 1, k < e.hp ? hueso : acero, oscuro, .6);
        } else if (TIPOS[e.tipo].frio) {
          aro(p, .64, "#92e5ff");
        }
      }
      for (const mi of m.misiles) {
        const u = Math.min(1, Math.max(0, (t - mi.t0) / mi.dur));
        const pos = v => punto(mi.x0 + (mi.x1 - mi.x0) * v, mi.y0 + (mi.y1 - mi.y0) * v, mi.z0 + (mi.z1 - mi.z0) * v + mi.arco * 4 * v * (1 - v));
        const p = pos(u), q = pos(Math.max(0, u - .17));
        const g = c.createLinearGradient(q.x, q.y, p.x, p.y);
        g.addColorStop(0, "#ffa42700"); g.addColorStop(1, "#ffce62");
        trazo(q.x, q.y, p.x, p.y, g, 3); disco(p.x, p.y, Math.max(2, T * .14), "#fff4cf", col.misil);
      }
      for (const x of m.explosiones) {
        const p = punto(x.x, x.y, x.z || 0), u = Math.min(1, (t - x.t0) / .48);
        const radio = x.atasco ? .72 : MISIL.radio;
        c.save(); c.globalAlpha = 1 - u;
        if (x.z > .05) c.setLineDash([4, 3]);
        aro(p, radio * (animar ? .25 + .75 * Math.min(1, u * 2) : 1), x.atasco ? acero : col.explosion, 2.5);
        if (animar && !reglas.fx && !x.atasco) pieza(p, 0, T * radio, () => {
          for (let i = 0; i < 9; i++) {
            c.rotate(TAU / 9); trazo(42 * u, 0, 90 * u, 0, hueso, 6);
          }
        });
        c.restore();
      }
    }
  }
  window.TABLERO = { dibujar, encuadre };
})();
