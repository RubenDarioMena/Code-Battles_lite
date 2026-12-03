// Animador de la araña: lleva el plan de marcha (marcha.js) y el IK (ik.js) a los pivotes del GLB.
// Cada cuadro coloca el cuerpo (altura y cabeceo según el terreno bajo los pies, balanceo de la marcha,
// anticipación, vuelo y amortiguación del salto) y resuelve las ocho patas para que cada pie toque el
// suelo donde dice el plan. Solo escribe rotaciones de pivotes y la pose del nodo «cuerpo».
import { resolverPata, envolver } from './ik.js';
import { PATAS, GRUPO, planearMarcha, pieEn, rumboEn, faseSalto } from './marcha.js';

/** Rumbo del guion (radianes desde +x hacia +y) → giro Y de un modelo que mira a −Z. */
const giroDe = rumbo => -rumbo - Math.PI / 2;
const suave = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
/** Claves del Vocabulario que cambian la marcha (el salto lo decide el guion, en sucesos.js). */
export const CLAVES_MARCHA = { 'unidad.arana.zancada': 'zancada', 'unidad.arana.altura-paso': 'alturaPaso' };
const ALTURA_CADERA = .3;       // pivote de cabeceo y alabeo del cuerpo (m sobre el suelo)
const AGACHE = .13, IMPULSO = .06, AMORTIGUA = .1;
// Fuera de userData a propósito: Object3D.clone copia userData con JSON y aquí hay referencias a nodos.
const ESQUELETOS = new WeakMap(), ANIMADORES = new WeakMap();

/** Asocia (o desasocia) el animador vivo de un objeto, para consultar sus apoyos desde fuera. */
export function registrarArana(obj, animador) { if (animador) ANIMADORES.set(obj, animador); else ANIMADORES.delete(obj); }
/** Pies apoyados de una araña en su último cuadro, o null si el objeto no es una araña animada. */
export const apoyosArana = obj => ANIMADORES.get(obj)?.apoyos() ?? null;

/** Matriz de un nodo relativa a un antepasado, con las matrices locales actuales (sin tocar matrixWorld). */
function relativa(THREE, nodo, hasta) {
  const m = new THREE.Matrix4();
  for (let n = nodo; n && n !== hasta; n = n.parent) { n.updateMatrix(); m.premultiply(n.matrix); }
  return m;
}

/** Lee del GLB la cadena de cada pata y la pose de reposo. Se guarda la primera vez, cuando el objeto aún
 * está en reposo, porque el guion reutiliza el mismo objeto al rehacerse. */
export function leerEsqueleto(THREE, obj) {
  if (ESQUELETOS.has(obj)) return ESQUELETOS.get(obj);
  const nodo = n => obj.getObjectByName(n);
  const cuerpo = nodo('cuerpo');
  if (!cuerpo) return null;
  const v = new THREE.Vector3();
  const patas = [];
  for (const id of PATAS) {
    const coxa = nodo('pata_' + id), femur = nodo('femur_' + id), rodilla = nodo('rodilla_' + id), pie = nodo('pie_' + id);
    if (!coxa || !femur || !rodilla || !pie || coxa.parent !== cuerpo) return null;
    pie.geometry?.computeBoundingBox?.();
    const caja = pie.geometry?.boundingBox;
    const radio = caja ? (caja.max.y - caja.min.y) / 2 : .03;
    const enCuerpo = v.setFromMatrixPosition(relativa(THREE, pie, cuerpo)).toArray();
    const enRaiz = new THREE.Vector3().setFromMatrixPosition(relativa(THREE, pie, obj));
    patas.push({
      id, coxa, femur, rodilla, pie, radio,
      datos: {
        cadera: coxa.position.toArray(), giroReposo: 2 * Math.atan2(coxa.quaternion.y, coxa.quaternion.w),
        desvio: femur.position.x, l1: rodilla.position.x, l2: pie.position.x, holgura: 1.2,
      },
      reposo: enCuerpo,
      // Punto de apoyo en el marco 2D de la araña: f hacia delante (−Z), r a la derecha (+X).
      apoyo: { id, f: -enRaiz.z, r: enRaiz.x },
    });
  }
  const pose = n => n && { n, q: n.quaternion.clone(), p: n.position.clone() };
  const esqueleto = {
    cuerpo: pose(cuerpo), abdomen: pose(nodo('abdomen')), cabeza: pose(nodo('cabeza')), antena: pose(nodo('antena')),
    padre: relativa(THREE, cuerpo.parent, obj), cuerpoEnRaiz: relativa(THREE, cuerpo, obj), patas,
  };
  esqueleto.padreInv = esqueleto.padre.clone().invert();
  ESQUELETOS.set(obj, esqueleto);
  return esqueleto;
}

/**
 * @param {{ THREE: any, obj: any, actor: any, alturaEn: (x: number, y: number) => number }} opciones
 */
export function crearAnimadorArana({ THREE, obj, actor, alturaEn }) {
  const esq = leerEsqueleto(THREE, obj);
  if (!esq) { console.info('Demo · araña sin las patas esperadas', actor.id); return null; }
  let opciones = {}, plan = null;
  const m = new THREE.Matrix4(), mCuerpo = new THREE.Matrix4(), inv = new THREE.Matrix4(), giro = new THREE.Matrix4();
  const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), w = new THREE.Vector3(), s = new THREE.Vector3();
  const ejeY = new THREE.Vector3(0, 1, 0), ejeZ = new THREE.Vector3(0, 0, 1), ejeX = new THREE.Vector3(1, 0, 0);
  const apoyos = [], bases = new Array(PATAS.length).fill(0);
  const objetivo = [0, 0, 0];

  function hornear() { plan = planearMarcha(actor, esq.patas.map(p => p.apoyo), opciones); }
  function girar(nodo, eje, angulo) { nodo.quaternion.setFromAxisAngle(eje, angulo); }
  /** Pone el pie j en un punto del marco del cuerpo. */
  function resolver(pata, punto) {
    const r = resolverPata(pata.datos, punto);
    girar(pata.coxa, ejeY, r.coxa);
    girar(pata.femur, ejeZ, r.femur);
    girar(pata.rodilla, ejeZ, r.rodilla);
  }
  /** Puntos del marco del cuerpo para el vuelo: patas recogidas y patas que buscan el suelo al aterrizar. */
  function recogida(pata, k) {
    const [cx, cy, cz] = pata.datos.cadera, [rx, ry, rz] = pata.reposo;
    return [cx + (rx - cx) * (1 - .4 * k), ry + (cy - .06 - ry) * k, cz + (rz - cz) * (1 - .4 * k)];
  }
  function alcance(pata) {
    const [cx, , cz] = pata.datos.cadera, [rx, ry, rz] = pata.reposo;
    return [cx + (rx - cx) * 1.06, ry - .02, cz + (rz - cz) * 1.06 - .07];
  }
  const mezclar = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const aCuerpo = (x, h, y) => v.set(x, h, y).applyMatrix4(inv).toArray();

  return {
    configurar(p) {
      const nuevas = {};
      for (const [clave, nombre] of Object.entries(CLAVES_MARCHA)) if (Number.isFinite(p?.[clave])) nuevas[nombre] = p[clave];
      if (JSON.stringify(nuevas) !== JSON.stringify(opciones)) { opciones = nuevas; plan = null; }
    },
    get plan() { if (!plan) hornear(); return plan; },
    /**
     * @param {number} t tiempo del guion
     * @param {{ x: number, y: number, vel: number, z?: number }} pose pose del guion (actores.js ya colocó la raíz)
     * @param {{ devorando?: number }} [extra] progreso 0..1 de la espaguetificación (patas al aire)
     */
    actualizar(t, pose, extra = {}) {
      if (!plan) hornear();
      const o = plan.opciones;
      const devorando = extra.devorando ?? 0;
      if (!devorando) obj.rotation.y = giroDe(rumboEn(plan, t));
      const suelo = alturaEn(pose.x, pose.y);
      // Suelo de cada pie: el de su apoyo o, si está en el aire, el de su despegue mezclado con el de su destino.
      // La maqueta es de terrazas con escalones verticales: así la altura del cuerpo cambia sin saltos aunque
      // un pie pase de una terraza a otra.
      const pies = esq.patas.map((p, j) => pieEn(plan, j, t));
      const alturas = pies.map((pie, j) => {
        if (pie.fase === 'apoyo') return (bases[j] = alturaEn(pie.x, pie.y));
        const { paso } = pie, g0 = alturaEn(paso.x0, paso.y0), g1 = alturaEn(paso.x1, paso.y1);
        // Al subir de terraza el pie gana la altura pronto; al bajar, la pierde tarde (no atraviesa el canto).
        const k = g1 > g0 ? suave(pie.u * 1.6) : suave((pie.u - .4) / .6);
        bases[j] = g0 + (g1 - g0) * k;
        return g0 + (g1 - g0) * suave(pie.u);
      });
      const media = ids => ids.reduce((a, id) => a + alturas[PATAS.indexOf(id)], 0) / ids.length;
      let dy = alturas.reduce((a, b) => a + b, 0) / alturas.length - suelo;
      let cabeceo = Math.atan2(media(['d1', 'i1']) - media(['d4', 'i4']), 1.05) * .85;
      let alabeo = Math.atan2(media(['d1', 'd2', 'd3', 'd4']) - media(['i1', 'i2', 'i3', 'i4']), 1.1) * .85;
      // Marcha: el cuerpo sube un poco con cada paso y se inclina hacia el grupo que apoya.
      let subida = 0, lado = 0;
      pies.forEach((pie, j) => {
        if (pie.fase !== 'paso') return;
        const b = Math.sin(Math.PI * pie.u);
        subida += b / 8;
        lado += (GRUPO[PATAS[j]] ? 1 : -1) * b / 8;
      });
      dy += subida * .025;
      alabeo += lado * .035;
      const fase = faseSalto(plan.saltos, t, o);
      let abdomen = 0;
      if (fase?.tipo === 'agacha') {
        // Se agacha con el morro alto y, en el último 30 %, estira las patas de golpe con los pies aún clavados.
        const k = fase.k, baja = suave(k / .7), estira = suave((k - .7) / .3);
        dy += -AGACHE * baja + (AGACHE + IMPULSO) * estira;
        cabeceo += .12 * baja + .04 * estira; abdomen = .25 * baja;
      } else if (fase?.tipo === 'aire') {
        // La parábola la pone la raíz (pose.z del guion); el cuerpo pasa del morro alto al morro bajo para caer.
        const k = fase.k;
        dy += IMPULSO * (1 - suave(k / .25));
        cabeceo += .16 + (-.14 - .16) * suave(k);
        abdomen = .25 * (1 - suave(k / .4)) - .2 * suave((k - .5) / .5);
      } else if (fase?.tipo === 'recupera') {
        const k = fase.k;
        dy -= AMORTIGUA * (k < .25 ? suave(k / .25) : 1 - suave((k - .25) / .75));
        cabeceo += -.14 * (1 - suave(k / .6));
        abdomen = -.2 * (1 - suave(k));
      }
      cabeceo = limitar(cabeceo, -.45, .45);
      alabeo = limitar(alabeo, -.35, .35);

      // Cuerpo: gira sobre la altura de las caderas y sube o baja respecto a la raíz.
      e.set(cabeceo, 0, alabeo, 'XZY');
      giro.makeRotationFromEuler(e);
      obj.updateWorldMatrix(true, false);
      const colocar = () => {
        m.makeTranslation(0, ALTURA_CADERA + dy, 0).multiply(giro).multiply(mCuerpo.makeTranslation(0, -ALTURA_CADERA, 0)).multiply(esq.cuerpoEnRaiz);
        inv.multiplyMatrices(obj.matrixWorld, m);
      };
      colocar();
      // Alcance: si un pie apoyado quedó en una terraza más baja, el cuerpo baja lo justo para que la pata llegue.
      if (!devorando) {
        let exceso = 0;
        esq.patas.forEach((pata, j) => {
          if (pies[j].fase !== 'apoyo') return;
          const { cadera, desvio, l1, l2 } = pata.datos;
          v.fromArray(cadera).applyMatrix4(inv);
          const cx = pies[j].x - v.x, cz = pies[j].y - v.z, d = Math.hypot(cx, cz) || 1;
          const r = Math.max(0, d - desvio), cy = bases[j] + pata.radio;
          exceso = Math.max(exceso, v.y - cy - Math.sqrt(Math.max(0, (l1 + l2 - .02) ** 2 - r * r)));
        });
        if (exceso > 0) { dy -= Math.min(exceso, .4); colocar(); }
      }
      mCuerpo.multiplyMatrices(esq.padreInv, m);
      mCuerpo.decompose(esq.cuerpo.n.position, esq.cuerpo.n.quaternion, s);
      inv.invert();

      // Patas.
      apoyos.length = 0;
      esq.patas.forEach((pata, j) => {
        const pie = pies[j];
        let punto;
        if (devorando) {
          const k = .5 + .5 * Math.sin(t * 15 + j * 1.7);
          punto = mezclar(recogida(pata, .6 + .4 * devorando), alcance(pata), k);
        } else if (pie.fase === 'aire') {
          const u = pie.u, { paso } = pie;
          const desde = aCuerpo(paso.x0, alturaEn(paso.x0, paso.y0) + pata.radio, paso.y0);
          const hasta = aCuerpo(paso.x1, alturaEn(paso.x1, paso.y1) + pata.radio, paso.y1);
          if (u < .2) punto = mezclar(desde, recogida(pata, 1), suave(u / .2));
          else if (u < .7) punto = mezclar(recogida(pata, 1), alcance(pata), suave((u - .2) / .5));
          else punto = mezclar(alcance(pata), hasta, suave((u - .7) / .3));
        } else {
          punto = aCuerpo(pie.x, bases[j] + pata.radio + pie.alto, pie.y);
          if (pie.fase === 'apoyo') apoyos.push({ pata, x: pie.x, y: pie.y, h: bases[j] });
        }
        objetivo[0] = punto[0]; objetivo[1] = punto[1]; objetivo[2] = punto[2];
        resolver(pata, objetivo);
      });

      // Detalles: abdomen que respira con la marcha, cabeza que mira hacia el giro y antena con inercia.
      const ritmo = pose.vel > 0 ? (pose.recorrido ?? 0) * 6 : t * 1.4;
      if (esq.abdomen) esq.abdomen.n.quaternion.copy(esq.abdomen.q).multiply(q.setFromAxisAngle(ejeX, Math.sin(ritmo) * .04 - abdomen));
      if (esq.cabeza) {
        const giroCabeza = limitar(envolver(rumboEn(plan, t + .25) - rumboEn(plan, t)) * -.8, -.35, .35);
        esq.cabeza.n.quaternion.copy(esq.cabeza.q).multiply(q.setFromAxisAngle(ejeY, giroCabeza));
      }
      if (esq.antena) esq.antena.n.quaternion.copy(esq.antena.q).multiply(q.setFromAxisAngle(ejeX, Math.sin(t * 3.1 + pose.x) * .08 + subida * .4 - cabeceo * .5));
    },
    /** Pies apoyados del último cuadro: dónde está de verdad la malla de cada pie (x, z de Three y la cota de su
     * base) y dónde lo quería el plan (objetivo y suelo), para «pies en el suelo». */
    apoyos() {
      return apoyos.map(({ pata, x, y, h }) => {
        pata.pie.updateWorldMatrix(true, false);
        w.setFromMatrixPosition(pata.pie.matrixWorld);
        return { pata: pata.id, x: w.x, z: w.z, base: w.y - pata.radio, objetivo: [x, y], suelo: h, desvio: Math.hypot(w.x - x, w.z - y) };
      });
    },
  };
}
