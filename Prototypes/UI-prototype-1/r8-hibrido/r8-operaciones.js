// R8 · Híbrido — mapa de operaciones (Campaign · nivel 1): informe del hito, menú contextual de cada
// hito (clic derecho, ⋯ o tecla Menú), menú Planta (pausar, checkpoint, pedidos, piel y vista),
// recursos que abren su ventana y checkpoint en la barra de abajo.
(function () {
  const CB = window.CB, R = CB.r8, D = CB.datos, P = CB.planta, C = P.campana, $$ = R.$$, ico = R.ico;
  const ESTADO = { hecho: 'cumplido', actual: 'en curso', bloqueado: 'bloqueado' };
  const fijados = new Set(R.cargar('cbl-proto-r8-fijados', []));
  let plantaViva = true;
  R.hitoSel = D.mision.hito;

  // ---------- Informe del hito ----------
  function pintarInforme(el) {
    const h = CB.hito(R.hitoSel), x = C.hitos[h.id], r = C.record(h.id);
    el.innerHTML = `<div class="v-informe"><div class="fila-entre"><span class="lbl ${h.tipo === 'batalla' ? 'rosa' : 'ambar'}">${h.tipo === 'batalla' ? 'Batalla' : 'Fábrica'} · ${h.id} · ${ESTADO[h.estado]}${fijados.has(h.id) ? ' · ★' : ''}</span><button type="button" class="bi" data-hito-menu aria-haspopup="menu" aria-label="Más acciones del hito ${h.id}" title="Más acciones">${ico('puntos')}</button></div>
      <h3>${h.nombre}</h3><p>${R.rico(h.meta)}</p>
      ${h.id === 'B6' ? `<b class="lbl">Inteligencia</b><dl><dt>Drones</dt><dd>×14 en dos oleadas</dd><dt>Orugas</dt><dd>por el carril de la puerta</dd><dt>Tirador</dt><dd class="ambar">dispara a 7 m</dd></dl><b class="lbl">Despliegue</b><div class="chips"><span class="chip mono">LAU-01</span><span class="chip mono">LAU-02</span><span class="chip mono on">VEH-01 · nuevo</span></div>` : ''}
      ${x ? `<b class="lbl">Aprende</b><p>${x.aprende}</p>${x.enciende.length ? `<b class="lbl">Se enciende</b><div class="chips">${x.enciende.map((u) => `<button type="button" class="chip mono" data-sel-u="${u}">${u}</button>`).join('')}</div>` : ''}${x.nota ? `<p class="v-nota">${x.nota}</p>` : ''}` : ''}
      <b class="lbl">Clave</b><p>${h.clave}</p>
      <dl class="v-inf-datos"><dt>Récord</dt><dd>${r ? CB.fmt(r.t) : '—'}</dd><dt>Intentos</dt><dd>${r ? r.intentos : 0}</dd><dt>Paga</dt><dd>₵ ${C.pagos.hito}${h.tipo === 'fabrica' ? ` + ₵ ${C.pagos.misil}/misil` : ''}</dd></dl>
      <div class="acc"><button type="button" class="bt primario" data-desplegar${h.estado === 'bloqueado' ? ' disabled' : ''}>${ico('play')}<span>${h.estado === 'hecho' ? 'Repetir' : 'Desplegar'}</span></button><button type="button" class="bt" data-ver-mas="biblioteca">${ico('carpeta')}<span>Programas</span></button><button type="button" class="bt" data-ver-mas="hitos">${ico('mision')}<span>Todos</span></button></div></div>`;
  }
  R.V.informe = { id: 'informe', t: 'Informe', ico: 'mision', w: 360, h: 520, grupo: 'Operaciones', desc: 'Informe del hito elegido en el mapa de operaciones.', crear(el) { pintarInforme(el); el._pintar = () => pintarInforme(el); } };

  R.iniciarOperaciones = function (ops) {
    const campana = document.getElementById('r8-campana');
    const POS = [[7, 80], [14, 64], [22, 76], [29, 58], [36, 70], [43, 52], [50, 64], [56, 46], [62, 58], [68, 40], [74, 52], [80, 36], [86, 48], [91, 30], [85, 17]];
    const nodos = document.getElementById('r8-nodos');
    document.getElementById('r8-ruta').setAttribute('points', POS.map((p) => p.join(',')).join(' '));
    function pintarNodos() {
      nodos.innerHTML = D.hitos.map((h, i) => `<button type="button" role="option" tabindex="-1" class="r8-nodo ${h.tipo} ${h.estado}${fijados.has(h.id) ? ' fijado' : ''}" style="left:${POS[i][0]}%;top:${POS[i][1]}%" data-hito="${h.id}" aria-selected="${h.id === R.hitoSel}" title="${h.nombre} · ${ESTADO[h.estado]} · clic derecho: más"><span class="mono">${h.id}</span><small>${h.nombre}</small></button>`).join('');
      const h = CB.hito(R.hitoSel);
      document.getElementById('r8-desplegar-txt').textContent = `${h.estado === 'hecho' ? 'REPETIR' : 'DESPLEGAR'} ${h.id}`;
      document.getElementById('r8-desplegar').disabled = h.estado === 'bloqueado';
    }
    function elegirHito(id, abrir = true) {
      R.hitoSel = id;
      pintarNodos();
      $$('[data-tipo-ventana="informe"]').forEach((x) => x._pintar && x._pintar());
      CB.emitir('r8-hito', id);
      if (abrir && !ops.abierta('informe')) ops.abrir('informe');
    }
    function desplegar(id = R.hitoSel) {
      const h = CB.hito(id);
      if (h.estado === 'actual') CB.ir('juego');
      else if (h.estado === 'hecho') CB.aviso(`Repetir ${h.id}: la planta vuelve a su checkpoint (en el prototipo solo se juega B6)`);
      else CB.aviso(`${h.id} sigue bloqueado: cumple antes ${D.hitos[D.hitos.findIndex((x) => x.id === h.id) - 1].id}`);
    }
    R.verHito = (id) => { if (document.documentElement.dataset.pantallaActual === 'campana') elegirHito(id); else { R.hitoSel = id; CB.ir('campana'); elegirHito(id); } };

    // Menú de un hito: clic derecho en el mapa, ⋯ del informe o tecla Menú en la lista.
    function menuHito(ancla, id) {
      const h = CB.hito(id), hecho = h.estado === 'hecho', bloq = h.estado === 'bloqueado', r = C.record(id);
      R.menu(ancla, [
        { titulo: `${h.id} · ${h.nombre}` },
        { t: hecho ? 'Repetir' : 'Desplegar', ico: 'play', des: bloq, k: 'Intro', fn: () => desplegar(id) },
        { t: 'Ver el informe', ico: 'mision', fn: () => { elegirHito(id); ops.abrir('informe'); } },
        { t: 'Volver a su checkpoint', ico: 'volver', des: !hecho, nota: 'La planta y los programas vuelven a como quedaron al cumplirlo', fn: () => CB.aviso(`Planta y programas como al cumplir ${id}`) },
        { t: 'Abrir el programa con que se cumplió', ico: 'codigo', des: !hecho, fn: () => CB.aviso(`Programa ganador de ${id} abierto como copia`) },
        { t: r ? `Comparar con tu récord (${CB.fmt(r.t)})` : 'Comparar con tu récord', ico: 'reloj', des: !r, fn: () => CB.aviso(`Récord de ${id}: ${CB.fmt(r.t)} en ${r.intentos} intento(s)`) },
        { t: 'Ver en el historial', ico: 'historial', des: !hecho, fn: () => ops.abrir('historial') },
        { sep: true },
        { t: fijados.has(id) ? 'Quitar la estrella' : 'Marcar con estrella', ico: 'fijar', on: fijados.has(id), fn: () => { fijados.has(id) ? fijados.delete(id) : fijados.add(id); R.guardar('cbl-proto-r8-fijados', [...fijados]); elegirHito(id, false); } },
        { t: 'Copiar el enlace del hito', ico: 'copiar', fn: () => CB.aviso(`Enlace a ${id} copiado`) },
      ], { etiqueta: `Acciones de ${h.id}` });
    }
    pintarNodos();
    nodos.addEventListener('click', (e) => { const n = e.target.closest('[data-hito]'); if (n) elegirHito(n.dataset.hito); });
    nodos.addEventListener('dblclick', (e) => { if (e.target.closest('[data-hito]')) desplegar(); });
    nodos.addEventListener('contextmenu', (e) => { const n = e.target.closest('[data-hito]'); if (!n) return; e.preventDefault(); elegirHito(n.dataset.hito, false); menuHito({ x: e.clientX, y: e.clientY }, n.dataset.hito); });
    nodos.addEventListener('keydown', (e) => {
      const i = D.hitos.findIndex((h) => h.id === R.hitoSel);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); elegirHito(D.hitos[Math.max(0, Math.min(D.hitos.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)))].id); }
      if (e.key === 'Enter') { e.preventDefault(); desplegar(); }
      if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); menuHito(nodos.querySelector(`[data-hito="${R.hitoSel}"]`), R.hitoSel); }
    });
    document.getElementById('r8-desplegar').addEventListener('click', () => desplegar());
    campana.addEventListener('click', (e) => {
      if (e.target.closest('[data-desplegar]')) desplegar();
      const hm = e.target.closest('[data-hito-menu]');
      if (hm) menuHito(hm, R.hitoSel);
    });

    // ---------- Menú Planta y checkpoint (Campaign: el mundo sigue en vivo) ----------
    const piel = () => document.documentElement.dataset.piel || 'diorama';
    function marcarPlanta() { $$('[data-planta-estado]').forEach((x) => { x.textContent = plantaViva ? 'en marcha' : 'en pausa'; x.classList.toggle('pausa', !plantaViva); }); }
    function checkpoint() { R.menu(document.querySelector('[data-checkpoint]'), [{ titulo: 'Volver a un checkpoint' }, ...P.historial.slice(-3).reverse().map((h) => ({ t: `${h.hito} · ${h.nombre}`, ico: 'volver', nota: `t = ${h.t} s · ₵ ${h.presupuesto}`, fn: () => CB.aviso(`La planta volvió a ${h.hito}`) })), { sep: true }, { t: 'Ver todo el historial', ico: 'historial', fn: () => CB.emitir('r8-abrir', { tipo: 'historial' }) }], { lado: 'arriba', etiqueta: 'Checkpoints' }); }
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-checkpoint]')) return checkpoint();
      const mp = e.target.closest('[data-menu-planta]');
      if (!mp) return;
      R.menu(mp, [
        { titulo: 'La planta' },
        { t: plantaViva ? 'Pausar la planta' : 'Reanudar la planta', ico: plantaViva ? 'pausa' : 'play', nota: 'La fábrica sigue en marcha entre batallas', fn: () => { plantaViva = !plantaViva; marcarPlanta(); CB.aviso(plantaViva ? 'La planta sigue en marcha' : 'Planta en pausa'); } },
        { t: 'Volver al último checkpoint', ico: 'volver', k: 'H5', fn: () => CB.aviso('La planta volvió al checkpoint de H5') },
        { sep: true },
        ...C.materias.map((m) => ({ t: `Pedir una tarima de ${m.nombre.toLowerCase()}`, ico: 'caja', k: `₵ ${m.precio}`, fn: () => { C.pedidos.push({ materia: m.id, llega: 30 }); CB.aviso(`Pedida: llega a BAY_1 en 30 s`); } })),
        { t: 'Energía…', ico: 'rayo', k: '6/10', fn: () => CB.emitir('r8-abrir', { tipo: 'energia' }) },
        { t: 'Recetas de ASM-01…', ico: 'maquina', fn: () => CB.emitir('r8-abrir', { tipo: 'recetas' }) },
        { titulo: 'Piel del mapa' },
        ...C.pieles.map(([k, t]) => ({ t, ico: piel() === k ? 'ok' : null, on: piel() === k, fn: () => { CB.ajuste('piel', k); CB.aviso(`Piel: ${t}`); } })),
        { t: 'Modo batalla (cuadrícula)', ico: 'apuntar', on: document.documentElement.dataset.batallaAuto !== 'no', fn: () => CB.ajuste('batalla-auto', document.documentElement.dataset.batallaAuto === 'no' ? 'si' : 'no') },
      ], { etiqueta: 'Planta' });
    });
    marcarPlanta();
    CB.escuchar('pantalla', (p) => { if (p === 'campana') pintarNodos(); });
  };
})();
