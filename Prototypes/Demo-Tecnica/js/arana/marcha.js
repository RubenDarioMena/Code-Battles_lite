// Marcha de la araña: planifica, una sola vez por actor, dónde y cuándo apoya cada pie a lo largo de su
// recorrido del guion. Es la técnica habitual de pasos procedurales (cada pie se queda clavado en el suelo
// hasta que se aleja demasiado de su sitio ideal bajo el cuerpo y entonces da un paso hacia donde ese sitio
// estará a mitad de su apoyo), pero horneada: el resultado es una lista de pasos por pata y la pose en
// cualquier instante es una función pura de t. Saltar en la línea de tiempo da la misma pose que llegar
// reproduciendo. Sin Three, sin pantalla y sin reloj: se prueba en Node.
//
// Marco 2D del guion: x este, y sur. Marco de la araña: f hacia delante (su −Z) y r a su derecha (su +X).
import { poseEn } from '../sucesos.js';
import { envolver } from './ik.js';

export const PATAS = ['d1', 'd2', 'd3', 'd4', 'i1', 'i2', 'i3', 'i4'];
/** Tetrápodo alterno de los arácnidos: I1, D2, I3 y D4 frente a D1, I2, D3 e I4. */
export const GRUPO = { i1: 0, d2: 0, i3: 0, d4: 0, d1: 1, i2: 1, d3: 1, i4: 1 };

export const MARCHA = {
  zancada: .42,        // m que avanza un pie en cada paso a la marcha nominal
  alturaPaso: .09,     // m que sube el pie en un paso largo
  vueloPaso: .22,      // s que dura un paso a la marcha nominal
  marchaNominal: .9,   // m/s
  asiento: .035,       // m de descuadre que corrige al detenerse
  giroMax: 1.6,        // rad/s: el cuerpo gira hacia el rumbo del guion sin saltos
  anticipoGiro: .35,   // s: empieza a girar antes de la esquina del recorrido
  agacharse: .4,       // s de anticipación antes de un salto (se agacha y estira las patas de golpe)
  recuperar: .5,       // s de amortiguación tras aterrizar
};
const H = 1 / 60;
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

/** Fase de salto en t: anticipación, vuelo o amortiguación, con su progreso 0..1. */
export function faseSalto(saltos, t, o = MARCHA) {
  for (const s of saltos ?? []) {
    const agacharse = s.agacharse ?? o.agacharse, recuperar = s.recuperar ?? o.recuperar;
    if (t < s.t - agacharse || t >= s.t + s.dur + recuperar) continue;
    if (t < s.t) return { tipo: 'agacha', k: (t - (s.t - agacharse)) / agacharse, s };
    if (t < s.t + s.dur) return { tipo: 'aire', k: (t - s.t) / s.dur, s };
    return { tipo: 'recupera', k: (t - s.t - s.dur) / recuperar, s };
  }
  return null;
}

/**
 * Hornea la marcha de un actor.
 * @param {any} actor actor del guion (puntos, nace, muere y, si salta, saltos)
 * @param {{ id: string, f: number, r: number }[]} pies punto de apoyo de cada pata en reposo, en el marco de la araña
 * @param {Partial<typeof MARCHA>} [opciones]
 */
export function planearMarcha(actor, pies, opciones = {}) {
  const o = { ...MARCHA, ...opciones };
  const p = actor.puntos;
  const saltos = actor.saltos ?? [];
  const tA = Math.min(Number.isFinite(actor.nace) ? Math.max(actor.nace, 0) : p[0].t, p[0].t);
  let fin = p[p.length - 1].t + 3;
  for (const s of saltos) fin = Math.max(fin, s.t + s.dur + (s.recuperar ?? o.recuperar) + 1);
  const tB = Math.max(tA + H, Math.min(fin, Number.isFinite(actor.muere) ? actor.muere : fin));
  const n = Math.min(Math.ceil((tB - tA) / H) + 1, 240 * 60);
  const px = new Float64Array(n), py = new Float64Array(n), yaw = new Float64Array(n);

  // 1) Cuerpo: posición exacta del guion y rumbo suavizado: persigue el rumbo de un poco más adelante con
  // velocidad de giro limitada, así que tuerce antes de la esquina y no da saltos.
  const rumbo = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const q = poseEn(actor, tA + i * H);
    px[i] = q.x; py[i] = q.y; rumbo[i] = q.rumbo;
  }
  const anticipo = Math.round(o.anticipoGiro / H);
  for (let i = 0; i < n; i++) {
    const r = rumbo[Math.min(n - 1, i + anticipo)];
    if (i === 0) { yaw[i] = r; continue; }
    const d = envolver(r - yaw[i - 1]);
    yaw[i] = yaw[i - 1] + Math.sign(d) * Math.min(Math.abs(d), H * Math.min(o.giroMax, 12 * Math.abs(d)));
  }
  const indice = t => limitar(Math.round((t - tA) / H), 0, n - 1);
  const ideal = (j, i) => {
    const c = Math.cos(yaw[i]), s = Math.sin(yaw[i]), { f, r } = pies[j];
    return [px[i] + f * c - r * s, py[i] + f * s + r * c];
  };

  // 2) Pies: arranca con los dos grupos desfasados si ya va andando, para que alternen desde el primer paso.
  const v0 = n > 1 ? Math.hypot(px[1] - px[0], py[1] - py[0]) / H : 0;
  const desfase = v0 > .05 ? o.zancada * .25 : 0;
  const estado = pies.map((pie, j) => {
    const [x, y] = ideal(j, 0), signo = GRUPO[pie.id] ? -1 : 1;
    return { x: x + Math.cos(yaw[0]) * desfase * signo, y: y + Math.sin(yaw[0]) * desfase * signo, paso: null };
  });
  const inicio = estado.map(e => ({ x: e.x, y: e.y }));
  const pasos = pies.map(() => []);
  const despegados = new Set();
  const grupos = [0, 1].map(g => pies.map((pie, j) => j).filter(j => (GRUPO[pies[j].id] ?? j % 2) === g));
  const dar = (j, t, dur, [x1, y1], aire = false) => {
    const e = estado[j];
    e.paso = { t0: t, t1: t + dur, x0: e.x, y0: e.y, x1, y1, aire };
    pasos[j].push(e.paso);
  };

  let arranque = true; // el primer paso tras estar quieta es corto, para que los grupos se desfasen enseguida
  let ultimo = null;   // grupo que dio el último paso
  for (let i = 1; i < n; i++) {
    const t = tA + i * H;
    for (const e of estado) if (e.paso && t >= e.paso.t1 - 1e-9) { e.x = e.paso.x1; e.y = e.paso.y1; e.paso = null; }
    const fase = faseSalto(saltos, t, o);
    if (fase) {
      // Despegue: todos los pies dejan el suelo a la vez y aterrizan bajo su sitio ideal del final del vuelo.
      if (fase.tipo === 'aire' && !despegados.has(fase.s)) {
        despegados.add(fase.s);
        const iFin = indice(fase.s.t + fase.s.dur);
        for (let j = 0; j < pies.length; j++) {
          const e = estado[j];
          if (e.paso) { e.paso.t1 = fase.s.t; e.x = e.paso.x1; e.y = e.paso.y1; e.paso = null; }
          dar(j, fase.s.t, fase.s.dur, ideal(j, iFin), true);
        }
      }
      continue; // anticipación, vuelo y amortiguación: los pies no buscan sitio nuevo
    }
    const errores = estado.map((e, j) => { const [x, y] = ideal(j, i); return Math.hypot(e.x - x, e.y - y); });
    let v = 0;
    for (let j = 0; j < pies.length; j++) {
      const [a, b] = ideal(j, i), [c, d] = ideal(j, i - 1);
      v = Math.max(v, Math.hypot(a - c, b - d) / H);
    }
    const andando = v > .05;
    if (!andando) arranque = true;
    const zancada = o.zancada * limitar(Math.sqrt(v / o.marchaNominal), .6, 1.5);
    // El paso se acorta con la velocidad para que cada grupo apoye más tiempo del que vuela el otro.
    let dur = limitar(Math.min(o.vueloPaso, zancada / (2.1 * Math.max(v, 1e-3))), .1, .32);
    let umbral = andando ? Math.max(.04, (zancada - v * dur) / 2) : o.asiento;
    let adelanto = andando ? Math.min(.5, umbral / v) : 0;
    if (andando && arranque) { umbral = o.asiento; adelanto = 0; dur = Math.min(dur, .13); }
    const peor = g => Math.max(...grupos[g].map(j => errores[j]));
    const enVuelo = g => grupos[g].some(j => estado[j].paso);
    // Un grupo solo levanta las patas con el otro entero en el suelo, así que siempre quedan cuatro apoyos, y
    // los grupos se turnan: si el que pisó el último vuelve a necesitar paso, se adelanta el otro (salvo que
    // el otro apenas esté descuadrado, como al asentarse parada).
    if (!enVuelo(0) && !enVuelo(1) && Math.max(peor(0), peor(1)) > umbral) {
      let g = ultimo === null ? (peor(0) >= peor(1) ? 0 : 1) : 1 - ultimo;
      if (peor(g) < umbral * .5) g = 1 - g;
      const destino = indice(t + dur + adelanto);
      for (const j of grupos[g]) if (errores[j] > .015) dar(j, t, dur, ideal(j, destino));
      ultimo = g;
      if (andando) arranque = false;
    }
  }
  return { tA, H, n, px, py, yaw, pies, pasos, inicio, saltos, opciones: o };
}

const muestra = (arr, plan, t, angulo = false) => {
  const x = limitar((t - plan.tA) / plan.H, 0, plan.n - 1), i = Math.floor(x), k = x - i;
  if (i >= plan.n - 1) return arr[plan.n - 1];
  return angulo ? arr[i] + envolver(arr[i + 1] - arr[i]) * k : arr[i] + (arr[i + 1] - arr[i]) * k;
};
/** Rumbo suavizado del cuerpo en t (radianes desde +x hacia +y). */
export const rumboEn = (plan, t) => muestra(plan.yaw, plan, t, true);

/** Sitio ideal de un pie bajo el cuerpo en t (donde caería si la araña estuviera quieta). */
export function idealEn(plan, j, t) {
  const x = muestra(plan.px, plan, t), y = muestra(plan.py, plan, t), a = rumboEn(plan, t);
  const { f, r } = plan.pies[j], c = Math.cos(a), s = Math.sin(a);
  return [x + f * c - r * s, y + f * s + r * c];
}

const suave = k => k * k * k * (k * (k * 6 - 15) + 10);
/**
 * Estado de un pie en t: apoyado (clavado en x, y), dando un paso (con su altura sobre el suelo) o en el aire
 * durante un salto (el animador lo coloca respecto al cuerpo).
 * @returns {{ fase: 'apoyo'|'paso'|'aire', x: number, y: number, alto: number, u: number, paso: any }}
 */
export function pieEn(plan, j, t) {
  const lista = plan.pasos[j];
  let a = 0, b = lista.length - 1, hallado = -1;
  while (a <= b) {
    const m = (a + b) >> 1;
    if (lista[m].t0 <= t) { hallado = m; a = m + 1; } else b = m - 1;
  }
  if (hallado < 0) return { fase: 'apoyo', x: plan.inicio[j].x, y: plan.inicio[j].y, alto: 0, u: 0, paso: null };
  const paso = lista[hallado];
  if (t >= paso.t1) return { fase: 'apoyo', x: paso.x1, y: paso.y1, alto: 0, u: 1, paso };
  const u = (t - paso.t0) / (paso.t1 - paso.t0);
  if (paso.aire) return { fase: 'aire', x: paso.x0, y: paso.y0, alto: 0, u, paso };
  const k = suave(u), largo = Math.hypot(paso.x1 - paso.x0, paso.y1 - paso.y0);
  // Sube deprisa y baja con más cuidado; los pasos cortos de asiento apenas levantan el pie.
  const alto = plan.opciones.alturaPaso * limitar(largo / .25, .35, 1) * Math.sin(Math.PI * Math.pow(u, .8));
  return { fase: 'paso', x: paso.x0 + (paso.x1 - paso.x0) * k, y: paso.y0 + (paso.y1 - paso.y0) * k, alto, u, paso };
}
