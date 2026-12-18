/* Capa optativa de FX. Todo se evalúa en tiempo de simulación, incluso al
 * entrar en una vista a mitad de un impacto. No se guardan partículas. */
(() => {
  "use strict";
  const TAU = Math.PI * 2;
  // Módulos sin cambios de assets-3d, 706c673, paquetes/vfx/.
  let motor, recetas;
  import("./vfx/index.js?v=1").then(modulo => { motor = modulo; })
    .catch(() => console.warn("No se pudieron cargar las recetas de partículas 3D."));
  function dibujar(c, estado, off, vista, visor, radio) {
    const { mundo: m, geo2 } = estado, t = m.t + off;
    const w = c.canvas.clientWidth, h = c.canvas.clientHeight, T = visor ? visor.escala() : geo2.T;
    if (!w || !h || !(T > 0)) return;
    const punto = (x, y, z = 0) => visor ? visor.proyectar(x, z, y, w, h) : { x: geo2.ox + x * T, y: geo2.oy + y * T };
    const plano = vista === "2d", vector = vista === "vector", hielo = vista === "glaciar", noche = vista === "nocturna";
    const original = visor && !hielo && !noche;
    const fuego = hielo ? "#ff4363" : "#ff9c41", blanco = "#fff6cc";
    c.save(); c.lineCap = "round"; c.lineJoin = "round"; c.setLineDash([]);
    function circulo(x, y, r, color, ancho = 0) {
      c.beginPath(); c.arc(x, y, r, 0, TAU);
      if (ancho) { c.lineWidth = ancho; c.strokeStyle = color; c.stroke(); }
      else { c.fillStyle = color; c.fill(); }
    }
    function brillo(x, y, r, color) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color); g.addColorStop(1, color + "00");
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function linea(x, y, a, b, ancho, color) {
      c.beginPath(); c.moveTo(x, y); c.lineTo(a, b);
      c.strokeStyle = color; c.lineWidth = ancho; c.stroke();
    }
    function faros(p, angulo, tam = 1) {
      c.save(); c.translate(p.x, p.y); c.rotate(angulo); c.scale(T * tam, T * tam);
      c.globalCompositeOperation = "lighter";
      for (const lado of [-.2, .2]) {
        const g = c.createLinearGradient(.4, lado, 1.95, lado);
        g.addColorStop(0, "#fff3c58a"); g.addColorStop(1, "#ffeace00");
        c.beginPath(); c.moveTo(.4, lado); c.lineTo(1.95, lado - .48); c.lineTo(1.95, lado + .48);
        c.fillStyle = g; c.fill(); brillo(.45, lado, .23, "#ffecba");
      }
      c.restore();
    }
    function receta(nombre, x, y, z, inicio, rumbo = 0, ok = "#80ffe9") {
      if (!motor) return;
      recetas ||= motor.crearRecetasWar({ radioDanio: radio });
      const evento = { tipo: nombre, unidad: x + "/" + y, paso: inicio, datos: { x, y, z, rumbo } };
      const colores = { misil: "#ffac38", explosion: "#ff7431", edge: "#acbbce", "grid-2": "#516476", bad: "#ff6354", ok };
      c.save();
      motor.evaluar(evento, recetas[nombre], t, { dt: 1, colores }, part => {
        const p = punto(part.x, part.y, part.z), r = Math.max(.9, part.tam * T * .68);
        const color = "#" + part.color.map(v => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
        c.globalAlpha = part.alfa;
        if (part.forma === "humo" || r > T * .2) brillo(p.x, p.y, r, color);
        else circulo(p.x, p.y, r, color);
      });
      c.restore();
    }
    function pulso(p, r, u, color) {
      if (u < 0 || u >= 1) return;
      c.save(); c.translate(p.x, p.y); c.globalAlpha = 1 - u * u;
      const d = r * (.27 + .73 * Math.sqrt(u));
      if (plano) {
        circulo(0, 0, d, color, 1.8);
        circulo(0, 0, d * .68, blanco, 1);
      } else if (vector) {
        c.rotate(.8 * u);
        for (let i = 0; i < 8; i++) {
          c.rotate(TAU / 8); c.beginPath(); c.arc(0, 0, d, 0, .47);
          c.strokeStyle = color; c.lineWidth = Math.max(2, r * .085); c.stroke();
          linea(d + 3, 0, d + r * .26, 0, 2.2, blanco);
        }
      } else {
        if (!m.robot) {
          brillo(0, 0, d * 1.9, color);
          brillo(0, 0, d, blanco);
        }
        if (hielo) {
          circulo(0, 0, d, "#fc3c75", 5); circulo(0, 0, d, "#fff4bb", 2);
        }
        for (let i = 0; i < 16; i++) {
          c.rotate(2.4);
          const l = d * (.57 + (i * 7 % 13) * .074);
          linea(l * .65, 0, l, 0, i % 2 ? 2 : 1, i % 3 ? blanco : color);
        }
        if (noche && !m.robot) {
          c.globalAlpha *= .26;
          for (let i = 0; i < 6; i++) brillo(Math.sin(i * 3) * d * .5, -d * i / 5, d * .65, "#141828");
        }
      }
      c.restore();
    }
    function factory() {
      const r = m.robot, p = punto(r.cx, r.cy), tarea = r.tarea, sig = tarea?.wps[0];
      const color = r.carga === "cobre" ? "#ffb04e" : r.carga ? "#69efff" : "#86ffdd";
      if (sig) {
        const angulo = Math.atan2(sig.y - r.y, sig.x - r.x);
        if (noche) faros(p, angulo);
        c.save(); c.translate(p.x, p.y); c.rotate(angulo);
        for (const lado of [-.21, .21]) {
          if (hielo) brillo(-.41 * T, lado * T, .33 * T, "#ff3880");
          for (let i = 0; i < 5; i++) {
            const u = (t * 2.4 + i / 5) % 1, x = -T * (.43 + u * .48), y = lado * T;
            c.globalAlpha = 1 - u;
            if (plano) circulo(x, y, Math.max(1, T * .037), color);
            else if (vector) {
              linea(x - 5, y, x, y - 4, 2, color); linea(x - 5, y, x, y + 4, 2, color);
            } else if (hielo) linea(x, y, x + T * .17, y, 3, blanco);
            else linea(x, y - .045 * T, x, y + .045 * T, T * .05, noche ? "#151b30" : color);
          }
        }
        c.restore();
      } else if (tarea && tarea.verbo !== "esperar") {
        const e = m.porId[tarea.lugar], q = punto(e.cx, e.cy, .46);
        const u = Math.min(1, 1 - tarea.op / tarea.op0), f = tarea.verbo === "recoger" ? 1 - u : u;
        const x = p.x + (q.x - p.x) * f, y = p.y + (q.y - p.y) * f;
        if (original) receta("reparado", r.cx, r.cy, .2, t - u * .5, 0, color);
        else {
          if (noche || hielo) brillo(x, y, T * .34, color);
          circulo(x, y, T * .071, blanco); circulo(x, y, T * .1, color, 2);
        }
      }
      if (r.carga && t - r.cargaDesde < .65) {
        if (original) receta("reparado", r.cx, r.cy, .4, r.cargaDesde, 0, color);
        else pulso(p, .72 * T, (t - r.cargaDesde) / .65, color);
      }
      for (const e of m.entidades) if (e.procesando) {
        const tono = e.acepta === "cobre" ? "#ffa64e" : "#7cecff";
        const u = (e.progreso + off) % .8;
        if (original) receta("reparado", e.cx, e.cy, .65, t - u, 0, tono);
        else pulso(punto(e.cx, e.cy, .65), .65 * T, u / .8, tono);
      }
    }
    function war() {
      if (noche) for (const l of m.lanzadores) if (!l.atascado) faros(punto(l.cx, l.cy), l.yaw, 1.75);
      for (const mi of m.misiles) {
        const edad = t - mi.t0;
        const x = mi.x1 - mi.x0, y = mi.y1 - mi.y0;
        if (original) {
          if (edad < .65) receta("disparo", mi.x0, mi.y0, mi.z0, mi.t0, Math.atan2(y, x));
          continue;
        }
        const pos = u => punto(mi.x0 + x * u, mi.y0 + y * u, mi.z0 + (mi.z1 - mi.z0) * u + mi.arco * 4 * u * (1 - u));
        c.save();
        for (let i = 12; i >= 0; i--) {
          const u = (edad - i * .02) / mi.dur;
          if (u < 0 || u > 1) continue;
          const p = pos(u), k = 1 - i / 13;
          c.globalAlpha = k;
          if (plano) circulo(p.x, p.y, 1 + 1.8 * k, blanco);
          else if (vector) {
            const q = pos(Math.max(0, u - .014 / mi.dur));
            linea(q.x, q.y, p.x, p.y, 1 + 5 * k, i % 2 ? "#ff8041" : blanco);
          } else {
            brillo(p.x, p.y, T * (hielo ? .53 : .38), fuego);
            circulo(p.x, p.y, T * .12 * k, blanco);
          }
        }
        c.restore();
      }
      for (const e of m.explosiones) {
        if (original) receta(e.atasco ? "atasco" : e.golpe ? "impacto" : "fallo", e.x, e.y, e.z, e.t0);
        else pulso(punto(e.x, e.y, e.z), T * (e.atasco ? .6 : radio), (t - e.t0) / .68, e.atasco ? "#bccada" : fuego);
      }
    }
    if (noche) {
      for (let i = 0; i < 90; i++) {
        c.globalAlpha = .2 + (i % 5) * .1;
        circulo((i * 191.3 + 13 * t) % w, (i * 83.1 + (18 + i % 17) * t) % h, .6 + (i % 3) * .42, "#efefff");
      }
      c.globalAlpha = 1;
    }
    if (m.robot) factory(); else war();
    c.restore();
  }
  window.EFECTOS = { dibujar };
})();
