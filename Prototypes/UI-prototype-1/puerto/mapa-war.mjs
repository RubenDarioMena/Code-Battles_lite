// Mapa 2D del adaptador «war»: dibuja la escena plana del reglamento (no el mundo) en un lienzo.
// Es del adaptador: otro motor (p. ej. Campaign-V2 en 3D) trae su propio mapa con el mismo `montar`.
import { LINEA_BASE, TIPOS } from './motor-war.mjs';

const C = { fondo1: '#071a1f', fondo2: '#03100f', rejilla: 'rgba(95,227,210,.07)', rejilla2: 'rgba(95,227,210,.14)', base: '#ff6a6a',
  lanzador: '#5fe3d2', sel: '#ff4fd8', sensor: '#9fd3ff', oruga: '#ffb547', dron: '#ff7a8a', frio: '#8fb8ff', misil: '#fff3c4', texto: '#cfe9e6' };

/**
 * @param {HTMLElement} el contenedor
 * @param {{ escena: () => any, estado: () => any, cols: number, rows: number, elegir?: (id: string, sumar: boolean) => void, seleccion?: () => string[] }} op
 */
export function montarMapaWar(el, op) {
  el.classList.add('r8-mapa', 'puerto-mapa');
  el.innerHTML = '<canvas class="puerto-lienzo" aria-label="Mapa de la batalla: clic en un lanzador para elegirlo"></canvas><p class="puerto-pie mono"></p>';
  const cv = el.querySelector('canvas'), pie = el.querySelector('.puerto-pie'), g = cv.getContext('2d');
  let geo = { k: 1, ox: 0, oy: 0 }, vivo = true, ultima = null;

  function medir() {
    const r = el.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!r.width || !r.height) return false;
    if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) {
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    }
    const k = Math.min((r.width - 24) / op.cols, (r.height - 40) / op.rows);
    geo = { k, ox: (r.width - k * op.cols) / 2, oy: (r.height - 16 - k * op.rows) / 2, dpr, w: r.width, h: r.height };
    return true;
  }
  const X = (x) => geo.ox + x * geo.k, Y = (y) => geo.oy + y * geo.k;

  function dibujar() {
    if (!vivo) return;
    requestAnimationFrame(dibujar);
    if (!medir()) return;
    const e = op.escena(), s = op.estado(), sel = op.seleccion ? op.seleccion() : [];
    ultima = e;
    const { k } = geo;
    g.setTransform(geo.dpr, 0, 0, geo.dpr, 0, 0);
    const fondo = g.createRadialGradient(geo.w * .6, geo.h * .4, 10, geo.w * .6, geo.h * .4, geo.w);
    fondo.addColorStop(0, C.fondo1); fondo.addColorStop(1, C.fondo2);
    g.fillStyle = fondo; g.fillRect(0, 0, geo.w, geo.h);
    // Rejilla de casillas y zona de la base.
    g.fillStyle = 'rgba(255,106,106,.07)'; g.fillRect(X(0), Y(0), LINEA_BASE * k, op.rows * k);
    for (let x = 0; x <= op.cols; x++) { g.strokeStyle = x % 4 ? C.rejilla : C.rejilla2; g.lineWidth = 1; g.beginPath(); g.moveTo(X(x), Y(0)); g.lineTo(X(x), Y(op.rows)); g.stroke(); }
    for (let y = 0; y <= op.rows; y++) { g.strokeStyle = y % 3 ? C.rejilla : C.rejilla2; g.beginPath(); g.moveTo(X(0), Y(y)); g.lineTo(X(op.cols), Y(y)); g.stroke(); }
    g.setLineDash([6, 5]); g.strokeStyle = C.base; g.lineWidth = 2; g.beginPath(); g.moveTo(X(LINEA_BASE), Y(0)); g.lineTo(X(LINEA_BASE), Y(op.rows)); g.stroke(); g.setLineDash([]);
    texto('BASE', X(LINEA_BASE / 2), Y(.7), C.base, 11, 'center');
    // Sensores: alcance y marca.
    for (const z of e.sensores) {
      g.strokeStyle = 'rgba(159,211,255,.35)'; g.setLineDash([4, 6]); g.beginPath(); g.arc(X(z.cx), Y(z.cy), z.alcance * k, 0, 7); g.stroke(); g.setLineDash([]);
      rombo(X(z.cx), Y(z.cy), k * .45, C.sensor, sel.includes(z.id));
      texto(z.id, X(z.cx), Y(z.cy) + k * .95, C.sensor, 11, 'center');
    }
    // Lanzadores: línea al lugar, cuerpo, misiles y estado.
    for (const l of e.lanzadores) {
      const x = X(l.cx), y = Y(l.cy), elegido = sel.includes(l.id);
      if (l.lugar) { g.strokeStyle = l.modo === 'burst' ? 'rgba(255,181,71,.55)' : 'rgba(95,227,210,.45)'; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(x, y); g.lineTo(X(l.lugar.x), Y(l.lugar.y)); g.stroke(); g.setLineDash([]); }
      if (elegido) { g.fillStyle = 'rgba(255,79,216,.18)'; g.beginPath(); g.arc(x, y, k * 1.05, 0, 7); g.fill(); }
      g.fillStyle = '#062226'; g.strokeStyle = elegido ? C.sel : C.lanzador; g.lineWidth = 2.5;
      g.beginPath(); g.arc(x, y, k * .55, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = elegido ? C.sel : C.lanzador; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(l.yaw) * k * .75, y + Math.sin(l.yaw) * k * .75); g.stroke();
      if (l.atascado) texto('✕', x, y + 4, '#ffb547', 14, 'center');
      for (let i = 0; i < 8; i++) { g.fillStyle = i < l.misiles ? C.lanzador : 'rgba(95,227,210,.18)'; g.fillRect(x - k * .6 + i * k * .15, y + k * .72, k * .11, k * .14); }
      texto(l.id, x, y - k * .8, elegido ? C.sel : C.texto, 11, 'center');
    }
    // Enemigos con su vida.
    for (const en of e.enemigos) {
      const x = X(en.x), y = Y(en.y), t = TIPOS[en.tipo] || {}, col = en.tipo === 'crawler' ? C.oruga : en.tipo === 'stealth' ? C.frio : C.dron;
      const golpe = e.t - (en.golpeT ?? -9) < .15;
      g.globalAlpha = en.tipo === 'stealth' ? .65 : 1;
      g.fillStyle = golpe ? '#fff' : col;
      g.beginPath();
      if (t.suelo) g.rect(x - k * .3, y - k * .3, k * .6, k * .6);
      else { g.moveTo(x - k * .38, y); g.lineTo(x + k * .3, y - k * .3); g.lineTo(x + k * .3, y + k * .3); g.closePath(); }
      g.fill(); g.globalAlpha = 1;
      if (en.hpMax > 1) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x - k * .35, y - k * .52, k * .7, 3); g.fillStyle = col; g.fillRect(x - k * .35, y - k * .52, k * .7 * en.hp / en.hpMax, 3); }
    }
    // Misiles en vuelo y explosiones.
    for (const m of e.misiles) {
      const p = Math.max(0, Math.min(1, (e.t - m.t0) / m.dur)), x = X(m.x0 + (m.x1 - m.x0) * p), y = Y(m.y0 + (m.y1 - m.y0) * p);
      g.strokeStyle = 'rgba(255,243,196,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(m.x0 + (m.x1 - m.x0) * Math.max(0, p - .25)), Y(m.y0 + (m.y1 - m.y0) * Math.max(0, p - .25))); g.lineTo(x, y); g.stroke();
      g.fillStyle = C.misil; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
    }
    for (const x of e.explosiones) {
      const a = e.t - x.t0; if (a < 0 || a > .6) continue;
      g.strokeStyle = x.atasco ? 'rgba(255,181,71,' : x.golpe ? 'rgba(255,200,120,' : 'rgba(200,200,200,';
      g.strokeStyle += `${1 - a / .6})`; g.lineWidth = 3; g.beginPath(); g.arc(X(x.x), Y(x.y), k * (.3 + a * 2.2), 0, 7); g.stroke();
    }
    const estado = { parado: 'listo', corriendo: 'en marcha', pausa: 'en pausa', fin: 'terminado' }[s.estado] || s.estado;
    pie.textContent = `War · t ${e.t.toFixed(1).replace('.', ',')} s · ${e.enemigos.length} enemigos en el mapa · ${estado}`;
  }
  function texto(t, x, y, col, tam, al = 'left') { g.font = `600 ${tam}px "JetBrains Mono", monospace`; g.textAlign = al; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(t, x + 1, y + 1); g.fillStyle = col; g.fillText(t, x, y); }
  function rombo(x, y, r, col, elegido) { g.fillStyle = '#062226'; g.strokeStyle = elegido ? C.sel : col; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fill(); g.stroke(); }

  /** Clic: elige el lanzador o sensor más cercano (menos de una casilla). */
  cv.addEventListener('click', (ev) => {
    if (!ultima || !op.elegir) return;
    const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left - geo.ox) / geo.k, y = (ev.clientY - r.top - geo.oy) / geo.k;
    let mejor = null, d = 1;
    for (const u of [...ultima.lanzadores, ...ultima.sensores]) { const du = Math.hypot(u.cx - x, u.cy - y); if (du < d) { d = du; mejor = u.id; } }
    if (mejor) op.elegir(mejor, ev.shiftKey);
  });
  requestAnimationFrame(dibujar);
  return { destruir() { vivo = false; el.innerHTML = ''; el.classList.remove('puerto-mapa'); } };
}
