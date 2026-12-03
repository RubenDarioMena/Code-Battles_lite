// R4 · Mosaico: tablero de tarjetas, paneles con datos, teléfono con dos paneles y Personalizar.
(function () {
  const CB = window.CB;
  const D = CB.datos;
  const M = CB.mosaico;
  const P = M.PANELES;
  const $ = (s) => document.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const raiz = document.documentElement;
  const CLAVE = 'cbl-proto-r4-extra';
  const BASE = { tarjetas: [], vigilar: ['VEH_01.hp', 'objetivo', 'VEH_01.pos', 'derribos'], color: '#a78bfa', tel: ['mapa', 'codigo'], reparto: 46 };
  let extra = JSON.parse(JSON.stringify(BASE));
  try {
    Object.assign(extra, JSON.parse(localStorage.getItem(CLAVE) || '{}'));
  } catch (e) {
    /* sin almacenamiento */
  }
  const guardar = () => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(extra));
    } catch (e) {
      /* nada */
    }
  };

  // ---- Menús de R4: se abren junto al botón que los llama ----
  CB.escuchar('abrir', (id) => {
    const el = document.getElementById(id);
    if (!el || !el.classList.contains('r4-menu') || !el._disparador) return;
    const r = el._disparador.getBoundingClientRect();
    el.style.top = `${Math.min(r.bottom + 6, innerHeight - el.offsetHeight - 8)}px`;
    el.style.left = `${Math.max(8, Math.min(r.right - el.offsetWidth, innerWidth - el.offsetWidth - 8))}px`;
  });

  // ---- Tablero ----
  const GLOS = [['Hito', 'Cada paso del nivel: H es fábrica, B es batalla.'], ['Checkpoint', 'Lo que se guarda al empezar un hito.'], ['Bodega', 'Lo que la fábrica produjo para la batalla.'], ['Torreta esfera', 'Defensa fija con descarga (LAU).'], ['Unidad móvil', 'Vehículo con su propio programa (VEH, WHL, MIN).'], ['Brecha', 'Un enemigo que cruza la muralla.']];
  const glosHTML = (n) => GLOS.slice(0, n).map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('');
  function filaHito(h) {
    const ico = h.estado === 'hecho' ? '✓' : h.estado === 'actual' ? '▶' : '';
    const fin = h.estado === 'actual' ? '<a href="#juego" class="b chico acento">Jugar</a>' : h.estado === 'hecho' ? `<button type="button" class="enlace" data-aviso="Checkpoint de ${h.id} cargado (simulado)">Repetir</button>` : '<span class="tenue peque">Bloqueado</span>';
    return `<li class="hito ${h.estado}" ${h.estado === 'actual' ? 'aria-current="step"' : ''}><span class="ico ${h.tipo}" aria-hidden="true">${ico}</span><span class="col flex1"><span><b class="mono">${h.id}</b> ${h.nombre}</span><small class="tenue">${h.clave}</small></span>${fin}</li>`;
  }
  $('#r4-pasos').innerHTML = D.hitos.map((h) => `<i class="${h.estado}"></i>`).join('');
  $('#r4-hitos-cortos').innerHTML = D.hitos.slice(10, 14).map(filaHito).join('');
  $('#r4-hitos-todos').innerHTML = D.hitos.map(filaHito).join('');
  $('#r4-archivo').innerHTML = D.archivo.map((a) => `<div class="fila-entre r4-arch"><span>${a}</span><button type="button" class="enlace" data-aviso="«${a}» abierto en el panel Código (simulado)">Abrir</button></div>`).join('');
  const mini = (d) =>
    `<div class="r4-mini" aria-hidden="true" style="grid-template-columns:${d.cols.map((f) => f + 'fr').join(' ')};grid-template-rows:${d.filas.map((f) => f + 'fr').join(' ')}">` +
    d.huecos.map((h) => `<i class="${h[4] || 'vacio'}" style="grid-area:${h[0]}/${h[1]}/${h[2]}/${h[3]}"></i>`).join('') + '</div>';
  function pintarDists() {
    const ds = M.dists();
    $('#r4-dists').innerHTML = Object.keys(ds)
      .map((k) => `<div class="r4-dist ${k === M.actual() ? 'on' : ''}">${mini(ds[k])}<div class="col flex1"><b>${ds[k].nombre}</b><span class="tenue peque">${ds[k].huecos.filter((h) => h[4]).length} paneles${k === M.actual() ? ' · en uso' : ''}</span></div><button type="button" class="b chico" data-usar="${k}">Usar</button><button type="button" class="b chico" data-editar="${k}">Editar</button></div>`)
      .join('');
    $('#r4-codigo-dist').textContent = M.codigo('taller');
  }
  const TARJETAS = {
    glosario: ['Glosario', () => `<dl class="r4-glosario">${glosHTML(4)}</dl>`],
    estadisticas: ['Estadísticas', () => `<div class="r4-stats"><div><b data-sim-txt="ejecuciones">${CB.sim.estado.ejecuciones}</b><span>intentos en B6</span></div><div><b>11</b><span>hitos superados</span></div><div><b>63</b><span>drones derribados</span></div></div>`],
    retos: ['Retos de la comunidad', () => `<div class="col g6">${[['Muralla sin torretas', 312], ['Solo con while', 128], ['Cero brechas en B5', 540]].map(([n, j]) => `<div class="fila-entre r4-arch"><span>${n} <small class="tenue">· ${j} jugadores</small></span><button type="button" class="enlace" data-aviso="Los retos llegan con la versión en línea">Ver</button></div>`).join('')}</div>`],
  };
  function pintarTarjetas() {
    $$('[data-tarjeta-id]').forEach((t) => t.remove());
    extra.tarjetas.forEach((k) => {
      const [nombre, html] = TARJETAS[k];
      const s = document.createElement('section');
      s.className = 't c4';
      s.dataset.tarjetaId = k;
      s.setAttribute('aria-label', nombre);
      s.innerHTML = `<div class="fila-entre"><span class="lbl">${nombre}</span><button type="button" class="ic" data-quitar-tarjeta="${k}" aria-label="Quitar la tarjeta ${nombre}">✕</button></div>${html()}`;
      $('#r4-tablero').insertBefore(s, $('.r4-anadir'));
    });
  }

  // ---- Unidades y ficha ----
  const filaUnidad = (u) =>
    `<button type="button" class="r4-und ${u.bloqueada ? 'bloq' : ''}" data-unidad="${u.id}" data-sim-unidad="${u.id}"><span class="forma" aria-hidden="true">${u.forma}</span><span class="col flex1"><b class="mono">${u.id}</b><small class="tenue">${u.rol} · <span data-sim-txt="u:${u.id}:estado">${u.estado}</span></small></span><span class="vida" aria-hidden="true"><i data-sim-barra="u:${u.id}" style="width:100%"></i></span></button>`;
  $('#r4-unidades').innerHTML = $('#r4-tel-unidades').innerHTML = D.unidades.map(filaUnidad).join('');
  function ficha(id) {
    const u = D.unidades.find((x) => x.id === id);
    const s = CB.sim.estado.unidades[id];
    $('.r4-ficha').innerHTML = `<dt>tipo</dt><dd>${u.tipo} · ${u.forma} ${u.rol.toLowerCase()}</dd><dt>vida</dt><dd data-sim-txt="u:${id}:vida">${s.vida} de ${u.vidaMax}</dd><dt>estado</dt><dd data-sim-txt="u:${id}:estado">${s.estado}</dd><dt>arma</dt><dd>${u.arma}</dd><dt>programa</dt><dd>${u.programa}</dd>`;
    $('[data-tab="und:ficha"]').textContent = `Ficha ${id}`;
    $$('.r4-und').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.unidad === id)));
  }

  // ---- Vigilar ----
  const POS = { 'En la bodega': '{x: 200, y: 92}', Saliendo: '{x: 205, y: 86}', Destruido: '—' };
  const EXPR = {
    'VEH_01.hp': (s) => `${s.unidades['VEH-01'].vida} / 4`,
    'VEH_01.pos': (s) => POS[s.unidades['VEH-01'].estado] || `{x: ${s.arreglado ? 210 : 214}, y: 79.5}`,
    'LAU_01.hp': (s) => `${s.unidades['LAU-01'].vida} / 6`,
    'LAU_02.hp': (s) => `${s.unidades['LAU-02'].vida} / 6`,
    objetivo: (s) => (s.estado === 'parado' || s.estado === 'fin' || s.t < 12 ? 'null' : `dron #${s.derribos + 1}`),
    derribos: (s) => `${s.derribos} / 12`,
    brechas: (s) => `${s.brechas} / 2`,
    tiempo: (s) => CB.fmt(s.t),
  };
  const valor = (e) => (EXPR[e] ? EXPR[e](CB.sim.estado) : 'sin datos en el prototipo');
  function pintarVigilar() {
    const filas = extra.vigilar.map((e) => `<div class="r4-vig"><code class="mono">${e}</code><b class="mono" data-vig="${e}">${valor(e)}</b><button type="button" class="ic" data-quitar-vig="${e}" aria-label="Dejar de vigilar ${e}">✕</button></div>`).join('');
    $('#r4-vigilar').innerHTML = $('#r4-tel-vigilar').innerHTML = filas || '<span class="tenue peque">Nada que vigilar todavía.</span>';
  }
  const lista = document.createElement('datalist');
  lista.id = 'r4-vig-sug';
  lista.innerHTML = Object.keys(EXPR).map((k) => `<option value="${k}">`).join('');
  document.body.append(lista);
  $('#r4-vig-input').setAttribute('list', 'r4-vig-sug');
  $('#r4-vig-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#r4-vig-input').value.trim().replace(/-/g, '_');
    if (!v) return;
    if (!extra.vigilar.includes(v)) extra.vigilar.push(v);
    $('#r4-vig-input').value = '';
    guardar();
    pintarVigilar();
  });
  CB.escuchar('sim', () =>
    $$('[data-vig]').forEach((b) => {
      const v = valor(b.dataset.vig);
      if (b.textContent !== v) (b.textContent = v), b.classList.remove('cambia'), void b.offsetWidth, b.classList.add('cambia');
    })
  );

  // ---- Referencia y glosario ----
  $('#r4-api-lista').innerHTML = D.paleta
    .map((g) => `<div class="col g4" data-filtro-grupo><span class="lbl">${g.cat}</span>${g.items.map(([api, txt]) => `<button type="button" class="r4-api-it" data-filtro-item data-aviso="Insertado en Código: ${api}"><code class="mono">${api}</code><span class="tenue">${txt}</span></button>`).join('')}</div>`)
    .join('');
  $('#r4-glosario').innerHTML = glosHTML(GLOS.length);

  // ---- Teléfono: dos paneles a la vez ----
  const zona = $('#r4-tel-zona');
  const sep = $('#r4-sep');
  const TEL = { mapa: 'Mapa', codigo: 'Código', unidades: 'Unidades', vigilar: 'Vigilar', consola: 'Consola' };
  const PARES = { aprender: ['codigo', 'consola'], programar: ['codigo', 'vigilar'], batalla: ['mapa', 'codigo'] };
  $('#r4-hoja-lista').innerHTML = Object.keys(TEL).map((k) => `<div class="fila-entre r4-hoja-fila"><span>${TEL[k]}</span><button type="button" class="sw" role="switch" aria-checked="false" data-tel-sw="${k}" aria-label="${TEL[k]}"></button></div>`).join('');
  function pintarTel() {
    const v = extra.tel;
    $$('.r4-tp', zona).forEach((p) => {
      const i = v.indexOf(p.dataset.tp);
      p.hidden = i < 0;
      p.style.order = i === 0 ? 1 : 3;
      p.style.flex = v.length === 1 || i === 1 ? '1 1 0' : `0 0 calc(${extra.reparto}% - 8px)`;
    });
    sep.hidden = v.length < 2;
    sep.style.order = 2;
    sep.setAttribute('aria-valuenow', String(extra.reparto));
    $$('#r4-dock [data-dock]').forEach((b) => (b.classList.toggle('on', v.includes(b.dataset.dock)), b.setAttribute('aria-pressed', String(v.includes(b.dataset.dock)))));
    $$('[data-tel-sw]').forEach((s) => (s.setAttribute('aria-checked', String(v.includes(s.dataset.telSw))), s.classList.toggle('off', !v.includes(s.dataset.telSw))));
    guardar();
  }
  function alternarTel(k) {
    const v = extra.tel;
    if (v.includes(k)) {
      if (v.length === 1) return pintarTel(), CB.aviso('Deja al menos un panel a la vista');
      v.splice(v.indexOf(k), 1);
    } else {
      v.push(k);
      if (v.length > 2) CB.aviso(`Caben dos paneles: se oculta «${TEL[v.shift()]}»`);
    }
    pintarTel();
  }
  sep.addEventListener('pointerdown', (e) => {
    sep.setPointerCapture(e.pointerId);
    const mov = (ev) => {
      const r = zona.getBoundingClientRect();
      extra.reparto = Math.round(Math.max(20, Math.min(80, ((ev.clientY - r.top) / r.height) * 100)));
      pintarTel();
    };
    sep.addEventListener('pointermove', mov);
    sep.addEventListener('pointerup', () => sep.removeEventListener('pointermove', mov), { once: true });
  });
  sep.addEventListener('keydown', (e) => {
    const d = { ArrowUp: -5, ArrowDown: 5 }[e.key];
    if (!d) return;
    e.preventDefault();
    extra.reparto = Math.max(20, Math.min(80, extra.reparto + d));
    pintarTel();
  });

  // ---- Personalizar ----
  let editando = M.actual();
  function pintarP() {
    const ds = M.dists();
    const d = ds[editando];
    $('#r4-p-nombre').textContent = `«${d.nombre}»`;
    $('#r4-p-dists').innerHTML = Object.keys(ds).map((k) => `<button type="button" class="b chico ${k === editando ? 'on' : ''}" aria-pressed="${k === editando}" data-editar-p="${k}">${ds[k].nombre}</button>`).join('');
    const L = $('#r4-lienzo');
    if (raiz.dataset.prueba === 'telefono') {
      const orden = ['mapa', 'codigo', 'mision', 'unidades', 'vigilar', 'tiempo', 'api', 'glosario'];
      const vis = d.huecos.filter((h) => h[4]).sort((a, b) => orden.indexOf(a[4]) - orden.indexOf(b[4]));
      L.innerHTML = `<div class="r4-l-tel">${vis.slice(0, 2).map((h) => `<div class="r4-l-hueco ${h[4]}"><b>${P[h[4]]}</b></div>`).join('<span class="r4-l-sep"></span>')}<div class="r4-l-dock">${vis.map((h) => `<span>${P[h[4]]}</span>`).join('')}</div></div><p class="tenue peque">En el teléfono se ven dos paneles (primero mapa y código, si están); el resto queda a un toque en la barra de abajo.</p>`;
    } else {
      const opciones = (sel) => `<option value="">— Hueco libre —</option>` + Object.keys(P).map((k) => `<option value="${k}" ${sel === k ? 'selected' : ''}>${P[k]}</option>`).join('');
      L.innerHTML = `<div class="r4-l-rejilla" style="grid-template-columns:${d.cols.map((f) => f + 'fr').join(' ')};grid-template-rows:${d.filas.map((f) => f + 'fr').join(' ')}">${d.huecos
        .map((h, i) => `<div class="r4-l-hueco ${h[4] || 'vacio'}" style="grid-area:${h[0]}/${h[1]}/${h[2]}/${h[3]}"><select data-l-hueco="${i}" aria-label="Panel del hueco ${i + 1}">${opciones(h[4])}</select>${h[4] ? `<button type="button" class="ic" data-l-vaciar="${i}" aria-label="Vaciar el hueco ${i + 1}">✕</button>` : ''}</div>`)
        .join('')}</div>`;
    }
    const libres = M.fuera(d);
    $('#r4-p-bib').innerHTML = libres.length ? libres.map((k) => `<button type="button" class="b chico discontinuo" data-p-bib="${k}">+ ${P[k]}</button>`).join('') : '<span class="tenue peque">Todos los paneles están en esta distribución.</span>';
  }
  document.addEventListener('change', (e) => {
    const s = e.target.closest('[data-l-hueco]');
    if (!s) return;
    if (s.value) M.intercambiar(s.value, `hueco:${s.dataset.lHueco}`, editando);
    else M.vaciar(editando, +s.dataset.lHueco);
    pintarP();
    const n = $(`[data-l-hueco="${s.dataset.lHueco}"]`);
    if (n) n.focus();
  });
  $('#r4-color').addEventListener('input', (e) => {
    extra.color = e.target.value;
    guardar();
    CB.ajuste('acento', 'libre');
  });
  CB.escuchar('ajuste', ({ nombre, valor }) => {
    if (nombre === 'acento') valor === 'libre' ? raiz.style.setProperty('--acento', extra.color) : raiz.style.removeProperty('--acento');
    if (nombre === 'prueba') pintarP();
  });
  $('#r4-exportar').addEventListener('click', () => {
    const c = M.codigo(editando);
    const ok = () => CB.aviso(`Código ${c} copiado: compártelo para que otros usen «${M.dists()[editando].nombre}»`);
    try {
      navigator.clipboard.writeText(c).then(ok, () => CB.aviso(`Tu código: ${c}`));
    } catch (err) {
      CB.aviso(`Tu código: ${c}`);
    }
  });
  $('#r4-guardar-p').addEventListener('click', () => (M.usar(editando), CB.aviso(`«${M.dists()[editando].nombre}» guardada y en uso en la batalla`)));

  // ---- Clics propios ----
  document.addEventListener('click', (e) => {
    const t = e.target;
    const u = t.closest('[data-unidad]');
    if (u) {
      const d = D.unidades.find((x) => x.id === u.dataset.unidad);
      if (d.bloqueada) CB.aviso(`${d.id} se desbloquea en B7`);
      else if (raiz.dataset.pantallaActual === 'movil') CB.aviso(`${d.id}: vida ${CB.sim.estado.unidades[d.id].vida} de ${d.vidaMax} · ${CB.sim.estado.unidades[d.id].estado}`);
      else (ficha(d.id), CB.pestana('und:ficha'));
    }
    const qv = t.closest('[data-quitar-vig]');
    if (qv) (extra.vigilar.splice(extra.vigilar.indexOf(qv.dataset.quitarVig), 1), guardar(), pintarVigilar());
    const tj = t.closest('[data-tarjeta]');
    if (tj) {
      CB.cerrar($('#r4-menu-tarjetas'));
      if (extra.tarjetas.includes(tj.dataset.tarjeta)) CB.aviso('Esa tarjeta ya está en el tablero');
      else (extra.tarjetas.push(tj.dataset.tarjeta), guardar(), pintarTarjetas(), CB.aviso(`Tarjeta «${TARJETAS[tj.dataset.tarjeta][0]}» añadida`));
    }
    const qt = t.closest('[data-quitar-tarjeta]');
    if (qt) (extra.tarjetas.splice(extra.tarjetas.indexOf(qt.dataset.quitarTarjeta), 1), guardar(), pintarTarjetas(), $('.r4-anadir-b').focus());
    const us = t.closest('[data-usar]');
    if (us) (M.usar(us.dataset.usar), CB.ir('juego'));
    const ed = t.closest('[data-editar], [data-editar-p]');
    if (ed) {
      editando = ed.dataset.editar || ed.dataset.editarP;
      pintarP();
      if (ed.dataset.editar) CB.ir('ajustes');
    }
    const lv = t.closest('[data-l-vaciar]');
    if (lv) (M.vaciar(editando, +lv.dataset.lVaciar), pintarP());
    const pb = t.closest('[data-p-bib]');
    if (pb) {
      const i = M.dists()[editando].huecos.findIndex((h) => !h[4]);
      if (i < 0) CB.aviso('No hay hueco libre: elige el panel en el desplegable de un hueco');
      else (M.intercambiar(pb.dataset.pBib, `hueco:${i}`, editando), pintarP());
    }
    const dk = t.closest('[data-dock]');
    if (dk) alternarTel(dk.dataset.dock);
    const sw = t.closest('[data-tel-sw]');
    if (sw) alternarTel(sw.dataset.telSw);
    const td = t.closest('[data-tel-dist]');
    if (td) (extra.tel = PARES[td.dataset.valor].slice()), pintarTel(), ($('[data-abrir="r4-hoja"]').textContent = `${td.textContent} ▾`), ($('#t-hoja').textContent = `Paneles de «${td.textContent}»`);
    const re = t.closest('[data-restablecer]');
    if (re && !re.dataset.restablecer) {
      extra = JSON.parse(JSON.stringify(BASE));
      guardar();
      M.restablecer();
      pintarTarjetas();
      pintarVigilar();
      pintarTel();
    }
  });
  CB.escuchar('mosaico', () => (pintarDists(), raiz.dataset.pantallaActual === 'ajustes' && pintarP()));
  CB.escuchar('pantalla', (n) => (n === 'ajustes' ? pintarP() : n === 'campana' && pintarDists()));

  CB.iniciar();
  M.pintar();
  ficha('VEH-01');
  pintarTarjetas();
  pintarVigilar();
  pintarTel();
  pintarP();
  if (raiz.dataset.acento === 'libre') raiz.style.setProperty('--acento', extra.color);
})();
