// Actores del guion en la escena (porción 3): coloca cada unidad según su pose en t, la apoya en el terreno
// y la anima por código sobre los pivotes con nombre de su GLB (PLAN Q22). El transporte usa su clip horneado
// «ciclo» con un AnimationMixer llevado al tiempo del guion (determinista al saltar). La araña anda y salta
// con pasos planificados e IK en las ocho patas (js/arana/).
import { poseEn } from './sucesos.js';
import { crearAnimadorArana, registrarArana } from './arana/animador.js';
import { conectarRig } from '../../../paquetes/vista-3d/rig.js';
import { estadoRig } from '../../../paquetes/vista-3d/cv2/torreta.js';

const TAU = Math.PI * 2;
/** Rumbo del guion (radianes desde +x hacia +y) → giro Y de un modelo que mira a −Z. */
const giroDe = rumbo => -rumbo - Math.PI / 2;
const ELEV_MIN = 12 * Math.PI / 180;
const suave = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const mezclarAngulo = (a, b, k) => a + ((((b - a) + Math.PI) % TAU + TAU) % TAU - Math.PI) * k;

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
export function crearActores({ THREE, mundo, guion, dt, rigs = {} }) {
  const vivos = [];
  const raiz = mundo.raiz;
  const vuelo = { v: 2.5 };
  // Disparos por tirador, para orientar torretas y retroceso.
  const disparos = new Map();
  for (const s of guion.sucesos) {
    if (s.tipo !== 'disparo') continue;
    if (!disparos.has(s.unidad)) disparos.set(s.unidad, []);
    disparos.get(s.unidad).push({ t: s.paso * dt, x: s.datos.x, y: s.datos.y, z: s.datos.z ?? 0 });
  }
  // Puertas de la muralla: cada una con su lista de sucesos abre/cierra (función pura de t).
  const puertas = new Map();
  for (const s of guion.sucesos) {
    if (s.tipo !== 'puerta') continue;
    if (!puertas.has(s.datos.puerta)) puertas.set(s.datos.puerta, []);
    puertas.get(s.datos.puerta).push({ t: s.paso * dt, abre: s.datos.estado === 'abre' });
  }
  const aperturaPuerta = (lista, t) => {
    const e = lista.findLast(x => x.t <= t);
    if (!e) return 0;
    const k = suave((t - e.t) / 1.4);
    return e.abre ? k : 1 - k;
  };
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
    // Torreta esfera: su rig completo (azimut, inclinación, hojas y telescopio-cañón) con el solver de Campaign.
    let rig = null;
    const datosRig = rigs[a.clave];
    if (datosRig && obj.getObjectByName('L0_' + datosRig.mapa.raiz)) {
      try { rig = { solver: conectarRig(THREE, obj, datosRig.rig, 0), mapa: datosRig.mapa, ...combate(disparos.get(a.id) ?? []) }; }
      catch (e) { console.info('Demo · rig sin conectar', a.id, e.message); }
    }
    const anim = rig ? null : ANIMADORES[a.clave];
    const pv = anim ? pivotes(obj, anim.pivotes) : {};
    // Araña: marcha y salto con IK; sustituye a su clip «ciclo», que queda solo de reserva.
    const arana = a.clave === 'unidad.arana' && mundo.alturaEn ? crearAnimadorArana({ THREE, obj, actor: a, alturaEn: mundo.alturaEn }) : null;
    registrarArana(obj, arana);
    let mezcla = null;
    const clip = arana ? null : obj.animations?.find(c => c.name === 'ciclo') ?? obj.children[0]?.animations?.find?.(c => c.name === 'ciclo');
    if (clip) { mezcla = new THREE.AnimationMixer(obj); mezcla.clipAction(clip).play(); }
    vivos.push({ a, obj, anim, pv, mezcla, clipDur: clip?.duration ?? 1, rig, arana });
  }

  /** Ventanas de combate de un tirador: abierta desde 2,5 s antes del primer disparo hasta 3,5 s tras el último. */
  function combate(tiros) {
    const ventanas = [];
    for (const d of tiros) {
      const v = ventanas[ventanas.length - 1];
      if (v && d.t - 2.5 <= v.t1) v.t1 = d.t + 3.5;
      else ventanas.push({ t0: d.t - 2.5, t1: d.t + 3.5 });
    }
    return { tiros, ventanas };
  }
  /** Apertura 0..1 de la torreta: sube en 2 s al entrar en combate y baja en 1,8 s al acabar. */
  function apertura(ventanas, t) {
    const v = ventanas.findLast(w => w.t0 <= t);
    if (!v) return 0;
    if (t <= v.t1) return suave((t - v.t0) / 2);
    return suave((v.t1 - v.t0) / 2) * (1 - suave((t - v.t1) / 1.8));
  }
  /** Pose del rig de la torreta en t: secuencia de Blender (inclina, abre hojas, saca el cañón), puntería
   * interpolada entre objetivos y un golpe de retroceso del cañón en cada disparo. */
  function poseTorreta(v, x, y, t, kCarga) {
    const { tiros, ventanas, solver, mapa } = v.rig;
    const obj = v.obj;
    const altura = obj.position.y + .595;
    let o = apertura(ventanas, t);
    // Desde lo alto del torreón los blancos quedan a ~45° por debajo y el cañón se escondería en su anillo:
    // la puntería baja como mucho ELEV_MIN (el disparo sale igual hacia su blanco).
    const angulos = q => {
      const h = Math.hypot(q.x - x, q.y - y), suelo = mundo.alturaEn(q.x, q.y);
      q = { ...q, z: Math.max(q.z ?? 0, altura - suelo + Math.tan(ELEV_MIN) * h) };
      const st = estadoRig({ lugar: q, cx: x, cy: y, yaw: Math.atan2(q.y - y, q.x - x) + obj.rotation.y, modo: 'activo' }, t, -Infinity, altura, mundo.alturaEn(q.x, q.y));
      return [st.azimut, st.inclinacion];
    };
    let az, inc, retro = 0;
    if (kCarga > 0 && centro) {
      o = Math.max(o, suave(kCarga * 3));
      [az, inc] = angulos({ x: centro[0], y: centro[1], z: 6 });
    } else if (tiros.length) {
      let i = tiros.findLastIndex(d => d.t <= t + .6);
      if (i < 0) i = 0;
      const actual = angulos(tiros[i]), previo = i > 0 ? angulos(tiros[i - 1]) : actual;
      const k = suave((t - (tiros[i].t - .6)) / .45);
      az = mezclarAngulo(previo[0], actual[0], k);
      inc = mezclarAngulo(previo[1], actual[1], k);
      const ultimo = tiros.findLast(d => d.t <= t);
      const edad = ultimo ? t - ultimo.t : Infinity;
      retro = edad < .25 ? 1 - edad / .25 : 0;
    } else [az, inc] = angulos({ x: x + 10, y, z: 0 });
    solver.aplicar({
      [mapa.azimut]: az, [mapa.inclinacion]: inc,
      [mapa.hojas]: suave((o - .25) / .35),
      [mapa.extension]: suave((o - .55) / .4) * (1 - .35 * retro),
    });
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
    aplicar(p) {
      vuelo.v = p['unidad.dron.altura'] ?? vuelo.v;
      for (const v of vivos) v.arana?.configurar(p);
    },
    actualizar(t) {
      const kCarga = carga && fin ? Math.min(1, Math.max(0, (t - carga.paso * dt) / ((fin.paso - carga.paso) * dt))) * (t < fin.paso * dt + 9 ? 1 : 0) : 0;
      for (const v of vivos) {
        const { a, obj } = v;
        const pose = poseEn(a, t);
        obj.visible = pose.vivo;
        if (!pose.vivo) continue;
        const x = pose.x, y = pose.y;
        const suelo = mundo.alturaEn(x, y);
        obj.position.set(x, suelo + (a.vuelo ? vuelo.v + Math.sin(t * 2.3 + x) * .08 : a.z ?? 0) + (pose.z ?? 0), y);
        let giro = giroDe(pose.rumbo), devorando = 0;
        const td = devorados.get(a.id);
        if (td !== undefined && t >= tForma && t < td) {
          const k = devorando = (t - tForma) / Math.max(.1, td - tForma);
          giro = giroDe(Math.atan2(centro[1] - y, centro[0] - x));
          obj.scale.set(1 - .65 * k, 1 - .55 * k, 1 + 3 * k * k);
        } else if (obj.scale.z !== 1) obj.scale.set(1, 1, 1);
        obj.rotation.y = giro;
        if (a.vuelo) obj.rotation.z = Math.min(.25, pose.vel * .04) * Math.sin(t * .7 + x); // alabeo leve
        const ctx = { ...apuntar(x, y, giro, t, disparos.get(a.id)), carga: a.clave === 'unidad.torreta' ? kCarga : 0 };
        v.anim?.animar(v.pv, pose, t, ctx);
        v.arana?.actualizar(t, pose, { devorando });
        if (v.rig) poseTorreta(v, x, y, t, ctx.carga);
        // Clip horneado al paso del guion: avanza con la marcha (o en sitio mientras trabaja).
        if (v.mezcla) v.mezcla.setTime((pose.vel > 0 ? pose.recorrido / Math.max(.3, pose.vel) : t) % v.clipDur);
      }
      if (mundo.puertas) for (const [nombre, lista] of puertas) mundo.puertas.abrir(nombre, aperturaPuerta(lista, t));
    },
  };
}
