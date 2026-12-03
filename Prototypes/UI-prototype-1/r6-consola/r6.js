// R6 · Consola RTS — campo a pantalla completa y consola de acero abajo: minimapa, retrato de la
// selección, terminal de código y rejilla de comandos 4×3 con teclas QWER / ASDF / ZXCV
// reasignables. Clic elige, arrastrar abarca, clic derecho ordena, Ctrl+1…4 guarda un grupo.
(function () {
  const CB = window.CB, D = CB.datos, P = CB.planta, C = P.campana;
  const S = (CB.r6 = {});
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const ico = CB.ico;
  const cargar = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };
  Object.assign(S, { $, $$, esc, ico, cargar, guardar });
  $$('[data-ico]').forEach((el) => el.insertAdjacentHTML('afterbegin', ico(el.dataset.ico)));

  // ---------- Teclas de la rejilla: por posición, reasignables en Opciones → Controles ----------
  S.TECLAS_DEF = ['q', 'w', 'e', 'r', 'a', 's', 'd', 'f', 'z', 'x', 'c', 'v'];
  S.teclas = cargar('cbl-proto-r6-teclas', S.TECLAS_DEF.slice());

  // ---------- Menú contextual (clic derecho en el campo, en un hito…) ----------
  let ctx = null;
  S.cerrarMenu = () => { if (ctx) { ctx.remove(); ctx = null; } };
  S.menu = function (x, y, items, titulo) {
    S.cerrarMenu();
    ctx = document.createElement('div');
    ctx.className = 'r6-ctx';
    ctx.setAttribute('role', 'menu');
    ctx.innerHTML = (titulo ? `<b>${titulo}</b>` : '') + items.map((it, i) => (it.sep ? '<hr>' : `<button type="button" role="menuitem" data-i="${i}"${it.des ? ' disabled' : ''}>${it.ico ? ico(it.ico) : '<i></i>'}<span>${it.t}</span>${it.k ? `<kbd>${it.k}</kbd>` : ''}</button>`)).join('');
    document.body.append(ctx);
    const r = ctx.getBoundingClientRect();
    ctx.style.left = `${Math.max(6, Math.min(innerWidth - r.width - 6, x))}px`;
    ctx.style.top = `${Math.max(6, Math.min(innerHeight - r.height - 6, y))}px`;
    ctx.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { S.cerrarMenu(); items[+b.dataset.i].fn(); } });
    ctx.addEventListener('keydown', (e) => {
      const bs = $$('[role=menuitem]:not([disabled])', ctx), i = bs.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].focus(); }
      if (e.key === 'Escape') { e.stopPropagation(); S.cerrarMenu(); }
    });
    ($('[role=menuitem]:not([disabled])', ctx) || ctx).focus();
  };
  document.addEventListener('pointerdown', (e) => { if (ctx && !ctx.contains(e.target)) S.cerrarMenu(); }, true);

  // ---------- Campo: imagen 3D / plano y marcas de unidades ----------
  const MARCAS = [
    { u: 'LAU-01', p3: [25, 33.5], p2: [20.3, 38.6] }, { u: 'LAU-02', p3: [20.2, 53.5], p2: [20.3, 64.5] },
    { u: 'VEH-01', p3: [35.5, 49.2], p2: [4.6, 41.9] },
    { e: 'Tirador · 7 m', p3: [53.5, 56.5], p2: [54.6, 51.4] }, { e: 'Drones ×4', p3: [47, 51], p2: [71.7, 59.6] },
  ];
  S.lienzo = function (el) {
    el.innerHTML = `<img class="m3d" src="../img/mapa-b6.jpg" alt="Campo de la B6 en 3D" draggable="false"><img class="m2d" src="../img/mapa-b6-plano.png" alt="Plano de la B6" draggable="false">
      ${MARCAS.map((m) => { const st = `--x3:${m.p3[0]}%;--y3:${m.p3[1]}%;--x2:${m.p2[0]}%;--y2:${m.p2[1]}%`; return m.u ? `<button type="button" class="r6-marca" data-u="${m.u}" data-sim-unidad="${m.u}" style="${st}" aria-label="${m.u}"><i></i><span>${m.u}</span><b class="hp"><b data-sim-barra="u:${m.u}"></b></b></button>` : `<span class="r6-marca enemiga" style="${st}" title="${m.e}"><i></i><span>${m.e}</span></span>`; }).join('')}`;
  };

  // ---------- Selección ----------
  S.sel = cargar('cbl-proto-r6-sel', ['VEH-01']);
  S.unidad = () => P.maquina(S.sel[0]) || P.maquina('VEH-01');
  S.seleccionar = function (ids) {
    S.sel = ids.filter((id) => P.maquina(id) && !P.maquina(id).bloqueada);
    if (!S.sel.length) S.sel = ['VEH-01'];
    guardar('cbl-proto-r6-sel', S.sel);
    CB.emitir('r6-sel', S.sel);
  };
  function pintarMarcas() { $$('.r6-marca[data-u]').forEach((m) => m.classList.toggle('sel', S.sel.includes(m.dataset.u))); }

  const campo = $('#r6-campo');
  S.lienzo($('#r6-lienzo'));
  let modo = null;
  function ponerModo(m) { modo = m; campo.dataset.modo = m || ''; if (m) CB.aviso(`${m === 'mover' ? 'Mover' : 'Apuntar'}: clic en el campo · Esc cancela`); }
  function ping(x, y, cls) { const r = campo.getBoundingClientRect(), p = document.createElement('i'); p.className = `r6-ping ${cls || ''}`; p.style.left = `${x - r.left}px`; p.style.top = `${y - r.top}px`; campo.append(p); setTimeout(() => p.remove(), 900); }
  function orden(t, x, y) { ping(x, y, t === 'Apuntar' ? 'rojo' : ''); CB.aviso(`${S.sel.join(', ')}: ${t.toLowerCase()} aquí · orden suelta, el programa sigue`); }

  // Arrastrar abarca: caja de selección sobre las marcas.
  const caja = $('#r6-caja-sel');
  campo.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.r6-marca, .r6-alertas, .r6-grupos')) return;
    if (modo) { orden(modo === 'mover' ? 'Mover' : 'Apuntar', e.clientX, e.clientY); ponerModo(null); return; }
    const r = campo.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
    let movido = false;
    const mover = (ev) => {
      const x = Math.min(x0, ev.clientX), y = Math.min(y0, ev.clientY), w = Math.abs(ev.clientX - x0), h = Math.abs(ev.clientY - y0);
      if (w + h < 6) return;
      movido = true;
      Object.assign(caja.style, { left: `${x - r.left}px`, top: `${y - r.top}px`, width: `${w}px`, height: `${h}px` });
      caja.hidden = false;
    };
    const fin = (ev) => {
      removeEventListener('pointermove', mover); removeEventListener('pointerup', fin);
      caja.hidden = true;
      if (!movido) return;
      const a = { l: Math.min(x0, ev.clientX), t: Math.min(y0, ev.clientY), r: Math.max(x0, ev.clientX), b: Math.max(y0, ev.clientY) };
      const ids = $$('.r6-marca[data-u]', campo).filter((m) => { const q = m.querySelector('i').getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2; return cx >= a.l && cx <= a.r && cy >= a.t && cy <= a.b; }).map((m) => m.dataset.u);
      if (ids.length) { S.seleccionar(ev.shiftKey ? [...new Set([...S.sel, ...ids])] : ids); CB.aviso(`${ids.length} ${ids.length > 1 ? 'unidades elegidas' : 'unidad elegida'}`); }
    };
    addEventListener('pointermove', mover); addEventListener('pointerup', fin);
  });
  campo.addEventListener('click', (e) => {
    const m = e.target.closest('.r6-marca[data-u]');
    if (!m) return;
    const id = m.dataset.u;
    S.seleccionar(e.shiftKey ? (S.sel.includes(id) ? S.sel.filter((x) => x !== id) : [...S.sel, id]) : [id]);
  });
  campo.addEventListener('contextmenu', (e) => {
    if (document.documentElement.dataset.clicDerecho === 'navegador') return;
    e.preventDefault();
    const x = e.clientX, y = e.clientY, en = e.target.closest('.r6-marca');
    S.menu(x, y, [
      { t: 'Mover aquí', ico: 'mover', k: S.teclas[4].toUpperCase(), fn: () => orden('Mover', x, y) },
      { t: en && en.classList.contains('enemiga') ? 'Atacar a este enemigo' : 'Apuntar aquí', ico: 'apuntar', k: S.teclas[5].toUpperCase(), fn: () => orden('Apuntar', x, y) },
      { t: 'Patrullar hasta aquí', ico: 'girar', des: !S.sel.includes('VEH-01'), fn: () => orden('Patrullar', x, y) },
      { t: 'Volver a casa', ico: 'casa', k: S.teclas[7].toUpperCase(), fn: () => orden('Volver a casa', x, y) },
      { sep: true },
      { t: 'Marcar alerta aquí', ico: 'mision', fn: () => { ping(x, y, 'ambar'); CB.aviso('Alerta marcada'); } },
      { t: 'Copiar coordenadas', ico: 'copiar', fn: () => CB.aviso('Copiado: {x: 212, y: 81}') },
    ], `${S.sel.join(', ')}`);
  });

  // ---------- Grupos de control: Ctrl+1…4 guarda, 1…4 elige ----------
  const grupos = cargar('cbl-proto-r6-grupos', { 1: ['LAU-01', 'LAU-02'], 2: ['VEH-01'] });
  function pintarGrupos() {
    $('#r6-grupos').innerHTML = [1, 2, 3, 4].map((n) => `<button type="button" class="${grupos[n] ? '' : 'vacio'}" data-grupo-n="${n}" title="${grupos[n] ? grupos[n].join(', ') : 'Vacío: Ctrl+' + n + ' guarda la selección'}"><kbd>${n}</kbd><span>${grupos[n] ? grupos[n].length : '—'}</span></button>`).join('');
  }
  $('#r6-grupos').addEventListener('click', (e) => { const b = e.target.closest('[data-grupo-n]'); if (b && grupos[b.dataset.grupoN]) S.seleccionar(grupos[b.dataset.grupoN]); });
  pintarGrupos();

  // ---------- Retrato: ficha, grupo (todas las unidades) y vida ----------
  const ICO_GRUPO = { combate: 'apuntar', obreros: 'unidades', carga: 'caja', maquinas: 'maquina', logistica: 'distribucion', control: 'ajustes' };
  const combate = (m) => m.grupo === 'combate' && D.unidades.some((u) => u.id === m.id);
  S.valor = (v) => (String(v).startsWith('u:') ? `<span data-sim-txt="${v}"></span>` : esc(v));
  S.retrato = function (m, extra = '') {
    return `<div class="r6-ret"><div class="r6-monitor g-${m.grupo}">${ico(ICO_GRUPO[m.grupo], 'grande')}<small class="mono">${m.id}</small></div>
      <div class="r6-ret-txt"><b class="mono">${m.id}${S.sel.length > 1 ? ` <small>+${S.sel.length - 1}</small>` : ''}</b><small>${m.clase}</small>
      ${combate(m) ? `<i class="r6-hp"><b data-sim-barra="u:${m.id}"></b></i><small class="mono" data-sim-txt="u:${m.id}:estado"></small>` : `<small class="mono">${esc(m.vitales[0].join(' · '))}</small>`}${extra}</div></div>`;
  };
  function pintarRetrato() {
    const m = S.unidad();
    $('#r6-ficha').innerHTML = S.retrato(m) + `<dl class="r6-vitales">${m.vitales.map(([k, v]) => `<dt>${k}</dt><dd class="mono">${S.valor(v)}</dd>`).join('')}</dl>`;
    $('#r6-grupo').innerHTML = `<div class="r6-lista-u">${P.grupos.map((g) => `<b>${g.nombre}</b>${g.unidades.map((id) => { const u = P.maquina(id); return `<button type="button" class="${S.sel.includes(id) ? 'on' : ''}" data-elegir="${id}"${u.bloqueada ? ' disabled' : ''} title="${esc(u.que)}">${ico(ICO_GRUPO[u.grupo])}<span class="mono">${id}</span></button>`; }).join('')}`).join('')}</div>`;
    $('#r6-vida').innerHTML = `<ul class="r6-vida">${D.unidades.map((u) => `<li data-sim-unidad="${u.id}"><b class="mono">${u.id}</b>${u.bloqueada ? '<small>en B7</small>' : `<i class="r6-hp"><b data-sim-barra="u:${u.id}"></b></i><small class="mono" data-sim-txt="u:${u.id}:vida"></small>`}</li>`).join('')}</ul>`;
    $('#r6-prog').textContent = `${m.id} · ${m.prog || 'sin programa'}`;
    pintarSpecs();
    pintarMarcas();
    pintarCartas();
    if (CB.repintarSim) CB.repintarSim();
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-elegir]'); if (b) S.seleccionar(e.shiftKey ? [...new Set([...S.sel, b.dataset.elegir])] : [b.dataset.elegir]); });

  // ---------- Terminal: código, objetivo, specs y planta ----------
  let lang = 'js';
  S.ponerLang = function (l) {
    if (!D.programa[l]) return;
    lang = l;
    $$('.r6-cod[data-codigo]').forEach((c) => { c.dataset.codigo = l; c.innerHTML = CB.codigoHTML(l); });
    $$('#r6-lang [data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === l));
    if (CB.repintarSim) CB.repintarSim();
  };
  $('#r6-lang').addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) CB.ajuste('lenguaje', b.dataset.lang); });
  CB.escuchar('ajuste', ({ nombre, valor }) => { if (nombre === 'lenguaje') S.ponerLang(valor); });
  let pistas = 0;
  S.objetivo = () => `<div class="r6-obj"><b class="r6-tit">B6 <span>${D.mision.titulo.toUpperCase()}</span></b><p>${D.mision.texto}</p>
    <ul class="r6-metas-l"><li><span>Derribos</span><b class="mono"><span data-sim-txt="derribos">0</span> / ${D.mision.metas.derribos}</b></li><li><span>Brechas máximas</span><b class="mono"><span data-sim-txt="brechas">0</span> / ${D.mision.metas.brechas}</b></li><li><span>Aprenderás</span><b class="mono">${D.mision.aprenderas.join(' · ')}</b></li></ul>
    ${P.pistas.slice(0, pistas).map((p, i) => `<p class="r6-pista-txt"><b>Pista ${i + 1} ·</b> ${esc(p)}</p>`).join('')}
    ${pistas < P.pistas.length ? `<button type="button" class="r6-b" data-pista>Pedir una pista (${pistas + 1}/${P.pistas.length})</button>` : ''}</div>`;
  function pintarObjetivo() { $$('#r6-objetivo, #r6-tel-obj').forEach((x) => (x.innerHTML = S.objetivo())); if (CB.repintarSim) CB.repintarSim(); }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-pista]')) { pistas++; pintarObjetivo(); } });
  function pintarSpecs() {
    const m = S.unidad();
    $('#r6-specs').innerHTML = `<div class="r6-specs"><p>${esc(m.que)}</p><b class="lbl">Órdenes · clic para escribirla en la línea actual</b><div class="r6-chips">${m.ordenes.map((o) => `<button type="button" class="mono" data-aviso="Escrito ${esc(o)} en el código">${esc(o)}</button>`).join('')}</div>
      <b class="lbl">Lecturas</b><div class="r6-chips">${m.lecturas.map((o) => `<button type="button" class="mono" data-aviso="Escrito ${esc(o)} en el código">${esc(o)}</button>`).join('')}</div>${m.peso ? `<p class="tenue">Peso ${m.peso}${m.ligera ? ' · ligera: el montacargas puede moverla' : ''}</p>` : ''}</div>`;
  }
  S.planta = () => {
    const E = C.energia, dem = E.consumo.filter((c) => c[2]).reduce((s, c) => s + c[1], 0);
    return `<div class="r6-planta"><div><b class="lbl">Almacén</b><ul>${C.lugares.filter((l) => l.cap).map((l) => { const n = (l.piezas || []).reduce((s, p) => s + p[1], 0); return `<li><span class="mono">${l.id}</span><i class="r6-barra"><b style="width:${(n / l.cap) * 100}%"></b></i><small>${n ? l.piezas.map(([p, k]) => `${k} ${P.nombrePieza(p)}`).join(', ') : 'vacío'}</small></li>`; }).join('')}</ul></div>
      <div><b class="lbl">Energía <span class="mono ${dem > E.suministro ? 'rojo' : 'verde'}">${dem}/${E.suministro}</span></b><ul>${E.consumo.map(([id, k, on]) => `<li><span class="mono">${id}</span><span class="${on ? 'verde' : 'tenue'}">${on ? 'en marcha' : 'parada'}</span><b class="mono">${k}</b></li>`).join('')}</ul>
      <b class="lbl">Bahía BAY_1</b><div class="r6-chips">${C.materias.map((m) => `<button type="button" data-aviso="Pedida una tarima de ${m.nombre.toLowerCase()} · ₵ ${m.precio}">Pedir ${m.nombre.toLowerCase()} · ₵ ${m.precio}</button>`).join('')}</div></div></div>`;
  };
  $('#r6-planta').innerHTML = S.planta();

  // ---------- Rejilla de comandos: cambia con lo elegido ----------
  const simAcc = (a) => () => CB.sim[a]();
  const ejecutar = () => (['parado', 'fin'].includes(CB.sim.estado.estado) ? CB.sim.iniciar() : CB.sim.detener());
  const tab = (v) => () => { const b = $(`[data-tab="${v}"]`); if (b) b.click(); };
  const COMUN = [
    { t: 'Ejecutar', ico: 'play', d: 'Arranca los programas de todas las unidades o los detiene.', fn: ejecutar, cls: 'verde', sim: true },
    { t: 'Pausa', ico: 'pausa', d: 'Congela la batalla; vuelve a pulsar para seguir.', fn: simAcc('alternar') },
    { t: 'Paso', ico: 'paso', d: 'Avanza hasta el siguiente suceso y se queda en pausa.', fn: simAcc('paso') },
    { t: 'Repetir', ico: 'girar', d: 'Vuelve a empezar la batalla con el programa actual.', fn: simAcc('reintentar') },
  ];
  const FINAL = [
    { t: 'Código', ico: 'codigo', d: 'Abre el código de la unidad elegida en el terminal.', fn: () => { tab('t:codigo')(); $('.r6-cod').focus(); } },
    { t: 'Consola', ico: 'consola', d: 'Sucesos con su línea de código.', fn: tab('t:consola') },
    { t: 'Specs', ico: 'ficha', d: 'Órdenes y lecturas de la unidad, para escribirlas en el código.', fn: tab('t:specs') },
    { t: '3D / 2D', ico: 'mapa', d: 'Cambia entre el campo en 3D y el plano.', fn: () => CB.ajuste('vista', document.documentElement.dataset.vista === 'plano' ? '3d' : 'plano') },
  ];
  const MEDIO = {
    combate: [
      { t: 'Mover', ico: 'mover', d: 'Orden suelta: clic en el campo. El bucle del programa sigue.', fn: () => ponerModo('mover') },
      { t: 'Apuntar', ico: 'apuntar', d: 'Elige un blanco con un clic.', fn: () => ponerModo('apuntar'), cls: 'naranja' },
      { t: 'Mantener', ico: 'fijar', d: 'Se queda donde está y dispara a lo que entre en alcance.', fn: () => CB.aviso(`${S.sel.join(', ')}: mantener posición`) },
      { t: 'A casa', ico: 'casa', d: 'Vuelve a la bodega de la muralla.', fn: () => CB.aviso(`${S.sel.join(', ')}: vuelve a casa`) },
    ],
    maquinas: [
      { t: 'Encender', ico: 'play', d: 'start(): la máquina empieza a trabajar.', fn: () => CB.aviso(`${S.unidad().id}: start()`) },
      { t: 'Apagar', ico: 'stop', d: 'stop(): libera su energía.', fn: () => CB.aviso(`${S.unidad().id}: stop()`) },
      { t: 'Luz', ico: 'rayo', d: 'light(color): avisa con un color.', fn: () => { const r = $('#r6-cmd').getBoundingClientRect(); S.menu(r.left, r.top - 150, ['verde', 'ámbar', 'rojo', 'apagada'].map((c) => ({ t: c, fn: () => CB.aviso(`light("${c}")`) })), 'Luz'); } },
      { t: 'Receta', ico: 'maquina', d: 'setRecipe(): "motor" o "missile". Cambiar tarda 6 s.', fn: () => CB.aviso('ASM-01 cambia a "motor": 6 s parada'), solo: 'ASM-01' },
    ],
    obreros: [
      { t: 'Recoger', ico: 'caja', d: 'pickUp(lugar, pieza): recoge de una tarima o una salida.', fn: () => ponerModo('mover') },
      { t: 'Entregar', ico: 'ok', d: 'deliver(lugar): entrega lo que lleva.', fn: () => ponerModo('mover') },
      { t: 'Ir a', ico: 'mover', d: 'goTo(lugar).', fn: () => ponerModo('mover') },
      { t: 'Pedir tarima', ico: 'moneda', d: 'BAY_1.request(): acero ₵ 40 o polímero ₵ 60.', fn: () => CB.aviso('Pedida una tarima de acero · ₵ 40') },
    ],
  };
  MEDIO.carga = MEDIO.obreros; MEDIO.logistica = MEDIO.maquinas.slice(0, 2).concat([MEDIO.combate[2], MEDIO.obreros[3]]); MEDIO.control = MEDIO.maquinas.slice(0, 3).concat([MEDIO.obreros[3]]);
  S.cartas = () => [...COMUN, ...MEDIO[S.unidad().grupo], ...FINAL];
  S.pintarRejilla = function (el, cartas, ayuda) {
    el.innerHTML = cartas.map((c, i) => `<button type="button" class="r6-carta ${c.cls || ''}" data-carta="${i}"${c.solo && c.solo !== S.unidad().id ? ' disabled' : ''} aria-label="${c.t}" aria-describedby="${ayuda ? ayuda.id : ''}">${ico(c.ico)}<span>${c.t}</span><kbd>${(S.teclas[i] || '').toUpperCase()}</kbd></button>`).join('');
    el._cartas = cartas;
    if (!el._con) {
      el._con = true;
      el.addEventListener('click', (e) => { const b = e.target.closest('[data-carta]'); if (b) { el._cartas[+b.dataset.carta].fn(); b.classList.add('pulsada'); setTimeout(() => b.classList.remove('pulsada'), 120); } });
      const ver = (e) => { const b = e.target.closest('[data-carta]'); if (b && ayuda) { const c = el._cartas[+b.dataset.carta]; ayuda.innerHTML = `<b>${c.t}</b> <kbd>${(S.teclas[+b.dataset.carta] || '').toUpperCase()}</kbd> · ${c.d}`; } };
      el.addEventListener('pointerover', ver); el.addEventListener('focusin', ver);
    }
  };
  function pintarCartas() {
    S.pintarRejilla($('#r6-cmd'), S.cartas(), $('#r6-ayuda'));
    const tel = $('#r6-tel-cmd');
    if (tel) S.pintarRejilla(tel, S.cartas(), null);
  }
  // Teclas de la rejilla visible (y números para los grupos).
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select, [contenteditable]') || $('dialog[open]')) return;
    if (/^[1-4]$/.test(e.key)) {
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); grupos[e.key] = S.sel.slice(); guardar('cbl-proto-r6-grupos', grupos); pintarGrupos(); CB.aviso(`Grupo ${e.key}: ${S.sel.join(', ')}`); } else if (grupos[e.key] && document.documentElement.dataset.pantallaActual === 'juego') S.seleccionar(grupos[e.key]);
      return;
    }
    if (e.key === 'Escape' && modo) { e.stopImmediatePropagation(); ponerModo(null); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const i = S.teclas.indexOf(e.key.toLowerCase());
    if (i < 0) return;
    const rej = $$('.r6-rejilla').find((r) => r.getClientRects().length && r._cartas);
    const b = rej && rej.querySelector(`[data-carta="${i}"]`);
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
  }, true);

  // ---------- Consola grande o normal; menú de Esc ----------
  document.addEventListener('click', (e) => { if (e.target.closest('[data-consola-tam]')) CB.ajuste('consola', document.documentElement.dataset.consola === 'grande' ? 'normal' : 'grande'); });
  function pintarMenu() {
    $('#r6-ranuras').innerHTML = `<b class="lbl">Ranuras</b><ol class="r6-ranuras">${P.ranuras.map((r, i) => `<li><span class="mono">${i + 1}</span><div class="flex1">${r ? `<b>${esc(r.nombre)}</b><small>${r.detalle}</small>` : '<small>Ranura libre</small>'}</div><button type="button" class="r6-b chico" data-aviso="Guardado en la ranura ${i + 1}">Guardar</button>${r ? `<button type="button" class="r6-b chico" data-aviso="Cargada la ranura ${i + 1}">Cargar</button>` : ''}</li>`).join('')}</ol>`;
    $('#r6-hist').innerHTML = `<b class="lbl">Checkpoints · cada hito cumplido guarda uno</b><ol class="r6-ranuras">${P.historial.slice().reverse().map((h) => `<li><span class="mono">${h.hito}</span><div class="flex1"><b>${h.nombre}</b><small>t = ${h.t} s · ₵ ${h.presupuesto}</small></div><button type="button" class="r6-b chico" data-aviso="La planta volvió a ${h.hito}">Volver</button></li>`).join('')}</ol>`;
    $('#r6-teclas-menu').innerHTML = `<b class="lbl">Rejilla de comandos (se cambian en Opciones → Controles)</b><div class="r6-rejilla mini">${S.teclas.map((k) => `<kbd>${k.toUpperCase()}</kbd>`).join('')}</div>
      <table class="r6-atajos">${[['Espacio', 'Ejecutar o detener'], ['Clic / arrastrar', 'Elegir / abarcar'], ['Mayús + clic', 'Sumar a la selección'], ['Clic derecho', 'Orden suelta en el campo'], ['Ctrl + 1…4', 'Guardar grupo'], ['1…4', 'Elegir grupo'], ['O', 'Objetivo'], ['T', 'Consola grande'], ['V', 'Vista 3D / 2D'], ['Esc', 'Menú, o cancelar una orden']].map(([k, t]) => `<tr><th><kbd>${k}</kbd></th><td>${t}</td></tr>`).join('')}</table>`;
  }
  CB.escuchar('abrir', (id) => { if (id === 'r6-menu') pintarMenu(); });
  pintarMenu();
  // Botones de la barra que abren una pestaña del terminal.
  document.addEventListener('click', (e) => { const v = e.target.closest('[data-t-ver]'); if (v) tab(`t:${v.dataset.tVer}`)(); });

  CB.escuchar('r6-sel', pintarRetrato);
  S.ponerLang('js');
  pintarObjetivo();
  pintarRetrato();
  S.pintarCartas = pintarCartas;
})();
