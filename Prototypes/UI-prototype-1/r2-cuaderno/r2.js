// R2 · Cuaderno de campo: índice, pasos de la lección y notas al margen.
(function () {
  const CB = window.CB;
  const D = CB.datos;
  const $ = (s) => document.querySelector(s);
  const raiz = document.documentElement;
  let pagSel = 'B6';

  // ---- Índice ----
  function pintarFilas() {
    $('#r2-filas').innerHTML = D.hitos
      .map((h, i) => {
        const est = h.estado === 'hecho' ? '<span class="verde">✓ hecho</span>' : h.estado === 'actual' ? '<span class="azul fuerte">● ahora</span>' : '<span>○ cerrada</span>';
        return `<li><button type="button" class="r ${h.estado} ${h.id === pagSel ? 'sel' : ''}" data-pagina="${h.id}" aria-pressed="${h.id === pagSel}" ${h.estado === 'actual' ? 'aria-current="step"' : ''}>
          <small>${h.id}</small><span>${h.tipo === 'fabrica' ? '■' : '▲'} ${h.nombre}</span><em>${h.clave}</em>${est}<i>${i + 1}</i></button></li>`;
      })
      .join('');
  }
  function pintarLado() {
    const h = CB.hito(pagSel);
    const n = D.hitos.indexOf(h) + 1;
    $('#r2-p-img').src = h.tipo === 'fabrica' ? '../img/mapa-h0.jpg' : '../img/mapa-b6.jpg';
    $('#r2-p-lbl').textContent = `Página ${n} · ${h.tipo === 'fabrica' ? 'Fábrica' : 'Batalla'}`;
    $('#r2-p-tit').textContent = h.nombre;
    $('#r2-p-txt').textContent = h.id === 'B6' ? 'Las torretas solas dejan pasar enemigos porque persiguen drones. Saca a VEH-01 por la puerta y repartid el trabajo.' : h.meta;
    const b = $('#r2-p-btn');
    b.disabled = h.estado === 'bloqueado';
    delete b.dataset.ir;
    delete b.dataset.aviso;
    if (h.estado === 'actual') (b.textContent = `Abrir la página ${n}`), (b.dataset.ir = 'juego');
    else if (h.estado === 'hecho') (b.textContent = `Repasar la página ${n}`), (b.dataset.aviso = 'En el prototipo solo se abre la página 12 (B6)');
    else b.textContent = 'Página cerrada: termina la anterior';
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pagina]');
    if (!b) return;
    pagSel = b.dataset.pagina;
    pintarFilas();
    pintarLado();
  });
  $('#r2-archivo').innerHTML = D.archivo.map((a) => `<li><span class="mono">${a}</span><button type="button" class="enlace" data-cerrar data-aviso="«${a}» abierto">Abrir</button></li>`).join('');
  $('#r2-chk').innerHTML = D.hitos.filter((h) => h.estado !== 'bloqueado').map((h, i) => `<button type="button" class="b ${h.estado === 'actual' ? 'on' : ''}" data-valor="${h.id}">Pág. ${i + 1} · ${h.id} ${h.nombre}</button>`).join('');

  // ---- Margen: unidades, misión y pistas ----
  function pintarUnidades() {
    const s = CB.sim.estado;
    $('#r2-unid').innerHTML = D.unidades
      .map((u) => {
        const v = (s.unidades[u.id] || u).vida;
        return `<tr class="${v === 0 ? 'caida' : ''}"><td class="mono fuerte">${u.forma} ${u.id}</td><td class="tenue">${u.tipo.toLowerCase()}</td><td class="der">${u.bloqueada ? 'en B7' : `vida ${v}/${u.vidaMax}`}</td></tr>`;
      })
      .join('');
  }
  function pintarChecks() {
    const s = CB.sim.estado;
    const m = D.mision.metas;
    $('#r2-ck-brechas').className = s.brechas <= m.brechas ? 'ok' : 'mal';
    $('#r2-ck-derribos').className = s.derribos >= m.derribos ? 'ok' : '';
    $('#r2-ck-veh').className = s.unidades['VEH-01'].vida > 0 ? 'ok' : 'mal';
  }
  const pistas = [
    'Las torretas persiguen drones y dejan pasar a los demás. ¿Y si el vehículo se encarga de los drones lejos de la muralla?',
    'El tirador alcanza 7 metros. Mira en la Bitácora a qué distancia queda el puesto de VEH-01.',
    'Cambia la x de la línea 1: un puesto en x 210 queda a 8 metros del tirador.',
  ];
  let pista = 0;
  $('#r2-otra-pista').addEventListener('click', () => {
    pista = (pista + 1) % pistas.length;
    $('#r2-pista').textContent = pistas[pista];
    $('#r2-pista-n').textContent = `Pista ${pista + 1} de ${pistas.length}`;
  });

  // ---- Fichas y notas al margen ----
  const fichas = [['moveTo(lugar)', 'Ir a un punto'], ['await arrive()', 'Esperar a llegar'], ['autoTarget()', 'Buscar un enemigo'], ['regularShoot()', 'Disparar'], ['while (…)', 'Repetir', 'kw'], ['await wait(s)', 'Pausar unos segundos', 'kw']];
  const htmlFicha = ([f, d, k]) => `<button type="button" class="fi ${k || ''}" data-aviso="Ficha insertada en la línea ${CB.sim.estado.linea || 4}: ${f}"><b>${f}</b><span>${d}</span></button>`;
  $('#r2-fichas').innerHTML = fichas.map(htmlFicha).join('');
  $('#r2-tel-fichas').innerHTML = fichas.slice(2).map(htmlFicha).join('');
  const notas = { 1: '① sale por la puerta', 2: '② espera a llegar', 3: '③ repite siempre', 6: '④ dispara' };
  function ponerNotas() {
    document.querySelectorAll('.r2-codigo [data-codigo] .ln').forEach((ln) => {
      const n = notas[ln.dataset.linea];
      if (n && !ln.querySelector('em')) ln.insertAdjacentHTML('beforeend', `<em>${n}</em>`);
    });
  }

  // ---- Pasos: avanzan con la simulación ----
  const ORDEN = ['leer', 'escribir', 'probar', 'revisar'];
  function marcarPasos(grupo, actual) {
    const i = ORDEN.indexOf(actual);
    document.querySelectorAll(`[data-tab^="${grupo}:"]`).forEach((b) => {
      const j = ORDEN.indexOf(b.dataset.tab.split(':')[1]);
      b.classList.toggle('hecho', j < i);
    });
  }
  CB.escuchar('pestana', (v) => {
    const [g, p] = v.split(':');
    if (g === 'paso' || g === 'mpaso') marcarPasos(g, p);
  });
  CB.escuchar('sim', ({ s, ev, motivo }) => {
    if (motivo === 'reset' && s.estado === 'corriendo') {
      CB.pestana('paso:probar');
      CB.pestana('mpaso:probar');
    }
    if (motivo === 'fin') {
      CB.pestana('paso:revisar');
      CB.pestana('mpaso:revisar');
    }
    if (motivo === 'programa') ponerNotas();
    if ((ev && ev.u) || motivo === 'reset' || motivo === 'inicio') pintarUnidades();
    pintarChecks();
  });
  CB.escuchar('ajuste', ({ nombre, valor }) => {
    if (nombre === 'tam-codigo') $('#r2-tam').textContent = valor;
    if (nombre === 'lenguaje') {
      CB.pestana(`lang:${valor}`);
      CB.pestana(`mlang:${valor}`);
    }
  });

  CB.iniciar();
  ponerNotas();
  pintarFilas();
  pintarLado();
  pintarUnidades();
  pintarChecks();
  if (raiz.dataset.lenguaje) CB.pestana(`lang:${raiz.dataset.lenguaje}`), CB.pestana(`mlang:${raiz.dataset.lenguaje}`);
})();
