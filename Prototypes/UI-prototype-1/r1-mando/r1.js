// R1 · Puesto de mando: piezas que se generan a partir de los datos de ejemplo.
(function () {
  const CB = window.CB;
  const D = CB.datos;
  const $ = (s) => document.querySelector(s);
  let seleccion = ['VEH-01'];
  let hitoSel = 'B6';

  // ---- Campaña ----
  function pintarHitos() {
    $('#r1-hitos').innerHTML = D.hitos
      .map((h) => {
        const marca = h.estado === 'hecho' ? '✓' : h.estado === 'actual' ? '· ACTUAL' : '';
        const sim = h.tipo === 'fabrica' ? '■' : h.estado === 'bloqueado' ? '○' : '●';
        return `<li><button type="button" class="n ${h.estado} ${h.tipo} ${h.id === hitoSel ? 'sel' : ''}" data-hito="${h.id}" ${h.estado === 'actual' ? 'aria-current="step"' : ''} aria-pressed="${h.id === hitoSel}">
          <small>${sim} ${h.id} ${marca}</small><span>${h.nombre}</span><em>${h.clave}</em></button></li>`;
      })
      .join('');
  }
  function pintarDetalle() {
    const h = CB.hito(hitoSel);
    $('#r1-d-tipo').textContent = `${h.tipo === 'fabrica' ? '■ Hito de fábrica' : '● Batalla'} ${h.id}`;
    $('#r1-d-tipo').className = `lbl ${h.tipo === 'fabrica' ? 'naranja-t' : 'rosa-t'}`;
    $('#t-hito').textContent = h.nombre;
    $('#r1-d-meta').textContent = h.meta;
    $('#r1-d-metas').hidden = h.id !== 'B6';
    const acc = $('#r1-d-accion');
    acc.disabled = false;
    acc.removeAttribute('data-aviso');
    acc.dataset.ir = 'juego';
    if (h.estado === 'actual') {
      acc.textContent = `Continuar ${h.id}`;
      $('#r1-d-check').textContent = `Guardado al empezar ${h.id}: fábrica, bodega, torretas y programas.`;
    } else if (h.estado === 'hecho') {
      acc.textContent = `Repetir ${h.id} desde su checkpoint`;
      delete acc.dataset.ir;
      acc.dataset.aviso = `Repetir ${h.id}: en el prototipo solo se juega B6`;
      $('#r1-d-check').textContent = `Cumplido. Puedes volver a su checkpoint sin perder tu progreso actual.`;
    } else {
      acc.textContent = 'Bloqueado';
      acc.disabled = true;
      delete acc.dataset.ir;
      $('#r1-d-check').textContent = 'Se desbloquea al cumplir el hito anterior.';
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-hito]');
    if (!b) return;
    hitoSel = b.dataset.hito;
    pintarHitos();
    pintarDetalle();
    if (e.detail === 2 && CB.hito(hitoSel).estado === 'actual') CB.ir('juego');
  });

  $('#r1-archivo').innerHTML = D.archivo.map((a) => `<li><span class="mono">${a}</span><button type="button" class="enlace" data-cerrar data-aviso="«${a}» cargado en el panel de código">Abrir</button></li>`).join('');
  $('#r1-chk-lista').innerHTML = D.hitos
    .filter((h) => h.estado !== 'bloqueado')
    .map((h) => `<button type="button" class="chk ${h.estado === 'actual' ? 'on' : ''}" data-valor="${h.id}"><b>${h.id}</b> ${h.nombre}<small>${h.estado === 'actual' ? 'actual' : 'cumplido'}</small></button>`)
    .join('');

  // ---- Unidades y ficha ----
  function vidaDe(u) {
    return (CB.sim.estado.unidades[u.id] || u).vida;
  }
  function estadoDe(u) {
    return (CB.sim.estado.unidades[u.id] || u).estado;
  }
  function pintarUnidades() {
    const grupos = [['Torretas · programa «Defensa»', ['LAU-01', 'LAU-02']], ['Vehículos · programa «Salida»', ['VEH-01']], ['Próximamente', ['WHL-01']]];
    $('#r1-unidades').innerHTML = grupos
      .map(([t, ids]) => `<span class="lbl sub">${t}</span>` + ids.map((id) => {
        const u = D.unidades.find((x) => x.id === id);
        const v = vidaDe(u);
        const on = seleccion.includes(id);
        return `<button type="button" role="option" class="u ${on ? 'on' : ''} ${v === 0 ? 'muerta' : ''}" aria-selected="${on}" data-unidad="${id}" ${u.bloqueada ? 'disabled' : ''}>
          <b class="mono">${id}</b><span class="tenue">${u.bloqueada ? 'en B7' : estadoDe(u)}</span><span class="bar"><span style="width:${(v / u.vidaMax) * 100}%" class="${u.rol === 'Defensa' ? 'rosa' : 'verde'}"></span></span></button>`;
      }).join(''))
      .join('');
    pintarFicha();
    pintarEtiquetas();
  }
  function pintarFicha() {
    const f = $('#r1-ficha');
    if (seleccion.length !== 1) {
      f.innerHTML = `<b>${seleccion.length} unidades seleccionadas</b><span class="tenue">Las órdenes puntuales se dan a todas a la vez. Elige una sola para ver su ficha.</span>`;
      return;
    }
    const u = D.unidades.find((x) => x.id === seleccion[0]);
    const s = CB.sim.estado;
    f.innerHTML = `<div class="fila g10"><span class="icono ${u.rol === 'Defensa' ? 'rosa' : 'verde'}">${u.forma}</span><div class="col"><b class="mono">${u.id}</b><span class="tenue">${u.tipo} · ${u.rol}</span></div></div>
      <dl><dt>vida</dt><dd>${vidaDe(u)} / ${u.vidaMax}</dd><dt>estado</dt><dd>${estadoDe(u)}</dd><dt>programa</dt><dd>${u.programa}</dd><dt>arma</dt><dd>${u.arma}</dd>${u.id === 'VEH-01' ? `<dt>puesto</dt><dd>{x: ${s.arreglado ? 210 : 214}, y: 79.5}</dd>` : ''}</dl>
      <div class="fila-wrap">${['moveTo()', 'arrive()', 'autoTarget()', 'regularShoot()'].map((a) => `<button type="button" class="tk" data-aviso="Insertado en el código: ${a}">${a}</button>`).join('')}</div>
      <span class="tenue">Clic en una orden la inserta en el código.</span>`;
  }
  function pintarEtiquetas() {
    const pos = { 'VEH-01': [33, 46], 'LAU-01': [20, 30], 'LAU-02': [18, 50] };
    $('#r1-etiquetas').innerHTML = Object.entries(pos)
      .map(([id, [x, y]]) => {
        const u = D.unidades.find((z) => z.id === id);
        return `<button type="button" class="etq ${seleccion.includes(id) ? 'on' : ''} ${u.rol === 'Defensa' ? 'rosa-b' : ''} ${vidaDe(u) === 0 ? 'muerta' : ''}" style="left:${x}%;top:${y}%" data-unidad="${id}">${id} ${u.forma} ${vidaDe(u)}/${u.vidaMax}</button>`;
      })
      .join('');
    $('#r1-tel-chips').innerHTML = Object.keys(pos)
      .map((id) => `<button type="button" class="b chipu ${seleccion.includes(id) ? 'on' : ''}" data-unidad="${id}">${id} · ${vidaDe(D.unidades.find((z) => z.id === id))}</button>`)
      .join('');
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-unidad]');
    if (!b) return;
    const id = b.dataset.unidad;
    seleccion = e.shiftKey || e.ctrlKey || e.metaKey ? (seleccion.includes(id) ? seleccion.filter((x) => x !== id) : [...seleccion, id]) : [id];
    if (!seleccion.length) seleccion = [id];
    pintarUnidades();
  });
  $('#r1-todas').addEventListener('click', () => {
    seleccion = ['LAU-01', 'LAU-02', 'VEH-01'];
    pintarUnidades();
  });

  // ---- Paleta de órdenes ----
  $('#r1-bloques').innerHTML = D.paleta
    .map((g) => `<div class="grupo" data-filtro-grupo><span class="lbl sub">${g.cat}</span>${g.items.map(([api, txt]) => `<button type="button" class="tk ${g.cat === 'Control' ? 'kw' : ''}" data-filtro-item title="${txt}" data-aviso="Insertado en la línea ${CB.sim.estado.linea || 4}: ${api}">${api}<small>${txt}</small></button>`).join('')}</div>`)
    .join('');

  // ---- Atajos propios ----
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.documentElement.dataset.pantallaActual === 'juego' && !e.target.closest('input, textarea')) {
      e.preventDefault();
      $('#r1-buscar').focus();
    }
    if (e.key === 'F6' && document.documentElement.dataset.pantallaActual === 'juego') {
      e.preventDefault();
      const orden = ['equilibrado', 'mapa', 'codigo', 'apilado'];
      const sig = orden[(orden.indexOf(document.documentElement.dataset.dist) + 1) % orden.length];
      CB.ajuste('dist', sig);
      CB.aviso(`Distribución: ${sig}`);
    }
  });
  $('#r1-max').addEventListener('click', (e) => {
    const on = document.documentElement.toggleAttribute('data-mapa-max');
    e.currentTarget.setAttribute('aria-pressed', on);
  });
  $('#r1-tel-vel').addEventListener('click', () => {
    const v = CB.sim.estado.vel;
    CB.sim.velocidad(v >= 4 ? 0.5 : v * 2);
  });
  $('#r1-exportar').addEventListener('click', () => {
    const datos = {};
    [...document.documentElement.attributes].filter((a) => a.name.startsWith('data-') && !/pantalla|sim|resultado|arreglo/.test(a.name)).forEach((a) => (datos[a.name.slice(5)] = a.value));
    const txt = JSON.stringify(datos);
    if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
    CB.aviso('Ajustes copiados al portapapeles');
  });
  $('#r1-aj-buscar').addEventListener('input', (e) => $('#r1-aj-cont').classList.toggle('buscando', !!e.target.value.trim()));
  CB.escuchar('ajuste', ({ nombre, valor }) => {
    if (nombre === 'escala') $('#r1-escala-txt').textContent = `${valor} %`;
  });

  // ---- Reacciones a la simulación ----
  let avisos = 0;
  CB.escuchar('sim', ({ ev, motivo }) => {
    if (motivo === 'reset') avisos = 0;
    if (ev && (ev.tipo === 'aviso' || ev.tipo === 'error')) avisos++;
    const ins = $('#r1-insignia');
    ins.textContent = avisos;
    ins.hidden = !avisos;
    if ((ev && ev.u) || motivo === 'reset' || motivo === 'programa') pintarUnidades();
  });

  CB.iniciar();
  pintarHitos();
  pintarDetalle();
  pintarUnidades();
})();
