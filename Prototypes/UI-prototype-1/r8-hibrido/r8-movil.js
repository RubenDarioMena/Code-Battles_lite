// R8 · Híbrido — teléfono: el mapa manda; las ventanas se abren en una hoja inferior que se
// arrastra por su óvalo (un tercio, media o casi entera), se fija abajo partiendo la pantalla
// o se vuelve una ventana mini flotante. ☰ cambia a un mosaico de hasta tres paneles.
// Espera al puerto: el mapa del teléfono también es el del motor conectado.
window.CB.puerto.alListo(function () {
  const CB = window.CB, R = CB.r8, $$ = R.$$, ico = R.ico;
  const tel = document.getElementById('r8-tel');
  if (!tel) return;
  const $ = (s) => tel.querySelector(s);
  const hoja = $('#r8-tel-hoja'), cuerpo = $('#r8-tel-cuerpo'), mini = $('#r8-tel-mini'), chips = $('#r8-tel-chips');
  const CHIPS = ['codigo', 'unidades', 'vigilar', 'registro', 'mision', 'ficha', 'maquinas'];
  const PUNTOS = [0.3, 0.55, 0.88];
  let abierta = null, alto = 0.55, fija = false;

  R.mapa($('#r8-tel-mapa'));
  chips.innerHTML = CHIPS.map((t) => `<button type="button" class="r8-chip" data-tel-abrir="${t}" aria-pressed="false">${ico(R.V[t].ico)}<span>${R.V[t].t}</span></button>`).join('')
    + `<button type="button" class="r8-chip" id="r8-tel-mas" aria-haspopup="menu">${ico('mas')}<span>Más</span></button>`;

  function aplicar() {
    tel.style.setProperty('--f', alto.toFixed(3));
    tel.toggleAttribute('data-fija', fija && !!abierta);
    $('[data-tel="fijar"]').setAttribute('aria-pressed', String(fija));
    $$('[data-tel-abrir]', chips).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.telAbrir === abierta)));
  }
  function abrir(tipo) {
    if (tel.dataset.vista === 'mosaico') return R.telMosaico.mostrar(tipo);
    abierta = tipo;
    $('#r8-tel-tit').textContent = R.V[tipo].t;
    $('#r8-tel-ico').innerHTML = ico(R.V[tipo].ico);
    hoja.setAttribute('aria-label', R.V[tipo].t);
    R.construir(tipo, cuerpo, {});
    hoja.hidden = false;
    aplicar();
    hoja.querySelector('.r8-cab h2').focus?.();
  }
  function cerrar() { abierta = null; hoja.hidden = true; aplicar(); }
  R.tel = { abrir, cerrar };

  tel.addEventListener('click', (e) => {
    const a = e.target.closest('[data-tel-abrir]');
    if (a) return abierta === a.dataset.telAbrir && !fija ? cerrar() : abrir(a.dataset.telAbrir);
    const m = e.target.closest('#r8-tel-mas');
    if (m) return R.menu(m, [{ titulo: 'Más ventanas' }, ...Object.values(R.V).filter((v) => !CHIPS.includes(v.id) && v.id !== 'mapa' && v.id !== 'informe').map((v) => ({ t: v.t, ico: v.ico, fn: () => abrir(v.id) }))], { lado: 'arriba' });
    const b = e.target.closest('[data-tel]');
    if (!b) return;
    const acc = b.dataset.tel;
    if (acc === 'cerrar') cerrar();
    if (acc === 'fijar') { fija = !fija; if (fija) alto = Math.min(0.7, Math.max(0.35, alto)); aplicar(); CB.aviso(fija ? 'Fijada abajo: el mapa se queda arriba' : 'Vuelve a ser una hoja sobre el mapa'); }
    if (acc === 'mini') abrirMini(abierta);
    if (acc === 'agrandar') { const t = mini.dataset.tipo; mini.hidden = true; abrir(t); }
    if (acc === 'cerrar-mini') mini.hidden = true;
  });

  // ---- Hoja: arrastrar el óvalo cambia el alto; suelta en el punto más cercano ----
  const asa = $('.r8-tel-asa');
  asa.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const r = tel.getBoundingClientRect(), pie = $('.r8-tel-inf').offsetHeight, util = r.height - pie;
    hoja.classList.add('arrastrando');
    const mover = (ev) => { alto = Math.max(0.08, Math.min(0.92, (r.bottom - pie - ev.clientY) / util)); aplicar(); };
    const fin = () => {
      removeEventListener('pointermove', mover); removeEventListener('pointerup', fin);
      hoja.classList.remove('arrastrando');
      if (!fija && alto < 0.18) return cerrar();
      alto = fija ? Math.max(0.25, Math.min(0.75, alto)) : PUNTOS.reduce((a, b) => (Math.abs(b - alto) < Math.abs(a - alto) ? b : a));
      aplicar();
    };
    addEventListener('pointermove', mover); addEventListener('pointerup', fin);
  });
  asa.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    if (fija) alto = Math.max(0.25, Math.min(0.75, alto + (e.key === 'ArrowUp' ? 0.05 : -0.05)));
    else { const i = PUNTOS.findIndex((p) => p >= alto - 0.01); alto = PUNTOS[Math.max(0, Math.min(2, i + (e.key === 'ArrowUp' ? 1 : -1)))]; }
    aplicar();
  });

  // ---- Ventana mini: flota sobre el mapa y se arrastra por su cabecera ----
  function abrirMini(tipo) {
    if (!tipo) return;
    mini.dataset.tipo = tipo;
    mini.querySelector('h2').textContent = R.V[tipo].t;
    R.construir(tipo, mini.querySelector('.r8-cuerpo'), {});
    mini.hidden = false;
    cerrar();
    CB.aviso(`${R.V[tipo].t} en mini: arrástrala por su cabecera`);
  }
  mini.querySelector('.r8-cab').addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    e.preventDefault();
    const r = tel.getBoundingClientRect(), m = mini.getBoundingClientRect(), dx = e.clientX - m.left, dy = e.clientY - m.top;
    const mover = (ev) => {
      mini.style.left = `${Math.max(4, Math.min(r.width - m.width - 4, ev.clientX - r.left - dx))}px`;
      mini.style.top = `${Math.max(4, Math.min(r.height - m.height - 4, ev.clientY - r.top - dy))}px`;
      mini.style.right = 'auto';
    };
    const fin = () => { removeEventListener('pointermove', mover); removeEventListener('pointerup', fin); };
    addEventListener('pointermove', mover); addEventListener('pointerup', fin);
  });

  // ---- Mosaico del teléfono: hasta tres paneles; en vertical solo apilados ----
  const apaisadoReal = matchMedia('(max-height: 500px) and (orientation: landscape)');
  const apaisado = () => tel.classList.contains('apaisado');
  R.telMosaico = R.crearMosaico($('#r8-tel-mos'), {
    clave: 'cbl-proto-r8-tel-mosaico', inicial: 'mapaCodigo', maxHojas: 3, soloFilas: () => !apaisado(),
    presets: {
      mapaCodigo: R.F(0.42, R.H('mapa'), R.H('codigo')),
      tres: R.F(0.36, R.H('mapa'), R.F(0.55, R.H('codigo'), R.H('registro', 'vigilar'))),
      codigo: R.H('codigo', 'mision', 'registro'),
    },
  });
  const NOMBRES = { mapaCodigo: 'Mapa y código', tres: 'Mapa, código y consola', codigo: 'Solo código (pestañas)', mio: '★ La mía' };
  function vista(v) {
    tel.dataset.vista = v;
    const mos = v === 'mosaico';
    $('#r8-tel-vista').setAttribute('aria-pressed', String(mos));
    $('#r8-tel-vista').setAttribute('aria-label', mos ? 'Volver a la vista de mapa' : 'Cambiar a la vista mosaico');
    $('#r8-tel-vista').innerHTML = ico(mos ? 'mapa' : 'menu');
    $('#r8-tel-dist').hidden = !mos;
    if (mos) { cerrar(); mini.hidden = true; R.telMosaico.pintar(); }
  }
  $('#r8-tel-vista').addEventListener('click', () => vista(tel.dataset.vista === 'mosaico' ? 'mapa' : 'mosaico'));
  $('#r8-tel-dist').addEventListener('click', (e) => R.menu(e.currentTarget, [{ titulo: 'Distribución del teléfono' }, ...Object.keys(R.telMosaico.presets).map((k) => ({ t: NOMBRES[k] || k, ico: 'distribucion', fn: () => R.telMosaico.usar(k) })), { sep: true }, { t: 'Guardar la actual como la mía', ico: 'guardar', fn: () => { R.telMosaico.guardarMio(); CB.aviso('Guardada como «La mía»'); } }], { lado: 'arriba' }));
  document.getElementById('r8-girar').addEventListener('click', () => { tel.classList.toggle('apaisado'); if (tel.dataset.vista === 'mosaico') R.telMosaico.pintar(); });
  const girarReal = () => { tel.classList.toggle('apaisado', apaisadoReal.matches); if (tel.dataset.vista === 'mosaico') R.telMosaico.pintar(); };
  apaisadoReal.addEventListener('change', girarReal);
  if (apaisadoReal.matches) girarReal();
  CB.escuchar('pantalla', (p) => { if (p === 'movil') { aplicar(); if (tel.dataset.vista === 'mosaico') R.telMosaico.pintar(); } });
});
