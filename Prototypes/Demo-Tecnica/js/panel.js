// Panel Vocabulario: un control por término, agrupados por el primer tramo de la clave.

const esColor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

function control(voc, clave, alCambiar) {
  const t = voc.terminos[clave], v = voc.valor(clave);
  const caja = document.createElement('div');
  caja.className = 'control';
  const unidad = () => {
    if (!t.unidad) return;
    const u = document.createElement('span');
    u.className = 'unidad';
    u.textContent = t.unidad;
    caja.append(u);
  };
  if (t.opciones) {
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', clave);
    for (const o of t.opciones) sel.append(new Option(String(o), String(o)));
    sel.value = String(v);
    sel.addEventListener('change', () => {
      const o = t.opciones.find(x => String(x) === sel.value);
      alCambiar(o);
    });
    caja.append(sel);
    unidad();
  } else if (typeof v === 'boolean') {
    const c = document.createElement('input');
    c.type = 'checkbox';
    c.setAttribute('aria-label', clave);
    c.checked = v;
    c.addEventListener('change', () => alCambiar(c.checked));
    caja.append(c);
  } else if (esColor(v)) {
    const c = document.createElement('input');
    c.type = 'color';
    c.setAttribute('aria-label', clave);
    c.value = v.toLowerCase();
    const txt = document.createElement('span');
    txt.className = 'clave';
    txt.textContent = v.toUpperCase();
    c.addEventListener('input', () => { txt.textContent = c.value.toUpperCase(); alCambiar(c.value.toUpperCase()); });
    caja.append(c, txt);
  } else if (typeof v === 'number') {
    const [min, max] = t.rango ?? [0, Math.max(1, v * 2)];
    const entero = Number.isInteger(min) && Number.isInteger(max) && Number.isInteger(v) && max - min > 10;
    const paso = entero ? 1 : 'any';
    const r = Object.assign(document.createElement('input'), { type: 'range', min, max, step: entero ? 1 : (max - min) / 400, value: v });
    const n = Object.assign(document.createElement('input'), { type: 'number', min, max, step: paso, value: v });
    r.setAttribute('aria-label', clave);
    n.setAttribute('aria-label', clave + ' (número)');
    // El campo numérico manda: se acota al rango y un valor vacío o inválido no se aplica.
    r.addEventListener('input', () => { n.value = r.value; alCambiar(Number(r.value)); });
    n.addEventListener('change', () => {
      const x = Number(n.value);
      if (n.value.trim() === '' || !Number.isFinite(x)) { n.value = voc.valor(clave); return; }
      const acotado = Math.min(max, Math.max(min, x));
      n.value = acotado;
      r.value = acotado;
      alCambiar(acotado);
    });
    caja.append(r, n);
    unidad();
  } else if (Array.isArray(v) && v.every(x => typeof x === 'number')) {
    const campos = v.map((x, i) => {
      const n = Object.assign(document.createElement('input'), { type: 'number', step: 'any', value: x });
      n.setAttribute('aria-label', `${clave} [${i}]`);
      n.addEventListener('change', () => {
        const xs = campos.map(c => Number(c.value));
        if (campos.some(c => c.value.trim() === '') || !xs.every(Number.isFinite)) { campos.forEach((c, j) => { c.value = voc.valor(clave)[j]; }); return; }
        alCambiar(xs);
      });
      return n;
    });
    caja.append(...campos);
    unidad();
  } else {
    const c = Object.assign(document.createElement('input'), { type: 'text', value: String(v ?? '') });
    c.setAttribute('aria-label', clave);
    c.addEventListener('change', () => alCambiar(c.value));
    caja.append(c);
  }
  return caja;
}

export function crearPanel(voc, { contenedor, filtro, contador }) {
  const filas = new Map();
  function fila(clave) {
    const f = document.createElement('div');
    f.className = 'termino';
    f.dataset.clave = clave;
    const lab = document.createElement('label');
    const k = document.createElement('span');
    k.className = 'clave';
    k.textContent = clave;
    const d = document.createElement('span');
    d.className = 'describe';
    d.textContent = voc.describe(clave);
    lab.append(k, d);
    f.append(lab, control(voc, clave, v => voc.poner(clave, v)));
    f.classList.toggle('cambiado', voc.cambiado(clave));
    return f;
  }
  function pintar() {
    contenedor.replaceChildren();
    filas.clear();
    const grupos = new Map();
    for (const clave of Object.keys(voc.terminos)) {
      const g = clave.split('.')[0];
      if (!grupos.has(g)) grupos.set(g, []);
      grupos.get(g).push(clave);
    }
    for (const [g, claves] of grupos) {
      const det = document.createElement('details');
      det.className = 'grupo-terminos';
      det.open = true;
      const s = document.createElement('summary');
      s.textContent = `${g} · ${claves.length}`;
      det.append(s);
      for (const c of claves) { const f = fila(c); filas.set(c, f); det.append(f); }
      contenedor.append(det);
    }
    filtrar();
    contador.textContent = voc.numCambios();
  }
  function filtrar() {
    const q = filtro.value.trim().toLowerCase();
    for (const det of contenedor.children) {
      let alguno = false;
      for (const f of det.querySelectorAll('.termino')) {
        const ve = !q || f.dataset.clave.includes(q) || f.textContent.toLowerCase().includes(q);
        f.hidden = !ve;
        alguno ||= ve;
      }
      det.hidden = !alguno;
    }
  }
  filtro.addEventListener('input', filtrar);
  voc.alCambiar((_, clave) => {
    contador.textContent = voc.numCambios();
    // Un cambio de ambiente o «volver a los valores» cambia muchos valores: se repinta todo.
    if (clave === null || clave === 'ambiente.activo') { pintar(); return; }
    filas.get(clave)?.classList.toggle('cambiado', voc.cambiado(clave));
  });
  pintar();
  return {
    /** Lleva el panel a una clave (o a su prefijo más largo que exista) y la resalta. */
    mostrar(clave) {
      filtro.value = '';
      filtrar();
      let k = clave;
      while (k && !filas.has(k)) k = k.includes('.') ? k.slice(0, k.lastIndexOf('.')) : '';
      const f = filas.get(k) ?? [...filas.entries()].find(([c]) => c.startsWith(clave + '.'))?.[1];
      if (!f) {
        // Clave de objeto sin término propio: se muestra su grupo (p. ej. «unidad») y se avisa.
        const grupo = clave.split('.')[0];
        filtro.value = [...filas.keys()].some(c => c.startsWith(grupo + '.')) ? grupo + '.' : '';
        filtrar();
        return false;
      }
      f.closest('details').open = true;
      f.scrollIntoView({ block: 'center' });
      f.classList.add('resaltado');
      setTimeout(() => f.classList.remove('resaltado'), 1600);
      return true;
    },
  };
}
