// R8 · Híbrido — catálogo de ventanas. Cada tipo sabe pintarse dentro de cualquier contenedor:
// una ventana flotante, anclada, un desplegable, un panel del mosaico o una hoja del teléfono.
(function () {
  const CB = window.CB, R = CB.r8, D = CB.datos, P = CB.planta;
  const $$ = R.$$, esc = R.esc, ico = R.ico;
  const V = (R.V = {});
  let n = 0;
  const nid = (p) => `${p}-${++n}`;
  function tipo(id, meta, crear) { V[id] = Object.assign({ id, crear }, meta); }

  /** Pinta un tipo de ventana en `el` y aplica el estado actual de la simulación. */
  R.construir = function (t, el, inst = {}) {
    const v = V[t];
    // Caja nueva cada vez: los oyentes de la ventana anterior se van con ella.
    const caja = document.createElement('div');
    caja.className = 'v-caja';
    caja.dataset.tipoVentana = t;
    el.replaceChildren(caja);
    if (!v) return (caja.innerHTML = '<p class="v-nota">Ventana desconocida.</p>');
    v.crear(caja, inst);
    R.aplicarBarra();
    if (CB.repintarSim) CB.repintarSim();
  };

  // ---------- Código: barra modular (grupos que se muestran u ocultan) ----------
  const GRUPOS = [['ejecutar', 'Ejecutar y revisar'], ['unidad', 'Programa de…'], ['edicion', 'Edición'], ['vista', 'Lenguaje, letra y sin teclado'], ['simbolos', 'Tira de signos (abajo)'], ['lecturas', 'Lecturas en vivo (abajo)'], ['botonera', 'Botonera de órdenes (abajo)']];
  R.GRUPOS = GRUPOS;
  R.barra = Object.assign({ ejecutar: 1, unidad: 1, edicion: 1, vista: 1, simbolos: 1, lecturas: 0, botonera: 1 }, R.cargar('cbl-proto-r8-barra', {}));
  R.aplicarBarra = () => $$('.v-cod').forEach((c) => GRUPOS.forEach(([g]) => $$(`[data-grupo="${g}"]`, c).forEach((x) => (x.hidden = !R.barra[g]))));
  R.cambiarGrupo = (g, on) => { R.barra[g] = on ? 1 : 0; R.guardar('cbl-proto-r8-barra', R.barra); R.aplicarBarra(); CB.emitir('r8-barra'); };
  R.menuBarra = (b) => R.menu(b, [{ titulo: 'Qué muestra la barra del código' }, ...GRUPOS.map(([g, t]) => ({ t, ico: R.barra[g] ? 'ok' : null, on: !!R.barra[g], fn: () => R.cambiarGrupo(g, !R.barra[g]) }))], { etiqueta: 'Barra del código' });
  // Letra, «sin teclado» y lenguaje son ajustes de proto.js (se guardan y se restablecen con los demás).
  R.letra = 14;
  R.sinTeclado = false;
  CB.escuchar('ajuste', ({ nombre, valor }) => {
    if (nombre === 'letra-codigo') R.letra = +valor;
    if (nombre === 'sin-teclado') { R.sinTeclado = valor === 'si'; $$('.v-cod').forEach((x) => x.classList.toggle('sin-teclado', R.sinTeclado)); $$('[data-teclado]').forEach((b) => b.setAttribute('aria-pressed', R.sinTeclado)); }
    if (nombre === 'lenguaje') ponerLang(valor === 'bloques' ? 'seudo' : valor);
  });
  function ponerLang(l) {
    if (!CB.puerto.admite(l)) l = 'js'; // p. ej. War no ejecuta seudocódigo
    R.lang = l;
    if (CB.juego && CB.juego.usarLenguaje) CB.juego.usarLenguaje(l);
    $$('.v-cod [data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === l));
    R.editor.sincronizar();
  }
  // Cortar, copiar y pegar solo se ven sin teclado: con teclado están Ctrl+X, C y V.
  const ED = [['deshacer', 'Deshacer'], ['rehacer', 'Rehacer'], ['cortar', 'Cortar', 1], ['copiar', 'Copiar', 1], ['pegar', 'Pegar', 1], ['subir', 'Subir línea'], ['bajar', 'Bajar línea'], ['sangrar', 'Sangrar'], ['comentar', 'Comentar']];
  // Un motor que ejecuta programas solo deja programar sus propias máquinas (escenario.maquinas).
  const delMotor = () => { const j = CB.juego || {}; return (j.capacidades || {}).ejecutaProgramas && j.escenario && j.escenario.maquinas; };
  const programables = () => (delMotor() || P.maquinas).filter((m) => m.prog);
  let cursor = 1;
  CB.escuchar('r8-cursor', (n) => (cursor = n));

  tipo('codigo', { t: 'Código', ico: 'codigo', w: 500, h: 500, multi: true, grupo: 'Juego', desc: 'Editor con barra modular: ejecutar, edición, lenguaje, signos y lecturas.' }, (el, inst) => {
    const u = inst.unidad || (R.sel.find((id) => programables().some((m) => m.id === id))) || (programables()[0] || {}).id || 'VEH-01';
    el.innerHTML = `<div class="v-cod${R.sinTeclado ? ' sin-teclado' : ''}">
      <div class="v-barra" role="toolbar" aria-label="Acciones del código">
        <div class="grupo" data-grupo="ejecutar"><button type="button" class="bt primario" data-sim="iniciar" data-ver-sim="parado fin">${ico('play')}<span>Ejecutar</span></button><button type="button" class="bt rojo" data-sim="detener" data-ver-sim="corriendo pausa">${ico('stop')}<span>Detener</span></button><button type="button" class="bi" data-sim="paso" title="Revisar paso a paso" aria-label="Revisar paso a paso">${ico('revisar')}</button></div>
        <div class="grupo" data-grupo="unidad"><select class="sel" aria-label="Programa de">${programables().map((m) => `<option value="${m.id}"${m.id === u ? ' selected' : ''}>${m.id} · ${m.prog}</option>`).join('')}</select></div>
        <div class="grupo" data-grupo="edicion">${ED.map(([i, t, st]) => `<button type="button" class="bi${st ? ' solo-st' : ''}" data-ed="${t}" title="${t}" aria-label="${t}">${ico(i)}</button>`).join('')}</div>
        <div class="cola"><div class="grupo" data-grupo="vista"><div class="seg" role="group" aria-label="Lenguaje">${[['js', 'JS'], ['py', 'Py'], ['seudo', 'Seudo']].map(([l, t]) => `<button type="button" data-lang="${l}" class="${l === R.lang ? 'on' : ''}"${CB.puerto.admite(l) ? '' : ' hidden'}>${t}</button>`).join('')}</div>
          <button type="button" class="bi txt" data-letra="-1" aria-label="Letra más pequeña">A−</button><button type="button" class="bi txt" data-letra="1" aria-label="Letra más grande">A+</button>
          <button type="button" class="bi" data-teclado aria-pressed="${R.sinTeclado}" title="Modo sin teclado: signos en dos líneas, letra y modo ratón">${ico('teclado')}</button></div>
          <button type="button" class="bi" data-barra-menu aria-label="Personalizar la barra del código" title="Personalizar la barra" aria-haspopup="menu">${ico('ajustes')}</button></div>
      </div>
      <div class="v-lineas mono"><div class="v-pintado" data-codigo="${R.lang}" data-codigo-unidad="${u}" aria-hidden="true"></div><textarea class="v-edicion" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-label="Programa de ${u}"></textarea></div>
      <div class="v-bot8" data-grupo="botonera"></div>
      <div class="v-tira" data-grupo="simbolos"><div class="signos">${P.simbolos.map((s) => `<button type="button" class="signo mono" data-signo="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <div class="extra"><label>Letra <select class="sel">${P.letras.map((f) => `<option>${f}</option>`).join('')}</select></label><label class="fila"><input type="checkbox" data-raton> Modo ratón</label></div></div>
      <div class="v-tira lect mono" data-grupo="lecturas"><span>${CB.juego && CB.juego.id === 'war' ? 'missiles' : 'hp'} <b data-sim-txt="u:${u}:vida">—</b></span><span>state <b data-sim-txt="u:${u}:estado"></b></span><span>línea <b data-sim-txt="linea">—</b></span><span>t <b data-sim-txt="t">0:00</b></span></div>
    </div>`;
    const c = el.firstElementChild;
    R.editor.montar(c, u);
    c.querySelector(`.ln[data-linea="${cursor}"]`)?.classList.add('cursor');
    R.botonera.montar(c, u);
    c.addEventListener('click', (e) => {
      const t = e.target;
      const ln = t.closest('.ln');
      if (ln) { $$('.ln.cursor').forEach((l) => l.classList.remove('cursor')); $$(`.ln[data-linea="${(cursor = +ln.dataset.linea)}"]`).forEach((l) => l.classList.add('cursor')); }
      const ed = t.closest('[data-ed]');
      if (ed && !(ed.dataset.ed === 'Deshacer' && R.botonera.deshacer())) CB.aviso(`${ed.dataset.ed} · línea ${cursor}`);
      const lg = t.closest('[data-lang]');
      if (lg) CB.ajuste('lenguaje', lg.dataset.lang);
      const le = t.closest('[data-letra]');
      if (le) CB.ajuste('letra-codigo', String(Math.max(11, Math.min(22, R.letra + +le.dataset.letra))));
      if (t.closest('[data-teclado]')) CB.ajuste('sin-teclado', R.sinTeclado ? 'no' : 'si');
      const sg = t.closest('[data-signo]');
      if (sg) CB.aviso(`Insertado «${sg.dataset.signo}» en la línea ${cursor}`);
      const bm = t.closest('[data-barra-menu]');
      if (bm) R.menuBarra(bm);
    });
    c.querySelector('[data-grupo="unidad"] select').addEventListener('change', (e) => {
      const id = e.target.value;
      inst.unidad = id;
      c.querySelector('.v-edicion').setAttribute('aria-label', `Programa de ${id}`);
      R.botonera.cambiarUnidad(c, id);
      R.editor.sincronizar(id);
      CB.aviso(CB.juego.capacidades.ejecutaProgramas ? `Programa de ${id}` : `Programa de ${id} (la maqueta tiene un único programa)`);
      CB.emitir('r8-guardar');
    });
  });

  // ---------- Unidades: selector en árbol con casillas ----------
  const abiertosArbol = new Set(R.cargar('cbl-proto-r8-arbol', ['combate', 'maquinas']));
  function pintarArbol(raiz) {
    raiz.innerHTML = `<p class="v-nota">Marca robots o máquinas: se iluminan en el mapa y la cámara los abarca.</p><ul role="tree" aria-label="Unidades">${P.grupos.map((g) => {
      const on = g.unidades.filter((id) => R.sel.includes(id)).length, abierto = abiertosArbol.has(g.id);
      return `<li role="treeitem" aria-expanded="${abierto}"><div class="carpeta"><button type="button" class="giro" data-giro="${g.id}" aria-label="${abierto ? 'Plegar' : 'Desplegar'} ${g.nombre}">${abierto ? '▾' : '▸'}</button>
        <label><input type="checkbox" data-grupo-chk="${g.id}"${on === g.unidades.length ? ' checked' : ''} data-indet="${on > 0 && on < g.unidades.length}"> ${g.nombre}</label><span class="n">${g.unidades.length}</span></div>
        <ul role="group"${abierto ? '' : ' hidden'}>${g.unidades.map((id) => { const m = P.maquina(id); return `<li role="treeitem"><label${m.bloqueada ? ' class="bloq"' : ''}><input type="checkbox" data-u-chk="${id}"${R.sel.includes(id) ? ' checked' : ''}${m.bloqueada ? ' disabled' : ''}> <b class="mono">${id}</b> <small>${m.clase}</small></label>${m.prog ? `<button type="button" class="mini" data-abrir-codigo="${id}" aria-label="Código de ${id}">${ico('codigo')}</button>` : ''}</li>`; }).join('')}</ul></li>`;
    }).join('')}</ul>`;
    $$('[data-indet="true"]', raiz).forEach((c) => (c.indeterminate = true));
  }
  tipo('unidades', { t: 'Unidades', ico: 'unidades', w: 290, h: 400, grupo: 'Juego', desc: 'Selector en árbol por tipo de unidad, con casillas.' }, (el) => {
    const c = document.createElement('div');
    c.className = 'v-arbol';
    el.append(c);
    pintarArbol(c);
    c.addEventListener('click', (e) => {
      const g = e.target.closest('[data-giro]');
      if (g) { const id = g.dataset.giro; abiertosArbol.has(id) ? abiertosArbol.delete(id) : abiertosArbol.add(id); R.guardar('cbl-proto-r8-arbol', [...abiertosArbol]); pintarArbol(c); }
      const ac = e.target.closest('[data-abrir-codigo]');
      if (ac) CB.emitir('r8-abrir', { tipo: 'codigo', unidad: ac.dataset.abrirCodigo });
    });
    c.addEventListener('change', (e) => {
      const t = e.target;
      let sel = [...R.sel];
      if (t.dataset.uChk) sel = t.checked ? [...sel, t.dataset.uChk] : sel.filter((x) => x !== t.dataset.uChk);
      if (t.dataset.grupoChk) { const ids = P.grupos.find((g) => g.id === t.dataset.grupoChk).unidades.filter((id) => !P.maquina(id).bloqueada); sel = t.checked ? [...sel, ...ids] : sel.filter((x) => !ids.includes(x)); }
      R.seleccionar(sel, { abarcar: true });
    });
  });
  CB.escuchar('r8-sel', () => $$('.v-arbol').forEach((c) => { if (!c.contains(document.activeElement)) pintarArbol(c); else $$('[data-u-chk]', c).forEach((x) => (x.checked = R.sel.includes(x.dataset.uChk))); }));

  // ---------- Ficha completa (sigue a la selección salvo si se fija) ----------
  function dibujo(m) { return `<span class="v-dibujo g-${m.grupo}" aria-hidden="true">${ico(m.grupo === 'combate' ? 'apuntar' : m.grupo === 'maquinas' ? 'maquina' : m.grupo === 'control' ? 'ajustes' : 'caja')}</span>`; }
  R.dibujo = dibujo;
  function pintarFicha(c, id) {
    const m = P.maquina(id) || R.unidad();
    c.dataset.u = m.id;
    c.innerHTML = `<div class="hero">${dibujo(m)}<div class="modelo" aria-label="Modelo 3D de ${m.id}"><i></i><i></i><i></i><i></i></div></div>
      <div class="fila-entre"><h3 class="mono">${m.id} <small>${m.clase}</small></h3><button type="button" class="bi" data-fijar aria-pressed="${c.classList.contains('fija')}" title="Fijar esta unidad">${ico('fijar')}</button></div>
      <p>${esc(m.que)}</p><b class="lbl">Ahora mismo</b>
      <dl>${m.vitales.map(([k, v]) => `<dt>${k}</dt><dd${v.startsWith('u:') ? ` data-sim-txt="${v}"` : ''}>${v.startsWith('u:') ? '' : esc(v)}</dd>`).join('')}${m.peso ? `<dt>Peso</dt><dd>${m.peso}${m.ligera ? ' · FRK-01 puede moverla' : ''}</dd>` : ''}</dl>
      <b class="lbl">Órdenes <small>doble clic: al código</small></b><div class="chips">${m.ordenes.map((o) => `<button type="button" class="chip mono" data-insertar="${esc(o)}">${esc(o)}</button>`).join('')}</div>
      <b class="lbl">Lecturas</b><div class="chips">${m.lecturas.map((o) => `<button type="button" class="chip mono" data-insertar="${esc(o)}">${esc(o)}</button>`).join('')}</div>
      <div class="acc">${m.prog ? `<button type="button" class="bt primario" data-abrir-codigo="${m.id}">${ico('codigo')}<span>Programar</span></button>` : ''}<button type="button" class="bt" data-aviso="La cámara sigue a ${m.id}">${ico('ojo')}<span>Seguir</span></button></div>`;
    if (CB.repintarSim) CB.repintarSim();
  }
  tipo('ficha', { t: 'Ficha', ico: 'ficha', w: 330, h: 520, multi: true, grupo: 'Juego', desc: 'Specs completas de la unidad, con modelo, estado y órdenes.' }, (el, inst) => {
    const c = document.createElement('div');
    c.className = `v-ficha${inst.fija ? ' fija' : ''}`;
    el.append(c);
    pintarFicha(c, inst.fija || R.sel[0]);
    c.addEventListener('click', (e) => {
      const f = e.target.closest('[data-fijar]');
      if (f) { const on = !c.classList.contains('fija'); c.classList.toggle('fija', on); inst.fija = on ? c.dataset.u : null; f.setAttribute('aria-pressed', on); CB.aviso(on ? `Ficha fijada en ${c.dataset.u}` : 'La ficha sigue a la selección'); CB.emitir('r8-guardar'); }
      const ac = e.target.closest('[data-abrir-codigo]');
      if (ac) CB.emitir('r8-abrir', { tipo: 'codigo', unidad: ac.dataset.abrirCodigo });
    });
  });
  CB.escuchar('r8-sel', (sel) => $$('.v-ficha:not(.fija)').forEach((c) => sel[0] && pintarFicha(c, sel[0])));
  document.addEventListener('dblclick', (e) => { const b = e.target.closest('[data-insertar]'); if (b) CB.aviso(`Insertado ${b.dataset.insertar} en la línea ${cursor}`); });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-sel-u]'); if (b) R.seleccionar([b.dataset.selU]); });

  // ---------- Vigilar ----------
  // Cada motor trae sus expresiones (escenario.vigilables / escenario.vigilar) y guarda su propia lista.
  const dl = document.createElement('datalist');
  dl.id = 'r8-vigilables';
  document.body.append(dl);
  let claveVig = 'cbl-proto-r8-vigilar';
  CB.puerto.alListo((juego) => {
    const e = juego.escenario || {};
    if (juego.id !== 'guion') claveVig += `-${juego.id}`;
    R.vigilar = R.cargar(claveVig, e.vigilar || ['VEH-01.hp', 'distanceTo(tirador)', 'derribos', 'enemiesInRange().length']);
    dl.innerHTML = Object.keys(CB.vigilables).map((k) => `<option value="${esc(k)}">`).join('');
  });
  function pintarVig(c) {
    c.querySelector('.lista').innerHTML = R.vigilar.map((x, i) => `<li><code class="mono">${esc(x)}</code><b class="mono" data-expr="${esc(x)}">—</b><button type="button" class="mini" data-quitar="${i}" aria-label="Dejar de vigilar ${esc(x)}">${ico('cerrar')}</button></li>`).join('') || '<li class="v-nota">Nada vigilado. Añade una expresión.</li>';
    valoresVig(CB.sim.estado, true, c);
  }
  function valoresVig(s, sinDestello, raiz) {
    $$(raiz ? '[data-expr]' : '.v-vig [data-expr]', raiz || document).forEach((b) => { const f = CB.vigilables[b.dataset.expr]; const v = f ? f(s) : 'undefined'; if (b.textContent !== v && !sinDestello) { b.classList.remove('cambia'); void b.offsetWidth; b.classList.add('cambia'); } b.textContent = v; });
  }
  tipo('vigilar', { t: 'Vigilar', ico: 'ojo', w: 300, h: 240, multi: true, grupo: 'Juego', desc: 'Expresiones que eliges y su valor en vivo.' }, (el) => {
    el.innerHTML = `<div class="v-vig"><ul class="lista"></ul><form class="add"><input list="r8-vigilables" placeholder="${esc(Object.keys(CB.vigilables).slice(0, 2).join(', '))}…" aria-label="Expresión que vigilar"><button type="submit" class="bt">${ico('mas')}<span>Vigilar</span></button></form></div>`;
    const c = el.firstElementChild;
    pintarVig(c);
    c.addEventListener('submit', (e) => { e.preventDefault(); const i = c.querySelector('input'); const v = i.value.trim(); if (!v) return; R.vigilar.push(v); i.value = ''; R.guardar(claveVig, R.vigilar); $$('.v-vig').forEach(pintarVig); });
    c.addEventListener('click', (e) => { const q = e.target.closest('[data-quitar]'); if (q) { R.vigilar.splice(+q.dataset.quitar, 1); R.guardar(claveVig, R.vigilar); $$('.v-vig').forEach(pintarVig); } });
  });
  CB.escuchar('sim', ({ s, motivo }) => motivo !== 'repintar' && valoresVig(s));

  // ---------- Consola / registro ----------
  tipo('registro', { t: 'Consola', ico: 'consola', w: 430, h: 250, multi: true, grupo: 'Juego', desc: 'Sucesos y mensajes con filtro; cada uno lleva a su línea.' }, (el) => {
    el.innerHTML = `<div class="v-reg"><div class="seg chico" role="group" aria-label="Filtrar sucesos">${[['todo', 'Todo'], ['aviso', 'Avisos'], ['error', 'Errores'], ['derribo', 'Derribos']].map(([f, t], i) => `<button type="button" data-filtro="${f}" class="${i ? '' : 'on'}">${t}</button>`).join('')}</div>
      <ol class="v-reg-lista mono" data-sim-registro="abajo" data-max="80" data-filtro="todo" aria-live="polite">${R.eventos.map(R.filaSuceso).join('')}</ol><p class="v-nota vacio">Pulsa Ejecutar: aquí aparecerá lo que pasa.</p></div>`;
    const c = el.firstElementChild;
    c.addEventListener('click', (e) => { const f = e.target.closest('[data-filtro]'); if (f && f.tagName === 'BUTTON') { $$('[data-filtro]', c).forEach((b) => b.classList.toggle('on', b === f)); c.querySelector('ol').dataset.filtro = f.dataset.filtro; } });
  });

  // ---------- Misión (mínima en el mapa, completa aquí) ----------
  R.pistas = R.cargar('cbl-proto-r8-pistas', 0);
  function metas() {
    const m = D.mision.metas;
    return `<ul class="v-metas"><li>${ico('dron')}<span>Derribos</span><b class="mono"><span data-sim-txt="derribos">0</span> / ${m.derribos}</b><i><b data-sim-barra="derribos"></b></i></li><li>${ico('muralla')}<span>Brechas</span><b class="mono"><span data-sim-txt="brechas">0</span> / ${m.brechas}</b><i><b data-sim-barra="brechas"></b></i></li></ul>`;
  }
  R.metasHTML = metas;
  tipo('mision', { t: 'Misión', ico: 'mision', w: 360, h: 440, grupo: 'Juego', desc: 'Objetivo completo, metas, pistas solo si las pides y misiones anteriores.' }, (el) => {
    const pintar = () => {
      el.innerHTML = `<div class="v-mision"><span class="lbl rosa">${D.mision.hito} · Batalla</span><h3>${D.mision.titulo}</h3><p>${R.rico(D.mision.texto)}</p>${metas()}
        <p class="v-nota">Aprendes: ${D.mision.aprenderas.map((a) => `<code class="mono">${a}</code>`).join(' · ')}</p>
        <div class="pistas"><ol>${P.pistas.slice(0, R.pistas).map((p) => `<li>${R.rico(p)}</li>`).join('')}</ol>${R.pistas < P.pistas.length ? `<button type="button" class="bt" data-pista>Ver una pista (${R.pistas + 1}/${P.pistas.length})</button><small class="v-nota">Solo si la quieres: cada pista acerca un poco más la solución.</small>` : ''}</div>
        <details><summary>Misiones anteriores</summary><ul class="previas">${D.hitos.filter((h) => h.estado === 'hecho').reverse().map((h) => `<li><b class="mono">${h.id}</b> ${h.nombre} <small>${h.clave}</small></li>`).join('')}</ul></details></div>`;
      CB.repintarSim && CB.repintarSim();
    };
    pintar();
    el.addEventListener('click', (e) => { if (e.target.closest('[data-pista]')) { R.pistas++; R.guardar('cbl-proto-r8-pistas', R.pistas); $$('[data-tipo-ventana="mision"]').forEach((x) => x._pintar && x._pintar()); } });
    el._pintar = pintar;
  });

  // ---------- Máquinas (tuyas y enemigas, con asa para colocar) ----------
  tipo('maquinas', { t: 'Máquinas', ico: 'maquina', w: 520, h: 430, grupo: 'Planta', desc: 'Tus máquinas y lo que sabes de las enemigas; arrastra ⠿ al mapa para mover una ligera.' }, (el, inst) => {
    const pintar = () => {
      const ver = inst.ver || 'tuyas';
      el.innerHTML = `<div class="v-maq"><div class="seg chico" role="tablist" aria-label="Máquinas"><button type="button" role="tab" data-ver="tuyas" class="${ver === 'tuyas' ? 'on' : ''}" aria-selected="${ver === 'tuyas'}">Tuyas</button><button type="button" role="tab" data-ver="enemigas" class="${ver === 'enemigas' ? 'on' : ''}" aria-selected="${ver === 'enemigas'}">Enemigas</button></div>
      ${ver === 'tuyas' ? `<ul class="tarjetas">${P.maquinas.filter((m) => m.grupo !== 'combate').map((m) => `<li class="tarjeta">${dibujo(m)}<div class="flex1"><b class="mono">${m.id}</b><small>${m.clase}</small><span class="v-nota">${m.vitales[0].join(' ')}</span></div>
        ${m.ligera ? `<button type="button" class="asa" data-colocar="${m.id}" title="Arrastra al mapa para mover ${m.id}" aria-label="Mover ${m.id}: arrastra al mapa">⠿</button>` : ''}<button type="button" class="mini" data-ficha="${m.id}" aria-label="Ficha de ${m.id}">${ico('ficha')}</button></li>`).join('')}</ul><p class="v-nota">Las máquinas ligeras se pueden mover: arrastra su asa ⠿ hasta el mapa y confirma; el montacargas hará el viaje.</p>`
        : `<ul class="enemigas">${P.enemigas.map((x, i) => `<li><div class="fila-entre"><b>${x.id}</b><small class="mono">${Math.round(x.conocido * 100)} % conocido</small></div><i class="barra"><b style="width:${x.conocido * 100}%"></b></i><p>${x.txt}</p><div class="acc"><button type="button" class="bt" data-invertir="${i}">${ico('moneda')}<span>₵ 40</span></button><button type="button" class="bt" data-invertir="${i}">${ico('rayo')}<span>2 energía</span></button><button type="button" class="bt" data-invertir="${i}">${ico('matraz')}<span>I+D</span></button></div></li>`).join('')}</ul><p class="v-nota">Invierte energía, dinero e investigación en ingeniería inversa: al completarla, podrás construirla.</p>`}</div>`;
    };
    pintar();
    el.addEventListener('click', (e) => {
      const v = e.target.closest('[data-ver]');
      if (v) { inst.ver = v.dataset.ver; pintar(); el.querySelector(`[data-ver="${inst.ver}"]`).focus(); CB.emitir('r8-guardar'); }
      const f = e.target.closest('[data-ficha]');
      if (f) { R.seleccionar([f.dataset.ficha]); CB.emitir('r8-abrir', { tipo: 'ficha' }); }
      const iv = e.target.closest('[data-invertir]');
      if (iv) { const x = P.enemigas[+iv.dataset.invertir]; x.conocido = Math.min(1, x.conocido + 0.1); CB.aviso(x.conocido >= 1 ? `${x.id}: ingeniería inversa completa. Ya se puede construir.` : `${x.id}: ${Math.round(x.conocido * 100)} % conocido`); pintar(); }
    });
    el.addEventListener('pointerdown', (e) => {
      const a = e.target.closest('[data-colocar]');
      if (!a) return;
      e.preventDefault();
      const fantasma = document.createElement('div');
      fantasma.className = 'r8-arrastre';
      fantasma.textContent = a.dataset.colocar;
      document.body.append(fantasma);
      const mover = (ev) => { fantasma.style.left = `${ev.clientX}px`; fantasma.style.top = `${ev.clientY}px`; };
      mover(e);
      const fin = (ev) => {
        removeEventListener('pointermove', mover); removeEventListener('pointerup', fin);
        fantasma.remove();
        const debajo = document.elementFromPoint(ev.clientX, ev.clientY);
        const mapa = debajo && debajo.closest('.r8-mapa');
        if (mapa) R.colocar(mapa, ev, a.dataset.colocar);
        else if (Math.abs(ev.clientX - e.clientX) + Math.abs(ev.clientY - e.clientY) > 6) CB.aviso('Suéltala sobre el mapa');
      };
      addEventListener('pointermove', mover);
      addEventListener('pointerup', fin);
    });
  });

  // ---------- Órdenes (referencia de la API) ----------
  const PLANTA = { cat: 'Planta', items: [['pickUp', 'Recoger en un lugar'], ['deliver', 'Entregar'], ['goTo', 'Ir a un lugar'], ['setRecipe', 'Cambiar de receta'], ['request', 'Pedir una tarima'], ['count', 'Cuántas hay'], ['light', 'Encender la luz']] };
  tipo('ordenes', { t: 'Órdenes', ico: 'libro', w: 330, h: 440, grupo: 'Planta', desc: 'Todo lo que el programa puede usar, con buscador.' }, (el) => {
    const id = nid('r8-ord');
    el.innerHTML = `<div class="v-ord"><input type="search" placeholder="Buscar orden…" aria-label="Buscar orden" data-filtrar="#${id}"><div id="${id}">${[...D.paleta, PLANTA].map((g) => `<section data-filtro-grupo><b class="lbl">${g.cat}</b><ul>${g.items.map(([f, t]) => `<li data-filtro-item><button type="button" class="chip mono" data-insertar="${f}()">${f}</button><span>${t}</span></li>`).join('')}</ul></section>`).join('')}</div><p class="v-nota">Doble clic en una orden: se inserta en el código.</p></div>`;
  });

  // ---------- Historial, guardado, biblioteca, investigación, mundo ----------
  let confirmar = null;
  function doble(clave, hacer, txt) { if (confirmar === clave) { confirmar = null; hacer(); } else { confirmar = clave; CB.aviso(txt || '¿Seguro? Pulsa otra vez para confirmar'); } }
  tipo('historial', { t: 'Historial', ico: 'historial', w: 340, h: 380, grupo: 'Partida', desc: 'Checkpoints de cada hito: volver a cualquiera.' }, (el) => {
    el.innerHTML = `<div class="v-lista"><p class="v-nota">Cada hito cumplido guarda un checkpoint al que puedes volver.</p><ul>${P.historial.slice().reverse().map((h) => `<li><div class="flex1"><b class="mono">${h.hito}</b> ${h.nombre}<small class="v-nota">t = ${h.t} s · ₵ ${h.presupuesto}</small></div><button type="button" class="bt" data-volver="${h.hito}">Volver aquí</button></li>`).join('')}</ul><button type="button" class="bt" data-volver="inicio">Empezar el nivel de nuevo</button></div>`;
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-volver]'); if (b) doble(`h${b.dataset.volver}`, () => { CB.sim.detener(); CB.aviso(b.dataset.volver === 'inicio' ? 'El nivel vuelve a empezar' : `La planta volvió a ${b.dataset.volver}`); }, '¿Seguro? Se pierde el avance. Pulsa otra vez.'); });
  });
  tipo('guardado', { t: 'Guardado', ico: 'guardar', w: 360, h: 340, grupo: 'Partida', desc: 'Ranuras de guardado manual.' }, (el) => {
    const pintar = () => {
      el.innerHTML = `<div class="v-lista"><p class="v-nota">Guarda la planta y los programas cuando quieras. Cargar sustituye el estado actual.</p><ol class="ranuras">${P.ranuras.map((r, i) => `<li><span class="num mono">${i + 1}</span><div class="flex1">${r ? `<b>${esc(r.nombre)}</b><small class="v-nota">${r.detalle}</small>` : '<span class="v-nota">Ranura libre</span>'}</div><button type="button" class="bt" data-guardar="${i}">Guardar aquí</button>${r ? `<button type="button" class="bt" data-cargar="${i}">Cargar</button><button type="button" class="mini" data-borrar="${i}" aria-label="Borrar la ranura ${i + 1}">${ico('cerrar')}</button>` : ''}</li>`).join('')}</ol></div>`;
    };
    pintar();
    el.addEventListener('click', (e) => {
      const g = e.target.closest('[data-guardar]'), c = e.target.closest('[data-cargar]'), b = e.target.closest('[data-borrar]');
      if (g) { P.ranuras[+g.dataset.guardar] = { nombre: `B6 · ${CB.fmt(CB.sim.estado.t)}`, detalle: `t = ${Math.round(CB.sim.estado.t)} s · ₵ 300 · ahora` }; CB.aviso(`Guardado en la ranura ${+g.dataset.guardar + 1}`); pintar(); }
      if (c) doble(`c${c.dataset.cargar}`, () => CB.aviso(`Cargada la ranura ${+c.dataset.cargar + 1}`), 'Cargar sustituye lo actual. Pulsa otra vez.');
      if (b) doble(`b${b.dataset.borrar}`, () => { P.ranuras[+b.dataset.borrar] = null; pintar(); });
    });
  });
  tipo('biblioteca', { t: 'Biblioteca', ico: 'carpeta', w: 360, h: 420, grupo: 'Planta', desc: 'Programas guardados en carpetas para reutilizarlos.' }, (el) => {
    const pintar = () => {
      const u = R.unidad().id;
      el.innerHTML = `<div class="v-lista"><form class="v-guardar"><b class="lbl">Guardar el programa de ${u}</b><div class="fila"><input aria-label="Nombre" placeholder="Nombre" value="Salida B6"><select class="sel" aria-label="Carpeta">${P.biblioteca.map((c) => `<option>${c.carpeta}</option>`).join('')}</select><button type="submit" class="bt primario">Guardar</button></div></form>
        ${P.biblioteca.map((c, i) => `<details${i < 2 ? ' open' : ''}><summary>${ico('carpeta')} ${c.carpeta} <small>${c.programas.length}</small></summary><ul>${c.programas.map((p) => `<li><span class="flex1">${esc(p)}</span><button type="button" class="bt" data-aviso="Cargado «${esc(p)}» en ${u}">Cargar en ${u}</button></li>`).join('')}</ul></details>`).join('')}</div>`;
    };
    pintar();
    el.addEventListener('submit', (e) => { e.preventDefault(); const f = e.target; const nombre = f.querySelector('input').value.trim() || 'Sin nombre'; P.biblioteca.find((c) => c.carpeta === f.querySelector('select').value).programas.push(`${nombre} · JS`); CB.aviso(`Guardado «${nombre}»`); pintar(); });
  });
  tipo('investigacion', { t: 'Investigación', ico: 'matraz', w: 360, h: 340, grupo: 'Partida', desc: 'Lo que cada hito ha puesto en marcha y lo que viene.' }, (el) => {
    el.innerHTML = `<div class="v-lista"><ul class="inv">${P.investigacion.map((x) => `<li class="${x.estado}"><span class="marca">${ico(x.estado === 'hecho' ? 'ok' : x.estado === 'curso' ? 'reloj' : 'candado')}</span><div class="flex1"><b>${x.nombre}</b>${x.nota ? `<small class="v-nota">${x.nota}</small>` : ''}${x.progreso ? `<i class="barra"><b style="width:${x.progreso * 100}%"></b></i>` : ''}</div></li>`).join('')}</ul><p class="v-nota">El árbol completo, con energía para I+D, llega en un nivel posterior.</p></div>`;
  });
  tipo('mundo', { t: 'Mundo', ico: 'mundo', w: 320, h: 200, grupo: 'Partida', desc: 'Interacción con el mundo del modo historia (por definir).' }, (el) => {
    el.innerHTML = `<div class="v-vacio">${ico('mundo')}<p>Aquí estará la interacción con el mundo del modo historia. Todavía está por definir.</p></div>`;
  });

  // ---------- Tiempo, vida, minimapa, mapa ----------
  tipo('tiempo', { t: 'Línea de tiempo', ico: 'reloj', w: 520, h: 130, grupo: 'Juego', desc: 'Reloj, velocidad y marcas de sucesos que llevan al código.' }, (el) => {
    const s = CB.sim.estado;
    el.innerHTML = `<div class="v-tiempo"><div class="fila"><b class="mono" data-sim-txt="t">0:00</b><span class="v-nota">/ <span data-sim-txt="fin">1:10</span> · <span data-sim-txt="estado"></span></span><span class="flex1"></span><div class="seg chico" role="group" aria-label="Velocidad" data-sim-vel>${CB.sim.velocidades.map((v) => `<button type="button" data-valor="${v}" data-sim="velocidad:${v}">${CB.fmtVel(v)}</button>`).join('')}</div></div>
      <div class="pista"><i data-sim-barra="tiempo"></i><div class="marcas" data-sim-marcas>${R.eventos.filter((ev) => ev.tipo !== 'info').map((ev) => `<button type="button" class="marca marca-${ev.tipo}" style="left:${(ev.t / s.fin) * 100}%" title="${CB.fmt(ev.t)} · ${esc(ev.txt)}" aria-label="${CB.fmt(ev.t)} · ${esc(ev.txt)}"${ev.linea ? ` data-ir-linea="${ev.linea}"` : ''}></button>`).join('')}</div></div></div>`;
  });
  tipo('vida', { t: 'Vida de las unidades', ico: 'vida', w: 270, h: 210, grupo: 'Juego', desc: 'La vida de tus unidades de combate, ordenada.' }, (el) => {
    el.innerHTML = `<ul class="v-vida">${D.unidades.map((u) => `<li data-sim-unidad="${u.id}"><b class="mono">${u.id}</b>${u.bloqueada ? '<small class="v-nota">se abre en B7</small>' : `<i><b data-sim-barra="u:${u.id}:vida"></b></i><small class="mono" data-sim-txt="u:${u.id}:vida"></small>`}</li>`).join('')}</ul>`;
  });
  tipo('minimapa', { t: 'Minimapa', ico: 'mapa', w: 250, h: 220, grupo: 'Juego', desc: 'Vista entera del campo: clic para mover la cámara.' }, (el) => {
    el.innerHTML = '<button type="button" class="v-mini" data-aviso="Cámara movida a ese punto" aria-label="Minimapa: clic para mover la cámara"><img src="../img/mapa-b6-plano.png" alt=""><span class="marco"></span></button>';
  });
  tipo('mapa', { t: 'Mapa', ico: 'mapa', w: 560, h: 400, grupo: 'Juego', desc: 'El campo con sus unidades (sobre todo para el mosaico).' }, (el) => {
    const m = document.createElement('div');
    el.append(m);
    R.mapa(m);
  });
})();
