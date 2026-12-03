// R7 · Mando — interfaz para mando o Steam Deck: todo se alcanza con la cruceta (foco espacial),
// A / B / X / Y y los gatillos LB / RB para cambiar de página. Los avisos de abajo dicen qué hace
// cada botón según dónde estés y también se pueden pulsar. Funciona con teclado, ratón, táctil
// y con un mando real (API Gamepad). Glifos de Xbox, PlayStation o teclado.
(function () {
  const CB = window.CB, P = CB.planta;
  const M = (CB.r7 = {});
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const cargar = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };
  Object.assign(M, { $, $$, esc, ico: CB.ico, cargar, guardar });
  $$('[data-ico]').forEach((el) => el.insertAdjacentHTML('afterbegin', CB.ico(el.dataset.ico)));

  // ---------- Glifos ----------
  const GLIFOS = {
    xbox: { A: 'A', B: 'B', X: 'X', Y: 'Y', LB: 'LB', RB: 'RB', MENU: '☰', IZQ: '◀', DER: '▶', ARR: '▲', ABA: '▼' },
    ps: { A: '✕', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', MENU: '☰', IZQ: '◀', DER: '▶', ARR: '▲', ABA: '▼' },
    teclado: { A: 'Intro', B: 'Esc', X: 'X', Y: 'Y', LB: 'Q', RB: 'E', MENU: 'P', IZQ: '←', DER: '→', ARR: '↑', ABA: '↓' },
  };
  let mandoPS = false, hayMando = false;
  M.tipoGlifo = () => { const g = document.documentElement.dataset.glifos || 'auto'; return g === 'auto' ? (hayMando ? (mandoPS ? 'ps' : 'xbox') : 'teclado') : g; };
  M.glifo = (b) => `<span class="r7-g g-${b} t-${M.tipoGlifo()}" aria-hidden="true">${GLIFOS[M.tipoGlifo()][b]}</span>`;
  M.pintarGlifos = () => $$('[data-glifo]').forEach((el) => (el.innerHTML = M.glifo(el.dataset.glifo)));

  // ---------- Ámbitos: cada página dice qué hace cada botón ----------
  const AMBITOS = {};
  M.ambito = (nombre, def) => (AMBITOS[nombre] = def);
  const pantalla = () => $(`[data-pantalla="${document.documentElement.dataset.pantallaActual}"]`);
  M.ambitoActual = () => {
    const p = pantalla();
    if (!p) return null;
    if ($('dialog[open]')) return 'dialogo';
    if (!$('#r7-radial').hidden) return 'radial';
    const a = $$('[data-ambito]', p).find((x) => x.getClientRects().length);
    return a ? a.dataset.ambito : null;
  };
  const NOMBRES_B = { A: 'Elegir', B: 'Atrás' };
  M.pintarAvisos = function () {
    const p = pantalla();
    if (!p) return;
    const pie = $('[data-avisos]', p);
    if (!pie) return;
    const a = AMBITOS[M.ambitoActual()] || {};
    const lista = (typeof a.avisos === 'function' ? a.avisos() : a.avisos) || [['A', NOMBRES_B.A], ['B', NOMBRES_B.B]];
    const hombros = $('[data-hombros]', p) ? [['LB', ''], ['RB', 'Página']] : [];
    pie.innerHTML = `<div class="r7-avisos-izq">${p.id === 'r7-juego' ? `<span class="r7-sim"><span class="r7-led" data-ver-sim="corriendo"></span><span data-sim-txt="estado"></span> · <span data-sim-txt="vel"></span></span>` : ''}</div>
      <div class="r7-avisos-der">${[...hombros, ...lista].map(([b, t]) => `<button type="button" class="r7-aviso" data-r7-accion="${b}">${M.glifo(b)}${t ? `<span>${t}</span>` : ''}</button>`).join('')}</div>`;
    if (CB.repintarSim) CB.repintarSim();
  };

  // ---------- Foco espacial con la cruceta ----------
  const FOCOS = 'button:not([disabled]), a[href], [tabindex="0"], input:not([type="hidden"]), select';
  M.raizFoco = () => $('dialog[open]') || (!$('#r7-radial').hidden && $('#r7-radial')) || pantalla();
  M.navegar = function (dir) {
    const raiz = M.raizFoco();
    if (!raiz) return;
    const todos = $$(FOCOS, raiz).filter((el) => el.getClientRects().length && !el.closest('[hidden], .r7-avisos, .proto-barra'));
    const act = document.activeElement;
    if (!raiz.contains(act) || act === document.body) { (todos.find((t) => t.closest('[data-ambito]')) || todos[0])?.focus(); return; }
    const r = act.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    let mejor = null, puntos = Infinity;
    todos.forEach((el) => {
      if (el === act || el.contains(act)) return;
      const q = el.getBoundingClientRect(), dx = q.left + q.width / 2 - x, dy = q.top + q.height / 2 - y;
      const [pri, sec] = dir === 'DER' ? [dx, dy] : dir === 'IZQ' ? [-dx, dy] : dir === 'ABA' ? [dy, dx] : [-dy, dx];
      if (pri <= 4) return;
      const p = pri + Math.abs(sec) * 2.2;
      if (p < puntos) { puntos = p; mejor = el; }
    });
    if (mejor) { mejor.focus(); mejor.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  };

  // ---------- Acciones de los botones ----------
  M.cambiarPagina = function (paso) {
    const tabs = $$('[data-hombros] [role="tab"]', pantalla());
    if (!tabs.length) return;
    const i = tabs.findIndex((t) => t.classList.contains('on'));
    tabs[(i + paso + tabs.length) % tabs.length].click();
  };
  M.accion = function (b) {
    const nombre = M.ambitoActual(), a = AMBITOS[nombre] || {};
    if (a.tecla && a.tecla(b) === true) return M.pintarAvisos();
    const dlg = $('dialog[open]');
    if (b === 'LB' || b === 'RB') { if (!dlg) M.cambiarPagina(b === 'LB' ? -1 : 1); }
    else if (['IZQ', 'DER', 'ARR', 'ABA'].includes(b)) M.navegar(b);
    else if (b === 'A') { const f = document.activeElement; if (f && f !== document.body && M.raizFoco()?.contains(f)) f.click(); else M.navegar('ABA'); }
    else if (b === 'B') { if (dlg) CB.cerrar(dlg); else if (pantalla()?.id === 'r7-juego' || pantalla()?.id === 'r7-campana') { const t = $('[data-hombros] [role="tab"]', pantalla()); if (t && !t.classList.contains('on')) t.click(); } else if (pantalla()?.matches('.r7-ajustes')) CB.ir('juego'); }
    else if (b === 'MENU') { const pa = $('#r7-pausa'); if (dlg === pa) CB.cerrar(pa); else if (!dlg) CB.abrir(pa); }
    else if (b === 'X' && !dlg && pantalla()?.id === 'r7-juego') M.ejecutar();
    else if (b === 'Y' && !dlg && a.radial) a.radial();
    M.pintarAvisos();
  };
  M.ejecutar = () => (['parado', 'fin'].includes(CB.sim.estado.estado) ? CB.sim.iniciar() : CB.sim.detener());
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-r7-accion]'); if (b) { e.preventDefault(); M.accion(b.dataset.r7Accion); } });

  // Teclado: Intro A, Esc B, X, Y, Q/E gatillos, P menú, flechas cruceta.
  const TECLAS = { ArrowLeft: 'IZQ', ArrowRight: 'DER', ArrowUp: 'ARR', ArrowDown: 'ABA', x: 'X', y: 'Y', q: 'LB', e: 'RB', p: 'MENU', Backspace: 'B' };
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const escribiendo = e.target.closest('input[type="search"], input[type="text"], textarea');
    if (escribiendo && e.key !== 'Escape') return;
    if (e.target.closest('input[type="range"]') && e.key.startsWith('Arrow')) return;
    let b = TECLAS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (e.key === 'Enter') { const f = document.activeElement; if (f && f.matches('button, a') && !AMBITOS[M.ambitoActual()]?.tomaA) return; b = 'A'; }
    if (e.key === 'Escape') { if ($('#r7-radial').hidden && $('dialog[open]')) return; b = 'B'; }
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    marcar(b);
    M.accion(b);
  }, true);
  function marcar(b) { $$(`.r7-aviso[data-r7-accion="${b}"], .r7-rb[data-r7-accion="${b}"]`).forEach((x) => { x.classList.add('pulsada'); setTimeout(() => x.classList.remove('pulsada'), 140); }); }

  // ---------- Mando real (API Gamepad) ----------
  const BOTONES = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 9: 'MENU', 12: 'ARR', 13: 'ABA', 14: 'IZQ', 15: 'DER' };
  const antes = {}; let repetir = 0, ultimoEje = '';
  function sondear() {
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    if (!pads.length) { hayMando = false; return; }
    const g = pads[0];
    Object.entries(BOTONES).forEach(([i, b]) => { const p = g.buttons[i] && g.buttons[i].pressed; if (p && !antes[i]) { marcar(b); M.accion(b); } antes[i] = p; });
    const [ax, ay] = g.axes, eje = Math.abs(ax) > 0.6 ? (ax > 0 ? 'DER' : 'IZQ') : Math.abs(ay) > 0.6 ? (ay > 0 ? 'ABA' : 'ARR') : '';
    if (eje && (eje !== ultimoEje || performance.now() > repetir)) { M.accion(eje); repetir = performance.now() + (eje === ultimoEje ? 120 : 380); }
    ultimoEje = eje;
    requestAnimationFrame(sondear);
  }
  addEventListener('gamepadconnected', (e) => { hayMando = true; mandoPS = /054c|playstation|dualsense|dualshock/i.test(e.gamepad.id); M.pintarGlifos(); M.pintarAvisos(); CB.aviso(`Mando conectado: ${mandoPS ? 'PlayStation' : 'Xbox / genérico'}`); requestAnimationFrame(sondear); });
  addEventListener('gamepaddisconnected', () => { hayMando = false; M.pintarGlifos(); M.pintarAvisos(); });

  // ---------- Menú radial: ocho porciones; cruceta o ratón para elegir, A confirma, B cierra ----------
  const radial = $('#r7-radial');
  let rItems = [], rSel = 0, rVolver = null;
  const DIRS = { ARR: 0, DER: 2, ABA: 4, IZQ: 6 };
  M.radial = function (items, titulo) {
    rItems = items.slice(0, 8);
    rSel = 0;
    rVolver = document.activeElement;
    const n = rItems.length;
    radial.innerHTML = `<div class="r7-rueda" style="--n:${n}">${rItems.map((it, i) => { const ang = (i / n) * 2 * Math.PI - Math.PI / 2; return `<button type="button" role="menuitem" class="r7-porcion${it.des ? ' des' : ''}" data-ri="${i}" style="--x:${Math.cos(ang).toFixed(3)};--y:${Math.sin(ang).toFixed(3)}"${it.des ? ' aria-disabled="true"' : ''}>${CB.ico(it.ico)}<span>${it.t}</span></button>`; }).join('')}
      <div class="r7-rueda-centro"><b>${titulo}</b><small id="r7-r-txt"></small><span>${M.glifo('A')} elegir · ${M.glifo('B')} cerrar</span></div></div>`;
    radial.hidden = false;
    marcarR(0);
    M.pintarAvisos();
  };
  function marcarR(i) {
    rSel = (i + rItems.length) % rItems.length;
    $$('.r7-porcion', radial).forEach((b, k) => b.classList.toggle('on', k === rSel));
    const b = $(`[data-ri="${rSel}"]`, radial);
    if (b) b.focus({ preventScroll: true });
    $('#r7-r-txt').textContent = rItems[rSel].d || '';
  }
  CB.escuchar('pantalla', () => { if (!radial.hidden) M.cerrarRadial(); });
  M.cerrarRadial = () => { radial.hidden = true; if (rVolver && rVolver.focus) rVolver.focus({ preventScroll: true }); M.pintarAvisos(); };
  function confirmarR(i) { const it = rItems[i]; if (it.des) return CB.aviso('No disponible para esta unidad'); M.cerrarRadial(); it.fn(); }
  radial.addEventListener('pointerover', (e) => { const b = e.target.closest('[data-ri]'); if (b) marcarR(+b.dataset.ri); });
  radial.addEventListener('click', (e) => { const b = e.target.closest('[data-ri]'); if (b) confirmarR(+b.dataset.ri); else if (e.target === radial) M.cerrarRadial(); });
  M.ambito('radial', {
    tomaA: true, tomaB: true,
    avisos: [['A', 'Elegir'], ['B', 'Cerrar'], ['IZQ', 'Girar']],
    tecla(b) {
      const n = rItems.length;
      if (b === 'A') confirmarR(rSel);
      else if (b === 'B' || b === 'Y') M.cerrarRadial();
      else if (b === 'IZQ' || b === 'DER') marcarR(rSel + (b === 'DER' ? 1 : -1));
      else if (b in DIRS) marcarR(Math.round((DIRS[b] / 8) * n) % n);
      return true;
    },
  });
  M.ambito('dialogo', { avisos: [['A', 'Elegir'], ['B', 'Cerrar']] });

  // ---------- Campo: imagen y marcas; la cruceta cambia de unidad ----------
  const MARCAS = [
    { u: 'VEH-01', p3: [35.5, 49.2], p2: [4.6, 41.9] }, { u: 'LAU-01', p3: [25, 33.5], p2: [20.3, 38.6] }, { u: 'LAU-02', p3: [20.2, 53.5], p2: [20.3, 64.5] },
    { e: 'Tirador · 7 m', p3: [53.5, 56.5], p2: [54.6, 51.4] }, { e: 'Drones ×4', p3: [47, 51], p2: [71.7, 59.6] },
  ];
  M.ciclo = MARCAS.filter((m) => m.u).map((m) => m.u);
  M.lienzo = function (el) {
    el.innerHTML = `<img class="m3d" src="../img/mapa-b6.jpg" alt="Campo de la B6" draggable="false"><img class="m2d" src="../img/mapa-b6-plano.png" alt="Plano de la B6" draggable="false">
      ${MARCAS.map((m) => { const st = `--x3:${m.p3[0]}%;--y3:${m.p3[1]}%;--x2:${m.p2[0]}%;--y2:${m.p2[1]}%`; return m.u ? `<button type="button" class="r7-marca" data-u="${m.u}" data-sim-unidad="${m.u}" style="${st}" tabindex="-1" aria-label="${m.u}"><i></i><span>${m.u}</span></button>` : `<span class="r7-marca enemiga" style="${st}"><i></i><span>${m.e}</span></span>`; }).join('')}`;
    el.addEventListener('click', (e) => { const m = e.target.closest('[data-u]'); if (m) M.seleccionar(m.dataset.u); });
    el.addEventListener('contextmenu', (e) => { e.preventDefault(); AMBITOS.mapa && AMBITOS.mapa.radial(); });
  };
  M.sel = cargar('cbl-proto-r7-sel', 'VEH-01');
  M.unidad = () => P.maquina(M.sel) || P.maquina('VEH-01');
  M.seleccionar = function (id) {
    if (!P.maquina(id) || P.maquina(id).bloqueada) return CB.aviso(`${id} se abre en B7`);
    M.sel = id;
    guardar('cbl-proto-r7-sel', id);
    $$('.r7-marca[data-u]').forEach((m) => m.classList.toggle('sel', m.dataset.u === id));
    CB.emitir('r7-sel', id);
  };
  M.ciclar = (paso) => { const i = M.ciclo.indexOf(M.sel); M.seleccionar(M.ciclo[((i < 0 ? 0 : i) + paso + M.ciclo.length) % M.ciclo.length]); };

  CB.escuchar('ajuste', ({ nombre }) => { if (nombre === 'glifos') { M.pintarGlifos(); M.pintarAvisos(); } });
  CB.escuchar('pantalla', () => setTimeout(() => { M.pintarGlifos(); M.pintarAvisos(); }, 0));
  CB.escuchar('pestana', () => setTimeout(M.pintarAvisos, 0));
  CB.escuchar('abrir', () => setTimeout(() => { M.pintarAvisos(); const d = $('dialog[open]'); const f = d && $('.r7-boton', d); if (f) f.focus(); }, 0));
  CB.escuchar('cerrar', () => setTimeout(M.pintarAvisos, 0));
})();
