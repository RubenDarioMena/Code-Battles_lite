// R8 · Híbrido — edición real en la ventana de código: un área de texto transparente encima de las
// líneas resaltadas. El texto vive en el motor (CB.juego.programa / ponerPrograma), por unidad y lenguaje.
(function () {
  const CB = window.CB, R = CB.r8, $$ = R.$$;
  const leer = (u) => CB.juego.programa(u, R.lang);
  const sangria = () => (R.lang === 'js' ? '  ' : '    ');

  function pintar(cod) {
    const p = cod.querySelector('.v-pintado');
    p.dataset.codigo = R.lang;
    p.dataset.codigoUnidad = cod.dataset.unidad;
    p.innerHTML = CB.codigoHTML(R.lang, cod.dataset.unidad);
  }
  /** Coloca el área de texto justo sobre la columna del código. */
  function medir(cod) {
    const ta = cod.querySelector('.v-edicion'), p = cod.querySelector('.v-pintado'), cont = cod.querySelector('.v-lineas');
    const code = p.querySelector('.ln code');
    if (!ta || !code) return;
    const izq = code.getBoundingClientRect().left - p.getBoundingClientRect().left;
    ta.style.left = `${izq}px`;
    ta.style.top = `${p.offsetTop}px`;
    ta.style.height = `${p.scrollHeight}px`;
    ta.style.width = `${Math.max(p.scrollWidth, cont.clientWidth) - izq}px`;
  }
  function lineaDe(ta) { return ta.value.slice(0, ta.selectionStart).split('\n').length; }
  function marcarCursor(cod, n) {
    $$('.ln.cursor', cod).forEach((l) => l.classList.remove('cursor'));
    cod.querySelector(`.ln[data-linea="${n}"]`)?.classList.add('cursor');
    CB.emitir('r8-cursor', n);
  }

  /** Repinta las ventanas de código (de una unidad o todas) desde el texto del motor. */
  function sincronizar(unidad, salvo) {
    $$('.v-cod').forEach((cod) => {
      if (unidad && cod.dataset.unidad !== unidad) return;
      const ta = cod.querySelector('.v-edicion'), t = leer(cod.dataset.unidad);
      if (ta && ta !== salvo && ta.value !== t) ta.value = t;
      const cur = cod.querySelector('.ln.cursor');
      const n = cur ? +cur.dataset.linea : 1;
      pintar(cod);
      cod.querySelector(`.ln[data-linea="${n}"]`)?.classList.add('cursor');
      medir(cod);
    });
    if (CB.repintarSim) CB.repintarSim();
  }

  function montar(cod, u) {
    cod.dataset.unidad = u;
    const ta = cod.querySelector('.v-edicion');
    ta.value = leer(u);
    pintar(cod);
    requestAnimationFrame(() => medir(cod));
    new ResizeObserver(() => medir(cod)).observe(cod.querySelector('.v-lineas'));
    const cambiar = () => {
      CB.juego.ponerPrograma(cod.dataset.unidad, R.lang, ta.value);
      sincronizar(cod.dataset.unidad, ta);
      marcarCursor(cod, lineaDe(ta));
    };
    ta.addEventListener('input', cambiar);
    ['keyup', 'click', 'select', 'focus'].forEach((ev) => ta.addEventListener(ev, () => marcarCursor(cod, lineaDe(ta))));
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        document.execCommand('insertText', false, sangria());
      } else if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        // Mantiene la sangría y entra un nivel después de «{» o «:».
        const antes = ta.value.slice(0, ta.selectionStart), linea = antes.slice(antes.lastIndexOf('\n') + 1);
        const ind = linea.match(/^\s*/)[0] + (/[{:]\s*$/.test(linea) ? sangria() : '');
        e.preventDefault();
        document.execCommand('insertText', false, `\n${ind}`);
      }
    });
  }

  /** Pone el cursor del área de texto al final de la línea `n` (tras insertar desde la botonera). */
  function irALinea(cod, n) {
    const ta = cod.querySelector('.v-edicion');
    if (!ta) return;
    const ls = ta.value.split('\n'), fin = ls.slice(0, n).join('\n').length;
    ta.setSelectionRange(fin, fin);
    marcarCursor(cod, n);
  }

  R.editor = { montar, sincronizar, irALinea, medir };
  // «Aplicar la idea» de la maqueta cambia el programa por dentro: se vuelve a leer.
  CB.escuchar('sim', ({ motivo }) => { if (motivo === 'programa') sincronizar(); });
  addEventListener('resize', () => $$('.v-cod').forEach(medir));
})();
