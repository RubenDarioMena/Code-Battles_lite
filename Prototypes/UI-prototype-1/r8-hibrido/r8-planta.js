// R8 · Híbrido — ventanas de los menús de Campaign · nivel 1 que faltaban: hitos, bahía y pedidos,
// almacén, energía, recetas, piezas, ayuda de la API, sugerencias y estadísticas. Igual que las
// demás, cada una se pinta en una ventana flotante, anclada, desplegable, panel del mosaico u hoja.
(function () {
  const CB = window.CB, R = CB.r8, D = CB.datos, P = CB.planta, C = P.campana;
  const esc = R.esc, ico = R.ico, $$ = R.$$;
  const tipo = (id, meta, crear) => { R.V[id] = Object.assign({ id, crear }, meta); };
  const NP = P.nombrePieza;
  const ESTADO = { hecho: 'cumplido', actual: 'en curso', bloqueado: 'bloqueado' };
  const credito = { v: C.pagos.inicial };
  const py = (f) => f.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();

  // ---------- Hitos del nivel: lo que enseña cada uno y lo que enciende ----------
  tipo('hitos', { t: 'Hitos', ico: 'mision', w: 360, h: 460, grupo: 'Campaña', desc: 'Los quince hitos del nivel: meta, lo que enseñan, lo que encienden y tu récord.' }, (el) => {
    let filtro = 'todos';
    const pintar = () => {
      const lista = D.hitos.filter((h) => filtro === 'todos' || h.tipo === filtro);
      el.innerHTML = `<div class="v-lista v-hitos"><div class="seg chico" role="group" aria-label="Qué hitos">${[['todos', 'Todos'], ['fabrica', 'Fábrica'], ['batalla', 'Batalla']].map(([k, t]) => `<button type="button" data-f="${k}" class="${k === filtro ? 'on' : ''}">${t}</button>`).join('')}</div>
        <ul>${lista.map((h) => { const x = C.hitos[h.id], r = C.record(h.id); return `<li class="${h.estado}${h.id === R.hitoSel ? ' sel' : ''}"><span class="marca">${ico(h.estado === 'hecho' ? 'ok' : h.estado === 'actual' ? 'play' : 'candado')}</span>
          <div class="flex1"><b><span class="mono">${h.id}</span> ${h.nombre}</b><small class="v-nota">${h.clave}${r ? ` · récord ${CB.fmt(r.t)} · ${r.intentos} ${r.intentos > 1 ? 'intentos' : 'intento'}` : ''}</small>
          ${x ? `<small class="v-nota">Aprende: ${x.aprende}${x.enciende.length ? ` · enciende ${x.enciende.map((u) => `<button type="button" class="r8-nombre mono" data-sel-u="${u}">${u}</button>`).join(' ')}` : ''}</small>` : ''}</div>
          <button type="button" class="bt" data-hito-ver="${h.id}">${h.estado === 'hecho' ? 'Repetir' : h.estado === 'actual' ? 'Jugar' : 'Ver'}</button></li>`; }).join('')}</ul></div>`;
    };
    pintar();
    el.addEventListener('click', (e) => {
      const f = e.target.closest('[data-f]');
      if (f) { filtro = f.dataset.f; pintar(); }
      const v = e.target.closest('[data-hito-ver]');
      if (v) R.verHito ? R.verHito(v.dataset.hitoVer) : CB.aviso(`${v.dataset.hitoVer}: abre Operaciones para elegirlo`);
    });
    el._pintar = pintar;
  });

  // ---------- Bahía y pedidos ----------
  tipo('bahia', { t: 'Bahía y pedidos', ico: 'caja', w: 340, h: 360, grupo: 'Campaña', desc: 'Pide tarimas de acero o polímero a BAY_1 y mira cuándo llegan.' }, (el) => {
    const pintar = () => {
      el.innerHTML = `<div class="v-lista v-bahia"><div class="fila-entre"><b class="lbl">Presupuesto</b><b class="mono ambar">₵ ${credito.v}</b></div>
        <ul>${C.materias.map((m) => `<li><span class="pieza p-${m.id}" aria-hidden="true"></span><div class="flex1"><b>${m.nombre}</b><small class="v-nota">Tarima de ${m.tarima} · ${m.para}</small></div><button type="button" class="bt primario" data-pedir="${m.id}"${credito.v < m.precio ? ' disabled' : ''}>Pedir · ₵ ${m.precio}</button></li>`).join('')}</ul>
        <b class="lbl">En camino</b>${C.pedidos.length ? `<ul>${C.pedidos.map((p, i) => `<li><span class="pieza p-${p.materia}" aria-hidden="true"></span><span class="flex1">Tarima de ${NP(p.materia)}</span><small class="mono">llega en ${p.llega} s</small><button type="button" class="mini" data-anular="${i}" aria-label="Anular el pedido">${ico('cerrar')}</button></li>`).join('')}</ul>` : '<p class="v-nota">Nada pedido.</p>'}
        <p class="v-nota">Desde el código: <code class="mono">BAY_1.request("steel")</code>. La bahía atiende a cualquiera.</p></div>`;
    };
    pintar();
    el.addEventListener('click', (e) => {
      const p = e.target.closest('[data-pedir]'), a = e.target.closest('[data-anular]');
      if (p) { const m = C.materias.find((x) => x.id === p.dataset.pedir); credito.v -= m.precio; C.pedidos.push({ materia: m.id, llega: 30 }); CB.aviso(`Pedida una tarima de ${m.nombre.toLowerCase()} · ₵ ${m.precio}`); pintar(); }
      if (a) { const x = C.pedidos.splice(+a.dataset.anular, 1)[0]; credito.v += C.materias.find((m) => m.id === x.materia).precio; CB.aviso('Pedido anulado: se devuelve el dinero'); pintar(); }
    });
  });

  // ---------- Almacén: cada lugar con lo que guarda ----------
  tipo('almacen', { t: 'Almacén', ico: 'caja', w: 380, h: 440, grupo: 'Campaña', desc: 'Bahía, suministros, lotes, plataformas, acopio y bodega, con lo que hay en cada uno.' }, (el) => {
    let filtro = 'Todo';
    const TIPOS = ['Todo', 'Lote', 'Suministro', 'Plataforma', 'Otros'];
    const pintar = () => {
      const lista = C.lugares.filter((l) => filtro === 'Todo' || l.tipo === filtro || (filtro === 'Otros' && !TIPOS.includes(l.tipo)));
      el.innerHTML = `<div class="v-lista v-almacen"><div class="seg chico" role="group" aria-label="Filtrar lugares">${TIPOS.map((t) => `<button type="button" data-f="${t}" class="${t === filtro ? 'on' : ''}">${t}</button>`).join('')}</div>
        <ul>${lista.map((l) => { const n = (l.piezas || []).reduce((s, p) => s + p[1], 0); return `<li title="${l.tipo}${l.txt ? ` · ${l.txt}` : ''}"><b class="mono id">${l.id}</b><div class="flex1"><span class="cont">${(l.piezas || []).length ? l.piezas.map(([p, k]) => `<span class="pieza p-${p}" aria-hidden="true"></span>${k} ${NP(p)}`).join(' · ') : ''}${l.cap && !n ? '<span class="v-nota">vacío</span>' : ''}<small class="v-nota">${l.tipo}${l.txt && !(l.piezas || []).length ? ` · ${l.txt}` : ''}</small></span>${l.cap ? `<i class="barra"><b style="width:${(n / l.cap) * 100}%"></b></i>` : ''}</div>
          <button type="button" class="mini" data-aviso="Escrito ${l.id} en el código" title="Escribir ${l.id} en el código" aria-label="Escribir ${l.id} en el código">${ico('codigo')}</button></li>`; }).join('')}</ul>
        <p class="v-nota">En pantalla con guion (PRS-01); en el código, con guion bajo (PRS_01).</p></div>`;
    };
    pintar();
    el.addEventListener('click', (e) => { const f = e.target.closest('[data-f]'); if (f) { filtro = f.dataset.f; pintar(); } });
  });

  // ---------- Energía: suministro, demanda y velocidad de la planta ----------
  tipo('energia', { t: 'Energía', ico: 'rayo', w: 330, h: 360, grupo: 'Campaña', desc: 'Lo que pide cada máquina encendida; con más demanda que suministro, todo va más lento.' }, (el) => {
    const pintar = () => {
      const E = C.energia, dem = E.consumo.filter((c) => c[2]).reduce((s, c) => s + c[1], 0), vel = Math.min(100, Math.round((E.suministro / Math.max(dem, 1)) * 100));
      el.innerHTML = `<div class="v-lista v-energia"><div class="medidor${dem > E.suministro ? ' pasa' : ''}"><b class="mono">${dem} / ${E.suministro}</b><i class="barra"><b style="width:${Math.min(100, (dem / E.suministro) * 100)}%"></b></i><small>${dem > E.suministro ? `Demanda por encima: todo va al ${vel} %` : 'Todo va a velocidad normal'}</small></div>
        <ul>${E.consumo.map(([id, k, on], i) => `<li><button type="button" class="r8-nombre mono" data-sel-u="${id}">${id}</button><span class="flex1 v-nota">${(P.maquina(id) || {}).clase || ''}</span><b class="mono">${k}</b><button type="button" class="sw${on ? '' : ' off'}" role="switch" aria-checked="${on}" data-e="${i}" aria-label="${id} encendida"></button></li>`).join('')}</ul>
        <p class="v-nota">Desde el código: <code class="mono">power</code> lee la demanda; <code class="mono">stop()</code> apaga una máquina.</p></div>`;
    };
    pintar();
    el.addEventListener('click', (e) => { const s = e.target.closest('[data-e]'); if (s) { const c = C.energia.consumo[+s.dataset.e]; c[2] = !c[2]; CB.aviso(`${c[0]} ${c[2] ? 'encendida' : 'apagada'}`); pintar(); } });
  });

  // ---------- Recetas de la ensambladora ----------
  tipo('recetas', { t: 'Recetas', ico: 'maquina', w: 340, h: 340, grupo: 'Campaña', desc: 'ASM-01: receta actual, cambio de 6 s, ranuras y planificador de lotes.' }, (el) => {
    let actual = 'missile', lote = 6;
    const pintar = () => {
      const r = C.recetas.find((x) => x.id === actual);
      el.innerHTML = `<div class="v-lista v-recetas"><div class="fila-entre"><b><button type="button" class="r8-nombre mono" data-sel-u="ASM-01">ASM-01</button> Ensambladora</b><small class="v-nota">ranuras ${C.ranurasAsm}</small></div>
        <div class="seg" role="radiogroup" aria-label="Receta">${C.recetas.map((x) => `<button type="button" role="radio" aria-checked="${x.id === actual}" class="${x.id === actual ? 'on' : ''}" data-receta="${x.id}">"${x.id}"</button>`).join('')}</div>
        <dl><dt>Necesita</dt><dd>${r.de}</dd><dt>Tarda</dt><dd>${r.tarda} cada una</dd><dt>Ranuras</dt><dd>${r.ranuras}</dd><dt>Cambiar</dt><dd class="ambar">${C.cambioReceta} s parada</dd></dl>
        <b class="lbl">Planificar un lote</b><div class="fila"><button type="button" class="bi" data-lote="-1" aria-label="Uno menos">−</button><b class="mono">${lote}</b><button type="button" class="bi" data-lote="1" aria-label="Uno más">+</button><span class="v-nota">≈ ${Math.round(lote * parseFloat(r.tarda) + C.cambioReceta)} s con el cambio</span></div>
        <p class="v-nota">Elegirla con un <code class="mono">if</code> según lo que haya es cosa del programa: <code class="mono">ASM_01.setRecipe("${actual}")</code>.</p></div>`;
    };
    pintar();
    el.addEventListener('click', (e) => {
      const r = e.target.closest('[data-receta]'), l = e.target.closest('[data-lote]');
      if (r && r.dataset.receta !== actual) { actual = r.dataset.receta; CB.aviso(`ASM-01 cambia a "${actual}": ${C.cambioReceta} s parada`); pintar(); }
      if (l) { lote = Math.max(1, Math.min(24, lote + +l.dataset.lote)); pintar(); }
    });
  });

  // ---------- Árbol de piezas ----------
  tipo('piezas', { t: 'Piezas', ico: 'caja', w: 380, h: 330, grupo: 'Campaña', desc: 'De qué está hecho un misil, dónde se fabrica cada pieza y su tamaño.' }, (el) => {
    const nodo = (id) => { const p = C.piezas[id]; return `<li><span class="pz"><span class="pieza p-${id}" aria-hidden="true"></span><b>${p.nombre}</b><small class="mono">"${id}" · ${p.t}</small>${p.en ? `<small class="v-nota">${p.en}</small>` : ''}</span>${p.de ? `<ul>${p.de.map(nodo).join('')}</ul>` : ''}</li>`; };
    el.innerHTML = `<div class="v-lista v-piezas"><ul class="arbol-piezas">${nodo('missile')}</ul><p class="v-nota">Tamaños S, M y L: la ensambladora tiene ranuras por tamaño (${C.ranurasAsm}).</p></div>`;
  });

  // ---------- Ayuda de la API (JS / Python) ----------
  tipo('ayuda', { t: 'Ayuda de la API', ico: 'libro', w: 380, h: 460, grupo: 'Campaña', desc: 'Encargos, modos, lecturas y respuestas, en JavaScript o Python.' }, (el) => {
    let lp = R.lang === 'py' ? 'py' : 'js';
    const pintar = () => {
      el.innerHTML = `<div class="v-lista v-ayuda"><div class="fila-entre"><input type="search" placeholder="Buscar en la ayuda…" aria-label="Buscar en la ayuda" data-filtrar="#${el.dataset.id || 'r8-ay'}-l"><div class="seg chico" role="group" aria-label="Lenguaje de la ayuda">${[['js', 'JS'], ['py', 'Py']].map(([k, t]) => `<button type="button" data-lp="${k}" class="${k === lp ? 'on' : ''}">${t}</button>`).join('')}</div></div>
        <div id="${el.dataset.id || 'r8-ay'}-l">${C.api.map((g) => `<section data-filtro-grupo><b class="lbl">${g.cat}</b><ul>${g.items.map(([f, t]) => `<li data-filtro-item><code class="mono">${lp === 'py' ? py(f) : f}</code><small class="v-nota flex1">${t}</small></li>`).join('')}</ul></section>`).join('')}</div>
        <b class="lbl">Respuestas de un encargo</b><div class="chips">${C.respuestas.map((r) => `<span class="chip mono">${r}</span>`).join('')}</div>
        <p class="v-nota">Sin "ok", el robot conserva su carga. Dar otra orden a una unidad que aún trabaja es el error «Falta await».</p></div>`;
    };
    el.dataset.id = `r8-ay-${Math.random().toString(36).slice(2, 7)}`;
    pintar();
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-lp]'); if (b) { lp = b.dataset.lp; pintar(); } });
  });

  // ---------- Sugerencias ----------
  tipo('sugerencias', { t: 'Sugerencias', ico: 'revisar', w: 360, h: 380, grupo: 'Campaña', desc: 'Lo que la planta nota: atascos, energía, lotes y errores, con un atajo a la causa.' }, (el) => {
    const lista = C.sugerencias.slice();
    const I = { aviso: 'reloj', energia: 'rayo', idea: 'revisar', error: 'cerrar' };
    const pintar = () => {
      el.innerHTML = `<div class="v-lista v-sug">${lista.length ? `<ul>${lista.map((s, i) => `<li class="s-${s.tipo}"><span class="marca">${ico(I[s.tipo])}</span><div class="flex1"><span>${R.rico(s.txt)}</span><small class="v-nota">Idea: ${s.idea}</small></div>
        <div class="acc">${s.linea ? `<button type="button" class="bt" data-ir-linea="${s.linea}">Ir a la línea</button>` : `<button type="button" class="bt" data-sel-u="${s.ir}">Ver ${s.ir}</button>`}<button type="button" class="mini" data-descartar="${i}" aria-label="Descartar">${ico('cerrar')}</button></div></li>`).join('')}</ul>` : '<p class="v-nota">Nada que sugerir por ahora.</p>'}
        <p class="v-nota">Se pueden apagar en Ajustes → Mapa.</p></div>`;
    };
    pintar();
    el.addEventListener('click', (e) => { const d = e.target.closest('[data-descartar]'); if (d) { lista.splice(+d.dataset.descartar, 1); pintar(); } });
  });

  // ---------- Estadísticas ----------
  tipo('estadisticas', { t: 'Estadísticas', ico: 'reloj', w: 320, h: 300, grupo: 'Campaña', desc: 'Misiles, créditos, encargos, viajes vacíos, errores y récords del nivel.' }, (el) => {
    el.innerHTML = `<div class="v-lista v-estad"><dl>${C.estadisticas.map(([k, v]) => `<div><dt>${k}</dt><dd class="mono">${v}</dd></div>`).join('')}</dl><p class="v-nota">Cada hito paga ₵ ${C.pagos.hito}; cada misil en la bodega, ₵ ${C.pagos.misil}.</p></div>`;
  });

  CB.escuchar('r8-hito', () => $$('[data-tipo-ventana="hitos"]').forEach((x) => x._pintar && x._pintar()));
})();
