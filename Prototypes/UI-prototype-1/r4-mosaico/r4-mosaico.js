// R4 · Mosaico: motor de distribuciones. Cada distribución es una rejilla con huecos;
// los paneles se intercambian arrastrando su cabecera o desde su menú ⋯, los bordes
// se arrastran (o se mueven con las flechas) y se puede maximizar un panel.
(function () {
  const CB = window.CB;
  const raiz = document.documentElement;
  const $ = (s) => document.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const m = $('#r4-mosaico');
  const tir = $('#r4-tiradores');
  const CLAVE = 'cbl-proto-r4-mosaico';

  const PANELES = { mapa: 'Mapa', codigo: 'Código', unidades: 'Unidades', vigilar: 'Vigilar', tiempo: 'Línea de tiempo', mision: 'Misión', api: 'Referencia de la API', glosario: 'Glosario' };
  // Hueco: [fila inicio, columna inicio, fila fin, columna fin, panel o null].
  const PRESETS = {
    aprender: { nombre: 'Aprender', cols: [0.9, 1.3, 1.1], filas: [1.3, 0.8], huecos: [[1, 1, 3, 2, 'mision'], [1, 2, 2, 3, 'mapa'], [1, 3, 3, 4, 'codigo'], [2, 2, 3, 3, 'tiempo']] },
    programar: { nombre: 'Programar', cols: [1.6, 1], filas: [1, 1, 0.8], huecos: [[1, 1, 4, 2, 'codigo'], [1, 2, 2, 3, 'mapa'], [2, 2, 3, 3, 'vigilar'], [3, 2, 4, 3, 'api']] },
    batalla: { nombre: 'Batalla', cols: [1.45, 1.05, 0.75], filas: [1, 1, 0.46], huecos: [[1, 1, 3, 2, 'mapa'], [1, 2, 3, 3, 'codigo'], [1, 3, 2, 4, 'unidades'], [2, 3, 3, 4, 'vigilar'], [3, 1, 4, 4, 'tiempo']] },
    presentar: { nombre: 'Presentar', cols: [1, 0.32], filas: [1, 0.3], huecos: [[1, 1, 2, 2, 'mapa'], [1, 2, 2, 3, 'unidades'], [2, 1, 3, 3, 'tiempo']] },
    taller: { nombre: '★ Mi taller', cols: [1.3, 1, 0.8], filas: [1, 1, 0.55], huecos: [[1, 1, 2, 2, 'mapa'], [1, 2, 3, 3, 'codigo'], [1, 3, 2, 4, 'mision'], [2, 1, 3, 2, null], [2, 3, 3, 4, 'vigilar'], [3, 1, 4, 4, 'tiempo']] },
  };
  const copia = (o) => JSON.parse(JSON.stringify(o));
  let dists = copia(PRESETS);
  let actual = 'batalla';
  let maxi = null;
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    if (g && g.dists) Object.keys(PRESETS).forEach((k) => g.dists[k] && (dists[k] = g.dists[k]));
    if (g && PRESETS[g.actual]) actual = g.actual;
  } catch (e) {
    /* sin almacenamiento: se usan las distribuciones de fábrica */
  }
  function guardar() {
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ actual, dists }));
    } catch (e) {
      /* nada */
    }
  }
  const area = (h) => `${h[0]} / ${h[1]} / ${h[2]} / ${h[3]}`;
  const pistas = (v) => v.map((f) => `minmax(0, ${f}fr)`).join(' ');

  // ---- Pintar la distribución actual ----
  function pintar() {
    const d = dists[actual];
    if (maxi && !d.huecos.some((h) => h[4] === maxi)) maxi = null;
    m.style.gridTemplateColumns = pistas(d.cols);
    m.style.gridTemplateRows = pistas(d.filas);
    if (maxi) m.dataset.max = maxi;
    else delete m.dataset.max;
    $$('.panel[data-panel-id]', m).forEach((p) => {
      const h = d.huecos.find((x) => x[4] === p.dataset.panelId);
      p.hidden = !h;
      if (h) p.style.gridArea = area(h);
      p.classList.toggle('maxi', maxi === p.dataset.panelId);
      const b = p.querySelector('[data-maximizar]');
      b.textContent = maxi === p.dataset.panelId ? '⤡' : '⤢';
      b.setAttribute('aria-label', maxi === p.dataset.panelId ? 'Restaurar la distribución' : `Maximizar ${PANELES[p.dataset.panelId]}`);
    });
    $$('.r4-hueco', m).forEach((e) => e.remove());
    d.huecos.forEach((h, i) => {
      if (h[4]) return;
      const e = document.createElement('div');
      e.className = 't r4-hueco';
      e.dataset.hueco = i;
      e.style.gridArea = area(h);
      e.innerHTML = '<button type="button" class="r4-anadir-b" data-abrir="r4-biblioteca"><span>+</span>Hueco libre: añade un panel o arrastra uno aquí</button>';
      m.insertBefore(e, tir);
    });
    $('#r4-dist-tabs').innerHTML = Object.keys(dists)
      .map((k, i) => `<button type="button" role="tab" class="tb ${k === actual ? 'on' : ''}" aria-selected="${k === actual}" data-dist-id="${k}" data-tecla="${i + 1}" title="Atajo: ${i + 1}">${dists[k].nombre}</button>`)
      .join('');
    pintarBiblioteca();
    requestAnimationFrame(pintarTiradores);
    guardar();
    CB.emitir('mosaico', actual);
  }
  function fuera(d) {
    return Object.keys(PANELES).filter((k) => !d.huecos.some((h) => h[4] === k));
  }
  function pintarBiblioteca() {
    const libres = fuera(dists[actual]);
    $('#r4-bib-lista').innerHTML =
      (libres.length
        ? libres.map((k) => `<button type="button" class="r4-bib-item" draggable="true" data-bib="${k}"><span class="gr" aria-hidden="true">⠿</span>${PANELES[k]}</button>`).join('')
        : '<span class="tenue peque">Todos los paneles están a la vista.</span>') +
      `<button type="button" class="enlace" data-reset-dist>Restablecer «${dists[actual].nombre}» de fábrica</button>`;
  }

  // ---- Operaciones ----
  function indice(d, x) {
    return String(x).startsWith('hueco:') ? +String(x).slice(6) : d.huecos.findIndex((h) => h[4] === x);
  }
  function intercambiar(origen, destino, distId) {
    const d = dists[distId || actual];
    const a = indice(d, origen);
    const b = indice(d, destino);
    if (b < 0 || a === b) return;
    if (a < 0) d.huecos[b][4] = origen;
    else [d.huecos[a][4], d.huecos[b][4]] = [d.huecos[b][4], d.huecos[a][4]];
    if (!distId || distId === actual) pintar();
    else guardar();
  }
  function quitar(id) {
    const h = dists[actual].huecos.find((x) => x[4] === id);
    if (h) h[4] = null;
    if (maxi === id) maxi = null;
    pintar();
    CB.aviso(`«${PANELES[id]}» queda en «+ Panel»`);
  }
  function maximizar(id) {
    maxi = maxi === id ? null : id;
    pintar();
  }
  function usar(id) {
    if (!dists[id]) return;
    actual = id;
    maxi = null;
    pintar();
  }
  function colocar(id) {
    CB.cerrar($('#r4-biblioteca'));
    const libre = dists[actual].huecos.findIndex((h) => !h[4]);
    if (libre >= 0) return intercambiar(id, `hueco:${libre}`), CB.aviso(`«${PANELES[id]}» colocado en el hueco libre`);
    m.dataset.colocando = id;
    $$('.panel:not([hidden])', m).forEach((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'r4-poner';
      b.dataset.poner = p.dataset.panelId;
      b.textContent = `Poner «${PANELES[id]}» aquí`;
      p.append(b);
    });
    const primero = $('.r4-poner');
    if (primero) primero.focus();
    CB.aviso('Elige el panel que se cambia por este (Esc cancela)');
  }
  function finColocar() {
    delete m.dataset.colocando;
    $$('.r4-poner').forEach((b) => b.remove());
  }

  // ---- Tiradores para redimensionar ----
  function medidas() {
    const cs = getComputedStyle(m);
    return {
      cols: cs.gridTemplateColumns.split(' ').map(parseFloat),
      filas: cs.gridTemplateRows.split(' ').map(parseFloat),
      gap: parseFloat(cs.columnGap) || 0,
      x0: parseFloat(cs.paddingLeft) || 0,
      y0: parseFloat(cs.paddingTop) || 0,
    };
  }
  const inicio = (v, k, gap, o) => o + v.slice(0, k).reduce((a, b) => a + b, 0) + k * gap;
  function pintarTiradores() {
    tir.innerHTML = '';
    if (maxi || m.offsetParent === null) return;
    const d = dists[actual];
    const M = medidas();
    if (M.cols.some(isNaN)) return;
    const celda = (r, c) => d.huecos.findIndex((h) => r >= h[0] && r < h[2] && c >= h[1] && c < h[3]);
    const html = [];
    const tramo = (n, otro, cruza) => {
      const en = [];
      for (let j = 1; j <= otro; j++) if (cruza(j)) en.push(j);
      return en.length ? [en[0], en[en.length - 1]] : null;
    };
    for (let k = 1; k < M.cols.length; k++) {
      const t = tramo(k, M.filas.length, (r) => celda(r, k) !== celda(r, k + 1));
      if (!t) continue;
      const x = inicio(M.cols, k, M.gap, M.x0) - M.gap / 2;
      const y = inicio(M.filas, t[0] - 1, M.gap, M.y0);
      const alto = inicio(M.filas, t[1], M.gap, M.y0) - M.gap - y;
      const pct = Math.round((M.cols.slice(0, k).reduce((a, b) => a + b, 0) / M.cols.reduce((a, b) => a + b, 0)) * 100);
      html.push(`<div class="tir v" role="separator" tabindex="0" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Borde entre columnas ${k} y ${k + 1}: flechas izquierda y derecha" data-eje="cols" data-k="${k}" style="left:${x}px;top:${y}px;height:${alto}px"></div>`);
    }
    for (let k = 1; k < M.filas.length; k++) {
      const t = tramo(k, M.cols.length, (c) => celda(k, c) !== celda(k + 1, c));
      if (!t) continue;
      const y = inicio(M.filas, k, M.gap, M.y0) - M.gap / 2;
      const x = inicio(M.cols, t[0] - 1, M.gap, M.x0);
      const ancho = inicio(M.cols, t[1], M.gap, M.x0) - M.gap - x;
      const pct = Math.round((M.filas.slice(0, k).reduce((a, b) => a + b, 0) / M.filas.reduce((a, b) => a + b, 0)) * 100);
      html.push(`<div class="tir h" role="separator" tabindex="0" aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Borde entre filas ${k} y ${k + 1}: flechas arriba y abajo" data-eje="filas" data-k="${k}" style="top:${y}px;left:${x}px;width:${ancho}px"></div>`);
    }
    tir.innerHTML = html.join('');
  }
  function mover(eje, k, px, delta) {
    const v = px.slice();
    const min = eje === 'cols' ? 180 : 96;
    delta = Math.max(min - v[k - 1], Math.min(v[k] - min, delta));
    v[k - 1] += delta;
    v[k] -= delta;
    dists[actual][eje] = v.map((x) => +(x / 100).toFixed(3));
    m.style[eje === 'cols' ? 'gridTemplateColumns' : 'gridTemplateRows'] = pistas(dists[actual][eje]);
    return delta;
  }
  tir.addEventListener('pointerdown', (e) => {
    const h = e.target.closest('.tir');
    if (!h) return;
    e.preventDefault();
    h.setPointerCapture(e.pointerId);
    const { eje, k } = h.dataset;
    const v = eje === 'cols';
    const p0 = v ? e.clientX : e.clientY;
    const px = medidas()[eje];
    const base = parseFloat(h.style[v ? 'left' : 'top']);
    h.classList.add('activo');
    const mov = (ev) => (h.style[v ? 'left' : 'top'] = `${base + mover(eje, +k, px, (v ? ev.clientX : ev.clientY) - p0)}px`);
    h.addEventListener('pointermove', mov);
    h.addEventListener('pointerup', () => (h.removeEventListener('pointermove', mov), guardar(), pintarTiradores()), { once: true });
  });
  tir.addEventListener('keydown', (e) => {
    const h = e.target.closest('.tir');
    if (!h) return;
    const { eje, k } = h.dataset;
    const teclas = eje === 'cols' ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 };
    if (!(e.key in teclas)) return;
    e.preventDefault();
    mover(eje, +k, medidas()[eje], teclas[e.key] * (e.shiftKey ? 72 : 24));
    guardar();
    pintarTiradores();
    const n = tir.querySelector(`[data-eje="${eje}"][data-k="${k}"]`);
    if (n) n.focus();
  });
  tir.addEventListener('dblclick', (e) => {
    const h = e.target.closest('.tir');
    if (!h || !PRESETS[actual]) return;
    dists[actual][h.dataset.eje] = copia(PRESETS[actual][h.dataset.eje]);
    pintar();
  });
  window.addEventListener('resize', () => requestAnimationFrame(pintarTiradores));
  CB.escuchar('pantalla', (n) => n === 'juego' && requestAnimationFrame(pintarTiradores));
  CB.escuchar('ajuste', ({ nombre }) => ['sep', 'densidad', 'cabeceras'].includes(nombre) && requestAnimationFrame(pintarTiradores));

  // ---- Arrastrar y soltar paneles ----
  let arrastrado = null;
  function destino(t) {
    const el = t.closest && t.closest('.r4-mosaico .panel:not([hidden]), .r4-mosaico .r4-hueco');
    if (!el) return null;
    const id = el.classList.contains('r4-hueco') ? `hueco:${el.dataset.hueco}` : el.dataset.panelId;
    return id === arrastrado ? null : { el, id };
  }
  function finArrastre() {
    arrastrado = null;
    raiz.classList.remove('r4-arrastrando');
    $$('.destino').forEach((x) => x.classList.remove('destino'));
  }
  document.addEventListener('dragstart', (e) => {
    const th = e.target.closest && e.target.closest('.r4-mosaico .th');
    const bib = e.target.closest && e.target.closest('[data-bib]');
    arrastrado = th ? th.closest('.panel').dataset.panelId : bib ? bib.dataset.bib : null;
    if (!arrastrado) return;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', arrastrado);
    raiz.classList.add('r4-arrastrando');
  });
  document.addEventListener('dragover', (e) => {
    if (!arrastrado) return;
    const d = destino(e.target);
    $$('.destino').forEach((x) => x !== (d && d.el) && x.classList.remove('destino'));
    if (d) (e.preventDefault(), d.el.classList.add('destino'));
  });
  document.addEventListener('drop', (e) => {
    const d = arrastrado && destino(e.target);
    if (d) {
      e.preventDefault();
      const nombre = PANELES[arrastrado];
      intercambiar(arrastrado, d.id);
      CB.cerrar($('#r4-biblioteca'));
      CB.aviso(`«${nombre}» cambiado de sitio`);
    }
    finArrastre();
  });
  document.addEventListener('dragend', finArrastre);

  // ---- Clics: pestañas, maximizar, menú ⋯, biblioteca, colocar ----
  const menu = $('#r4-menu-panel');
  document.addEventListener('click', (e) => {
    const t = e.target;
    const tab = t.closest('[data-dist-id]');
    if (tab) usar(tab.dataset.distId);
    const mx = t.closest('[data-maximizar]');
    if (mx) maximizar(mx.closest('.panel').dataset.panelId);
    const bib = t.closest('[data-bib]');
    if (bib) colocar(bib.dataset.bib);
    if (t.closest('[data-reset-dist]')) {
      dists[actual] = copia(PRESETS[actual]);
      CB.cerrar($('#r4-biblioteca'));
      pintar();
      CB.aviso(`«${dists[actual].nombre}» vuelve a su forma de fábrica`);
    }
    const po = t.closest('[data-poner]');
    if (po) (intercambiar(m.dataset.colocando, po.dataset.poner), finColocar());
    const mp = t.closest('[data-menu-panel]');
    if (mp) abrirMenu(mp);
    const op = t.closest('[data-pm]');
    if (op) {
      const id = menu.dataset.de;
      const [accion, arg] = op.dataset.pm.split(':');
      CB.cerrar(menu);
      if (accion === 'max') maximizar(id);
      else if (accion === 'quitar') quitar(id);
      else if (accion === 'cambiar') (intercambiar(id, arg.startsWith('h') ? `hueco:${arg.slice(1)}` : arg), CB.aviso(`«${PANELES[id]}» cambiado de sitio`));
      const p = $(`.panel[data-panel-id="${id}"]:not([hidden]) [data-menu-panel]`) || $('.r4-hueco .r4-anadir-b');
      if (p) p.focus();
    }
  });
  function abrirMenu(btn) {
    const id = btn.closest('.panel').dataset.panelId;
    if (!menu.hidden && menu.dataset.de === id) return CB.cerrar(menu);
    const d = dists[actual];
    menu.dataset.de = id;
    menu.innerHTML =
      `<span class="lbl">${PANELES[id]}</span><button type="button" data-pm="max">${maxi === id ? 'Restaurar la distribución' : 'Maximizar'}</button>` +
      `<span class="lbl">Cambiar de sitio con</span>` +
      d.huecos.map((h, i) => (h[4] === id ? '' : `<button type="button" data-pm="cambiar:${h[4] || 'h' + i}">${h[4] ? PANELES[h[4]] : 'Hueco libre'}</button>`)).join('') +
      `<button type="button" class="peligro" data-pm="quitar">Quitar de la distribución</button>`;
    CB.abrir(menu, btn);
  }
  // Esc restaura el panel maximizado o cancela «colocar» (si no hay una capa abierta).
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || $('[data-abierta], dialog[open]')) return;
      if (m.dataset.colocando) finColocar();
      else if (maxi && raiz.dataset.pantallaActual === 'juego') maximizar(maxi);
    },
    true
  );
  $('#r4-guardar').addEventListener('click', () => {
    const d = dists[actual];
    dists.taller = { nombre: PRESETS.taller.nombre, cols: copia(d.cols), filas: copia(d.filas), huecos: copia(d.huecos) };
    usar('taller');
    CB.aviso('Guardada en «★ Mi taller». Desde el tablero se comparte con un código.');
  });

  // Código para compartir: resumen corto y estable de la distribución.
  function codigo(id) {
    const s = JSON.stringify(dists[id]);
    let h = 7;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return `CBL-L-${h.toString(36).toUpperCase().slice(-4).padStart(4, '7')}`;
  }

  CB.mosaico = {
    PANELES,
    PRESETS,
    dists: () => dists,
    actual: () => actual,
    usar,
    pintar,
    intercambiar,
    fuera,
    codigo,
    vaciar(id, i) {
      dists[id].huecos[i][4] = null;
      if (id === actual) pintar();
      else guardar();
    },
    restablecer() {
      dists = copia(PRESETS);
      actual = 'batalla';
      maxi = null;
      pintar();
    },
  };
})();
