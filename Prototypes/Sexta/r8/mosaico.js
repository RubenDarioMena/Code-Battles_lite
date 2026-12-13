// R8 · Híbrido — vista mosaico: un árbol de divisiones binarias que llena la pantalla.
// Cada panel tiene pestañas; se divide en dos (lado a lado o arriba y abajo) y se une con el
// contiguo (sus ventanas quedan como pestañas). Cada división lleva un óvalo de agarre en medio.
(function () {
  const CB = window.CB, R = CB.r8, $$ = R.$$, ico = R.ico;
  const MIN_W = 220, MIN_H = 130;
  // Atajos para escribir árboles: H = hoja con pestañas; C = lado a lado; F = arriba y abajo.
  R.H = (...tabs) => ({ h: 1, tabs, act: 0 });
  R.C = (r, a, b) => ({ d: 'col', r, a, b });
  R.F = (r, a, b) => ({ d: 'fila', r, a, b });
  const LADO = { col: ['de la derecha', 'de la izquierda'], fila: ['de abajo', 'de arriba'] };

  R.crearMosaico = function (raiz, op) {
    const clonar = (o) => JSON.parse(JSON.stringify(o));
    let arbol = R.cargar(op.clave) || clonar(op.presets[op.inicial]);
    let maxi = null, sig = 1, arrastrado = false;
    const mio = R.cargar(`${op.clave}-mio`);
    if (mio) op.presets.mio = mio;

    const numerar = (n) => { n.id = `n${sig++}`; if (!n.h) (numerar(n.a), numerar(n.b)); };
    const hojas = (n, out = []) => (n.h ? out.push(n) : (hojas(n.a, out), hojas(n.b, out)), out);
    function buscar(id, n = arbol, padre = null) {
      if (n.id === id) return { n, padre };
      if (n.h) return null;
      return buscar(id, n.a, n) || buscar(id, n.b, n);
    }
    function reemplazar(padre, viejo, nuevo) {
      if (!padre) arbol = nuevo;
      else if (padre.a === viejo) padre.a = nuevo;
      else padre.b = nuevo;
    }
    const soloFilas = () => (op.soloFilas ? op.soloFilas() : false);

    // ---------- Pintar ----------
    function pintar(enfocar) {
      sig = 1;
      numerar(arbol);
      if (maxi && !hojas(arbol).includes(maxi)) maxi = null;
      raiz.replaceChildren(maxi ? hoja(maxi) : nodo(arbol));
      raiz.classList.toggle('con-maxi', !!maxi);
      R.guardar(op.clave, arbol);
      requestAnimationFrame(disponibles);
      if (enfocar) { const el = raiz.querySelector(`[data-id="${enfocar.id || enfocar}"]`); if (el) el.focus({ preventScroll: true }); }
    }
    function nodo(n) {
      if (n.h) return hoja(n);
      const d = document.createElement('div');
      d.className = `r8-m-div ${n.d}`;
      d.dataset.id = n.id;
      const a = nodo(n.a), b = nodo(n.b);
      a.style.flex = `${n.r} 1 0`;
      b.style.flex = `${1 - n.r} 1 0`;
      const s = document.createElement('div');
      s.className = `r8-m-sep ${n.d}`;
      s.dataset.id = n.id;
      s.innerHTML = `<button type="button" class="ovalo" aria-haspopup="menu" aria-label="División ${n.d === 'col' ? 'entre izquierda y derecha' : 'entre arriba y abajo'}: arrastra o usa las flechas; Intro para unir, igualar o girar" title="Arrastra para mover · clic: unir, igualar o girar · doble clic: mitad y mitad"><span>⠿</span></button>`;
      d.append(a, s, b);
      return d;
    }
    function hoja(n) {
      const el = document.createElement('section');
      el.className = 'r8-m-hoja';
      el.dataset.id = n.id;
      el.tabIndex = -1;
      const act = n.tabs[n.act];
      el.setAttribute('aria-label', act ? R.V[act].t : 'Panel vacío');
      el.innerHTML = `<header class="r8-m-cab">
        <div class="r8-m-tabs" role="tablist" aria-label="Pestañas del panel">${n.tabs.map((t, i) => `<span class="r8-m-tab${i === n.act ? ' on' : ''}"><button type="button" role="tab" aria-selected="${i === n.act}" data-tab-i="${i}" draggable="true" title="${R.V[t].t} · arrastra a otro panel para moverla">${ico(R.V[t].ico)}<span>${R.V[t].t}</span></button>${n.tabs.length > 1 ? `<button type="button" class="x" data-quitar-tab="${i}" aria-label="Quitar ${R.V[t].t} de este panel">${ico('cerrar')}</button>` : ''}</span>`).join('')}
          <button type="button" class="bi" data-m="anadir" aria-haspopup="menu" aria-label="Añadir una ventana a este panel" title="Añadir pestaña">${ico('mas')}</button></div>
        <div class="r8-m-acc">${maxi ? `<button type="button" class="bt" data-m="restaurar">${ico('maxi')}<span>Restaurar</span><kbd>Esc</kbd></button>` : `
          <button type="button" class="bi" data-m="col" title="Dividir: lado a lado" aria-label="Dividir este panel lado a lado">${ico('columnas')}</button>
          <button type="button" class="bi" data-m="fila" title="Dividir: arriba y abajo" aria-label="Dividir este panel arriba y abajo">${ico('filas')}</button>`}
          <button type="button" class="bi" data-m="mas" aria-haspopup="menu" title="Unir, cambiar, maximizar o cerrar" aria-label="Más acciones del panel">${ico('puntos')}</button></div></header>
        <div class="r8-m-cuerpo"></div>`;
      const cuerpo = el.querySelector('.r8-m-cuerpo');
      if (act) R.construir(act, cuerpo, (n.inst = n.inst || {}));
      else elegir(cuerpo, n);
      return el;
    }
    function elegir(cuerpo, n) {
      const visibles = new Set(hojas(arbol).flatMap((h) => h.tabs));
      const grupos = {};
      Object.values(R.V).forEach((v) => (grupos[v.grupo] = grupos[v.grupo] || []).push(v));
      cuerpo.innerHTML = `<div class="r8-elegir"><b>¿Qué quieres ver aquí?</b>${Object.entries(grupos).map(([g, vs]) => `<span class="lbl">${g}</span><div class="r8-elegir-rej">${vs.map((v) => `<button type="button" data-poner="${v.id}" class="${visibles.has(v.id) ? 'ya' : ''}" ${visibles.has(v.id) ? "disabled" : ""} title="${v.t}">${ico(v.ico)}<span>${v.t}</span>${visibles.has(v.id) ? '<small>ya está</small>' : ''}</button>`).join('')}</div>`).join('')}</div>`;
      cuerpo.addEventListener('click', (e) => { const b = e.target.closest('[data-poner]'); if (b) { n.tabs = [b.dataset.poner]; n.act = 0; pintar(n); } });
    }
    /** Activa o apaga «dividir» según el tamaño del panel y el máximo de paneles. */
    function disponibles() {
      const lleno = op.maxHojas && hojas(arbol).length >= op.maxHojas;
      $$('.r8-m-hoja', raiz).forEach((h) => {
        const r = h.getBoundingClientRect();
        const bc = h.querySelector('[data-m="col"]'), bf = h.querySelector('[data-m="fila"]');
        if (bc) { bc.disabled = lleno || r.width < MIN_W * 2 || soloFilas(); bc.hidden = soloFilas(); bc.title = bc.disabled ? (lleno ? `Máximo ${op.maxHojas} paneles` : 'No cabe: el panel es demasiado estrecho') : 'Dividir: lado a lado'; }
        if (bf) { bf.disabled = lleno || r.height < MIN_H * 2; bf.title = bf.disabled ? (lleno ? `Máximo ${op.maxHojas} paneles` : 'No cabe: el panel es demasiado bajo') : 'Dividir: arriba y abajo'; }
        h.classList.toggle('estrecha', r.width < 330);
      });
    }

    // ---------- Operaciones ----------
    function dividir(id, d) {
      const { n, padre } = buscar(id);
      const nueva = { h: 1, tabs: [], act: 0 };
      reemplazar(padre, n, { d, r: 0.5, a: n, b: nueva });
      pintar();
      const ult = hojas(arbol).find((h) => h === nueva);
      if (ult) raiz.querySelector(`[data-id="${ult.id}"] [data-poner]`)?.focus();
      CB.aviso(d === 'col' ? 'Panel dividido lado a lado: elige qué ver en el nuevo' : 'Panel dividido arriba y abajo: elige qué ver en el nuevo');
    }
    /** Une las dos mitades de una división en un solo panel con todas sus pestañas. */
    function unir(divId, quedaB) {
      const { n, padre } = buscar(divId);
      const ha = hojas(n.a), hb = hojas(n.b);
      const tabs = [];
      [...ha, ...hb].forEach((h) => h.tabs.forEach((t) => { if (!tabs.includes(t) || R.V[t].multi) tabs.push(t); }));
      const prefer = (quedaB ? hb[0] : ha[0]).tabs[(quedaB ? hb[0] : ha[0]).act];
      if (document.documentElement.dataset.unir === 'activa' && prefer) tabs.splice(0, tabs.length, prefer);
      const hojaNueva = { h: 1, tabs, act: Math.max(0, tabs.indexOf(prefer)) };
      reemplazar(padre, n, hojaNueva);
      pintar();
      const id = hojas(arbol).find((h) => h === hojaNueva).id;
      raiz.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true });
      CB.aviso(tabs.length > 1 ? `Unidos: ${tabs.length} ventanas como pestañas` : 'Paneles unidos');
    }
    function cerrarHoja(id) {
      const { n, padre } = buscar(id);
      if (!padre) { n.tabs = []; n.act = 0; return pintar(n); }
      const otro = padre.a === n ? padre.b : padre.a;
      const abuelo = buscar(padre.id).padre;
      reemplazar(abuelo, padre, otro);
      pintar();
    }
    function menuHoja(b, n) {
      const { padre } = buscar(n.id);
      const items = [{ titulo: n.tabs[n.act] ? R.V[n.tabs[n.act]].t : 'Panel vacío' }];
      if (padre) {
        const esA = padre.a === n, otros = hojas(esA ? padre.b : padre.a).length;
        items.push({ t: `Unir con ${otros > 1 ? `los ${otros} paneles` : 'el panel'} ${LADO[padre.d][esA ? 0 : 1]}`, ico: 'unir', fn: () => unir(padre.id, !esA) });
      }
      items.push(
        { t: 'Cambiar lo que muestra…', ico: 'distribucion', fn: () => { n.tabs.splice(n.act, 1); n.act = 0; if (!n.tabs.length) pintar(n); else menuAnadir(b, n, true); } },
        { t: maxi ? 'Restaurar' : 'Maximizar', ico: 'maxi', k: maxi ? 'Esc' : '', fn: () => { maxi = maxi ? null : n; pintar(n); } },
        { sep: true },
        { t: 'Cerrar este panel', ico: 'cerrar', des: !padre && !n.tabs.length, fn: () => cerrarHoja(n.id) },
      );
      R.menu(b, items, { etiqueta: 'Acciones del panel' });
    }
    function menuAnadir(b, n, reemplazo) {
      const ya = new Set(n.tabs);
      R.menu(b, [{ titulo: reemplazo ? 'Mostrar en este panel' : 'Añadir como pestaña' }, ...Object.values(R.V).map((v) => ({ t: v.t, ico: v.ico, des: ya.has(v.id) && !v.multi, fn: () => { n.tabs.push(v.id); n.act = n.tabs.length - 1; pintar(n); } }))], { etiqueta: 'Ventanas' });
    }
    function menuDivision(b, n) {
      R.menu(b, [
        { titulo: 'División' },
        { t: 'Unir los dos lados (quedan como pestañas)', ico: 'unir', fn: () => unir(n.id, false) },
        { t: 'Mitad y mitad', ico: 'distribucion', fn: () => { n.r = 0.5; pintar(); } },
        { t: n.d === 'col' ? 'Girar: arriba y abajo' : 'Girar: lado a lado', ico: 'girar', des: n.d === 'fila' && soloFilas(), fn: () => { n.d = n.d === 'col' ? 'fila' : 'col'; pintar(); } },
        { t: 'Intercambiar los lados', ico: 'mover', fn: () => { [n.a, n.b] = [n.b, n.a]; n.r = 1 - n.r; pintar(); } },
      ], { etiqueta: 'Opciones de la división' });
    }

    // ---------- Eventos ----------
    raiz.addEventListener('click', (e) => {
      const h = e.target.closest('.r8-m-hoja');
      const ov = e.target.closest('.r8-m-sep .ovalo');
      if (ov) { if (!arrastrado) menuDivision(ov, buscar(ov.closest('.r8-m-sep').dataset.id).n); arrastrado = false; return; }
      if (!h) return;
      const n = buscar(h.dataset.id).n;
      const tab = e.target.closest('[data-tab-i]'), qt = e.target.closest('[data-quitar-tab]'), m = e.target.closest('[data-m]');
      if (qt) { n.tabs.splice(+qt.dataset.quitarTab, 1); n.act = Math.min(n.act, n.tabs.length - 1); return pintar(n); }
      if (tab) { n.act = +tab.dataset.tabI; pintar(); raiz.querySelector(`[data-id="${n.id}"] [data-tab-i="${n.act}"]`)?.focus(); return; }
      if (!m) return;
      const a = m.dataset.m;
      if (a === 'col' || a === 'fila') dividir(n.id, a);
      if (a === 'mas') menuHoja(m, n);
      if (a === 'anadir') menuAnadir(m, n);
      if (a === 'restaurar') { maxi = null; pintar(n); }
    });
    raiz.addEventListener('pointerdown', (e) => {
      const s = e.target.closest('.r8-m-sep');
      if (!s || e.button !== 0) return;
      e.preventDefault();
      const n = buscar(s.dataset.id).n, div = s.parentElement, a = s.previousElementSibling, b = s.nextElementSibling;
      const r = div.getBoundingClientRect(), col = n.d === 'col', tam = col ? r.width : r.height, ini = col ? r.left : r.top;
      const min = (col ? MIN_W * 0.7 : MIN_H * 0.7) / tam, p0 = col ? e.clientX : e.clientY;
      arrastrado = false;
      s.classList.add('activa');
      const mover = (ev) => {
        const p = col ? ev.clientX : ev.clientY;
        if (Math.abs(p - p0) > 3) arrastrado = true;
        n.r = Math.max(min, Math.min(1 - min, (p - ini) / tam));
        a.style.flex = `${n.r} 1 0`; b.style.flex = `${1 - n.r} 1 0`;
      };
      const fin = () => { removeEventListener('pointermove', mover); removeEventListener('pointerup', fin); s.classList.remove('activa'); R.guardar(op.clave, arbol); disponibles(); };
      addEventListener('pointermove', mover); addEventListener('pointerup', fin);
    });
    raiz.addEventListener('dblclick', (e) => {
      const s = e.target.closest('.r8-m-sep');
      if (s && document.documentElement.dataset.dobleDiv !== 'nada') { buscar(s.dataset.id).n.r = 0.5; pintar(); }
    });
    raiz.addEventListener('keydown', (e) => {
      const ov = e.target.closest('.r8-m-sep .ovalo');
      if (ov && /^Arrow/.test(e.key)) {
        e.preventDefault();
        const n = buscar(ov.closest('.r8-m-sep').dataset.id).n;
        n.r = Math.max(0.12, Math.min(0.88, n.r + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) * (e.shiftKey ? 0.08 : 0.02)));
        const s = ov.closest('.r8-m-sep');
        s.previousElementSibling.style.flex = `${n.r} 1 0`; s.nextElementSibling.style.flex = `${1 - n.r} 1 0`;
        R.guardar(op.clave, arbol);
      }
    });
    // Arrastrar una pestaña a otro panel la mueve allí.
    let llevada = null;
    raiz.addEventListener('dragstart', (e) => {
      const t = e.target.closest('[data-tab-i]');
      if (!t) return;
      llevada = { id: t.closest('.r8-m-hoja').dataset.id, i: +t.dataset.tabI };
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', 'pestaña');
      raiz.classList.add('llevando');
    });
    raiz.addEventListener('dragover', (e) => { const h = e.target.closest('.r8-m-hoja'); if (llevada && h) { e.preventDefault(); $$('.r8-m-hoja.destino', raiz).forEach((x) => x !== h && x.classList.remove('destino')); h.classList.add('destino'); } });
    raiz.addEventListener('drop', (e) => {
      const h = e.target.closest('.r8-m-hoja');
      if (!llevada || !h) return;
      e.preventDefault();
      const de = buscar(llevada.id).n, a = buscar(h.dataset.id).n;
      if (de !== a) { const [t] = de.tabs.splice(llevada.i, 1); de.act = Math.max(0, Math.min(de.act, de.tabs.length - 1)); a.tabs.push(t); a.act = a.tabs.length - 1; CB.aviso(`${R.V[t].t} movida a otro panel`); }
      llevada = null;
      pintar();
    });
    raiz.addEventListener('dragend', () => { llevada = null; raiz.classList.remove('llevando'); $$('.destino', raiz).forEach((x) => x.classList.remove('destino')); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && maxi && raiz.offsetParent && !document.querySelector('.r8-pop')) { const m = maxi; maxi = null; pintar(m); } });
    addEventListener('resize', () => raiz.offsetParent && disponibles());
    // El último panel tocado recibe las ventanas que se abren desde fuera.
    let ultima = null;
    const marcar = (e) => { const h = e.target.closest && e.target.closest('.r8-m-hoja'); const r = h && buscar(h.dataset.id); if (r) ultima = r.n; };
    raiz.addEventListener('focusin', marcar);
    raiz.addEventListener('pointerdown', marcar);

    return {
      pintar,
      get arbol() { return arbol; },
      presets: op.presets,
      usar(nombre) { arbol = clonar(op.presets[nombre]); maxi = null; pintar(); },
      guardarMio() { op.presets.mio = clonar(arbol); R.guardar(`${op.clave}-mio`, op.presets.mio); },
      disponibles,
      /** Muestra una ventana: activa su pestaña si ya está; si no, la añade al último panel tocado. */
      mostrar(tipo) {
        const hs = hojas(arbol);
        let h = hs.find((x) => x.tabs.includes(tipo));
        if (h) h.act = h.tabs.indexOf(tipo);
        else { h = ultima && hs.includes(ultima) ? ultima : hs[hs.length - 1]; h.tabs.push(tipo); h.act = h.tabs.length - 1; }
        if (maxi && maxi !== h) maxi = null;
        pintar(h);
      },
    };
  };
})();
