// Actores del guion en la escena (porción 3): coloca cada unidad según su pose en t, la apoya en el terreno
// y la anima por código sobre los pivotes con nombre de su GLB (PLAN Q22). El transporte y la araña usan
// su clip horneado «ciclo» con un AnimationMixer llevado al tiempo del guion (determinista al saltar).
import { poseEn } from './sucesos.js';

const TAU = Math.PI * 2;
/** Rumbo del guion (radianes desde +x hacia +y) → giro Y de un modelo que mira a −Z. */
const giroDe = rumbo => -rumbo - Math.PI / 2;

function pivotes(obj, nombres) {
  const out = {};
  for (const n of nombres) {
    let hallado = null;
    obj.traverse(o => { if (!hallado && (o.userData?.pivote === n || o.name === n || o.name === 'L0_' + n)) hallado = o; });
    if (hallado) out[n] = { o: hallado, r: hallado.rotation.clone(), p: hallado.position.clone() };
  }
  return out;
}

/** Animación por clave: recibe la pose y el tiempo; ajusta solo rotaciones relativas a la pose de reposo. */
const ANIMADORES = {
  'unidad.dron': {
    pivotes: ['rotor_1', 'rotor_2', 'rotor_3', 'rotor_4'],
    animar(pv, pose, t) {
      let i = 0;
      for (const k of ['rotor_1', 'rotor_2', 'rotor_3', 'rotor_4']) {
        const v = pv[k]; if (!v) continue;
        v.o.rotation.y = v.r.y + (i++ % 2 ? -1 : 1) * t * 60;
      }
    },
  },
  'unidad.oruga': {
    pivotes: ['arma', 'oruga_i', 'oruga_d'],
    animar(pv, pose, t, ctx) {
      if (pv.arma) pv.arma.o.rotation.y = pv.arma.r.y + ctx.apuntar;
      for (const k of ['oruga_i', 'oruga_d']) if (pv[k]) pv[k].o.position.y = pv[k].p.y + Math.sin(pose.recorrido * 9) * .006;
    },
  },
  'unidad.tanque': {
    pivotes: ['torreta', 'elevacion', 'oruga_i', 'oruga_d'],
    animar(pv, pose, t, ctx) {
      if (pv.torreta) pv.torreta.o.rotation.y = pv.torreta.r.y + ctx.apuntar;
      // Elevación de tiro y retroceso breve tras cada disparo.
      if (pv.elevacion) pv.elevacion.o.rotation.x = pv.elevacion.r.x - .32 + ctx.retroceso * .12;
      for (const k of ['oruga_i', 'oruga_d']) if (pv[k]) pv[k].o.position.y = pv[k].p.y + Math.sin(pose.recorrido * 7) * .008;
    },
  },
  'unidad.whl': {
    pivotes: ['aro', 'nucleo', 'iman_1', 'iman_2'],
    animar(pv, pose, t) {
      if (pv.aro) pv.aro.o.rotation.x = pv.aro.r.x - pose.recorrido / .55;
      if (pv.nucleo) pv.nucleo.o.rotation.y = pv.nucleo.r.y + t * 3;
      for (const [i, k] of ['iman_1', 'iman_2'].entries()) if (pv[k]) pv[k].o.rotation.z = pv[k].r.z + Math.sin(t * 6 + i * Math.PI) * .25;
    },
  },
  'unidad.veh': {
    pivotes: ['rueda_dd', 'rueda_di', 'rueda_td', 'rueda_ti'],
    animar(pv, pose) {
      for (const k of ['rueda_dd', 'rueda_di', 'rueda_td', 'rueda_ti']) if (pv[k]) pv[k].o.rotation.x = pv[k].r.x - pose.recorrido / .32;
    },
  },
  'unidad.torreta': {
    pivotes: ['base_giro', 'telescopio_1', 'telescopio_2', 'telescopio_3', 'telescopio_4'],
    animar(pv, pose, t, ctx) {
      if (pv.base_giro) pv.base_giro.o.rotation.y = pv.base_giro.r.y + ctx.apuntar;
      // El telescopio se estira hacia arriba mientras carga la singularidad. Los tramos van anidados (cada uno
      // hijo del anterior), así que cada uno sube un paso fijo respecto a su padre; la vertical del mundo se
      // expresa en el marco del padre porque en el GLB su +Y local apunta hacia abajo (BUG-0002).
      for (const k of ['telescopio_1', 'telescopio_2', 'telescopio_3', 'telescopio_4']) {
        const v = pv[k]; if (!v) continue;
        const e = v.o.parent.matrixWorld.elements;
        const n = Math.hypot(e[1], e[5], e[9]) || 1, paso = ctx.carga * .18 / n;
        v.o.position.set(v.p.x + e[1] / n * paso, v.p.y + e[5] / n * paso, v.p.z + e[9] / n * paso);
      }
    },
  },
  'unidad.t1': {
    pivotes: ['torreta'],
    animar(pv, pose, t, ctx) { if (pv.torreta) pv.torreta.o.rotation.y = pv.torreta.r.y + ctx.apuntar; },
  },
};

/**
 * @param {{ THREE: any, mundo: any, guion: { actores: any[], sucesos: any[] }, dt: number }} opciones
 */
export function crearActores({ THREE, mundo, guion, dt }) {
  const vivos = [];
  const raiz = mundo.raiz;
  const vuelo = { v: 2.5 };
  // Disparos por tirador, para orientar torretas y retroceso.
  const disparos = new Map();
  for (const s of guion.sucesos) {
    if (s.tipo !== 'disparo') continue;
    if (!disparos.has(s.unidad)) disparos.set(s.unidad, []);
    disparos.get(s.unidad).push({ t: s.paso * dt, x: s.datos.x, y: s.datos.y });
  }
  const carga = guion.sucesos.find(s => s.tipo === 'singularidad-carga');
  const fin = guion.sucesos.find(s => s.tipo === 'singularidad');
  // Espaguetificación: los devorados se estiran hacia el centro desde que se forma el horizonte.
  const devorados = new Map(guion.sucesos.filter(s => s.tipo === 'devorado').map(s => [s.unidad, s.paso * dt]));
  const tForma = fin ? fin.paso * dt : Infinity;
  const centro = fin ? [fin.datos.x, fin.datos.y] : [0, 0];

  for (const a of guion.actores) {
    let obj = mundo.unidades.get(a.id);
    if (!obj) {
      obj = mundo.plantillas.get(a.clave)?.();
      if (!obj) { console.info('Demo · sin modelo para', a.clave); continue; }
      obj.name = a.id;
      raiz.add(obj);
      mundo.unidades.set(a.id, obj);
    }
    obj.userData.chip = a.id.replace(/^oleada-/, '').toUpperCase();
    const anim = ANIMADORES[a.clave];
    const pv = anim ? pivotes(obj, anim.pivotes) : {};
    let mezcla = null;
    const clip = obj.animations?.find(c => c.name === 'ciclo') ?? obj.children[0]?.animations?.find?.(c => c.name === 'ciclo');
    if (clip) { mezcla = new THREE.AnimationMixer(obj); mezcla.clipAction(clip).play(); }
    vivos.push({ a, obj, anim, pv, mezcla, clipDur: clip?.duration ?? 1 });
  }

  function apuntar(x, y, giroCuerpo, t, tiros) {
    // Mira al último objetivo disparado en los 3 s previos (o al siguiente en 1 s); si no, al frente.
    if (!tiros) return { apuntar: 0, retroceso: 0 };
    let i = tiros.findLastIndex(d => d.t <= t + 1);
    if (i < 0 || t - tiros[i].t > 3) return { apuntar: 0, retroceso: 0 };
    const d = tiros[i];
    const giroObjetivo = giroDe(Math.atan2(d.y - y, d.x - x));
    let delta = giroObjetivo - giroCuerpo;
    delta = ((delta + Math.PI) % TAU + TAU) % TAU - Math.PI;
    const desde = t - d.t;
    return { apuntar: delta, retroceso: desde >= 0 && desde < .4 ? 1 - desde / .4 : 0 };
  }

  return {
    get lista() { return vivos; },
    aplicar(p) { vuelo.v = p['unidad.dron.altura'] ?? vuelo.v; },
    actualizar(t) {
      const kCarga = carga && fin ? Math.min(1, Math.max(0, (t - carga.paso * dt) / ((fin.paso - carga.paso) * dt))) * (t < fin.paso * dt + 9 ? 1 : 0) : 0;
      for (const v of vivos) {
        const { a, obj } = v;
        const pose = poseEn(a, t);
        obj.visible = pose.vivo;
        if (!pose.vivo) continue;
        const x = pose.x, y = pose.y;
        const suelo = mundo.alturaEn(x, y);
        obj.position.set(x, suelo + (a.vuelo ? vuelo.v + Math.sin(t * 2.3 + x) * .08 : 0), y);
        let giro = giroDe(pose.rumbo);
        const td = devorados.get(a.id);
        if (td !== undefined && t >= tForma && t < td) {
          const k = (t - tForma) / Math.max(.1, td - tForma);
          giro = giroDe(Math.atan2(centro[1] - y, centro[0] - x));
          obj.scale.set(1 - .65 * k, 1 - .55 * k, 1 + 3 * k * k);
        } else if (obj.scale.z !== 1) obj.scale.set(1, 1, 1);
        obj.rotation.y = giro;
        if (a.vuelo) obj.rotation.z = Math.min(.25, pose.vel * .04) * Math.sin(t * .7 + x); // alabeo leve
        const ctx = { ...apuntar(x, y, giro, t, disparos.get(a.id)), carga: a.clave === 'unidad.torreta' ? kCarga : 0 };
        v.anim?.animar(v.pv, pose, t, ctx);
        // Clip horneado al paso del guion: avanza con la marcha (o en sitio mientras trabaja).
        if (v.mezcla) v.mezcla.setTime((pose.vel > 0 ? pose.recorrido / Math.max(.3, pose.vel) : t) % v.clipDur);
      }
    },
  };
}
