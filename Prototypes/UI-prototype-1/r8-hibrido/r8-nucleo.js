// R8 · Híbrido — núcleo: iconos, menús emergentes, selección de unidades, mapa con marcas,
// órdenes con clic derecho (convención de Age of Empires) y widget de colocación.
(function () {
  const CB = window.CB;
  const R = (CB.r8 = CB.r8 || {});
  const $$ = (s, e = document) => [...e.querySelectorAll(s)];
  R.$$ = $$;
  R.esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

  R.ico = CB.ico;

  // ---- Guardado local (puede fallar en modo privado) ----
  R.cargar = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } };
  R.guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin guardado */ } };

  // ---- Selección de unidades ----
  R.sel = R.cargar('cbl-proto-r8-sel', ['VEH-01']);
  R.seleccionar = function (ids, op = {}) {
    R.sel = [...new Set(ids)];
    R.guardar('cbl-proto-r8-sel', R.sel);
    CB.emitir('r8-sel', R.sel);
    if (op.abarcar && R.sel.length > 1) CB.aviso(`La cámara abarca ${R.sel.length} unidades`);
  };
  R.unidad = () => CB.planta.maquina(R.sel[0]) || CB.planta.maquina('VEH-01') || CB.planta.maquinas.find((m) => m.prog) || CB.planta.maquinas[0];
  R.lang = 'js'; // lo fija el ajuste «lenguaje»

  // ---- Sucesos de la simulación (para rellenar ventanas que se abren a mitad) ----
  R.eventos = [];
  CB.escuchar('sim', ({ ev, motivo }) => {
    if (motivo === 'reset' || motivo === 'inicio') R.eventos = [];
    if (ev) R.eventos.push(ev);
  });
  R.filaSuceso = (ev) => `<li class="ev ev-${ev.tipo}" data-tipo="${ev.tipo}"><time>${CB.fmt(ev.t)}</time><span>${ev.txt}</span>${ev.linea ? `<button type="button" class="ev-linea" data-ir-linea="${ev.linea}">línea ${ev.linea}</button>` : ''}</li>`;

  /** Texto con los nombres de unidades resaltados y con ficha al pasar. */
  R.rico = (txt) => R.esc(txt).replace(/\b([A-Z]{3}-0\d)\b/g, (m) => `<button type="button" class="r8-nombre" data-sel-u="${m}" title="${R.esc((CB.planta.maquina(m) || {}).que || '')}">${m}</button>`);

  // ---- Menú emergente genérico ----
  let menu = null;
  function colocarCerca(el, ancla, lado) {
    const r = ancla.getBoundingClientRect ? ancla.getBoundingClientRect() : { left: ancla.x, right: ancla.x, top: ancla.y, bottom: ancla.y, width: 0, height: 0 };
    const w = el.offsetWidth, h = el.offsetHeight, W = innerWidth, H = innerHeight;
    let x = r.left, y = r.bottom + 6;
    if (lado === 'arriba') y = r.top - h - 6;
    if (lado === 'derecha') (x = r.right + 6), (y = r.top);
    if (lado === 'izquierda') (x = r.left - w - 6), (y = r.top);
    if (y + h > H - 8) y = Math.max(8, r.top - h - 6);
    if (y < 8) y = 8;
    if (x + w > W - 8) x = Math.max(8, (lado ? x : r.right) - (lado ? 0 : w));
    x = Math.max(8, Math.min(x, W - w - 8));
    el.style.left = `${x}px`;
    el.style.top = `${Math.min(y, H - h - 8)}px`;
  }
  R.colocarCerca = colocarCerca;
  R.cerrarMenu = function (devolver) {
    if (!menu) return;
    const { m, boton } = menu;
    menu = null;
    m.remove();
    if (boton && boton.setAttribute) boton.setAttribute('aria-expanded', 'false');
    if (devolver && boton && boton.focus) boton.focus();
  };
  /** items: [{t, ico, fn, on, des, k} | {sep:true} | {titulo}] */
  R.menu = function (boton, items, op = {}) {
    if (menu && menu.boton === boton) return R.cerrarMenu(true);
    R.cerrarMenu();
    const m = document.createElement('div');
    m.className = 'r8-pop';
    m.setAttribute('role', 'menu');
    if (op.etiqueta) m.setAttribute('aria-label', op.etiqueta);
    m.innerHTML = items.map((it, i) => (it.sep ? '<hr>' : it.titulo ? `<b class="r8-pop-tit">${it.titulo}</b>`
      : `<button type="button" role="menuitem" data-i="${i}"${it.des ? ' disabled' : ''} class="${it.on ? 'on' : ''}" ${it.nota ? `title="${R.esc(it.nota)}"` : ''}>${it.ico ? R.ico(it.ico) : '<i class="ico"></i>'}<span>${it.t}</span>${it.k ? `<kbd>${it.k}</kbd>` : ''}</button>`)).join('');
    document.body.append(m);
    colocarCerca(m, boton, op.lado);
    menu = { m, boton };
    if (boton.setAttribute) boton.setAttribute('aria-expanded', 'true');
    m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const it = items[+b.dataset.i];
      R.cerrarMenu(!op.sinDevolver);
      if (it.fn) it.fn();
    });
    m.addEventListener('keydown', (e) => {
      const bs = $$('button:not([disabled])', m);
      const i = bs.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].focus();
      } else if (e.key === 'Escape' || e.key === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
        R.cerrarMenu(true);
      }
    });
    const prim = m.querySelector('button.on:not([disabled])') || m.querySelector('button:not([disabled])');
    if (prim) prim.focus({ preventScroll: true });
  };
  document.addEventListener('pointerdown', (e) => {
    if (menu && !menu.m.contains(e.target) && !(menu.boton.contains && menu.boton.contains(e.target))) R.cerrarMenu();
  }, true);
  addEventListener('resize', () => R.cerrarMenu());

  // ---- Mapa con marcas (vista de mapa y panel «Mapa» del mosaico) ----
  const MARCAS = [
    { u: 'LAU-01', p3: [25, 33.5], p2: [20.3, 38.6] },
    { u: 'LAU-02', p3: [20.2, 53.5], p2: [20.3, 64.5] },
    { u: 'VEH-01', p3: [35.5, 49.2], p2: [4.6, 41.9] },
    { e: 'Tirador · alcance 7 m', p3: [53.5, 56.5], p2: [54.6, 51.4] },
    { e: 'Drones ×4', p3: [47, 51], p2: [71.7, 59.6] },
  ];
  R.mapa = function (el) {
    // Si el motor trae su propio mapa, lo monta él; la interfaz solo le pasa la selección.
    if (CB.juego && CB.juego.mapa) return CB.juego.mapa.montar(el, { seleccion: () => R.sel, elegir: (id, sumar) => R.seleccionar(sumar ? (R.sel.includes(id) ? R.sel.filter((x) => x !== id) : [...R.sel, id]) : [id], { abarcar: sumar }) });
    el.classList.add('r8-mapa');
    el.innerHTML = `<div class="r8-lienzo">
      <img class="m3d" src="../img/mapa-b6.jpg" alt="Campo de la Batalla B6 en 3D" draggable="false">
      <img class="m2d" src="../img/mapa-b6-plano.png" alt="Plano de la Batalla B6" draggable="false">
      ${MARCAS.map((m) => {
        const st = `--x3:${m.p3[0]}%;--y3:${m.p3[1]}%;--x2:${m.p2[0]}%;--y2:${m.p2[1]}%`;
        return m.u
          ? `<button type="button" class="r8-marca" data-u="${m.u}" data-sim-unidad="${m.u}" style="${st}" aria-label="${m.u}: clic para elegir, mayúsculas para sumar"><i></i><span>${m.u}</span></button>`
          : `<span class="r8-marca enemiga" style="${st}" title="${m.e}"><i></i><span>${m.e}</span></span>`;
      }).join('')}
    </div>`;
    pintarSel(el);
    el.addEventListener('click', (e) => {
      const m = e.target.closest('.r8-marca[data-u]');
      if (!m) return;
      const id = m.dataset.u;
      R.seleccionar(e.shiftKey ? (R.sel.includes(id) ? R.sel.filter((x) => x !== id) : [...R.sel, id]) : [id], { abarcar: e.shiftKey });
    });
    el.addEventListener('contextmenu', (e) => {
      if (document.documentElement.dataset.clicDerecho === 'menu') return;
      e.preventDefault();
      ordenAqui(el, e);
    });
  };
  function pintarSel(raiz) {
    $$('.r8-marca[data-u]', raiz).forEach((m) => m.classList.toggle('sel', R.sel.includes(m.dataset.u)));
  }
  CB.escuchar('r8-sel', () => pintarSel(document));

  function coords(el, e) {
    const r = el.querySelector('.r8-lienzo').getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    return { fx, fy, x: Math.round(180 + fx * 60), y: Math.round((60 + fy * 40) * 2) / 2 };
  }
  function ping(el, c, cls) {
    const p = document.createElement('span');
    p.className = `r8-ping ${cls || ''}`;
    p.style.left = `${c.fx * 100}%`;
    p.style.top = `${c.fy * 100}%`;
    el.querySelector('.r8-lienzo').append(p);
    setTimeout(() => p.remove(), 1200);
  }
  /** Clic derecho: orden suelta a la selección. El robot no entra en bucle: eso lo hace su programa. */
  function ordenAqui(el, e) {
    const c = coords(el, e);
    const quien = R.sel.join(', ') || 'nadie';
    const orden = (txt, cls) => () => { ping(el, c, cls); CB.aviso(`${quien}: ${txt} (orden suelta, sin bucle)`); };
    R.menu({ x: e.clientX, y: e.clientY }, [
      { titulo: `Orden para ${quien} · x ${c.x}, y ${c.y}` },
      { t: 'Mover aquí', ico: 'mover', k: 'M', fn: orden(`mover a (${c.x}, ${c.y})`) },
      { t: 'Apuntar aquí', ico: 'apuntar', k: 'A', fn: orden('apuntar ahí', 'ambar') },
      { t: 'Recoger', ico: 'caja', fn: orden('recoger lo que haya') },
      { t: 'Volver a casa', ico: 'casa', k: 'H', fn: orden('volver a la bodega') },
      { sep: true },
      { t: 'Ver la ficha', ico: 'ficha', fn: () => CB.emitir('r8-abrir', { tipo: 'ficha' }) },
      { t: 'Copiar coordenadas al código', ico: 'codigo', fn: () => CB.aviso(`Copiado: {x: ${c.x}, y: ${c.y}}`) },
    ], { etiqueta: 'Órdenes sueltas' });
  }

  // ---- Widget de colocación (confirmar, girar, cancelar, fijar) ----
  R.colocar = function (mapaEl, e, id) {
    $$('.r8-colocar', mapaEl).forEach((w) => w.remove());
    const c = coords(mapaEl, e);
    if (c.fx < 0 || c.fx > 1 || c.fy < 0 || c.fy > 1) return CB.aviso('Suéltala sobre una plataforma del mapa');
    const w = document.createElement('div');
    w.className = 'r8-colocar';
    w.style.left = `${c.fx * 100}%`;
    w.style.top = `${c.fy * 100}%`;
    const pad = `PAD-${1 + Math.floor(c.fx * 4)}`;
    let giro = 0, fijo = false;
    w.innerHTML = `<span class="fantasma">${id}</span><div class="botones" role="group" aria-label="Colocar ${id} en ${pad}">
      <button type="button" class="ok" data-w="ok" title="Confirmar">${R.ico('ok')}</button><button type="button" data-w="girar" title="Girar">${R.ico('girar')}</button>
      <button type="button" class="no" data-w="no" title="Cancelar">${R.ico('cerrar')}</button><button type="button" data-w="fijar" title="Fijar: seguir colocando lo mismo" aria-pressed="false">${R.ico('candado')}</button></div>`;
    mapaEl.querySelector('.r8-lienzo').append(w);
    w.querySelector('[data-w="ok"]').focus();
    w.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-w]');
      if (!b) return;
      const a = b.dataset.w;
      if (a === 'girar') w.querySelector('.fantasma').style.transform = `rotate(${(giro += 90)}deg)`;
      if (a === 'fijar') b.setAttribute('aria-pressed', String((fijo = !fijo)));
      if (a === 'ok') { CB.aviso(`El montacargas llevará ${id} a ${pad}`); if (!fijo) w.remove(); }
      if (a === 'no') w.remove();
    });
  };
})();
