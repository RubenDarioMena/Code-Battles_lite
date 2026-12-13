// R8 · Híbrido — vista de mapa: cada ventana flota, se ancla a una de las cuatro barras
// (arriba, abajo, izquierda, derecha) o se convierte en un botón que se despliega.
// Arrastrar la cabecera mueve; cerca de un borde ancla; sobre una barra la vuelve botón.
(function () {
  const CB = window.CB, R = CB.r8, $$ = R.$$, ico = R.ico;
  const LADOS = ['arriba', 'abajo', 'izq', 'der'];
  const LADO_TXT = { arriba: 'arriba', abajo: 'abajo', izq: 'a la izquierda', der: 'a la derecha' };
  const BARRA_TXT = { arriba: 'la barra superior', abajo: 'la barra inferior', izq: 'el lateral izquierdo', der: 'el lateral derecho' };
  const TAM_DEF = { arriba: 150, abajo: 210, izq: 300, der: 460 };
  const ESCALA = { compacto: 0.85, normal: 1, amplio: 1.2 };
  const escala = () => ESCALA[document.documentElement.dataset.tamVentanas] || 1;

  R.crearEscena = function (raiz, op) {
    const $ = (s) => raiz.querySelector(s);
    const capa = $('.r8-flota'), centro = $('.r8-centro'), marca = $('.r8-objetivo');
    const dock = {}, botones = {};
    LADOS.forEach((l) => { dock[l] = $(`[data-dock="${l}"]`); botones[l] = $(`[data-botones="${l}"]`); });
    const clonar = (o) => JSON.parse(JSON.stringify(o));
    let st = R.cargar(op.clave) || clonar(op.presets[op.inicial]);
    let desp = null, z = 20;
    normalizar();

    function normalizar() {
      st.tam = Object.assign({}, TAM_DEF, st.tam || {});
      st.sig = st.sig || 1;
      st.ventanas = st.ventanas.filter((v) => R.V[v.tipo]);
      st.ventanas.forEach((v) => { if (!v.id) v.id = `w${st.sig++}`; });
    }
    const guardar = () => R.guardar(op.clave, st);
    const buscar = (id) => st.ventanas.find((v) => v.id === id);
    const def = (v) => ({ w: Math.round(R.V[v.tipo].w * escala()), h: Math.round(R.V[v.tipo].h * escala()) });
    const elDe = (v) => raiz.querySelector(`.r8-ven[data-ven="${v.id}"]`);

    function resolver(v, W, H) {
      if (!v.w) Object.assign(v, def(v));
      if (W && v.x != null && v.x <= 1) v.x = Math.round(v.x * W - (v.x > 0.5 ? v.w : 0));
      if (H && v.y != null && v.y <= 1) v.y = Math.round(v.y * H - (v.y > 0.5 ? v.h : 0));
      if (v.x == null) cascada(v, W, H);
      limitar(v, W, H);
    }
    function limitar(v, W = raiz.clientWidth, H = raiz.clientHeight) {
      if (!W || v.x <= 1) return;
      v.w = Math.min(v.w, W - 16); v.h = Math.min(v.h, H - 16);
      v.x = Math.max(4, Math.min(v.x, W - 90)); v.y = Math.max(4, Math.min(v.y, H - 44));
    }
    function cascada(v, W, H) {
      const k = st.ventanas.filter((x) => x.modo === 'flota').length % 6;
      v.x = Math.round((W || 1200) * 0.3) + k * 30; v.y = 90 + k * 30;
    }

    // ---------- Pintar ----------
    function pintar() {
      cerrarDesp();
      capa.replaceChildren();
      const W = raiz.clientWidth, H = raiz.clientHeight;
      LADOS.forEach((l) => {
        dock[l].replaceChildren(); botones[l].replaceChildren();
        const anc = st.ventanas.filter((v) => v.modo === 'ancla' && v.lado === l);
        raiz.style.setProperty(`--dock-${l}`, `${anc.length ? st.tam[l] : 0}px`);
        raiz.toggleAttribute(`data-dock-${l}`, anc.length > 0);
        anc.forEach((v, i) => { if (i) dock[l].append(separador(l, anc[i - 1], v)); dock[l].append(ventana(v)); });
        const bts = st.ventanas.filter((v) => v.modo === 'boton' && v.lado === l);
        bts.forEach((v) => botones[l].append(chip(v)));
        raiz.toggleAttribute(`data-rail-${l}`, bts.length > 0);
      });
      st.ventanas.filter((v) => v.modo === 'flota').forEach((v) => { resolver(v, W, H); capa.append(ventana(v)); });
      // Las ventanas se pintan fuera de la página: ya dentro, se les aplica la barra y la simulación.
      R.aplicarBarra();
      if (CB.repintarSim) CB.repintarSim();
      if (W) guardar();
      CB.emitir('r8-escena', api);
    }
    function ventana(v) {
      const t = R.V[v.tipo];
      const s = document.createElement('section');
      s.className = 'r8-ven';
      s.dataset.ven = v.id;
      s.dataset.modo = v.modo;
      s.tabIndex = -1;
      s.setAttribute('aria-label', t.t);
      s.innerHTML = `<header class="r8-cab"><span class="r8-cab-ico">${ico(t.ico)}</span><h2>${t.t}${v.unidad ? ` <small class="mono">${v.unidad}</small>` : ''}</h2>
        <button type="button" class="bi" data-acc="colocar" aria-haspopup="menu" aria-label="Colocar ${t.t}: flotar, anclar o botón" title="Colocar: flotar, anclar o botón">${ico('anclar')}</button>
        <button type="button" class="bi" data-acc="boton" aria-label="Convertir ${t.t} en botón" title="Hacer botón">${ico('boton')}</button>
        <button type="button" class="bi" data-acc="cerrar" aria-label="Cerrar ${t.t}" title="Cerrar">${ico('cerrar')}</button></header>
        <div class="r8-cuerpo"></div>${v.modo === 'flota' ? '<span class="r8-tam" title="Arrastra para cambiar el tamaño"></span>' : ''}`;
      if (v.modo === 'flota') Object.assign(s.style, { left: `${v.x}px`, top: `${v.y}px`, width: `${v.w}px`, height: `${v.h}px`, zIndex: ++z });
      else s.style.flex = `${v.peso || 1} 1 0`;
      R.construir(v.tipo, s.querySelector('.r8-cuerpo'), v);
      return s;
    }
    function chip(v) {
      const t = R.V[v.tipo];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'r8-chip';
      b.dataset.ven = v.id;
      b.setAttribute('aria-haspopup', 'dialog');
      b.setAttribute('aria-expanded', 'false');
      b.title = `${t.t}: clic para desplegar · arrastra para sacarla · clic derecho para colocarla`;
      b.innerHTML = `${ico(t.ico)}<span>${t.t}${v.unidad ? ` ${v.unidad}` : ''}</span>`;
      return b;
    }
    function separador(l, a, b) {
      const s = document.createElement('div');
      s.className = `r8-sep ${l === 'izq' || l === 'der' ? 'fila' : 'col'}`;
      s.dataset.a = a.id;
      s.dataset.b = b.id;
      s.innerHTML = `<button type="button" class="ovalo" aria-label="Reparto entre ${R.V[a.tipo].t} y ${R.V[b.tipo].t}: arrastra o usa las flechas" title="Arrastra para repartir · doble clic: igualar"><span>⠿</span></button>`;
      return s;
    }

    // ---------- Cambiar de sitio ----------
    function colocarEn(v, modo, lado, sinAviso) {
      cerrarDesp();
      v.modo = modo;
      if (lado) v.lado = lado;
      st.ventanas = st.ventanas.filter((x) => x !== v).concat(v);
      if (modo === 'flota' && v.x == null) cascada(v, raiz.clientWidth, raiz.clientHeight);
      pintar();
      if (!sinAviso) CB.aviso(modo === 'flota' ? `${R.V[v.tipo].t} flota` : modo === 'ancla' ? `${R.V[v.tipo].t} anclada ${LADO_TXT[v.lado]}` : `${R.V[v.tipo].t} es un botón en ${BARRA_TXT[v.lado]}`);
      const el = modo === 'boton' ? raiz.querySelector(`.r8-chip[data-ven="${v.id}"]`) : elDe(v);
      if (el) el.focus({ preventScroll: true });
    }
    function itemsColocar(v) {
      const t = R.V[v.tipo];
      return [
        { titulo: `Colocar ${t.t}` },
        { t: 'Flotar', ico: 'mover', on: v.modo === 'flota', fn: () => colocarEn(v, 'flota') },
        { sep: true },
        ...LADOS.map((l) => ({ t: `Anclar ${LADO_TXT[l]}`, ico: 'anclar', on: v.modo === 'ancla' && v.lado === l, fn: () => colocarEn(v, 'ancla', l) })),
        { sep: true },
        ...LADOS.map((l) => ({ t: `Botón en ${BARRA_TXT[l]}`, ico: 'boton', on: v.modo === 'boton' && v.lado === l, fn: () => colocarEn(v, 'boton', l) })),
        { sep: true },
        { t: 'Ajustar al contenido', ico: 'maxi', des: v.modo !== 'flota', nota: 'Solo flotando', fn: () => ajustar(v) },
        t.multi ? { t: 'Abrir otra igual', ico: 'mas', fn: () => abrir(v.tipo, { unidad: v.unidad, nueva: true }) } : null,
        { t: 'Cerrar', ico: 'cerrar', fn: () => cerrar(v) },
      ].filter(Boolean);
    }
    function ajustar(v) {
      const el = elDe(v);
      if (!el) return;
      const cuerpo = el.querySelector('.v-caja');
      v.h = Math.min(raiz.clientHeight - 20, Math.max(120, cuerpo.scrollHeight + 46));
      el.style.height = `${v.h}px`;
      guardar();
    }
    function cerrar(v) {
      st.ventanas = st.ventanas.filter((x) => x !== v);
      pintar();
      CB.aviso(`${R.V[v.tipo].t} cerrada · ábrela otra vez desde «＋ Ventanas»`);
      const sig = raiz.querySelector('[data-lanzador]');
      if (sig) sig.focus({ preventScroll: true });
    }
    function abrir(tipo, extra = {}) {
      const t = R.V[tipo];
      const ya = st.ventanas.find((v) => v.tipo === tipo && (!t.multi || (extra.unidad && v.unidad === extra.unidad) || (!extra.nueva && !extra.unidad)));
      if (ya && !extra.nueva) return mostrar(ya);
      const modo = document.documentElement.dataset.abrirComo || 'flota';
      const v = { id: `w${st.sig++}`, tipo, modo, lado: modo === 'ancla' ? 'der' : 'arriba' };
      if (extra.unidad) v.unidad = extra.unidad;
      Object.assign(v, def(v));
      if (modo === 'flota') cascada(v, raiz.clientWidth, raiz.clientHeight);
      st.ventanas.push(v);
      pintar();
      mostrar(v);
    }
    function mostrar(v) {
      if (v.modo === 'boton') return abrirDesp(v);
      const el = elDe(v);
      if (!el) return;
      if (v.modo === 'flota') el.style.zIndex = ++z;
      el.classList.remove('destello'); void el.offsetWidth; el.classList.add('destello');
      el.focus({ preventScroll: true });
    }

    // ---------- Desplegable (ventana convertida en botón) ----------
    function abrirDesp(v) {
      if (desp && desp.id === v.id) return cerrarDesp(true);
      cerrarDesp();
      const ch = raiz.querySelector(`.r8-chip[data-ven="${v.id}"]`);
      const t = R.V[v.tipo];
      const d = document.createElement('section');
      d.className = 'r8-desp';
      d.dataset.ven = v.id;
      d.tabIndex = -1;
      d.setAttribute('role', 'dialog');
      d.setAttribute('aria-label', t.t);
      d.innerHTML = `<header class="r8-cab"><span class="r8-cab-ico">${ico(t.ico)}</span><h2>${t.t}</h2>
        <button type="button" class="bi" data-acc="flotar" aria-label="Sacar ${t.t} a una ventana flotante" title="Flotar">${ico('mover')}</button>
        <button type="button" class="bi" data-acc="colocar" aria-haspopup="menu" aria-label="Colocar ${t.t}" title="Colocar">${ico('anclar')}</button>
        <button type="button" class="bi" data-acc="cerrar-desp" aria-label="Plegar ${t.t}" title="Plegar">${ico('cerrar')}</button></header><div class="r8-cuerpo"></div>`;
      const d0 = def(v);
      d.style.width = `${Math.min(d0.w, innerWidth - 16)}px`;
      d.style.height = `${Math.min(d0.h, innerHeight - 110)}px`;
      raiz.append(d);
      R.construir(v.tipo, d.querySelector('.r8-cuerpo'), v);
      if (ch) { R.colocarCerca(d, ch, { abajo: 'arriba', izq: 'derecha', der: 'izquierda' }[v.lado]); ch.setAttribute('aria-expanded', 'true'); ch.classList.add('on'); }
      desp = { id: v.id, el: d, chip: ch };
      d.focus({ preventScroll: true });
    }
    function cerrarDesp(devolver) {
      if (!desp) return;
      const { el, chip: ch } = desp;
      desp = null;
      el.remove();
      if (ch) { ch.setAttribute('aria-expanded', 'false'); ch.classList.remove('on'); if (devolver) ch.focus({ preventScroll: true }); }
    }
    document.addEventListener('pointerdown', (e) => {
      if (desp && !desp.el.contains(e.target) && !(desp.chip && desp.chip.contains(e.target)) && !e.target.closest('.r8-pop')) cerrarDesp();
    }, true);
    raiz.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && desp && desp.el.contains(e.target)) { e.stopPropagation(); cerrarDesp(true); }
    });

    // ---------- Clics ----------
    raiz.addEventListener('click', (e) => {
      const ch = e.target.closest('.r8-chip');
      if (ch && raiz.contains(ch)) return abrirDesp(buscar(ch.dataset.ven));
      const b = e.target.closest('[data-acc]');
      if (!b) return;
      const v = buscar(b.closest('[data-ven]').dataset.ven);
      if (!v) return;
      const a = b.dataset.acc;
      if (a === 'colocar') R.menu(b, itemsColocar(v), { etiqueta: `Colocar ${R.V[v.tipo].t}` });
      if (a === 'boton') colocarEn(v, 'boton', v.modo === 'ancla' ? v.lado : 'arriba');
      if (a === 'cerrar') cerrar(v);
      if (a === 'cerrar-desp') cerrarDesp(true);
      if (a === 'flotar') { const r = desp.el.getBoundingClientRect(), r0 = raiz.getBoundingClientRect(); Object.assign(v, { x: r.left - r0.left, y: r.top - r0.top }); colocarEn(v, 'flota'); }
    });
    raiz.addEventListener('contextmenu', (e) => {
      const ch = e.target.closest('.r8-chip');
      if (ch) { e.preventDefault(); R.menu(ch, itemsColocar(buscar(ch.dataset.ven))); }
    });

    // ---------- Arrastrar: mover, desanclar, anclar o volver botón ----------
    raiz.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const tam = e.target.closest('.r8-tam');
      if (tam) return redimensionar(e, buscar(tam.closest('[data-ven]').dataset.ven));
      const sep = e.target.closest('.r8-sep');
      if (sep) return repartir(e, sep);
      const borde = e.target.closest('.r8-borde');
      if (borde) return bordear(e, borde.dataset.lado);
      const cab = e.target.closest('.r8-cab');
      const ch = e.target.closest('.r8-chip');
      if ((cab && !e.target.closest('button')) || ch) arrastrar(e, buscar((cab || ch).closest('[data-ven]').dataset.ven), !!cab);
    });
    function objetivoEn(x, y) {
      const dentro = (el) => { if (!el || !el.getClientRects().length) return false; const r = el.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
      if (dentro($('.r8-barra-sup'))) return { modo: 'boton', lado: 'arriba' };
      if (dentro($('.r8-barra-inf'))) return { modo: 'boton', lado: 'abajo' };
      if (dentro($('[data-rail="izq"]'))) return { modo: 'boton', lado: 'izq' };
      if (dentro($('[data-rail="der"]'))) return { modo: 'boton', lado: 'der' };
      const c = centro.getBoundingClientRect();
      if (x < c.left + 28 && !raiz.hasAttribute('data-rail-izq')) return { modo: 'boton', lado: 'izq' };
      if (x > c.right - 28 && !raiz.hasAttribute('data-rail-der')) return { modo: 'boton', lado: 'der' };
      if (x < c.left + 90) return { modo: 'ancla', lado: 'izq' };
      if (x > c.right - 90) return { modo: 'ancla', lado: 'der' };
      if (y < c.top + 70) return { modo: 'ancla', lado: 'arriba' };
      if (y > c.bottom - 70) return { modo: 'ancla', lado: 'abajo' };
      return null;
    }
    function pintarObjetivo(o) {
      marca.hidden = !o;
      if (!o) return;
      const r0 = raiz.getBoundingClientRect(), c = centro.getBoundingClientRect();
      let r;
      if (o.modo === 'ancla') {
        const t = Math.min(st.tam[o.lado], (o.lado === 'izq' || o.lado === 'der' ? c.width : c.height) * 0.45);
        r = { izq: [c.left, c.top, t, c.height], der: [c.right - t, c.top, t, c.height], arriba: [c.left, c.top, c.width, t], abajo: [c.left, c.bottom - t, c.width, t] }[o.lado];
      } else {
        const el = { arriba: $('.r8-barra-sup'), abajo: $('.r8-barra-inf'), izq: $('[data-rail="izq"]'), der: $('[data-rail="der"]') }[o.lado];
        const b = el && el.getClientRects().length ? el.getBoundingClientRect() : null;
        r = b && b.width > 4 ? [b.left, b.top, b.width, b.height] : o.lado === 'izq' ? [c.left, c.top, 48, c.height] : [c.right - 48, c.top, 48, c.height];
      }
      Object.assign(marca.style, { left: `${r[0] - r0.left}px`, top: `${r[1] - r0.top}px`, width: `${r[2]}px`, height: `${r[3]}px` });
      marca.dataset.modo = o.modo;
      marca.textContent = o.modo === 'ancla' ? `Anclar ${LADO_TXT[o.lado]}` : `Botón en ${BARRA_TXT[o.lado]}`;
    }
    function arrastrar(e, v, esCabecera) {
      if (!v) return;
      if (esCabecera) e.preventDefault();
      const r0 = raiz.getBoundingClientRect();
      const x0 = e.clientX, y0 = e.clientY;
      let el = v.modo === 'flota' ? elDe(v) : null;
      let dx = el ? x0 - el.getBoundingClientRect().left : 60, dy = el ? y0 - el.getBoundingClientRect().top : 16;
      let activo = false, objetivo = null;
      if (el) el.style.zIndex = ++z;
      const mover = (ev) => {
        if (!activo) {
          if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return;
          activo = true;
          if (v.modo !== 'flota') { if (!v.w) Object.assign(v, def(v)); v.modo = 'flota'; dx = Math.min(dx, v.w - 60); pintar(); el = elDe(v); }
          raiz.classList.add('r8-arrastrando');
        }
        v.x = ev.clientX - r0.left - dx; v.y = ev.clientY - r0.top - dy;
        el.style.left = `${v.x}px`; el.style.top = `${v.y}px`;
        objetivo = objetivoEn(ev.clientX, ev.clientY);
        pintarObjetivo(objetivo);
      };
      const fin = () => {
        removeEventListener('pointermove', mover); removeEventListener('pointerup', fin); removeEventListener('pointercancel', fin);
        raiz.classList.remove('r8-arrastrando');
        pintarObjetivo(null);
        if (!activo) return;
        if (objetivo) colocarEn(v, objetivo.modo, objetivo.lado);
        else { limitar(v); Object.assign(el.style, { left: `${v.x}px`, top: `${v.y}px` }); guardar(); }
      };
      addEventListener('pointermove', mover); addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
    }
    function redimensionar(e, v) {
      e.preventDefault();
      const el = elDe(v), x0 = e.clientX, y0 = e.clientY, w0 = v.w, h0 = v.h;
      const mover = (ev) => { v.w = Math.max(220, w0 + ev.clientX - x0); v.h = Math.max(120, h0 + ev.clientY - y0); el.style.width = `${v.w}px`; el.style.height = `${v.h}px`; };
      const fin = () => { removeEventListener('pointermove', mover); removeEventListener('pointerup', fin); limitar(v); guardar(); };
      addEventListener('pointermove', mover); addEventListener('pointerup', fin);
    }
    function pesos(sep, delta, total) {
      const a = buscar(sep.dataset.a), b = buscar(sep.dataset.b);
      const ea = elDe(a), eb = elDe(b), fila = sep.classList.contains('fila');
      const ta = fila ? ea.offsetHeight : ea.offsetWidth, tb = fila ? eb.offsetHeight : eb.offsetWidth;
      const suma = (a.peso || 1) + (b.peso || 1), px = ta + tb;
      const na = Math.max(80, Math.min(px - 80, (total != null ? total : ta) + delta));
      a.peso = (suma * na) / px; b.peso = suma - a.peso;
      ea.style.flex = `${a.peso} 1 0`; eb.style.flex = `${b.peso} 1 0`;
      return ta;
    }
    function repartir(e, sep) {
      e.preventDefault();
      const fila = sep.classList.contains('fila'), p0 = fila ? e.clientY : e.clientX;
      let base = null;
      const mover = (ev) => { const d = (fila ? ev.clientY : ev.clientX) - p0; if (base == null) base = pesos(sep, 0); pesos(sep, d, base); };
      const fin = () => { removeEventListener('pointermove', mover); removeEventListener('pointerup', fin); guardar(); };
      addEventListener('pointermove', mover); addEventListener('pointerup', fin);
    }
    function bordear(e, l) {
      e.preventDefault();
      const d = dock[l].getBoundingClientRect();
      const mover = (ev) => {
        const v = { izq: ev.clientX - d.left, der: d.right - ev.clientX, arriba: ev.clientY - d.top, abajo: d.bottom - ev.clientY }[l];
        tamDock(l, v);
      };
      const fin = () => { removeEventListener('pointermove', mover); removeEventListener('pointerup', fin); guardar(); };
      addEventListener('pointermove', mover); addEventListener('pointerup', fin);
    }
    function tamDock(l, v) {
      const max = (l === 'izq' || l === 'der' ? raiz.clientWidth : raiz.clientHeight) * 0.6;
      st.tam[l] = Math.round(Math.max(l === 'arriba' || l === 'abajo' ? 90 : 200, Math.min(max, v)));
      raiz.style.setProperty(`--dock-${l}`, `${st.tam[l]}px`);
    }
    raiz.addEventListener('keydown', (e) => {
      const ov = e.target.closest('.ovalo');
      if (!ov || !/^Arrow/.test(e.key)) return;
      e.preventDefault();
      const paso = e.shiftKey ? 72 : 24, signo = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
      const sep = ov.closest('.r8-sep'), borde = ov.closest('.r8-borde');
      if (sep) pesos(sep, signo * paso);
      if (borde) { const l = borde.dataset.lado; tamDock(l, st.tam[l] + signo * paso * (l === 'der' || l === 'abajo' ? -1 : 1)); }
      guardar();
    });
    raiz.addEventListener('dblclick', (e) => {
      const sep = e.target.closest('.r8-sep'), borde = e.target.closest('.r8-borde'), cab = e.target.closest('.r8-ven .r8-cab');
      if (sep) { buscar(sep.dataset.a).peso = 1; buscar(sep.dataset.b).peso = 1; pintar(); }
      if (borde) { tamDock(borde.dataset.lado, TAM_DEF[borde.dataset.lado]); guardar(); }
      if (cab && !e.target.closest('button')) ajustar(buscar(cab.closest('[data-ven]').dataset.ven));
    });
    addEventListener('resize', () => { if (raiz.clientWidth) st.ventanas.filter((v) => v.modo === 'flota').forEach((v) => { limitar(v); const el = elDe(v); if (el) Object.assign(el.style, { left: `${v.x}px`, top: `${v.y}px`, width: `${v.w}px`, height: `${v.h}px` }); }); });
    CB.escuchar('r8-guardar', guardar);

    const api = {
      raiz, abrir, pintar, mostrar, cerrarDesp,
      get st() { return st; },
      presets: op.presets,
      usar(nombre) { st = clonar(op.presets[nombre]); normalizar(); pintar(); },
      guardarMio() { op.presets.mio = clonar(st); R.guardar(`${op.clave}-mio`, op.presets.mio); },
      abierta: (tipo) => st.ventanas.find((v) => v.tipo === tipo),
    };
    const mio = R.cargar(`${op.clave}-mio`);
    if (mio) op.presets.mio = mio;
    return api;
  };
})();
