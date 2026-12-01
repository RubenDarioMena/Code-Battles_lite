// Vocabulario: parametros.json resuelto por ambiente, con cambios locales y «copiar cambios».
// Las claves con puntos son a la vez el nombre en el código, en el panel y en el feedback (PLAN §7).

const ALMACEN = 'demo-tecnica:cambios';

const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Hasta 6 cifras significativas: conserva pasos finos como 0,00065 → 0,0007.
const numero = n => String(Number(n.toPrecision(6))).replace('.', ',');
/** Valor legible para el feedback: 2,2 · #FFD19E · [0,67, 1, 0,48] · alta. */
export function legible(v) {
  if (typeof v === 'number') return numero(v);
  if (Array.isArray(v)) return '[' + v.map(legible).join(', ') + ']';
  return String(v);
}

export function crearVocabulario(datos) {
  const { terminos, ambientes = {} } = datos;
  let cambios = {};
  try { cambios = JSON.parse(localStorage.getItem(ALMACEN) || '{}'); } catch { cambios = {}; }
  for (const k of Object.keys(cambios)) if (!(k in terminos)) delete cambios[k];
  const oyentes = new Set();

  const ambiente = () => cambios['ambiente.activo'] ?? terminos['ambiente.activo']?.valor ?? 'atardecer';
  /** Valor de archivo para el ambiente activo (sin cambios locales). */
  const base = clave => {
    const amb = ambientes[ambiente()] || {};
    return clave in amb ? amb[clave] : terminos[clave]?.valor;
  };
  const valor = clave => clave in cambios ? cambios[clave] : base(clave);
  const resueltos = () => Object.fromEntries(Object.keys(terminos).map(k => [k, valor(k)]));

  function guardar() {
    try { localStorage.setItem(ALMACEN, JSON.stringify(cambios)); } catch { /* modo privado */ }
  }
  function avisar(clave) {
    const todo = resueltos();
    for (const f of oyentes) f(todo, clave);
  }

  return {
    terminos,
    ambientes: () => terminos['ambiente.activo']?.opciones ?? Object.keys(ambientes),
    ambiente,
    valor,
    base,
    resueltos,
    describe: clave => terminos[clave]?.describe ?? '',
    existe: clave => clave in terminos,
    // Un ajuste guardado que coincide con la base del ambiente activo no es diferencia en ese ambiente.
    cambiado: clave => clave in cambios && !igual(cambios[clave], base(clave)),
    numCambios: () => Object.keys(cambios).filter(k => !igual(cambios[k], base(k))).length,
    poner(clave, v) {
      if (!(clave in terminos)) return;
      if (igual(v, base(clave))) delete cambios[clave]; else cambios[clave] = v;
      guardar();
      avisar(clave);
    },
    deshacer() {
      cambios = {};
      guardar();
      avisar(null);
    },
    /** Líneas para pegar en el feedback: «luz.sol.intensidad: 2,2 → 2,8». */
    textoCambios() {
      return Object.keys(cambios).filter(k => !igual(cambios[k], base(k))).sort().map(k => `${k}: ${legible(base(k))} → ${legible(cambios[k])}`).join('\n');
    },
    alCambiar(f) { oyentes.add(f); return () => oyentes.delete(f); },
  };
}
