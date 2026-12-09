// Comportamientos comunes del prototipo de interfaz, declarados con atributos data-*.
// Ver README.md: pantallas por hash, pestañas, opciones, interruptores, capas,
// atajos, avisos, filtros y enlaces con la simulación falsa (sim.js).
(function () {
  const CB = (window.CB = window.CB || {});
  const raiz = document.documentElement;
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const visible = (el) => !!(el && el.getClientRects().length);

  CB.direcciones = [
    { id: 'r1', carpeta: 'r1-mando', nombre: 'Puesto de mando' },
    { id: 'r2', carpeta: 'r2-cuaderno', nombre: 'Cuaderno de campo' },
    { id: 'r3', carpeta: 'r3-tactico', nombre: 'Táctico' },
    { id: 'r4', carpeta: 'r4-mosaico', nombre: 'Mosaico' },
    { id: 'r5', carpeta: 'r5-foco', nombre: 'Foco' },
    { id: 'r6', carpeta: 'r6-consola', nombre: 'Consola RTS' },
    { id: 'r7', carpeta: 'r7-mando', nombre: 'Mando' },
    { id: 'r8', carpeta: 'r8-hibrido', nombre: 'Híbrido R3 + R4' },
  ];

  // ---- Mini emisor para que cada dirección reaccione a lo común ----
  const oyentes = {};
  CB.escuchar = (nombre, fn) => (oyentes[nombre] = oyentes[nombre] || []).push(fn);
  CB.emitir = (nombre, dato) => (oyentes[nombre] || []).forEach((fn) => fn(dato));

  CB.fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  CB.fmtVel = (v) => (v === 0.25 ? '¼×' : v === 0.5 ? '½×' : `${v}×`);

  // ---- Avisos breves ----
  let avisoEl = null;
  let avisoT = 0;
  CB.aviso = function (texto) {
    if (!avisoEl) {
      avisoEl = document.createElement('div');
      avisoEl.className = 'proto-aviso';
      avisoEl.setAttribute('role', 'status');
      document.body.appendChild(avisoEl);
    }
    avisoEl.textContent = texto;
    avisoEl.classList.add('visible');
    clearTimeout(avisoT);
    avisoT = setTimeout(() => avisoEl.classList.remove('visible'), CB.duracionAviso || 2600);
  };

  // ---- Ajustes persistentes (atributos data-* en <html>) ----
  const clave = () => `cbl-proto-ui:${document.body.dataset.dir || 'indice'}`;
  let guardados = {};
  try {
    guardados = JSON.parse(localStorage.getItem(clave()) || '{}');
  } catch (e) {
    guardados = {};
  }
  const porDefecto = {};

  CB.ajuste = function (nombre, valor, sinGuardar) {
    raiz.setAttribute(`data-${nombre}`, valor);
    $$(`[data-opciones][data-ajuste="${nombre}"]`).forEach((g) => marcarOpcion(g, valor));
    $$(`[role="switch"][data-ajuste="${nombre}"]`).forEach((s) => marcarSwitch(s, valor === 'si'));
    $$(`select[data-ajuste="${nombre}"], input[data-ajuste="${nombre}"]`).forEach((c) => {
      if (c.type === 'checkbox') c.checked = valor === 'si';
      else if (c.value !== valor) c.value = valor;
      if (c.dataset.var) raiz.style.setProperty(c.dataset.var, valor + (c.dataset.unidad || ''));
    });
    if (!sinGuardar) {
      guardados[nombre] = valor;
      try {
        localStorage.setItem(clave(), JSON.stringify(guardados));
      } catch (e) {
        /* sin almacenamiento: el ajuste dura hasta recargar */
      }
    }
    CB.emitir('ajuste', { nombre, valor });
  };

  CB.restablecer = function (nombres) {
    (nombres || Object.keys(porDefecto)).forEach((n) => {
      delete guardados[n];
      if (n in porDefecto) CB.ajuste(n, porDefecto[n], true);
    });
    try {
      localStorage.setItem(clave(), JSON.stringify(guardados));
    } catch (e) {
      /* nada */
    }
  };

  function marcarOpcion(grupo, valor) {
    $$('[data-valor]', grupo).forEach((b) => {
      const on = b.dataset.valor === String(valor);
      b.classList.toggle('on', on);
      b.setAttribute(b.getAttribute('role') === 'radio' ? 'aria-checked' : 'aria-pressed', on ? 'true' : 'false');
    });
  }
  function marcarSwitch(sw, on) {
    sw.setAttribute('aria-checked', on ? 'true' : 'false');
    sw.classList.toggle('off', !on);
  }

  function prepararAjustes() {
    $$('[data-opciones][data-ajuste]').forEach((g) => {
      const on = g.querySelector('[data-valor].on') || g.querySelector('[data-valor]');
      if (on && !(g.dataset.ajuste in porDefecto)) porDefecto[g.dataset.ajuste] = on.dataset.valor;
    });
    $$('[role="switch"][data-ajuste]').forEach((s) => {
      if (!(s.dataset.ajuste in porDefecto)) porDefecto[s.dataset.ajuste] = s.getAttribute('aria-checked') === 'true' ? 'si' : 'no';
    });
    $$('select[data-ajuste], input[data-ajuste]').forEach((c) => {
      if (!(c.dataset.ajuste in porDefecto)) porDefecto[c.dataset.ajuste] = c.type === 'checkbox' ? (c.checked ? 'si' : 'no') : c.value;
    });
    Object.keys(porDefecto).forEach((n) => CB.ajuste(n, n in guardados ? guardados[n] : porDefecto[n], true));
  }

  // ---- Pantallas (hash) ----
  const estrecho = window.matchMedia('(max-width: 700px), (max-height: 500px)');
  function pantallas() {
    return $$('[data-pantalla]');
  }
  function mostrar(nombre, enfocar) {
    const lista = pantallas();
    if (!lista.length) return;
    if (!lista.some((p) => p.dataset.pantalla === nombre)) nombre = document.body.dataset.inicio || lista[0].dataset.pantalla;
    if (nombre === 'juego' && estrecho.matches && lista.some((p) => p.dataset.pantalla === 'movil')) nombre = 'movil';
    cerrarTodo();
    lista.forEach((p) => (p.hidden = p.dataset.pantalla !== nombre));
    raiz.dataset.pantallaActual = nombre;
    $$('.proto-barra [data-ir-pantalla]').forEach((a) => a.setAttribute('aria-current', a.dataset.irPantalla === nombre ? 'page' : 'false'));
    const actual = lista.find((p) => p.dataset.pantalla === nombre);
    window.scrollTo(0, 0);
    if (enfocar) {
      const h = actual.querySelector('h1') || actual;
      if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
      h.focus({ preventScroll: true });
    }
    CB.emitir('pantalla', nombre);
  }
  CB.ir = function (nombre) {
    if (location.hash.slice(1) === nombre) mostrar(nombre, true);
    else location.hash = nombre;
  };
  window.addEventListener('hashchange', () => mostrar(location.hash.slice(1), true));
  estrecho.addEventListener('change', () => mostrar(raiz.dataset.pantallaActual));

  // ---- Capas: menús, cajones y diálogos ----
  const abiertas = [];
  CB.abrir = function (el, disparador) {
    if (!el) return;
    if (el.tagName === 'DIALOG') {
      if (!el.open) el.showModal();
    } else {
      el.hidden = false;
      el.dataset.abierta = '';
    }
    if (!abiertas.includes(el)) abiertas.push(el);
    el._disparador = disparador || null;
    if (disparador) disparador.setAttribute('aria-expanded', 'true');
    const foco = el.querySelector('[autofocus], input, button, a[href]');
    if (foco && el.tagName !== 'DIALOG' && !el.hasAttribute('data-sin-foco')) foco.focus({ preventScroll: true });
    CB.emitir('abrir', el.id);
  };
  CB.cerrar = function (el) {
    if (!el) return;
    if (el.tagName === 'DIALOG') el.open && el.close();
    else {
      el.hidden = true;
      delete el.dataset.abierta;
    }
    const i = abiertas.indexOf(el);
    if (i >= 0) abiertas.splice(i, 1);
    if (el._disparador) {
      el._disparador.setAttribute('aria-expanded', 'false');
      if (document.activeElement && el.contains(document.activeElement)) el._disparador.focus();
    }
    CB.emitir('cerrar', el.id);
  };
  function cerrarTodo() {
    [...abiertas].forEach((el) => !el.hasAttribute('data-fija') && CB.cerrar(el));
  }
  document.addEventListener('close', (e) => {
    const i = abiertas.indexOf(e.target);
    if (i >= 0) abiertas.splice(i, 1);
  }, true);

  // ---- Pestañas ----
  CB.pestana = function (valor) {
    const [grupo] = valor.split(':');
    $$(`[data-tab^="${grupo}:"]`).forEach((t) => {
      const on = t.dataset.tab === valor;
      t.classList.toggle('on', on);
      if (t.getAttribute('role') === 'tab') t.setAttribute('aria-selected', on ? 'true' : 'false');
      else if (t.tagName === 'A') t.setAttribute('aria-current', on ? 'page' : 'false');
      else t.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$(`[data-panel^="${grupo}:"]`).forEach((p) => (p.hidden = !p.dataset.panel.split(' ').includes(valor)));
    CB.emitir('pestana', valor);
  };

  // ---- Líneas del programa ----
  CB.irALinea = function (n) {
    $$('.ln.marcada').forEach((l) => l.classList.remove('marcada'));
    $$(`.ln[data-linea="${n}"]`).forEach((l) => {
      l.classList.add('marcada');
      if (visible(l)) l.scrollIntoView({ block: 'nearest' });
    });
    CB.emitir('linea', +n);
  };
  function pintarCodigo() {
    $$('[data-codigo]').forEach((c) => (c.innerHTML = CB.codigoHTML(c.dataset.codigo, c.dataset.codigoUnidad)));
  }

  // ---- Clics ----
  document.addEventListener('click', (e) => {
    const t = e.target;
    const enlaceVacio = t.closest('a[href="#"]');
    let hecho = false;
    const ir = t.closest('[data-ir]');
    if (ir) (CB.ir(ir.dataset.ir), (hecho = true));
    const tab = t.closest('[data-tab]');
    if (tab) (CB.pestana(tab.dataset.tab), (hecho = true));
    const op = t.closest('[data-opciones] [data-valor]');
    if (op) {
      const g = op.closest('[data-opciones]');
      if (g.dataset.ajuste) CB.ajuste(g.dataset.ajuste, op.dataset.valor);
      else marcarOpcion(g, op.dataset.valor);
      hecho = true;
    }
    const sw = t.closest('[role="switch"]');
    if (sw) {
      const on = sw.getAttribute('aria-checked') !== 'true';
      if (sw.dataset.ajuste) CB.ajuste(sw.dataset.ajuste, on ? 'si' : 'no');
      else marcarSwitch(sw, on);
      hecho = true;
    }
    const ab = t.closest('[data-abrir]');
    if (ab) {
      const capa = document.getElementById(ab.dataset.abrir);
      if (capa && abiertas.includes(capa) && capa.tagName !== 'DIALOG') CB.cerrar(capa);
      else CB.abrir(capa, ab);
      hecho = true;
    }
    const ce = t.closest('[data-cerrar]');
    if (ce) (CB.cerrar(ce.closest('[data-capa], dialog')), (hecho = true));
    const li = t.closest('[data-ir-linea]');
    if (li) (CB.irALinea(li.dataset.irLinea), (hecho = true));
    const si = t.closest('[data-sim]');
    if (si && CB.sim) {
      const [accion, arg] = si.dataset.sim.split(':');
      if (typeof CB.sim[accion] === 'function') CB.sim[accion](arg);
      hecho = true;
    }
    const re = t.closest('[data-restablecer]');
    if (re) (CB.restablecer(re.dataset.restablecer ? re.dataset.restablecer.split(' ') : null), CB.aviso('Ajustes restablecidos'), (hecho = true));
    const av = t.closest('[data-aviso]');
    if (av) (CB.aviso(av.dataset.aviso), (hecho = true));
    if (enlaceVacio) {
      e.preventDefault();
      if (!hecho) CB.aviso('Esta parte no está en el prototipo');
    }
    // Cerrar menús al hacer clic fuera.
    abiertas.filter((m) => m.hasAttribute('data-menu') && !m.contains(t) && !(m._disparador && m._disparador.contains(t))).forEach(CB.cerrar);
  });

  // Diálogos: clic en el fondo cierra.
  document.addEventListener('mousedown', (e) => {
    if (e.target.tagName === 'DIALOG' && e.target.open && !e.target.hasAttribute('data-fija')) {
      const r = e.target.getBoundingClientRect();
      const fuera = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      if (fuera) CB.cerrar(e.target);
    }
  });

  // ---- Controles de formulario y filtros ----
  document.addEventListener('input', (e) => {
    const c = e.target;
    if (c.dataset.ajuste) CB.ajuste(c.dataset.ajuste, c.type === 'checkbox' ? (c.checked ? 'si' : 'no') : c.value);
    if (c.dataset.filtrar) {
      const q = norm(c.value);
      const cont = document.querySelector(c.dataset.filtrar);
      if (!cont) return;
      $$('[data-filtro-item]', cont).forEach((it) => (it.hidden = q && !norm(it.textContent).includes(q)));
      $$('[data-filtro-grupo]', cont).forEach((g) => (g.hidden = !$$('[data-filtro-item]', g).some((it) => !it.hidden)));
    }
  });
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

  // ---- Teclado ----
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && abiertas.length) {
      const ult = abiertas[abiertas.length - 1];
      if (ult.tagName !== 'DIALOG') (CB.cerrar(ult), e.preventDefault());
      return;
    }
    const lista = e.target.closest && e.target.closest('[role="tablist"]');
    if (lista && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const tabs = $$('[role="tab"]', lista);
      const i = tabs.indexOf(e.target);
      if (i >= 0) {
        const sig = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        sig.focus();
        sig.click();
        e.preventDefault();
      }
      return;
    }
    const escribiendo = e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
    const mod = e.ctrlKey || e.metaKey;
    const nombre = (mod ? 'mod+' : '') + (e.key === ' ' ? 'space' : e.key.toLowerCase());
    if (escribiendo && !mod) return;
    if (e.altKey) return;
    const el = $$('[data-tecla]').find((b) => visible(b) && b.dataset.tecla.toLowerCase().split(' ').includes(nombre));
    if (el) {
      e.preventDefault();
      el.click();
      el.classList.add('pulsada');
      setTimeout(() => el.classList.remove('pulsada'), 160);
    }
  });

  // ---- Simulación falsa ----
  const ESTADOS = { parado: 'Detenido', corriendo: 'En marcha', pausa: 'En pausa', fin: 'Terminado' };
  function textoSim(s, k) {
    if (k.startsWith('u:')) {
      const [, id, campo] = k.split(':');
      const u = s.unidades[id] || {};
      return campo === 'vida' ? `${u.vida} de ${CB.datos.unidades.find((x) => x.id === id).vidaMax}` : u[campo];
    }
    const m = CB.datos.mision.metas;
    return {
      t: CB.fmt(s.t),
      fin: CB.fmt(s.fin),
      vel: CB.fmtVel(s.vel),
      derribos: s.derribos,
      total: m.total,
      meta: m.derribos,
      brechas: s.brechas,
      'brechas-max': m.brechas,
      linea: s.linea || '—',
      estado: ESTADOS[s.estado],
      ejecuciones: s.ejecuciones,
    }[k];
  }
  function fraccion(s, k) {
    if (k.startsWith('u:')) {
      const id = k.split(':')[1];
      return s.unidades[id].vida / CB.datos.unidades.find((x) => x.id === id).vidaMax;
    }
    const m = CB.datos.mision.metas;
    return { derribos: s.derribos / m.total, tiempo: s.t / s.fin, brechas: s.brechas / (m.brechas + 1) }[k] || 0;
  }
  function filaSuceso(ev) {
    const li = document.createElement('li');
    li.className = `ev ev-${ev.tipo}`;
    li.dataset.tipo = ev.tipo;
    li.innerHTML = `<time>${CB.fmt(ev.t)}</time><span>${ev.txt}</span>` + (ev.linea ? `<button type="button" class="ev-linea" data-ir-linea="${ev.linea}">línea ${ev.linea}</button>` : '');
    return li;
  }
  function conectarSim() {
    if (!CB.sim) return;
    const alSim = (s, ev, motivo) => {
      raiz.dataset.sim = s.estado;
      raiz.dataset.arreglo = s.arreglado ? 'si' : 'no';
      raiz.dataset.resultado = s.resultado ? (s.resultado.gano ? 'gano' : 'perdio') : 'ninguno';
      $$('[data-sim-txt]').forEach((el) => (el.textContent = textoSim(s, el.dataset.simTxt)));
      $$('[data-sim-barra]').forEach((el) => (el.style.width = `${Math.max(0, Math.min(1, fraccion(s, el.dataset.simBarra))) * 100}%`));
      $$('[data-ver-sim]').forEach((el) => (el.hidden = !el.dataset.verSim.split(' ').includes(s.estado)));
      $$('[data-sim-unidad]').forEach((el) => el.classList.toggle('destruida', (s.unidades[el.dataset.simUnidad] || {}).vida === 0));
      $$('[data-sim-vel] [data-valor]').forEach((b) => b.classList.toggle('on', +b.dataset.valor === s.vel));
      $$('.ln.activa').forEach((l) => l.classList.remove('activa'));
      if (s.estado !== 'parado' && s.lineas) {
        // Motor con varias unidades: cada ventana marca la línea de su propia unidad.
        $$('[data-codigo]').forEach((c) => {
          const n = (c.dataset.codigoUnidad && s.lineas[c.dataset.codigoUnidad]) || s.linea;
          if (n) c.querySelectorAll(`.ln[data-linea="${n}"]`).forEach((l) => l.classList.add('activa'));
        });
      } else if (s.estado !== 'parado' && s.linea) $$(`.ln[data-linea="${s.linea}"]`).forEach((l) => l.classList.add('activa'));
      if (motivo === 'reset' || motivo === 'inicio') {
        $$('[data-sim-registro], [data-sim-marcas]').forEach((c) => (c.innerHTML = ''));
        $$('[data-sim-subtitulo]').forEach((c) => (c.textContent = c.dataset.simSubtitulo || ''));
      }
      if (ev) {
        $$('[data-sim-registro]').forEach((c) => {
          const li = filaSuceso(ev);
          if (c.dataset.simRegistro === 'arriba') c.prepend(li);
          else c.append(li), (c.scrollTop = c.scrollHeight);
          const max = +c.dataset.max;
          while (max && c.children.length > max) c.dataset.simRegistro === 'arriba' ? c.lastElementChild.remove() : c.firstElementChild.remove();
        });
        if (ev.tipo !== 'info' || ev.t === 0) {
          $$('[data-sim-marcas]').forEach((c) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = `marca marca-${ev.tipo}`;
            b.style.left = `${(ev.t / s.fin) * 100}%`;
            b.title = `${CB.fmt(ev.t)} · ${ev.txt}`;
            b.setAttribute('aria-label', b.title);
            if (ev.linea) b.dataset.irLinea = ev.linea;
            c.append(b);
          });
        }
        $$('[data-sim-subtitulo]').forEach((c) => (c.textContent = `${CB.fmt(ev.t)} · ${ev.txt}`));
      }
      if (motivo === 'programa') {
        pintarCodigo();
        $$('.ln[data-linea="1"]').forEach((l) => l.classList.add('cambiada'));
        CB.aviso('Sugerencia aplicada: el puesto pasa a x 210');
      }
      if (motivo === 'fin' && s.resultado) {
        const r = s.resultado;
        $$('[data-res]').forEach((el) => (el.textContent = r[el.dataset.res]));
        const capa = $$('[data-al-terminar]').find((c) => {
          const p = c.closest('[data-pantalla]');
          return !p || !p.hidden;
        });
        if (capa) CB.abrir(capa);
      }
      CB.emitir('sim', { s, ev, motivo });
    };
    CB.sim.on(alSim);
    // Para contenido creado después (ventanas nuevas): aplica el estado actual sin sucesos.
    CB.repintarSim = () => alSim(CB.sim.estado, null, 'repintar');
  }

  // ---- Barra del prototipo (para saltar entre direcciones y pantallas) ----
  function barra() {
    const dir = document.body.dataset.dir;
    if (!dir) return;
    const nav = document.createElement('nav');
    nav.className = 'proto-barra';
    nav.setAttribute('aria-label', 'Prototipo');
    const pant = pantallas().map((p) => `<a href="#${p.dataset.pantalla}" data-ir-pantalla="${p.dataset.pantalla}">${p.dataset.titulo || p.dataset.pantalla}</a>`).join('');
    const dirs = CB.direcciones.map((d) => `<a href="../${d.carpeta}/index.html" ${d.id === dir ? 'aria-current="page"' : ''} data-dir-enlace>${d.id.toUpperCase()} · ${d.nombre}</a>`).join('');
    nav.innerHTML = `<button type="button" class="proto-asa" aria-expanded="false" aria-controls="proto-menu">Prototipo</button>
      <div id="proto-menu" class="proto-menu" hidden data-capa data-menu>
        <b>Pantallas</b>${pant}<b>Direcciones</b>${dirs}<a href="../index.html">← Índice del prototipo</a>
        <button type="button" data-restablecer>Restablecer ajustes</button>
      </div>`;
    document.body.appendChild(nav);
    nav.querySelector('.proto-asa').addEventListener('click', (e) => {
      const m = nav.querySelector('.proto-menu');
      abiertas.includes(m) ? CB.cerrar(m) : CB.abrir(m, e.currentTarget);
    });
    nav.addEventListener('click', (e) => {
      const a = e.target.closest('[data-dir-enlace]');
      if (a) a.href = a.getAttribute('href').split('#')[0] + location.hash;
    });
  }

  CB.iniciar = function () {
    pintarCodigo();
    $$('[data-panel]').forEach((p) => {
      const grupo = p.dataset.panel.split(':')[0];
      const on = document.querySelector(`[data-tab^="${grupo}:"].on`);
      if (on) p.hidden = !p.dataset.panel.split(' ').includes(on.dataset.tab);
    });
    $$('[data-capa]:not(dialog)').forEach((c) => (c.hidden = !c.hasAttribute('data-inicio-abierta')));
    $$('[data-capa][data-inicio-abierta]:not(dialog)').forEach((c) => abiertas.push(c));
    prepararAjustes();
    barra();
    conectarSim();
    mostrar(location.hash.slice(1));
    CB.emitir('listo');
  };
})();
