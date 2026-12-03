// R3 · Táctico: mapa de operaciones, grupos, cajón de código y atajos reasignables.
(function () {
  const CB = window.CB;
  const D = CB.datos;
  const $ = (s) => document.querySelector(s);
  const raiz = document.documentElement;

  // ---- Operaciones ----
  const POS = [[6, 78], [12.3, 52], [18.6, 76], [24.9, 48], [31.2, 72], [37.5, 44], [43.8, 68], [50.1, 40], [56.4, 64], [62.7, 36], [69, 60], [75.3, 32], [81.6, 56], [87.9, 28], [94.2, 52]];
  let sel = 11;
  $('#r3-ruta').setAttribute('points', POS.slice(0, 12).map((p) => p.join(',')).join(' '));
  $('#r3-ruta-b').setAttribute('points', POS.slice(11).map((p) => p.join(',')).join(' '));
  function pintarNodos() {
    $('#r3-nodos').innerHTML = D.hitos
      .map((h, i) => `<button type="button" class="nd ${h.estado} ${h.tipo} ${i === sel ? 'sel' : ''}" style="left:${POS[i][0]}%;top:${POS[i][1]}%" data-nodo="${i}" ${h.estado === 'actual' ? 'aria-current="step"' : ''} aria-pressed="${i === sel}">
        <span class="forma">${h.estado === 'hecho' && h.tipo === 'fabrica' ? '✓' : ''}</span><small>${h.id}${h.estado === 'actual' ? ' · AHORA' : ''}</small><span class="nom">${h.nombre}</span></button>`)
      .join('');
  }
  function pintarInforme() {
    const h = D.hitos[sel];
    $('#r3-i-lbl').textContent = `Informe · ${h.tipo === 'fabrica' ? 'Fábrica' : 'Batalla'} ${h.id}`;
    $('#r3-i-lbl').className = `lbl ${h.tipo === 'fabrica' ? 'ambar' : 'rosa'}`;
    $('#t-inf').textContent = h.nombre.toUpperCase();
    $('#r3-i-txt').textContent = h.meta;
    $('#r3-i-intel').hidden = h.id !== 'B6';
    const b = $('#r3-desplegar');
    b.disabled = h.estado === 'bloqueado';
    delete b.dataset.ir;
    delete b.dataset.aviso;
    if (h.estado === 'actual') b.dataset.ir = 'juego';
    else if (h.estado === 'hecho') b.dataset.aviso = `${h.id} ya está cumplido: usa Checkpoints para repetirlo`;
    b.firstChild.textContent = h.estado === 'bloqueado' ? 'BLOQUEADO ' : h.estado === 'hecho' ? 'CUMPLIDO ' : 'DESPLEGAR ';
  }
  document.addEventListener('click', (e) => {
    const n = e.target.closest('[data-nodo]');
    if (!n) return;
    sel = +n.dataset.nodo;
    pintarNodos();
    pintarInforme();
  });
  document.addEventListener('keydown', (e) => {
    if (raiz.dataset.pantallaActual !== 'campana' || e.target.closest('input, select, dialog')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      sel = Math.max(0, Math.min(D.hitos.length - 1, sel + (e.key === 'ArrowRight' ? 1 : -1)));
      pintarNodos();
      pintarInforme();
      e.preventDefault();
    } else if (e.key === 'Enter' && !e.target.closest('button, a')) {
      $('#r3-desplegar').click();
    }
  });
  $('#r3-archivo').innerHTML = D.archivo.map((a) => `<div class="r3-dato"><span class="mono">${a}</span><button type="button" class="enlace" data-cerrar data-aviso="«${a}» cargado">Cargar</button></div>`).join('');
  $('#r3-chk').innerHTML = D.hitos.filter((h) => h.estado !== 'bloqueado').map((h) => `<button type="button" class="b ${h.estado === 'actual' ? 'on' : ''}" data-valor="${h.id}">${h.id} · ${h.nombre}</button>`).join('');

  // ---- Combate ----
  $('#r3-pips-d').innerHTML = Array.from({ length: D.mision.metas.total }, (_, i) => `<span class="${i === D.mision.metas.derribos - 1 ? 'meta' : ''}"></span>`).join('');
  $('#r3-chips').innerHTML = D.paleta.flatMap((g) => g.items.slice(0, 2)).map(([api, txt]) => `<button type="button" class="b chip-api mono" title="${txt}" data-aviso="Insertado: ${api}">${api}</button>`).join('');
  const NOMBRES = { torretas: 'TORRETAS ×2', veh: 'VEH-01', apoyo: 'APOYO' };
  CB.escuchar('ajuste', () => {});
  document.addEventListener('click', (e) => {
    const g = e.target.closest('#r3-grupos [data-valor]');
    if (!g) return;
    $('#r3-sel-nombre').textContent = NOMBRES[g.dataset.valor];
    document.querySelectorAll('#r3-orden [data-valor]').forEach((b) => (b.disabled = g.dataset.valor !== 'veh' && b.dataset.valor !== 'apuntar'));
    if (g.dataset.valor === 'apoyo') CB.aviso('WHL-01 se desbloquea en B7');
  });
  function alternarCajon(abrir) {
    const cerrado = abrir === undefined ? !raiz.hasAttribute('data-cajon-cerrado') : !abrir;
    raiz.toggleAttribute('data-cajon-cerrado', cerrado);
    $('#r3-btn-cod').setAttribute('aria-expanded', String(!cerrado));
    if (!cerrado && raiz.dataset.autopausa === 'si') CB.sim.pausar();
  }
  $('#r3-btn-cod').addEventListener('click', () => alternarCajon());
  $('#r3-cerrar-cod').addEventListener('click', () => alternarCajon(false));
  CB.escuchar('linea', () => alternarCajon(true));
  $('#r3-tel-vel').addEventListener('click', () => CB.sim.velocidad(CB.sim.estado.vel >= 4 ? 1 : CB.sim.estado.vel * 2));
  $('#r3-seguir-vertical').addEventListener('click', () => $('#r3-tel').classList.add('vertical-ok'));
  CB.escuchar('sim', ({ s }) => {
    const t = s.t;
    $('#r3-oleada').textContent = s.estado === 'parado' ? '— de 2' : t < 30 ? '1 de 2' : '2 de 2';
    document.querySelectorAll('#r3-pips-d span').forEach((p, i) => p.classList.toggle('on', i < s.derribos));
    const u = s.unidades['VEH-01'];
    $('#r3-pos').textContent = u.vida === 0 ? 'sin señal' : u.estado === 'En su puesto' ? `${s.arreglado ? 210 : 214}, 79.5` : u.estado.toLowerCase();
  });

  // ---- Atajos reasignables ----
  const ACCIONES = [
    ['ejecutar', 'Ejecutar o detener', 'space'], ['pausa', 'Pausa', 'p'], ['velocidad', 'Velocidad más / menos', '+ -', true],
    ['codigo', 'Abrir o cerrar el código', 'e'], ['mover', 'Mover (orden puntual)', 'm'], ['apuntar', 'Apuntar', 'a'], ['casa', 'A casa', 'h'],
    ['vista', '3D ↔ Plano', 'v'], ['grupos', 'Seleccionar grupo', '1 2 3', true], ['aplicar', 'Aplicar el código ahora', 'mod+s', true],
  ];
  const PERFILES = {
    rts: {},
    zurdo: { ejecutar: 'enter', pausa: '0', codigo: '4', mover: '7', apuntar: '8', casa: '9', vista: '5' },
    sencillo: { mover: '', apuntar: '', casa: '', vista: '' },
  };
  const CLAVE = 'cbl-proto-r3-teclas';
  let mapa = {};
  try {
    mapa = JSON.parse(localStorage.getItem(CLAVE) || '{}');
  } catch (e) {
    mapa = {};
  }
  const tecla = (id) => (id in mapa ? mapa[id] : ACCIONES.find((a) => a[0] === id)[2]);
  const nombreTecla = (k) => (!k ? '—' : k.split(' ').map((x) => ({ space: 'Espacio', 'mod+s': 'Ctrl+S', escape: 'Esc', enter: 'Intro', '+': '+', '-': '−' }[x] || x.toUpperCase())).join(' / '));
  function aplicarTeclas() {
    ACCIONES.forEach(([id, , , fija]) => {
      if (fija) return;
      document.querySelectorAll(`[data-accion="${id}"]`).forEach((b) => {
        b.dataset.tecla = tecla(id) || 'sin-tecla';
        const k = b.querySelector('.k');
        if (k) k.textContent = nombreTecla(tecla(id));
      });
    });
    document.querySelector('.r3-vista [data-valor="plano"]').dataset.tecla = tecla('vista') || 'sin-tecla';
    document.querySelector('.r3-vista [data-valor="plano"] .k').textContent = nombreTecla(tecla('vista'));
    $('#r3-teclas').innerHTML = `<div class="kr cab"><span>Acción</span><span>Tecla</span><span></span></div>` + ACCIONES.map(([id, nombre, , fija]) => `<div class="kr" data-filtro-item><span>${nombre}</span><button type="button" class="key" ${fija ? 'disabled' : ''} data-reasignar="${id}">${nombreTecla(tecla(id))}</button>${fija ? '<span class="tenue peque">fija</span>' : `<button type="button" class="key libre" data-quitar="${id}">Quitar</button>`}</div>`).join('');
    $('#r3-tec-lista').innerHTML = ACCIONES.map(([, nombre, def], i) => `<div class="fila-entre"><span>${nombre}</span><span class="k">${nombreTecla(tecla(ACCIONES[i][0]))}</span></div>`).join('');
    try {
      localStorage.setItem(CLAVE, JSON.stringify(mapa));
    } catch (e) {
      /* sin almacenamiento */
    }
  }
  let esperando = null;
  document.addEventListener('click', (e) => {
    const r = e.target.closest('[data-reasignar]');
    if (r) {
      esperando = r.dataset.reasignar;
      r.textContent = 'Pulsa una tecla…';
      r.classList.add('esperando');
    }
    const q = e.target.closest('[data-quitar]');
    if (q) (mapa[q.dataset.quitar] = ''), aplicarTeclas(), CB.aviso('Atajo quitado: la acción sigue en su botón');
  });
  document.addEventListener(
    'keydown',
    (e) => {
      if (!esperando) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key !== 'Escape') {
        const k = e.key === ' ' ? 'space' : e.key.toLowerCase();
        const otra = ACCIONES.find(([id, , , fija]) => !fija && id !== esperando && tecla(id).split(' ').includes(k));
        if (otra) (mapa[otra[0]] = ''), CB.aviso(`«${nombreTecla(k)}» era de «${otra[1]}»: esa acción queda sin tecla`);
        mapa[esperando] = k;
      }
      esperando = null;
      aplicarTeclas();
    },
    true
  );
  $('#r3-perfil').addEventListener('change', (e) => {
    mapa = { ...PERFILES[e.target.value] };
    aplicarTeclas();
    CB.aviso('Perfil de atajos aplicado');
  });
  $('#r3-rest-teclas').addEventListener('click', () => {
    mapa = {};
    $('#r3-perfil').value = 'rts';
    aplicarTeclas();
    CB.aviso('Atajos restablecidos');
  });
  $('#r3-aj-buscar').addEventListener('input', (e) => $('#r3-aj-cont').classList.toggle('buscando', !!e.target.value.trim()));

  CB.iniciar();
  pintarNodos();
  pintarInforme();
  aplicarTeclas();
})();
