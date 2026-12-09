// R8 · Híbrido R3 + R4 — une las piezas: vista de mapa con HUD táctico (R3) y ventanas libres,
// vista mosaico (R4) tras el botón ☰, mapa de operaciones con el mismo sistema de ventanas.
// Todo arranca cuando el puerto tiene un motor instalado (puerto/puerto.js): la maqueta o uno real.
(function () { window.CB.puerto.arrancar(function () {
  const CB = window.CB, R = CB.r8, D = CB.datos, $$ = R.$$, ico = R.ico;
  $$('[data-ico]').forEach((el) => el.insertAdjacentHTML('afterbegin', ico(el.dataset.ico)));

  // ---------- Motor conectado: selector, títulos y selección válida ----------
  const juegoSec = document.getElementById('r8-juego');
  juegoSec.querySelector('.r8-barra-sup [data-lanzador]').before(CB.puerto.selector());
  juegoSec.querySelector('.r8-tit').textContent = `${D.mision.hito} · ${D.mision.titulo.toUpperCase()}`;
  const popM = document.getElementById('r8-pop-mision');
  popM.querySelector('.lbl').textContent = `${D.mision.hito} · Batalla`;
  popM.querySelector('b').textContent = D.mision.titulo;
  popM.querySelector('p').textContent = D.mision.texto;
  const metasM = D.mision.metas || {};
  $$('[data-mision]').forEach((el) => { const k = el.dataset.mision; el.textContent = k === 'hito' ? D.mision.hito : metasM[k] ?? el.textContent; });
  // «Seguir» del diálogo de victoria: el motor dice a dónde (o no hay siguiente).
  const esc0 = CB.juego.escenario;
  if (esc0 && 'siguiente' in esc0) {
    const bt = document.querySelector('#r8-res [data-ir="campana"]');
    if (!esc0.siguiente) bt.hidden = true;
    else { bt.textContent = esc0.siguiente.texto; bt.removeAttribute('data-ir'); bt.addEventListener('click', () => CB.puerto.cambiar(esc0.siguiente.motor, esc0.siguiente.variante)); }
  }
  if (!R.sel.some((id) => CB.planta.maquina(id))) R.seleccionar([(CB.planta.maquinas.find((m) => m.prog) || CB.planta.maquinas[0]).id]);

  // ---------- Presets de la vista de mapa ----------
  const b = (tipo, lado) => ({ tipo, modo: 'boton', lado });
  const a = (tipo, lado, peso) => ({ tipo, modo: 'ancla', lado, peso });
  const f = (tipo, x, y) => ({ tipo, modo: 'flota', x, y });
  const ARCHIVO = ['maquinas', 'ordenes', 'biblioteca', 'historial', 'guardado', 'investigacion'].map((t) => b(t, 'izq'));
  const PRESETS_MAPA = {
    porDefecto: { ventanas: [a('codigo', 'der'), f('vigilar', 70, 150), b('unidades', 'arriba'), b('ficha', 'arriba'), b('registro', 'arriba'), b('mision', 'arriba'), ...ARCHIVO, b('tiempo', 'abajo'), b('vida', 'abajo')], tam: { der: 470 } },
    limpio: { ventanas: ['codigo', 'unidades', 'ficha', 'vigilar', 'registro', 'mision', 'maquinas'].map((t) => b(t, 'arriba')).concat(['ordenes', 'biblioteca', 'historial', 'guardado'].map((t) => b(t, 'izq'))) },
    programar: { ventanas: [a('codigo', 'der'), a('ordenes', 'izq'), a('registro', 'abajo', 1.4), a('vigilar', 'abajo'), b('unidades', 'arriba'), b('ficha', 'arriba'), b('mision', 'arriba'), b('biblioteca', 'arriba')], tam: { der: 560, izq: 270, abajo: 190 } },
    batalla: { ventanas: [a('vida', 'izq'), a('unidades', 'izq', 1.6), a('tiempo', 'abajo'), f('registro', 0.985, 0.97), f('vigilar', 0.985, 70), b('codigo', 'arriba'), b('ficha', 'arriba'), b('mision', 'arriba')], tam: { izq: 270, abajo: 116 } },
    fabrica: { ventanas: [a('maquinas', 'izq'), a('codigo', 'der'), f('energia', 400, 70), b('unidades', 'arriba'), b('almacen', 'arriba'), b('recetas', 'arriba'), b('bahia', 'arriba'), b('ayuda', 'arriba'), b('registro', 'abajo'), b('sugerencias', 'abajo')], tam: { izq: 390, der: 440 } },
  };
  const NOM_MAPA = { porDefecto: 'Por defecto', limpio: 'Mapa limpio', programar: 'Programar', batalla: 'Batalla', fabrica: 'Fábrica', mio: '★ La mía' };
  const PRESETS_MOS = {
    programar: R.C(0.38, R.H('mapa'), R.F(0.64, R.H('codigo'), R.C(0.55, R.H('registro'), R.H('vigilar')))),
    batalla: R.F(0.7, R.C(0.74, R.H('mapa'), R.F(0.55, R.H('unidades'), R.H('vida'))), R.C(0.62, R.H('registro', 'codigo'), R.H('tiempo', 'vigilar'))),
    fabrica: R.C(0.5, R.F(0.55, R.H('mapa'), R.H('maquinas', 'almacen', 'energia')), R.F(0.6, R.H('codigo'), R.C(0.5, R.H('ficha', 'recetas'), R.H('registro', 'sugerencias')))),
    aprender: R.C(0.36, R.F(0.55, R.H('mision'), R.H('ordenes')), R.F(0.64, R.H('codigo'), R.H('registro', 'vigilar'))),
  };
  const NOM_MOS = { programar: 'Programar', batalla: 'Batalla', fabrica: 'Fábrica', aprender: 'Aprender', mio: '★ El mío' };

  const juego = document.getElementById('r8-juego'), campana = document.getElementById('r8-campana');
  const escena = (R.escena = R.crearEscena(juego, { clave: 'cbl-proto-r8-mapa', presets: PRESETS_MAPA, inicial: 'porDefecto' }));
  const mosaico = (R.mosaico = R.crearMosaico(document.getElementById('r8-mosaico'), { clave: 'cbl-proto-r8-mosaico', presets: PRESETS_MOS, inicial: 'programar' }));
  const ops = (R.ops = R.crearEscena(campana, {
    clave: 'cbl-proto-r8-ops', inicial: 'porDefecto',
    presets: {
      porDefecto: { ventanas: [a('informe', 'der'), b('hitos', 'arriba'), b('maquinas', 'arriba'), b('investigacion', 'arriba'), b('biblioteca', 'arriba'), ...['guardado', 'historial', 'estadisticas', 'sugerencias', 'ayuda', 'mundo'].map((t) => b(t, 'izq'))], tam: { der: 380 } },
      planta: { ventanas: [a('informe', 'der'), a('almacen', 'izq'), a('energia', 'izq', 0.8), b('hitos', 'arriba'), b('maquinas', 'arriba'), b('recetas', 'arriba'), b('bahia', 'arriba'), b('piezas', 'arriba'), ...['guardado', 'historial', 'estadisticas', 'sugerencias', 'ayuda'].map((t) => b(t, 'izq'))], tam: { der: 360, izq: 360 } },
    },
  }));
  R.mapa(document.getElementById('r8-mapa'));

  // ---------- Vista de mapa ↔ mosaico (☰) ----------
  function vista(v) {
    juego.dataset.vista = v;
    R.guardar('cbl-proto-r8-vista', v);
    const bt = juego.querySelector('[data-cambiar-vista]'), mos = v === 'mosaico';
    bt.setAttribute('aria-pressed', String(mos));
    bt.setAttribute('aria-label', mos ? 'Volver a la vista de mapa' : 'Cambiar a la vista mosaico');
    bt.title = mos ? 'Vista de mapa' : 'Vista mosaico';
    bt.innerHTML = ico(mos ? 'mapa' : 'menu');
    R.cerrarMenu();
    if (mos) { escena.cerrarDesp(); mosaico.pintar(); } else escena.pintar();
  }
  juego.querySelector('[data-cambiar-vista]').addEventListener('click', () => vista(juego.dataset.vista === 'mosaico' ? 'mapa' : 'mosaico'));
  document.addEventListener('click', (e) => { if (e.target.closest('[data-ir-mosaico]')) R.guardar('cbl-proto-r8-vista', 'mosaico'); });

  // ---------- Lanzador de ventanas y distribuciones ----------
  const ESTADO_V = { flota: 'flota', ancla: 'anclada', boton: 'botón' };
  function lanzador(boton, esc, enMosaico) {
    const grupos = {};
    Object.values(R.V).forEach((v) => {
      if (v.id === 'mapa' && !enMosaico) return;
      if (v.id === 'informe' && esc !== ops) return;
      (grupos[v.grupo] = grupos[v.grupo] || []).push(v);
    });
    const visibles = enMosaico ? new Set(JSON.stringify(mosaico.arbol).match(/"[a-z]+"/g).map((x) => x.slice(1, -1))) : null;
    const items = [];
    Object.entries(grupos).forEach(([g, vs]) => {
      items.push({ titulo: g });
      vs.forEach((v) => { const ya = enMosaico ? (visibles.has(v.id) ? 'visible' : '') : (esc.abierta(v.id) ? ESTADO_V[esc.abierta(v.id).modo] : ''); items.push({ t: v.t, ico: v.ico, k: ya, nota: v.desc, fn: () => (enMosaico ? mosaico.mostrar(v.id) : esc.abrir(v.id)) }); });
    });
    R.menu(boton, items, { etiqueta: 'Abrir una ventana' });
  }
  function distribucion(boton) {
    const enOps = !!boton.closest('#r8-campana'), mos = !enOps && juego.dataset.vista === 'mosaico';
    const api = enOps ? ops : mos ? mosaico : escena, nom = enOps ? { porDefecto: 'Por defecto', planta: 'Planta y almacén', mio: '★ La mía' } : mos ? NOM_MOS : NOM_MAPA;
    R.menu(boton, [{ titulo: enOps ? 'Distribución de Operaciones' : mos ? 'Distribución del mosaico' : 'Distribución de la vista de mapa' }, ...Object.keys(api.presets).map((k) => ({ t: nom[k] || k, ico: 'distribucion', fn: () => { api.usar(k); CB.aviso(`Distribución: ${nom[k] || k}`); } })), { sep: true }, { t: mos ? 'Guardar el actual como el mío' : 'Guardar la actual como la mía', ico: 'guardar', fn: () => { api.guardarMio(); CB.aviso('Guardada: aparece como ★ en esta lista'); } }], { etiqueta: 'Distribuciones' });
  }
  document.addEventListener('click', (e) => {
    const l = e.target.closest('[data-lanzador]');
    if (l) lanzador(l, l.closest('#r8-campana') ? ops : escena, juego.contains(l) && juego.dataset.vista === 'mosaico');
    const d = e.target.closest('[data-distribucion]');
    if (d) distribucion(d);
    const vm = e.target.closest('[data-ver-mas]');
    if (vm) CB.emitir('r8-abrir', { tipo: vm.dataset.verMas });
    if (e.target.closest('[data-abrir="r8-pop-mision"]')) e.target.closest('[data-abrir]').classList.remove('con-nuevo');
  });
  CB.escuchar('r8-abrir', ({ tipo, unidad }) => {
    const p = document.documentElement.dataset.pantallaActual;
    if (p === 'movil') return R.tel.abrir(tipo);
    if (p === 'campana') return ops.abrir(tipo, { unidad });
    if (juego.dataset.vista === 'mosaico') return mosaico.mostrar(tipo);
    escena.abrir(tipo, { unidad });
  });

  // ---------- HUD del mapa (R3): metas, ficha compacta, vida ----------
  juego.querySelector('.r8-hud-metas').innerHTML = `<li>${ico('dron')}<b class="mono"><span data-sim-txt="derribos">0</span>/${D.mision.metas.derribos}</b><small>derribos</small></li><li>${ico('muralla')}<b class="mono"><span data-sim-txt="brechas">0</span>/${D.mision.metas.brechas}</b><small>brechas máx.</small></li>`;
  const fichaHud = document.getElementById('r8-ficha-hud');
  function pintarFichaHud() {
    const m = R.unidad(), n = R.sel.length;
    const combate = m.grupo === 'combate' && !m.bloqueada;
    fichaHud.innerHTML = `${R.dibujo(m)}<span class="txt"><b class="mono">${m.id}${n > 1 ? ` <small>+${n - 1}</small>` : ''}</b><small>${m.clase}</small>${combate ? `<i class="vida"><b data-sim-barra="u:${m.id}:vida"></b></i><small data-sim-txt="u:${m.id}:estado"></small>` : `<small>${m.vitales[0].join(' ')}</small>`}</span>`;
    fichaHud.setAttribute('aria-label', `${m.id}, ${m.clase}: abrir la ficha completa`);
    if (CB.repintarSim) CB.repintarSim();
  }
  pintarFichaHud();
  CB.escuchar('r8-sel', pintarFichaHud);
  fichaHud.addEventListener('click', () => CB.emitir('r8-abrir', { tipo: 'ficha' }));
  R.construir('vida', document.getElementById('r8-vida-hud'));

  R.iniciarOperaciones(ops);

  // La vista de partida sale del ajuste «Al entrar en la partida» (ya aplicado al mostrar la primera pantalla).
  let primera = true;
  CB.escuchar('pantalla', (p) => {
    if (primera) { primera = false; const vi = document.documentElement.dataset.vistaInicio; juego.dataset.vista = vi === 'mapa' || vi === 'mosaico' ? vi : R.cargar('cbl-proto-r8-vista', 'mapa'); }
    if (p === 'juego') vista(juego.dataset.vista);
    if (p === 'campana') ops.pintar();
  });
  CB.iniciar();
}); })();
