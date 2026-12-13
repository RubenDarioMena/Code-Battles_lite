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
})();
