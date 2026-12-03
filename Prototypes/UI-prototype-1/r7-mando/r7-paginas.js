// R7 · Mando — páginas: mapa (cruceta cambia de unidad, Y abre las órdenes), código editable con
// mando (línea con foco, rueda de edición, ◀ ▶ cambian números), unidades, misión y planta;
// Operaciones como carrusel de hitos; teléfono con rombo táctil; opciones en filas ◀ valor ▶.
(function () {
  const CB = window.CB, D = CB.datos, P = CB.planta, C = P.campana, M = CB.r7;
  const { $, $$, esc, ico } = M;
  const ICO = { combate: 'apuntar', obreros: 'unidades', carga: 'caja', maquinas: 'maquina', logistica: 'distribucion', control: 'ajustes' };
  const combate = (m) => D.unidades.some((u) => u.id === m.id);
  const irPag = (v) => { const b = $(`[data-tab="${v}"]`); if (b) b.click(); };

  // ---------- Órdenes del menú radial (las ocho ranuras se eligen en Opciones → Mando) ----------
  const ORDENES = {
    mover: { t: 'Mover', ico: 'mover', d: 'Orden suelta: el programa sigue', fn: () => CB.aviso(`${M.sel}: mover al punto marcado`) },
    apuntar: { t: 'Apuntar', ico: 'apuntar', d: 'Elige un blanco', fn: () => CB.aviso(`${M.sel}: apuntar al enemigo más cercano`) },
    mantener: { t: 'Mantener', ico: 'fijar', d: 'Se queda y dispara', fn: () => CB.aviso(`${M.sel}: mantener posición`) },
    casa: { t: 'A casa', ico: 'casa', d: 'Vuelve a la bodega', fn: () => CB.aviso(`${M.sel}: vuelve a casa`) },
    ejecutar: { t: 'Ejecutar', ico: 'play', d: 'Arranca o detiene', fn: () => M.ejecutar() },
    pausa: { t: 'Pausa', ico: 'pausa', d: 'Congela la batalla', fn: () => CB.sim.alternar() },
    codigo: { t: 'Código', ico: 'codigo', d: 'Página de código', fn: () => irPag('pag:codigo') },
    ficha: { t: 'Ficha', ico: 'ficha', d: 'Unidades', fn: () => irPag('pag:unidades') },
    paso: { t: 'Paso', ico: 'paso', d: 'Hasta el siguiente suceso', fn: () => CB.sim.paso() },
    vista: { t: '3D / 2D', ico: 'mapa', d: 'Cambia la vista', fn: () => CB.ajuste('vista', document.documentElement.dataset.vista === 'plano' ? '3d' : 'plano') },
    objetivo: { t: 'Objetivo', ico: 'mision', d: 'Página de misión', fn: () => irPag('pag:mision') },
    vel: { t: 'Velocidad', ico: 'reloj', d: '1× → 2× → 4×', fn: () => CB.sim.mas() },
  };
  M.ORDENES = ORDENES;
  M.ranuras = M.cargar('cbl-proto-r7-radial', ['mover', 'apuntar', 'mantener', 'casa', 'ejecutar', 'pausa', 'codigo', 'ficha']);
  const radialUnidad = () => M.radial(M.ranuras.map((k) => ORDENES[k]), M.sel);

  // ---------- Mapa ----------
  M.lienzo($('#r7-lienzo'));
  const hud = (m) => `<div class="r7-hud-ret g-${m.grupo}">${ico(ICO[m.grupo])}</div><div class="r7-hud-txt"><b class="mono">${m.id}</b><small>${m.clase}</small>
    ${combate(m) ? `<i class="r7-vida"><b data-sim-barra="u:${m.id}"></b></i><small data-sim-txt="u:${m.id}:estado"></small>` : `<small>${esc(m.vitales[0].join(' · '))}</small>`}
    <span class="r7-hud-acc"><button type="button" class="r7-aviso" data-r7-accion="Y">${M.glifo('Y')}<span>Órdenes</span></button><button type="button" class="r7-aviso" data-ir-pag="pag:unidades">${M.glifo('A')}<span>Ficha</span></button></span></div>`;
  function pintarHud() { const m = M.unidad(); $$('#r7-unidad-hud, #r7-tel-hud').forEach((h) => (h.innerHTML = hud(m))); $$('#r7-cod-u').forEach((x) => (x.textContent = m.id)); $('#r7-tel-u').textContent = m.id; if (CB.repintarSim) CB.repintarSim(); }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-ir-pag]'); if (b) irPag(b.dataset.irPag); const r = e.target.closest('[data-r7-pag]'); if (r) setTimeout(() => irPag(`pag:${r.dataset.r7Pag}`), 0); });
  M.ambito('mapa', {
    avisos: [['IZQ', 'Unidad'], ['A', 'Ficha'], ['Y', 'Órdenes'], ['X', 'Ejecutar'], ['MENU', 'Pausa']],
    radial: radialUnidad,
    tecla(b) {
      if (b === 'IZQ' || b === 'DER') { M.ciclar(b === 'DER' ? 1 : -1); return true; }
      if (b === 'A' && !document.activeElement.closest('.r7-pag-mapa button')) { irPag('pag:unidades'); return true; }
      if (b === 'ARR' || b === 'ABA') return true;
      return false;
    },
  });

  // ---------- Código con mando ----------
  const cod = $('#r7-cod');
  cod.tabIndex = 0;
  let linea = 1, nudge = null;
  const lineas = () => $$('.ln', cod);
  function marcarLinea(n) {
    linea = Math.max(1, Math.min(lineas().length, n));
    lineas().forEach((l) => l.classList.toggle('foco', +l.dataset.linea === linea));
    const l = lineas()[linea - 1];
    if (l) l.scrollIntoView({ block: 'nearest' });
    const num = l && l.querySelector('.tk-num');
    $('#r7-cod-ayuda').innerHTML = num ? `Línea ${linea}: ${M.glifo('IZQ')}${M.glifo('DER')} cambian <b class="mono">${num.textContent}</b> · ${M.glifo('A')} rueda de edición` : `Línea ${linea} · ${M.glifo('A')} rueda de edición · ${M.glifo('ARR')}${M.glifo('ABA')} otra línea`;
  }
  function pintarCod(l) { cod.dataset.codigo = l; cod.innerHTML = CB.codigoHTML(l); $$('#r7-lang [data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === l)); marcarLinea(linea); if (CB.repintarSim) CB.repintarSim(); }
  $('#r7-lang').addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) CB.ajuste('lenguaje', b.dataset.lang); });
  CB.escuchar('ajuste', ({ nombre, valor }) => { if (nombre === 'lenguaje') pintarCod(valor); });
  CB.escuchar('sim', ({ motivo }) => { if (motivo === 'programa') pintarCod(cod.dataset.codigo); });
  cod.addEventListener('click', (e) => { const l = e.target.closest('.ln'); if (l) { cod.focus(); marcarLinea(+l.dataset.linea); } });
  function cambiarNumero(paso) {
    const l = lineas()[linea - 1], num = l && l.querySelector('.tk-num');
    if (!num) return CB.aviso('Esta línea no tiene números');
    const dec = num.textContent.includes('.'), salto = +document.documentElement.dataset.pasoNumero || 1, v = Math.round((parseFloat(num.textContent) + paso * (dec ? 0.5 : salto)) * 10) / 10;
    num.textContent = dec ? v.toFixed(1) : String(v);
    num.classList.add('tocado');
    l.classList.add('cambiada');
    marcarLinea(linea);
    if (linea === 1 && v <= 210 && !CB.sim.estado.arreglado) { CB.sim.arreglar(); CB.aviso('x 210: queda a 8 m del tirador, fuera de su alcance'); } else if (linea === 1) CB.aviso(v > 210 ? `x ${v}: aún a menos de 7 m del tirador` : `x ${v}`);
  }
  const ruedaLinea = () => M.radial([
    { t: 'Número −', ico: 'deshacer', d: 'También con ◀', fn: () => cambiarNumero(-1) },
    { t: 'Insertar orden', ico: 'mas', d: 'Lista de órdenes de la unidad', fn: () => M.radial(M.unidad().ordenes.slice(0, 8).map((o) => ({ t: o, ico: 'codigo', fn: () => CB.aviso(`Insertado ${o} tras la línea ${linea}`) })), 'Insertar') },
    { t: 'Comentar', ico: 'comentar', fn: () => CB.aviso(`Línea ${linea} comentada`) },
    { t: 'Subir', ico: 'subir', fn: () => CB.aviso(`Línea ${linea} sube`) },
    { t: 'Número +', ico: 'rehacer', d: 'También con ▶', fn: () => cambiarNumero(1) },
    { t: 'Bajar', ico: 'bajar', fn: () => CB.aviso(`Línea ${linea} baja`) },
    { t: 'Duplicar', ico: 'copiar', fn: () => CB.aviso(`Línea ${linea} duplicada`) },
    { t: 'Borrar', ico: 'cerrar', fn: () => CB.aviso(`Línea ${linea} borrada (prototipo: no se quita)`) },
  ], `Línea ${linea}`);
  M.ambito('codigo', {
    tomaA: true,
    avisos: () => [['ARR', 'Línea'], ['IZQ', 'Número'], ['A', 'Editar'], ['X', CB.sim.estado.estado === 'corriendo' ? 'Detener' : 'Ejecutar'], ['B', 'Mapa']],
    radial: ruedaLinea,
    tecla(b) {
      const enCod = document.activeElement === cod;
      if (!enCod && (b === 'ARR' || b === 'ABA' || b === 'A')) { if (b === 'A' && document.activeElement.matches('button, a')) return false; cod.focus(); marcarLinea(linea); return true; }
      if (b === 'ARR' || b === 'ABA') { marcarLinea(linea + (b === 'ABA' ? 1 : -1)); return true; }
      if ((b === 'IZQ' || b === 'DER') && (enCod || !document.activeElement.closest('[data-panel="pag:codigo"]'))) { if (!enCod) cod.focus(); cambiarNumero(b === 'DER' ? 1 : -1); return true; }
      if (b === 'A' && enCod) { ruedaLinea(); return true; }
      return false;
    },
  });

  // ---------- Unidades, misión y planta ----------
  function pintarUnidades() {
    const html = P.grupos.map((g) => g.unidades.map((id) => { const u = P.maquina(id); return `<button type="button" class="r7-tarjeta${id === M.sel ? ' on' : ''}" data-elegir="${id}"${u.bloqueada ? ' disabled' : ''}><span class="r7-t-ico g-${u.grupo}">${ico(ICO[u.grupo])}</span><b class="mono">${id}</b><small>${u.clase}</small>${combate(u) && !u.bloqueada ? `<i class="r7-vida"><b data-sim-barra="u:${id}"></b></i><small class="tenue">Vida <span data-sim-txt="u:${id}:vida"></span></small>` : `<small class="tenue">${esc(u.vitales[0].join(' · '))}</small>`}</button>`; }).join('')).join('');
    $('#r7-unidades').innerHTML = `<div class="r7-ficha">${hudFicha(M.unidad())}</div>` + html;
    $('#r7-tel-unidades').innerHTML = html;
    if (CB.repintarSim) CB.repintarSim();
  }
  const hudFicha = (m) => `<b class="r7-ficha-t">${m.id} <small>${m.clase}</small></b><p>${esc(m.que)}</p><dl>${m.vitales.map(([k, v]) => `<dt>${k}</dt><dd class="mono">${String(v).startsWith('u:') ? `<span data-sim-txt="${v}"></span>` : esc(v)}</dd>`).join('')}</dl><div class="r7-chips">${m.ordenes.map((o) => `<span class="mono">${esc(o)}</span>`).join('')}</div>`;
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-elegir]'); if (b) { M.seleccionar(b.dataset.elegir); CB.aviso(`${b.dataset.elegir} elegida`); } });
  M.ambito('unidades', { avisos: [['A', 'Elegir'], ['Y', 'Órdenes'], ['B', 'Mapa']], radial: radialUnidad });
  let pistas = 0;
  function pintarMision() {
    const html = `<div class="r7-tarjeta-grande"><span class="r7-pildora">B6</span><h2>${D.mision.titulo}</h2><p>${D.mision.texto}</p>
      <div class="r7-metas"><div><b class="mono"><span data-sim-txt="derribos">0</span>/${D.mision.metas.derribos}</b><small>derribos</small></div><div><b class="mono"><span data-sim-txt="brechas">0</span>/${D.mision.metas.brechas}</b><small>brechas máx.</small></div><div><b class="mono">${D.mision.aprenderas.length}</b><small>órdenes nuevas</small></div></div>
      <p class="tenue">Aprenderás: <span class="mono">${D.mision.aprenderas.join(' · ')}</span></p></div>
      <div class="r7-pistas">${P.pistas.map((p, i) => (i < pistas ? `<div class="r7-pista"><b>Pista ${i + 1}</b><p>${esc(p)}</p></div>` : i === pistas ? `<button type="button" class="r7-tarjeta chica" data-pista>${M.glifo('A')}<b>Ver la pista ${i + 1}</b></button>` : `<div class="r7-pista bloq">Pista ${i + 1}</div>`)).join('')}</div>`;
    $$('#r7-mision, #r7-tel-mision').forEach((x) => (x.innerHTML = html));
    if (CB.repintarSim) CB.repintarSim();
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-pista]')) { pistas++; pintarMision(); const b = $('#r7-mision [data-pista]'); if (b) b.focus(); } });
  M.ambito('mision', { avisos: [['A', 'Pista'], ['B', 'Mapa']] });
  let receta = 'missile';
  function pintarPlanta() {
    const E = C.energia, dem = E.consumo.filter((c) => c[2]).reduce((s, c) => s + c[1], 0);
    $('#r7-planta').innerHTML = `
      <div class="r7-tile"><b class="r7-tile-t">${ico('rayo')}Energía <span class="mono ${dem > E.suministro ? 'rojo' : ''}">${dem}/${E.suministro}</span></b>${E.consumo.map(([id, k, on], i) => `<button type="button" class="r7-fila${on ? ' on' : ''}" data-energia="${i}"><span class="mono">${id}</span><span>${k}</span><span class="r7-interr">${on ? 'ON' : 'OFF'}</span></button>`).join('')}</div>
      <div class="r7-tile"><b class="r7-tile-t">${ico('caja')}Bahía y pedidos</b>${C.materias.map((m) => `<button type="button" class="r7-fila" data-aviso="Pedida una tarima de ${m.nombre.toLowerCase()}"><span>Pedir ${m.nombre.toLowerCase()}</span><span class="mono">₵ ${m.precio}</span></button>`).join('')}<p class="tenue">En camino: polímero, 18 s</p></div>
      <div class="r7-tile"><b class="r7-tile-t">${ico('maquina')}Receta de ASM-01</b><div class="r7-ciclo-fila"><button type="button" class="r7-flecha" data-receta="-1" aria-label="Receta anterior">◀</button><b class="mono">"${receta}"</b><button type="button" class="r7-flecha" data-receta="1" aria-label="Receta siguiente">▶</button></div><p class="tenue">Cambiar tarda ${C.cambioReceta} s · ranuras ${C.ranurasAsm}</p></div>
      <div class="r7-tile ancho"><b class="r7-tile-t">${ico('caja')}Almacén</b><div class="r7-almacen">${C.lugares.filter((l) => l.cap).map((l) => { const n = (l.piezas || []).reduce((s, p) => s + p[1], 0); return `<div><span class="mono">${l.id}</span><i class="r7-vida"><b style="width:${(n / l.cap) * 100}%"></b></i><small>${n ? l.piezas.map(([p, k]) => `${k} ${P.nombrePieza(p)}`).join(', ') : 'vacío'}</small></div>`; }).join('')}</div></div>`;
  }
  document.addEventListener('click', (e) => {
    const en = e.target.closest('[data-energia]'), r = e.target.closest('[data-receta]');
    if (en) { const c = C.energia.consumo[+en.dataset.energia]; c[2] = !c[2]; pintarPlanta(); $(`[data-energia="${en.dataset.energia}"]`).focus(); CB.aviso(`${c[0]} ${c[2] ? 'encendida' : 'apagada'}`); }
    if (r) { receta = receta === 'missile' ? 'motor' : 'missile'; pintarPlanta(); $(`[data-receta="${r.dataset.receta}"]`).focus(); CB.aviso(`ASM-01 → "${receta}": ${C.cambioReceta} s parada`); }
  });
  M.ambito('planta', { avisos: [['A', 'Cambiar'], ['B', 'Mapa']] });

  // ---------- Operaciones: carrusel de hitos ----------
  const ESTADO = { hecho: 'Cumplido', actual: 'En curso', bloqueado: 'Bloqueado' };
  let hito = D.hitos.findIndex((h) => h.id === D.mision.hito);
  function pintarCarrusel() {
    const car = $('#r7-carrusel');
    car.innerHTML = D.hitos.map((h, i) => { const r = C.record(h.id); return `<button type="button" role="option" class="r7-hito ${h.tipo} ${h.estado}${i === hito ? ' on' : ''}" data-hito-i="${i}" aria-selected="${i === hito}" style="--d:${i - hito}"><span class="r7-pildora">${h.tipo === 'batalla' ? 'Batalla' : 'Fábrica'}</span><b class="r7-hito-id">${h.id}</b><span class="r7-hito-n">${h.nombre}</span><small>${ESTADO[h.estado]}${r ? ` · ${CB.fmt(r.t)}` : ''}</small></button>`; }).join('');
    const h = D.hitos[hito], x = C.hitos[h.id], r = C.record(h.id);
    $('#r7-hito-info').innerHTML = `<h2>${h.id} · ${h.nombre}</h2><p>${esc(h.meta)}</p><div class="r7-metas"><div><b>${h.clave}</b><small>clave</small></div><div><b class="mono">${r ? CB.fmt(r.t) : '—'}</b><small>récord</small></div><div><b class="mono">₵ ${C.pagos.hito}</b><small>paga</small></div>${x ? `<div><b>${x.enciende.join(' · ') || '—'}</b><small>enciende</small></div>` : ''}</div>${x ? `<p class="tenue">Aprende: ${x.aprende}</p>` : ''}
      <div class="r7-hito-acc"><button type="button" class="r7-boton primario" data-desplegar${h.estado === 'bloqueado' ? ' disabled' : ''}>${M.glifo('A')}${h.estado === 'hecho' ? 'Repetir' : 'Desplegar'}</button><button type="button" class="r7-boton" data-r7-accion="Y">${M.glifo('Y')}Más</button></div>`;
    centrar(true);
  }
  function centrar(suave) { const car = $('#r7-carrusel'), b = $('.r7-hito.on', car); if (b && car.clientWidth) car.scrollTo({ left: b.offsetLeft - car.clientWidth / 2 + b.offsetWidth / 2, behavior: suave ? 'smooth' : 'auto' }); }
  CB.escuchar('pantalla', (n) => n === 'campana' && requestAnimationFrame(() => centrar(false)));
  function desplegar() { const h = D.hitos[hito]; if (h.estado === 'actual') CB.ir('juego'); else if (h.estado === 'hecho') CB.aviso(`Repetir ${h.id}: vuelve a su checkpoint (en el prototipo solo se juega B6)`); else CB.aviso(`${h.id} sigue bloqueado`); }
  const radialHito = () => { const h = D.hitos[hito], hecho = h.estado === 'hecho', r = C.record(h.id); M.radial([
    { t: hecho ? 'Repetir' : 'Desplegar', ico: 'play', des: h.estado === 'bloqueado', fn: desplegar },
    { t: 'Checkpoint', ico: 'volver', des: !hecho, d: 'Planta como al cumplirlo', fn: () => CB.aviso(`Planta y programas como al cumplir ${h.id}`) },
    { t: 'Programa', ico: 'codigo', des: !hecho, d: 'El que lo cumplió', fn: () => CB.aviso(`Programa de ${h.id} abierto como copia`) },
    { t: 'Récord', ico: 'reloj', des: !r, fn: () => CB.aviso(r ? `Récord de ${h.id}: ${CB.fmt(r.t)} en ${r.intentos} intento(s)` : '') },
    { t: 'Planta', ico: 'maquina', fn: () => irPag('ops:planta') },
    { t: 'Historial', ico: 'historial', fn: () => irPag('ops:hist') },
    { t: 'Investigación', ico: 'matraz', fn: () => irPag('ops:inv') },
    { t: 'Copiar enlace', ico: 'copiar', fn: () => CB.aviso(`Enlace a ${h.id} copiado`) },
  ], h.id); };
  $('#r7-carrusel').addEventListener('click', (e) => { const b = e.target.closest('[data-hito-i]'); if (b) { if (+b.dataset.hitoI === hito) desplegar(); else { hito = +b.dataset.hitoI; pintarCarrusel(); } } });
  $('#r7-campana').addEventListener('click', (e) => { if (e.target.closest('[data-desplegar]')) desplegar(); });
  M.ambito('hitos', {
    tomaA: true,
    avisos: () => [['IZQ', 'Hito'], ['A', D.hitos[hito].estado === 'hecho' ? 'Repetir' : 'Desplegar'], ['Y', 'Más'], ['MENU', 'Pausa']],
    radial: radialHito,
    tecla(b) {
      if (b === 'IZQ' || b === 'DER') { hito = Math.max(0, Math.min(D.hitos.length - 1, hito + (b === 'DER' ? 1 : -1))); pintarCarrusel(); return true; }
      if (b === 'A') { const f = document.activeElement; if (f && f.matches('.r7-hito-acc button')) return false; desplegar(); return true; }
      return false;
    },
  });
  $('#r7-ops-planta').innerHTML = [['Pedir acero', '₵ 40 · llega en 30 s'], ['Pedir polímero', '₵ 60 · llega en 30 s'], ['Energía', '6/10 · MLD-01 y ASM-01 paradas'], ['Recetas', 'ASM-01 · "missile"'], ['Almacén', 'SUP_1 9 acero · LOT_1 6 ojivas'], ['Sugerencias', '4 avisos de la planta'], ['Pausar la planta', 'La fábrica sigue en marcha'], ['Volver al checkpoint', 'H5 · t = 410 s']].map(([t, d]) => `<button type="button" class="r7-tarjeta" data-aviso="${t}"><b>${t}</b><small>${d}</small></button>`).join('');
  $('#r7-ops-inv').innerHTML = P.investigacion.map((i) => `<button type="button" class="r7-tarjeta ${i.estado}" data-aviso="${esc(i.nombre)}: ${i.nota || 'hecho'}"><b>${i.nombre}</b><small>${i.nota || 'Hecho'}</small>${i.progreso ? `<i class="r7-vida"><b style="width:${i.progreso * 100}%"></b></i>` : ''}</button>`).join('');
  $('#r7-ops-hist').innerHTML = P.historial.slice().reverse().map((h) => `<button type="button" class="r7-tarjeta" data-aviso="La planta volvió a ${h.hito}"><b>${h.hito} · ${h.nombre}</b><small>t = ${h.t} s · ₵ ${h.presupuesto}</small></button>`).join('');
  $('#r7-ops-bib').innerHTML = P.biblioteca.map((c) => c.programas.map((p) => `<button type="button" class="r7-tarjeta" data-aviso="«${esc(p)}» cargado"><b>${esc(p)}</b><small>${c.carpeta}</small></button>`).join('')).join('');
  ['planta-ops', 'inv', 'hist', 'bib'].forEach((a) => M.ambito(a, { avisos: [['A', 'Elegir'], ['B', 'Hitos']] }));

  // ---------- Teléfono ----------
  M.lienzo($('#r7-tel-lienzo'));
  $('#r7-tel').addEventListener('click', (e) => { const b = e.target.closest('[data-r7-accion]'); if (!b) return; e.stopPropagation(); const k = b.dataset.r7Accion;
    if (k === 'IZQ' || k === 'DER') M.ciclar(k === 'DER' ? 1 : -1); else if (k === 'Y') radialUnidad(); else if (k === 'X') M.ejecutar(); else if (k === 'A') irPag('tp:unidades'); else if (k === 'B') irPag('tp:mapa'); }, true);

  // ---------- Opciones: filas ◀ valor ▶ ----------
  const op = (n, vs, d, vista) => ({ n, vs, d, vista });
  const SEC = [
    ['mando', 'Mando', [
      op('glifos', [['auto', 'Automático'], ['xbox', 'Xbox'], ['ps', 'PlayStation'], ['teclado', 'Teclado']], 'auto', 'glifos'),
      op('vibracion', [['si', 'Sí'], ['no', 'No']], 'si'),
      op('sensibilidad', [['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']], 'media'),
      op('repeticion', [['lenta', 'Lenta'], ['normal', 'Normal'], ['rapida', 'Rápida']], 'normal'),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ radial: i })),
    ]],
    ['juego', 'Juego', [op('vel-inicio', [['1', '1×'], ['2', '2×'], ['4', '4×']], '1'), op('pistas', [['pedir', 'Al pedirlas'], ['auto', 'Tras perder'], ['nunca', 'Nunca']], 'pedir'), op('pausa-menu', [['si', 'Sí'], ['no', 'No']], 'si')]],
    ['codigo', 'Código', [op('lenguaje', [['js', 'JavaScript'], ['py', 'Python'], ['seudo', 'Seudocódigo']], 'js'), op('paso-numero', [['1', '1'], ['5', '5'], ['10', '10']], '1'), op('letra', [['normal', 'Normal'], ['grande', 'Grande'], ['enorme', 'Enorme']], 'grande', 'letra')]],
    ['pantalla', 'Pantalla', [op('vista', [['3d', '3D'], ['plano', '2D']], '3d'), op('escala', [['100', '100 %'], ['115', '115 %'], ['130', '130 %']], '100', 'escala'), op('tema', [['noche', 'Noche'], ['neon', 'Neón'], ['claro', 'Claro']], 'noche', 'tema')]],
    ['audio', 'Audio', [op('vol', [['0', '0'], ['25', '25'], ['50', '50'], ['75', '75'], ['100', '100']], '75'), op('musica', [['0', '0'], ['25', '25'], ['50', '50'], ['75', '75'], ['100', '100']], '50'), op('voz', [['si', 'Sí'], ['no', 'No']], 'si')]],
    ['acceso', 'Accesibilidad', [op('movimiento', [['normal', 'Normal'], ['reducido', 'Reducido']], 'normal'), op('contraste', [['no', 'No'], ['si', 'Sí']], 'no'), op('subtitulos', [['si', 'Sí'], ['no', 'No']], 'si'), op('mantener', [['pulsar', 'Pulsar'], ['mantener', 'Mantener']], 'pulsar')]],
    ['campana', 'Campaña', [op('piel', C.pieles, 'diorama'), op('planta-viva', [['si', 'Sí'], ['no', 'No']], 'si'), op('auto-checkpoint', [['si', 'Sí'], ['no', 'No']], 'si'), op('sugerencias', [['todas', 'Todas'], ['errores', 'Solo errores'], ['no', 'Ninguna']], 'todas')]],
  ];
  const ROT = { glifos: 'Glifos de los botones', vibracion: 'Vibración', sensibilidad: 'Sensibilidad del stick', repeticion: 'Repetición de la cruceta', 'vel-inicio': 'Velocidad al empezar', pistas: 'Pistas', 'pausa-menu': 'Pausar al abrir el menú', lenguaje: 'Lenguaje del programa', 'paso-numero': 'Paso al cambiar números', letra: 'Letra del código', vista: 'Vista del campo', escala: 'Escala de la interfaz', tema: 'Tema', vol: 'Volumen', musica: 'Música', voz: 'Avisos hablados', movimiento: 'Movimiento', contraste: 'Contraste alto', subtitulos: 'Subtítulos de los avisos', mantener: 'Botones que hay que mantener', piel: 'Piel del mapa', 'planta-viva': 'La planta sigue en marcha', 'auto-checkpoint': 'Checkpoint automático', sugerencias: 'Sugerencias de la planta' };
  const DESC = { glifos: 'Automático usa los del mando conectado; sin mando, el teclado.', mantener: 'Pulsar: el menú radial se abre y se queda abierto.', 'paso-numero': 'Cuánto suma ◀ ▶ al cambiar un número en el código.' };
  const fila = (f) => f.radial !== undefined
    ? `<div class="r7-aj-fila" data-filtro-item><div><b>Menú radial · ranura ${f.radial + 1}</b></div><div class="r7-ciclo"><button type="button" class="r7-flecha" data-ranura="${f.radial}" data-paso="-1" aria-label="Anterior">◀</button><span class="r7-ciclo-v">${ORDENES[M.ranuras[f.radial]].t}</span><button type="button" class="r7-flecha" data-ranura="${f.radial}" data-paso="1" aria-label="Siguiente">▶</button></div></div>`
    : `<div class="r7-aj-fila" data-filtro-item data-vista-aj="${f.vista || ''}"><div><b>${ROT[f.n]}</b>${DESC[f.n] ? `<p>${DESC[f.n]}</p>` : ''}</div><div class="r7-ciclo"><button type="button" class="r7-flecha" data-ciclar="${f.n}" data-paso="-1" aria-label="Anterior">◀</button><div data-opciones data-ajuste="${f.n}">${f.vs.map(([v, t]) => `<button type="button" tabindex="-1" data-valor="${v}" class="${v === f.d ? 'on' : ''}">${t}</button>`).join('')}</div><button type="button" class="r7-flecha" data-ciclar="${f.n}" data-paso="1" aria-label="Siguiente">▶</button></div></div>`;
  $('#r7-aj-tabs').innerHTML = `<span class="r7-glifo-hombro" data-glifo="LB"></span>${SEC.map(([id, t], i) => `<button type="button" role="tab" data-tab="aj:${id}" class="${i ? '' : 'on'}" aria-selected="${!i}">${t}</button>`).join('')}<span class="r7-glifo-hombro" data-glifo="RB"></span>`;
  const pintarAj = () => ($('#r7-aj-cont').innerHTML = SEC.map(([id, t, filas], i) => `<section data-panel="aj:${id}"${i ? ' hidden' : ''} aria-label="${t}">${filas.map(fila).join('')}</section>`).join(''));
  pintarAj();
  function ciclar(n, paso) {
    const vs = [...$$(`[data-ajuste="${n}"] [data-valor]`)].map((b) => b.dataset.valor), act = document.documentElement.dataset[n.replace(/-(\w)/g, (m, c) => c.toUpperCase())];
    const i = Math.max(0, vs.indexOf(act));
    CB.ajuste(n, vs[(i + paso + vs.length) % vs.length]);
  }
  function ciclarRanura(i, paso) {
    const ks = Object.keys(ORDENES), j = ks.indexOf(M.ranuras[i]);
    M.ranuras[i] = ks[(j + paso + ks.length) % ks.length];
    M.guardar('cbl-proto-r7-radial', M.ranuras);
    const v = $$('[data-panel="aj:mando"] .r7-ciclo-v')[i];
    if (v) v.textContent = ORDENES[M.ranuras[i]].t;
    vistaAj(v && v.closest('.r7-aj-fila'));
  }
  $('#r7-aj-cont').addEventListener('click', (e) => { const c = e.target.closest('[data-ciclar]'), r = e.target.closest('[data-ranura]'); if (c) ciclar(c.dataset.ciclar, +c.dataset.paso); if (r) ciclarRanura(+r.dataset.ranura, +r.dataset.paso); });
  function vistaAj(filaEl) {
    const v = filaEl && filaEl.dataset.vistaAj, rad = filaEl && filaEl.querySelector('[data-ranura]');
    $('#r7-aj-vista').innerHTML = rad ? `<b>Menú radial</b><div class="r7-mini-rueda">${M.ranuras.map((k, i) => `<span class="${i === +rad.dataset.ranura ? 'on' : ''}" style="--a:${i * 45 - 90}deg">${ico(ORDENES[k].ico)}</span>`).join('')}</div><p>Se abre con ${M.glifo('Y')} o clic derecho.</p>`
      : v === 'glifos' ? `<b>Así se verán</b><div class="r7-glifos-demo">${['A', 'B', 'X', 'Y', 'LB', 'RB'].map((b) => M.glifo(b)).join('')}</div>`
        : v === 'letra' ? `<b>Letra del código</b><div class="r7-cod mono demo"><div class="ln"><i>1</i><code><span class="tk-fn">moveTo</span>({x: <span class="tk-num">210</span>});</code></div></div>`
          : `<b>Opciones</b><p>${M.glifo('ARR')}${M.glifo('ABA')} elige · ${M.glifo('IZQ')}${M.glifo('DER')} cambia el valor · ${M.glifo('LB')}${M.glifo('RB')} sección.</p>`;
  }
  $('#r7-aj-cont').addEventListener('focusin', (e) => vistaAj(e.target.closest('.r7-aj-fila')));
  CB.escuchar('ajuste', ({ nombre }) => { const f = document.activeElement && document.activeElement.closest('.r7-aj-fila'); if (f) vistaAj(f); if (nombre === 'vel-inicio') CB.sim.velocidad(+document.documentElement.dataset.velInicio); });
  M.ambito('ajustes', {
    avisos: [['ARR', 'Opción'], ['IZQ', 'Valor'], ['B', 'Volver']],
    tecla(b) {
      const f = document.activeElement.closest('.r7-aj-fila');
      if (!f && (b === 'ARR' || b === 'ABA')) { const p = $('#r7-aj-cont section:not([hidden]) .r7-flecha[data-paso="1"]'); if (p) p.focus(); return true; }
      if (!f) return false;
      if (b === 'IZQ' || b === 'DER') { const x = f.querySelector(`.r7-flecha[data-paso="${b === 'DER' ? 1 : -1}"]`); x.click(); x.focus(); return true; }
      if (b === 'ARR' || b === 'ABA') { const filas = $$('#r7-aj-cont section:not([hidden]) .r7-aj-fila'), i = filas.indexOf(f), n = filas[Math.max(0, Math.min(filas.length - 1, i + (b === 'ABA' ? 1 : -1)))]; n.querySelector('.r7-flecha[data-paso="1"]').focus(); n.scrollIntoView({ block: 'nearest' }); return true; }
      return false;
    },
  });
  vistaAj(null);

  CB.escuchar('r7-sel', () => { pintarHud(); pintarUnidades(); });
  M.seleccionar(M.sel);
  pintarCod('js');
  pintarMision();
  pintarPlanta();
  pintarCarrusel();
  $('#r7-girar').addEventListener('click', () => $('#r7-tel').classList.toggle('apaisado'));
  const real = matchMedia('(max-height: 500px) and (orientation: landscape)'), girar = () => $('#r7-tel').classList.toggle('apaisado', real.matches);
  real.addEventListener('change', girar); girar();
  CB.iniciar();
  M.pintarGlifos();
  M.pintarAvisos();
})();
