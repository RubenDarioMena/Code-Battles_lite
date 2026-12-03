// R5 · Foco: un paso cada vez, órdenes con botones grandes, narración, voz y anuncios.
(function () {
  const CB = window.CB;
  const D = CB.datos;
  const $ = (s) => document.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const raiz = document.documentElement;
  const visible = (el) => !!(el && el.getClientRects().length);

  // ---- Inicio ----
  const estadoHito = (h) => (h.estado === 'hecho' ? '<span class="r5-est verde">Hecho <span class="ico" aria-hidden="true">✓</span></span>' : h.estado === 'actual' ? '<a href="#juego" class="b acento">Ahora · Empezar</a>' : '<span class="r5-est tenue">Bloqueado</span>');
  const filaHito = (h, volver) =>
    `<li class="r5-hito ${h.estado}" ${h.estado === 'actual' ? 'aria-current="step"' : ''}><b class="mono">${h.id}</b><span class="flex1">${h.nombre}</span>${volver && h.estado === 'hecho' ? `<button type="button" class="b" data-aviso="Checkpoint de ${h.id} cargado (simulado)">Volver aquí</button>` : estadoHito(h)}</li>`;
  $('#r5-hitos').innerHTML = D.hitos.slice(10).map((h) => filaHito(h)).join('');
  $('#r5-hitos-todos').innerHTML = D.hitos.map((h) => filaHito(h, true)).join('');

  // ---- Resultado (mismo contenido en PC y teléfono) ----
  const RES = `<div class="si-ninguno col g16"><h2 tabindex="-1">Todavía no hay resultado</h2><p class="r5-grande">Prueba el programa y aquí verás qué pasó y una idea para mejorarlo.</p><div><button type="button" class="b acento" data-ir-paso="probar">Ir a Probar</button></div></div>
  <div class="si-con-res col g16"><div class="r5-res-cab"><span class="r5-res-ico si-perdio" aria-hidden="true">!</span><span class="r5-res-ico ok si-gano" aria-hidden="true">✓</span><h2 tabindex="-1" data-res="titulo">Resultado</h2></div>
  <p class="r5-grande" data-res="resumen"></p>
  <section class="r5-caja"><h3>Qué pasó</h3><p class="si-llano" data-res="causa"></p><p class="si-tecnico mono" data-res-tec></p><div><button type="button" class="b" data-ir-linea="1">Ir a la línea 1: moveTo</button></div></section>
  <section class="r5-caja"><h3>Una idea</h3><p data-res="idea"></p><div class="fila-wrap g10"><button type="button" class="b acento si-sin-arreglo si-perdio" data-sim="arreglar">Aplicar la idea: x 210</button><span class="si-arreglo verde">Idea aplicada en la línea 1.</span></div></section>
  <div class="fila-wrap g10"><button type="button" class="b" data-ir-paso="codigo">← Volver al código</button><button type="button" class="b acento" data-sim="reintentar" data-ir-paso="probar">Reintentar</button><button type="button" class="b" data-aviso="La repetición llega con el motor del juego">Ver la repetición</button></div></div>`;
  $$('.r5-res').forEach((r) => (r.innerHTML = RES));

  // ---- Pasos ----
  const ORDEN = ['mision', 'codigo', 'probar', 'resultado'];
  const NOMBRE = { mision: 'Misión', codigo: 'Código', probar: 'Probar', resultado: 'Resultado' };
  let paso = 'probar';
  function irPaso(p, enfocar) {
    if (p === '+1' || p === '-1') {
      const i = ORDEN.indexOf(paso) + (p === '+1' ? 1 : -1);
      if (i < 0) return CB.ir('campana');
      p = ORDEN[Math.min(i, ORDEN.length - 1)];
    }
    CB.pestana(`paso:${p}`);
    if (!enfocar) return;
    const panel = $$(`[data-panel="paso:${p}"]`).find(visible);
    if (!panel) return;
    const h = $$('h2, h3, .r5-grande, .fila-entre b', panel).find(visible) || panel;
    if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: false });
  }
  CB.escuchar('pestana', (v) => {
    if (!v.startsWith('paso:')) return;
    paso = v.slice(5);
    const i = ORDEN.indexOf(paso);
    $('#r5-tel-n').textContent = `Paso ${i + 1} de 4`;
    $('#r5-tel-t').textContent = NOMBRE[paso];
    const sig = $('#r5-tel-sig');
    if (i < 3) (sig.dataset.irPaso = '+1'), (sig.textContent = `Siguiente: ${NOMBRE[ORDEN[i + 1]]} →`);
    else (sig.dataset.irPaso = 'codigo'), (sig.textContent = '← Volver al código');
  });

  // ---- Código: cursor y botones «Añadir en la línea» ----
  let cursor = 4;
  const pila = [];
  function prepararCodigo() {
    $$('[data-r5-cod]').forEach((c) => {
      c.innerHTML = CB.codigoHTML(c.dataset.codigo);
      $$('.ln', c).forEach((l) => (l.tabIndex = 0, l.setAttribute('aria-label', `Línea ${l.dataset.linea}: ${l.textContent.replace(/^\d+/, '').trim() || 'vacía'}`)));
    });
    if (CB.sim.estado.arreglado) $$('[data-r5-cod] .ln[data-linea="1"]').forEach((l) => l.classList.add('cambiada'));
    pila.length = 0;
    marcarCursor();
  }
  function marcarCursor() {
    $$('.ln.cursor').forEach((l) => l.classList.remove('cursor'));
    $$(`[data-r5-cod] .ln[data-linea="${cursor}"]`).forEach((l) => l.classList.add('cursor'));
    $$('[data-cursor-n]').forEach((s) => (s.textContent = cursor));
  }
  function anadir(txt) {
    const id = `n${Date.now()}`;
    $$('[data-r5-cod]').forEach((c) => {
      const ref = c.querySelector(`.ln[data-linea="${cursor}"]`);
      const sangria = ref ? (ref.textContent.replace(/^\d+/, '').match(/^\s*/) || [''])[0] : '  ';
      const l = document.createElement('div');
      l.className = 'ln nueva';
      l.dataset.nueva = id;
      l.innerHTML = `<i aria-hidden="true">+</i><code>${sangria || '  '}${txt.replace(/([A-Za-z_]\w*)(?=\()/, '<span class="tk-fn">$1</span>')}</code>`;
      if (ref) ref.after(l);
      else c.append(l);
    });
    pila.push(id);
    CB.aviso(`Añadido en la línea ${cursor}: ${txt}`);
  }
  $('#r5-mas-lista').innerHTML = D.paleta
    .map((g) => `<h3>${g.cat}</h3><div class="fila-wrap">${g.items.map(([api, txt]) => `<button type="button" class="b r5-add" data-add="${api}${['while', 'if'].includes(api) ? ' (…) {' : '();'}" data-cerrar><span>${txt}</span><code>${api}</code></button>`).join('')}</div>`)
    .join('');
  CB.escuchar('codigo-repintar', prepararCodigo);
  document.addEventListener('keydown', (e) => {
    const l = e.target.closest && e.target.closest('[data-r5-cod] .ln[data-linea]');
    if (l && (e.key === 'Enter' || e.key === ' ')) (e.preventDefault(), e.stopPropagation(), (cursor = +l.dataset.linea), marcarCursor());
  }, true);

  // ---- Palabras nuevas ----
  const DEF = { vehiculo: '<b>Vehículo</b> (unidad móvil): una máquina que se mueve sola con su propio programa. Aquí es VEH-01.', brecha: '<b>Brecha</b>: un enemigo que consigue cruzar la muralla. Con más de 2, se pierde la batalla.' };

  // ---- Clics ----
  document.addEventListener('click', (e) => {
    const t = e.target;
    const ip = t.closest('[data-ir-paso]');
    if (ip) irPaso(ip.dataset.irPaso, true);
    if (t.closest('[data-ver-codigo]')) CB.irALinea(CB.sim.estado.linea || cursor);
    const l = t.closest('[data-r5-cod] .ln[data-linea]');
    if (l) (cursor = +l.dataset.linea), marcarCursor();
    const a = t.closest('[data-add]');
    if (a) anadir(a.dataset.add);
    if (t.closest('[data-deshacer]')) {
      const id = pila.pop();
      if (!id) CB.aviso('No hay nada que deshacer');
      else ($$(`[data-nueva="${id}"]`).forEach((x) => x.remove()), CB.aviso('Deshecho'));
    }
    const w = t.closest('.r5-palabra');
    if (w && raiz.dataset.palabras === 'si') {
      const d = $('#r5-def');
      d.innerHTML = DEF[w.dataset.palabra];
      const r = w.getBoundingClientRect();
      d.style.top = `${r.bottom + window.scrollY + 8}px`;
      d.style.left = `${Math.max(12, Math.min(r.left + window.scrollX, innerWidth - 380))}px`;
      CB.abrir(d, w);
    }
  });
  CB.escuchar('linea', (n) => {
    cursor = n;
    marcarCursor();
    if (paso !== 'codigo') irPaso('codigo');
    const ln = $$(`[data-r5-cod] .ln[data-linea="${n}"]`).find(visible);
    if (ln) ln.focus();
  });

  // ---- Simulación: narración, anuncios, voz, pausa paso a paso ----
  const anuncio = $('#r5-anuncio');
  function anunciar(txt) {
    anuncio.textContent = '';
    setTimeout(() => (anuncio.textContent = txt), 60);
  }
  function decir(txt) {
    if (raiz.dataset.voz !== 'si' || !('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(txt);
      u.lang = 'es-ES';
      u.volume = (+raiz.dataset.volVoz || 80) / 100;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch (err) {
      /* sin voz */
    }
  }
  function describir(s) {
    const u = s.unidades['VEH-01'];
    const donde = { 'En la bodega': 'espera en la bodega, detrás de la puerta', Saliendo: 'está cruzando la puerta', 'En su puesto': `está en su puesto, fuera de la muralla (x ${s.arreglado ? 210 : 214})`, Destruido: 'ha sido destruido' }[u.estado] || u.estado.toLowerCase();
    $('#r5-describe').textContent = `En el mapa: la muralla está a la izquierda, con la puerta en el centro. VEH-01 (▲, ofensiva) ${donde}; vida ${u.vida} de 4. LAU-01 y LAU-02 (●, defensa) vigilan desde la muralla. Los drones llegan por el este. Derribos: ${s.derribos} de 14.`;
  }
  let alertaT = 0;
  CB.escuchar('sim', ({ s, ev, motivo }) => {
    describir(s);
    const vl = $('#r5-va-linea');
    vl.dataset.irLinea = s.linea || 1;
    $$('.r5-say-vacio').forEach((p) => (p.hidden = s.eventos.length > 0));
    if (ev) {
      const importante = ev.tipo === 'aviso' || ev.tipo === 'error';
      const modo = raiz.dataset.anunciar;
      if (modo === 'todos' || (modo === 'importantes' && importante)) anunciar(ev.txt);
      decir(ev.txt);
      if (importante && raiz.dataset.avisosVisuales === 'si') {
        $$('.r5-mapa').forEach((m) => m.classList.add('alerta'));
        clearTimeout(alertaT);
        alertaT = setTimeout(() => $$('.r5-mapa').forEach((m) => m.classList.remove('alerta')), 1400);
      }
      if (importante && raiz.dataset.unPaso === 'si' && s.estado === 'corriendo') {
        CB.sim.pausar();
        anunciar(`${ev.txt} En pausa: pulsa P o Seguir para continuar.`);
      }
    }
    if (motivo === 'programa') prepararCodigo();
    if (motivo === 'fin' && s.resultado) {
      const r = s.resultado;
      $$('[data-res-tec]').forEach((p) => (p.textContent = r.gano ? 'distanceTo(tirador) = 8 m > alcance 7 m → VEH-01.hp = 4 al final (t = 70 s)' : 'distanceTo(tirador) = 6 m < alcance 7 m → VEH-01.hp = 0 en t = 52 s'));
      $$('[data-tab="paso:resultado"] b').forEach((b) => (b.textContent = r.gano ? '✓' : '!'));
      anunciar(`${r.titulo}. ${r.resumen}`);
      decir(`${r.titulo}. ${r.resumen}`);
      irPaso('resultado', true);
    }
    if (motivo === 'reset') $$('[data-tab="paso:resultado"] b').forEach((b) => (b.textContent = '4'));
  });

  CB.iniciar();
  prepararCodigo();
  if (raiz.dataset.velInicial) CB.sim.velocidad(+raiz.dataset.velInicial);
})();
