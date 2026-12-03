// R6 · Consola RTS — Operaciones (mapa del nivel con la misma consola: retrato del hito, terminal con
// informe, hitos, planta, investigación e historial, y rejilla de comandos de campaña), teléfono
// con consola por pestañas y Opciones como las de un RTS, con teclas de la rejilla reasignables.
(function () {
  const CB = window.CB, D = CB.datos, P = CB.planta, C = P.campana, S = CB.r6;
  const { $, $$, esc, ico } = S;
  const ESTADO = { hecho: 'cumplido', actual: 'en curso', bloqueado: 'bloqueado' };

  // ---------- Operaciones ----------
  const POS = [[7, 80], [14, 64], [22, 76], [29, 58], [36, 70], [43, 52], [50, 64], [56, 46], [62, 58], [68, 40], [74, 52], [80, 36], [86, 48], [91, 30], [85, 17]];
  let sel = D.mision.hito;
  const nodos = $('#r6-nodos');
  $('#r6-ruta').setAttribute('points', POS.map((p) => p.join(',')).join(' '));
  const tab = (v) => { const b = $(`[data-tab="${v}"]`); if (b) b.click(); };

  function pintar() {
    const h = CB.hito(sel), x = C.hitos[h.id], r = C.record(h.id);
    nodos.innerHTML = D.hitos.map((k, i) => `<button type="button" role="option" tabindex="-1" class="r6-nodo ${k.tipo} ${k.estado}" style="left:${POS[i][0]}%;top:${POS[i][1]}%" data-hito="${k.id}" aria-selected="${k.id === sel}" title="${k.nombre} · ${ESTADO[k.estado]}"><span class="mono">${k.id}</span></button>`).join('');
    $('#r6-c-retrato').innerHTML = `<div class="r6-ret"><div class="r6-monitor g-${h.tipo === 'batalla' ? 'combate' : 'maquinas'}"><b class="r6-hito-id">${h.id}</b><small class="mono">${ESTADO[h.estado]}</small></div>
      <div class="r6-ret-txt"><b>${h.nombre}</b><small>${h.tipo === 'batalla' ? 'Batalla' : 'Fábrica'} · ${h.clave}</small><small class="mono">Récord ${r ? CB.fmt(r.t) : '—'} · ${r ? r.intentos : 0} int.</small>
      <button type="button" class="r6-b verde" data-c="desplegar"${h.estado === 'bloqueado' ? ' disabled' : ''}>${h.estado === 'hecho' ? 'Repetir' : 'Desplegar'} ${h.id} <kbd>Intro</kbd></button></div></div>`;
    $('#r6-c-informe').innerHTML = `<div class="r6-informe"><p>${esc(h.meta)}</p>
      ${h.id === 'B6' ? `<dl class="r6-vitales"><dt>Drones</dt><dd>×14 en dos oleadas</dd><dt>Orugas</dt><dd>carril de la puerta</dd><dt>Tirador</dt><dd class="naranja">dispara a 7 m</dd><dt>Despliegue</dt><dd>LAU-01 · LAU-02 · <b class="naranja">VEH-01 nuevo</b></dd></dl>` : ''}
      ${x ? `<dl class="r6-vitales"><dt>Aprende</dt><dd>${x.aprende}</dd><dt>Enciende</dt><dd>${x.enciende.join(' · ') || '—'}</dd>${x.nota ? `<dt>Nota</dt><dd>${x.nota}</dd>` : ''}</dl>` : ''}
      <dl class="r6-vitales"><dt>Paga</dt><dd>₵ ${C.pagos.hito}${h.tipo === 'fabrica' ? ` + ₵ ${C.pagos.misil} por misil` : ''}</dd></dl></div>`;
    $('#r6-c-hitos').innerHTML = `<table class="r6-tabla"><thead><tr><th>Hito</th><th>Nombre</th><th>Clave</th><th>Estado</th><th>Récord</th></tr></thead><tbody>${D.hitos.map((k) => { const rk = C.record(k.id); return `<tr class="${k.estado}${k.id === sel ? ' sel' : ''}" data-hito="${k.id}" tabindex="0"><td class="mono">${k.id}</td><td>${k.nombre}</td><td>${k.clave}</td><td>${ESTADO[k.estado]}</td><td class="mono">${rk ? CB.fmt(rk.t) : '—'}</td></tr>`; }).join('')}</tbody></table>`;
    $('#r6-c-inv').innerHTML = `<ul class="r6-inv">${P.investigacion.map((i) => `<li class="${i.estado}"><b>${i.nombre}</b><small>${i.nota || (i.estado === 'hecho' ? 'Hecho' : '')}</small>${i.progreso ? `<i class="r6-barra"><b style="width:${i.progreso * 100}%"></b></i>` : ''}</li>`).join('')}</ul>`;
    $('#r6-c-hist').innerHTML = `<ol class="r6-ranuras">${P.historial.slice().reverse().map((k) => `<li><span class="mono">${k.hito}</span><div class="flex1"><b>${k.nombre}</b><small>t = ${k.t} s · ₵ ${k.presupuesto}</small></div><button type="button" class="r6-b chico" data-aviso="La planta volvió a ${k.hito}">Volver aquí</button></li>`).join('')}</ol>`;
  }
  $('#r6-c-planta').innerHTML = S.planta();
  function elegir(id) { sel = id; pintar(); }
  function desplegar(id = sel) {
    const h = CB.hito(id);
    if (h.estado === 'actual') CB.ir('juego');
    else if (h.estado === 'hecho') CB.aviso(`Repetir ${h.id}: la planta vuelve a su checkpoint (en el prototipo solo se juega B6)`);
    else CB.aviso(`${h.id} sigue bloqueado`);
  }
  function menuHito(x, y, id) {
    const h = CB.hito(id), hecho = h.estado === 'hecho', r = C.record(id);
    S.menu(x, y, [
      { t: hecho ? 'Repetir' : 'Desplegar', ico: 'play', k: 'Intro', des: h.estado === 'bloqueado', fn: () => desplegar(id) },
      { t: 'Ver el informe', ico: 'mision', fn: () => { elegir(id); tab('ct:informe'); } },
      { t: 'Volver a su checkpoint', ico: 'volver', des: !hecho, fn: () => CB.aviso(`Planta y programas como al cumplir ${id}`) },
      { t: 'Abrir el programa ganador', ico: 'codigo', des: !hecho, fn: () => CB.aviso(`Programa de ${id} abierto como copia`) },
      { t: r ? `Comparar con el récord (${CB.fmt(r.t)})` : 'Comparar con el récord', ico: 'reloj', des: !r, fn: () => CB.aviso(`Récord de ${id}: ${CB.fmt(r.t)}`) },
      { sep: true },
      { t: 'Copiar el enlace del hito', ico: 'copiar', fn: () => CB.aviso(`Enlace a ${id} copiado`) },
    ], `${h.id} · ${h.nombre}`);
  }
  const conHito = (e) => e.target.closest('[data-hito]');
  [nodos, $('#r6-c-hitos')].forEach((el) => {
    el.addEventListener('click', (e) => { const n = conHito(e); if (n) elegir(n.dataset.hito); });
    el.addEventListener('dblclick', (e) => { if (conHito(e)) desplegar(); });
    el.addEventListener('contextmenu', (e) => { const n = conHito(e); if (n) { e.preventDefault(); elegir(n.dataset.hito); menuHito(e.clientX, e.clientY, n.dataset.hito); } });
  });
  nodos.addEventListener('keydown', (e) => {
    const i = D.hitos.findIndex((h) => h.id === sel);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); elegir(D.hitos[Math.max(0, Math.min(D.hitos.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)))].id); }
    if (e.key === 'Enter') { e.preventDefault(); desplegar(); }
    if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); const r = nodos.querySelector(`[data-hito="${sel}"]`).getBoundingClientRect(); menuHito(r.right, r.top, sel); }
  });
  $('#r6-campana').addEventListener('click', (e) => {
    if (e.target.closest('[data-c="desplegar"]')) desplegar();
    if (e.target.closest('[data-c-ver]')) tab('ct:planta');
  });
  const pieles = () => S.menu(innerWidth - 300, innerHeight - 330, C.pieles.map(([k, t]) => ({ t, ico: document.documentElement.dataset.piel === k ? 'ok' : null, fn: () => CB.ajuste('piel', k) })), 'Piel del mapa');
  const CARTAS_OPS = [
    { t: 'Desplegar', ico: 'play', d: 'Juega el hito elegido (o lo repite desde su checkpoint).', fn: () => desplegar(), cls: 'verde' },
    { t: 'Informe', ico: 'mision', d: 'Meta, inteligencia, lo que enseña y lo que paga.', fn: () => tab('ct:informe') },
    { t: 'Checkpoint', ico: 'volver', d: 'Vuelve al último checkpoint (H5).', fn: () => CB.aviso('La planta volvió al checkpoint de H5') },
    { t: 'Programas', ico: 'carpeta', d: 'Biblioteca de programas guardados.', fn: () => CB.aviso('Biblioteca: Defensa, Fábrica, Sin carpeta') },
    { t: 'Pedir acero', ico: 'caja', d: 'Una tarima de 12 a BAY_1 · ₵ 40.', fn: () => CB.aviso('Pedida una tarima de acero · ₵ 40') },
    { t: 'Pedir polímero', ico: 'caja', d: 'Una tarima de 12 a BAY_1 · ₵ 60.', fn: () => CB.aviso('Pedida una tarima de polímero · ₵ 60') },
    { t: 'Planta', ico: 'rayo', d: 'Almacén, energía y bahía.', fn: () => tab('ct:planta') },
    { t: 'Recetas', ico: 'maquina', d: 'ASM-01: "motor" o "missile"; cambiar tarda 6 s.', fn: () => CB.aviso('ASM-01 · receta "missile" · ranuras 4 S · 2 M · 2 L') },
    { t: 'Guardar', ico: 'guardar', d: 'Ranuras de guardado manual.', fn: () => { CB.abrir($('#r6-menu')); tab('menu:guardar'); } },
    { t: 'Historial', ico: 'historial', d: 'Checkpoints de cada hito.', fn: () => tab('ct:hist') },
    { t: 'Investigación', ico: 'matraz', d: 'Lo puesto en marcha y lo que viene.', fn: () => tab('ct:inv') },
    { t: 'Piel', ico: 'mapa', d: 'Diorama, plano técnico o noche.', fn: pieles },
  ];
  S.pintarRejilla($('#r6-c-cmd'), CARTAS_OPS, $('#r6-c-ayuda'));
  pintar();

  // ---------- Teléfono ----------
  S.lienzo($('#r6-tel-lienzo'));
  function pintarTel() {
    const m = S.unidad();
    $('#r6-tel-sel').innerHTML = S.retrato(m) + $('#r6-grupo').innerHTML;
    if (CB.repintarSim) CB.repintarSim();
  }
  CB.escuchar('r6-sel', pintarTel);
  S.pintarCartas();
  pintarTel();
  $('#r6-girar').addEventListener('click', () => $('#r6-tel').classList.toggle('apaisado'));
  const real = matchMedia('(max-height: 500px) and (orientation: landscape)');
  const girar = () => $('#r6-tel').classList.toggle('apaisado', real.matches);
  real.addEventListener('change', girar); girar();

  // ---------- Opciones ----------
  const op = (n, vs, d) => ({ op: [n, vs, d] }), sw = (n, d) => ({ sw: [n, d] }), rg = (n, mn, mx, d, u, v) => ({ rg: [n, mn, mx, d, u || '', v] });
  const SEC = [
    ['juego', 'Juego', 'play', [
      { t: 'Velocidad al empezar', ...op('vel-inicio', [['1', '1×'], ['2', '2×'], ['4', '4×']], '1') },
      { t: 'Dificultad', d: 'Aprender da más tiempo y enseña las pistas antes.', ...op('dificultad', [['aprender', 'Aprender'], ['normal', 'Normal'], ['reto', 'Reto']], 'normal') },
      { t: 'Pistas', ...op('pistas', [['pedir', 'Al pedirlas'], ['auto', 'Tras perder'], ['nunca', 'Nunca']], 'pedir') },
      { t: 'Pausar al perder el foco', ...sw('pausa-foco', 'si') },
      { t: 'Autoguardado', ...op('autoguardado', [['hito', 'Cada hito'], ['5', 'Cada 5 min'], ['no', 'No']], 'hito') },
    ]],
    ['codigo', 'Código', 'codigo', [
      { t: 'Lenguaje del programa', d: 'El seudocódigo es otra vista del mismo programa.', ...op('lenguaje', [['js', 'JavaScript'], ['py', 'Python'], ['seudo', 'Seudocódigo']], 'js') },
      { t: 'Colores del terminal', ...op('terminal', [['fosforo', 'Fósforo verde'], ['ambar', 'Ámbar'], ['noche', 'Noche']], 'fosforo') },
      { t: 'Tamaño de la letra', ...rg('letra-codigo', 11, 20, 13, 'px', '--letra-cod') },
      { t: 'Edición sin teclado', d: 'Signos en dos líneas, letra y modo ratón.', ...sw('sin-teclado', 'no') },
      { t: 'Autocompletar órdenes', ...sw('autocompletar', 'si') },
    ]],
    ['controles', 'Controles', 'teclado', [
      { t: 'Rejilla de comandos', d: 'Pulsa una casilla y luego la tecla nueva. Valen letras y números.', rejilla: true },
      { t: 'Clic derecho en el campo', ...op('clic-derecho', [['orden', 'Orden suelta'], ['navegador', 'Menú del navegador']], 'orden') },
      { t: 'Mover la cámara con los bordes', ...sw('bordes', 'si') },
      { t: 'Velocidad de la cámara', ...rg('camara', 1, 10, 5) },
    ]],
    ['interfaz', 'Interfaz', 'distribucion', [
      { t: 'Consola', d: 'Grande deja ver más código; T la cambia en el juego.', ...op('consola', [['normal', 'Normal'], ['grande', 'Grande']], 'normal') },
      { t: 'Barras de vida sobre las unidades', ...op('vidas', [['siempre', 'Siempre'], ['elegidas', 'Solo elegidas'], ['nunca', 'Nunca']], 'siempre') },
      { t: 'Alertas sobre el campo', ...sw('alertas', 'si') },
      { t: 'Grupos de control en el campo', ...sw('ver-grupos', 'si') },
      { t: 'Ayuda de los comandos', ...op('ayuda-cmd', [['completa', 'Completa'], ['breve', 'Solo el nombre']], 'completa') },
    ]],
    ['pantalla', 'Pantalla', 'maxi', [
      { t: 'Vista del campo', ...op('vista', [['3d', '3D'], ['plano', '2D']], '3d') },
      { t: 'Efectos', ...op('efectos', [['alto', 'Alto'], ['medio', 'Medio'], ['bajo', 'Bajo']], 'alto') },
      { t: 'Pantalla completa', ...sw('pantalla-completa', 'no') },
      { t: 'Brillo', ...rg('brillo', 70, 130, 100, '%', '--brillo') },
    ]],
    ['sonido', 'Sonido', 'rayo', [
      { t: 'Volumen general', ...rg('vol', 0, 100, 80, '%') }, { t: 'Música', ...rg('musica', 0, 100, 50, '%') },
      { t: 'Efectos', ...rg('sfx', 0, 100, 70, '%') }, { t: 'Avisos hablados', d: '«Unidad perdida», «Brecha en la muralla»…', ...sw('voz', 'si') },
    ]],
    ['acceso', 'Accesibilidad', 'ojo', [
      { t: 'Movimiento', ...op('movimiento', [['normal', 'Normal'], ['reducido', 'Reducido']], 'normal') },
      { t: 'Contraste alto', ...sw('contraste', 'no') },
      { t: 'Colores para daltonismo', ...op('daltonismo', [['no', 'No'], ['deuter', 'Deuteranopía'], ['protan', 'Protanopía'], ['tritan', 'Tritanopía']], 'no') },
      { t: 'Escala de la interfaz', ...rg('escala', 90, 130, 100, '%', '--escala') },
    ]],
    ['campana', 'Campaña', 'maquina', [
      { t: 'Piel del mapa', ...op('piel', C.pieles, 'diorama') },
      { t: 'La planta sigue en marcha durante las batallas', ...sw('planta-viva', 'si') },
      { t: 'Checkpoint automático al cumplir un hito', ...sw('auto-checkpoint', 'si') },
      { t: 'Sugerencias de la planta', ...op('sugerencias', [['todas', 'Todas'], ['errores', 'Solo errores'], ['no', 'Ninguna']], 'todas') },
      { t: 'Nombres en el código', d: 'En pantalla PRS-01; en el código PRS_01.', ...op('nombres-codigo', [['guion-bajo', 'PRS_01'], ['cadena', '"PRS-01"']], 'guion-bajo') },
    ]],
  ];
  const remapHTML = () => `<div class="r6-rejilla teclas" id="r6-remap">${S.teclas.map((k, i) => `<button type="button" data-remap="${i}" aria-label="Casilla ${i + 1}: tecla ${k.toUpperCase()}"><small>${S.cartas()[i].t}</small><kbd>${k.toUpperCase()}</kbd></button>`).join('')}</div>`;
  function fila(f) {
    const id = `op-${(f.op || f.sw || f.rg || ['rejilla'])[0]}`;
    let c = '';
    if (f.op) c = `<div class="r6-seg" role="group" aria-labelledby="${id}" data-opciones data-ajuste="${f.op[0]}">${f.op[1].map(([v, t]) => `<button type="button" data-valor="${v}" class="${v === f.op[2] ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    if (f.sw) c = `<button type="button" class="r6-sw" role="switch" aria-checked="${f.sw[1] === 'si'}" aria-labelledby="${id}" data-ajuste="${f.sw[0]}"><span>${f.sw[1] === 'si' ? 'SÍ' : 'NO'}</span></button>`;
    if (f.rg) { const [n, mn, mx, d, u, v] = f.rg; c = `<label class="r6-rango"><input type="range" min="${mn}" max="${mx}" value="${d}" data-ajuste="${n}"${v ? ` data-var="${v}" data-unidad="${u}"` : ''} aria-labelledby="${id}"><output class="mono" data-salida="${n}">${d}${u}</output></label>`; }
    if (f.rejilla) c = remapHTML();
    return `<div class="r6-op-fila" data-filtro-item><div><b id="${id}">${f.t}</b>${f.d ? `<p>${esc(f.d)}</p>` : ''}</div>${c}</div>`;
  }
  $('#r6-op-tabs').innerHTML = SEC.map(([id, t, ic], i) => `<button type="button" role="tab" data-tab="op:${id}" class="${i ? '' : 'on'}" aria-selected="${!i}">${ico(ic)}<span>${t}</span></button>`).join('');
  $('#r6-op-cont').innerHTML = SEC.map(([id, t, , filas], i) => `<section data-panel="op:${id}" data-filtro-grupo${i ? ' hidden' : ''} aria-label="${t}"><h2 class="r6-tit">${t.toUpperCase()}</h2>${filas.map(fila).join('')}</section>`).join('');
  $('#r6-op-tabs').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const bs = $$('[role=tab]', e.currentTarget), i = bs.indexOf(document.activeElement), b = bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length];
    b.focus(); b.click();
  });
  CB.escuchar('ajuste', ({ nombre, valor }) => {
    const o = $(`[data-salida="${nombre}"]`);
    if (o) o.textContent = valor + ($(`input[data-ajuste="${nombre}"]`).dataset.unidad || '');
    $$(`.r6-sw[data-ajuste="${nombre}"] span`).forEach((s) => (s.textContent = valor === 'si' ? 'SÍ' : 'NO'));
    if (nombre === 'vel-inicio') CB.sim.velocidad(+valor);
  });
  // Reasignar teclas: casilla elegida → siguiente tecla.
  let esperando = null;
  $('#r6-op-cont').addEventListener('click', (e) => { const b = e.target.closest('[data-remap]'); if (!b) return; $$('[data-remap]').forEach((x) => x.classList.remove('esperando')); esperando = +b.dataset.remap; b.classList.add('esperando'); b.querySelector('kbd').textContent = '…'; CB.aviso('Pulsa la tecla nueva (Esc cancela)'); });
  document.addEventListener('keydown', (e) => {
    if (esperando === null) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const k = e.key.toLowerCase();
    if (k !== 'escape' && /^[a-z0-9ñ]$/.test(k)) {
      const otra = S.teclas.indexOf(k);
      if (otra >= 0 && otra !== esperando) S.teclas[otra] = S.teclas[esperando];
      S.teclas[esperando] = k;
      S.guardar('cbl-proto-r6-teclas', S.teclas);
      CB.aviso(otra >= 0 && otra !== esperando ? `Tecla ${k.toUpperCase()} asignada; la otra casilla se queda con ${S.teclas[otra].toUpperCase()}` : `Tecla ${k.toUpperCase()} asignada`);
    }
    esperando = null;
    repintarTeclas();
  }, true);
  function repintarTeclas() { $('#r6-remap').outerHTML = remapHTML(); S.pintarCartas(); S.pintarRejilla($('#r6-c-cmd'), CARTAS_OPS, $('#r6-c-ayuda')); }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-restablecer]')) { S.teclas = S.TECLAS_DEF.slice(); S.guardar('cbl-proto-r6-teclas', S.teclas); repintarTeclas(); } });

  CB.iniciar();
})();
