// Guion técnico de la demo (porción 3): actores con recorridos por fotogramas clave y sucesos del protocolo
// ({ paso, tipo, unidad?, datos? }, origen temporal paso × DT), que leen las recetas de paquetes/vfx.
// Todo es función pura de (parámetros, planos): mismo guion en cada vuelta y al saltar en la línea de tiempo.
// Coordenadas en metros de la maqueta: x este, y sur. Sin Math.random ni reloj.

export const DT = 0.05;

/** RNG con semilla (mulberry32). */
function rng(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Lugares del guion (los decide el motor; la cámara y su encuadre, Astra en planos.json).
export const LUGARES = {
  puerta: [207, 81.5],
  vado: [214, 81.3],
  frenteTanques: [252, 81],
  singularidad: [236, 80],
  almacen: [190, 84],
};

const BANDO = { arana: 'ataque', oruga: 'ataque', dron: 'ataque', tanque: 'ataque' };
/** Tiempos del salto de la araña (s): asentar las patas, agacharse antes de despegar y amortiguar al caer. */
export const SALTO = { asentar: .45, agacharse: .4, recuperar: .5 };
export const bandoDe = clave => BANDO[clave.replace('unidad.', '')] ?? 'defensa';

/** Pose de un actor en t: posición interpolada entre fotogramas clave y rumbo del tramo. Si el actor salta
 * (actor.saltos), z es la altura de la parábola sobre el suelo durante el vuelo. */
export function poseEn(actor, t) {
  const q = poseSobreSuelo(actor, t);
  if (actor.saltos) q.z = alturaSalto(actor.saltos, t);
  return q;
}
/** Altura del cuerpo sobre su apoyo durante un salto: parábola de altura s.altura entre s.t y s.t + s.dur. */
export function alturaSalto(saltos, t) {
  for (const s of saltos) if (t >= s.t && t < s.t + s.dur) { const u = (t - s.t) / s.dur; return 4 * s.altura * u * (1 - u); }
  return 0;
}
function poseSobreSuelo(actor, t) {
  const p = actor.puntos;
  if (actor.renace != null && t >= actor.renace) return { x: p[0].x, y: p[0].y, rumbo: actor.rumbo0 ?? rumboDe(p, 0), vel: 0, recorrido: 0, vivo: true };
  const vivo = t >= actor.nace && t < actor.muere;
  if (t <= p[0].t) return { x: p[0].x, y: p[0].y, rumbo: actor.rumbo0 ?? rumboDe(p, 0), vel: 0, recorrido: 0, vivo };
  let recorrido = 0;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i], b = p[i + 1];
    const largo = Math.hypot(b.x - a.x, b.y - a.y);
    if (t < b.t) {
      const k = (t - a.t) / (b.t - a.t);
      const vel = largo / (b.t - a.t);
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, rumbo: largo > 1e-6 ? Math.atan2(b.y - a.y, b.x - a.x) : rumboDe(p, i), vel, recorrido: recorrido + largo * k, vivo };
    }
    recorrido += largo;
  }
  const u = p[p.length - 1];
  return { x: u.x, y: u.y, rumbo: actor.rumboFinal ?? rumboDe(p, p.length - 1), vel: 0, recorrido, vivo };
}
/** Rumbo del último tramo con desplazamiento anterior a i (o del primero si no hay). */
function rumboDe(p, i) {
  for (let j = Math.min(i, p.length - 2); j >= 0; j--) {
    const a = p[j], b = p[j + 1];
    if (Math.hypot(b.x - a.x, b.y - a.y) > 1e-6) return Math.atan2(b.y - a.y, b.x - a.x);
  }
  for (let j = 0; j < p.length - 1; j++) {
    const a = p[j], b = p[j + 1];
    if (Math.hypot(b.x - a.x, b.y - a.y) > 1e-6) return Math.atan2(b.y - a.y, b.x - a.x);
  }
  return Math.PI; // mira al oeste
}

/**
 * @param {Record<string, any>} p parámetros resueltos del Vocabulario
 * @param {{ duracion: number }} planos
 * @param {{ x: number, y: number, giro: number, id: string, clave: string }[]} iniciales unidades de escena.json (defensa)
 */
export function crearSucesos(p, planos, iniciales = [], semilla = 20261130) {
  const azar = rng(semilla);
  const entre = (a, b) => a + (b - a) * azar();
  const duracion = planos.duracion;
  const actores = [], sucesos = [];
  const porId = new Map();
  const VEL = { transporte: 1.2, tanque: 1.2 };
  const vel = clave => Math.max(.1, p[`unidad.${clave}.velocidad`] ?? VEL[clave] ?? 2);
  const suceso = (t, tipo, unidad, datos) => sucesos.push({ paso: Math.round(t / DT), tipo, unidad, datos });

  function actor(id, clave, nace, puntos, extra = {}) {
    const a = { id, clave: 'unidad.' + clave, bando: bandoDe(clave), nace, muere: duracion + 1, puntos, ...extra };
    actores.push(a);
    porId.set(id, a);
    return a;
  }
  /** Recorrido a velocidad constante desde t0 por una lista de puntos. */
  function ruta(t0, v, ...pts) {
    const out = [{ t: t0, x: pts[0][0], y: pts[0][1] }];
    let t = t0;
    for (let i = 1; i < pts.length; i++) {
      const [x, y, espera = 0] = pts[i];
      const prev = out[out.length - 1];
      t += Math.hypot(x - prev.x, y - prev.y) / v;
      out.push({ t, x, y });
      if (espera) { t += espera; out.push({ t, x, y }); }
    }
    return out;
  }
  /** Recorrido que llega al último punto en tLlegada a velocidad v; si tendría que salir antes de t=0,
   * arranca en t=0 ya avanzado por el camino (entra en escena desde el borde de la marcha). */
  function rutaHasta(tLlegada, v, ...pts) {
    let largo = 0;
    for (let i = 1; i < pts.length; i++) largo += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    let t0 = tLlegada - largo / v;
    let recorte = t0 < 0 ? -t0 * v : 0;
    if (t0 < 0) t0 = 0;
    while (recorte > 0 && pts.length > 1) {
      const [a, b] = pts, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (recorte >= l) { pts = pts.slice(1); recorte -= l; continue; }
      const k = recorte / l;
      pts = [[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], ...pts.slice(1)];
      recorte = 0;
    }
    return ruta(t0, v, ...pts);
  }
  /** Marcha que acaba con un salto hacia delante hasta el último punto, al que llega en tLlegada: anda hasta
   * el despegue, asienta las patas, se agacha y vuela en parábola (duración de caída libre para su altura). */
  function rutaConSalto(tLlegada, v, distancia, altura, ...pts) {
    const fin = pts[pts.length - 1], antes = pts[pts.length - 2];
    const largo = Math.hypot(fin[0] - antes[0], fin[1] - antes[1]);
    const k = Math.min(distancia, largo * .8) / largo;
    const despegue = [fin[0] - (fin[0] - antes[0]) * k, fin[1] - (fin[1] - antes[1]) * k];
    const dur = Math.sqrt(8 * altura / 9.81);
    const espera = SALTO.asentar + SALTO.agacharse;
    const r = rutaHasta(tLlegada - dur - espera, v, ...pts.slice(0, -1), despegue);
    const t = r[r.length - 1].t + espera;
    r.push({ t, x: despegue[0], y: despegue[1] }, { t: t + dur, x: fin[0], y: fin[1] });
    return { r, salto: { t, dur, altura, agacharse: SALTO.agacharse, recuperar: SALTO.recuperar } };
  }
  /** Primer instante en que el actor está a menos de r metros del punto (o Infinity). */
  function alcanza(a, punto, r) {
    for (let t = a.nace; t <= duracion; t += .25) {
      const q = poseEn(a, t);
      if (Math.hypot(q.x - punto[0], q.y - punto[1]) < r) return t;
    }
    return Infinity;
  }
  const altoMuro = p['muralla.escala-alto'] ?? 2;
  // Altura del blanco: la de vuelo para los drones; para los demás, su centro más la parábola si está saltando.
  const alto = (a, q) => a.vuelo ? (p['unidad.dron.altura'] ?? 2.5) : 0.6 + (q?.z ?? 0);
  function muere(a, t, tipo = 'derribo') {
    a.muere = t;
    const q = poseEn(a, t - 1e-3);
    suceso(t, tipo, a.id, { x: q.x, y: q.y, z: alto(a, q) });
  }
  /** Disparo de un defensor a un actor, con su impacto al llegar. */
  function disparo(tirador, objetivo, tImpacto, vuelo = 0.6, arma = 'misil') {
    const o = poseEn(objetivo, tImpacto);
    const s = poseEn(tirador, tImpacto - vuelo);
    const z0 = tirador.vuelo ? alto(tirador) : (tirador.z ?? 0) + (tirador.canon ?? 1.6);
    suceso(tImpacto - vuelo, 'disparo', tirador.id, { x: o.x, y: o.y, z: alto(objetivo, o), origen: [s.x, s.y, z0], arma, objetivo: objetivo.id });
    suceso(tImpacto, 'impacto', objetivo.id, { x: o.x, y: o.y, z: alto(objetivo, o), arma });
  }

  // ---------- Defensa: las unidades de escena.json, quietas salvo guion ----------
  const ini = Object.fromEntries(iniciales.map(u => [u.clave.replace('unidad.', ''), u]));
  const sitio = (clave, def) => ini[clave] ? [ini[clave].x, ini[clave].y] : def;
  // escena.json: giro desde el norte hacia el este (−giro sobre Y con frente −Z) → rumbo desde +x hacia +y.
  const giroIni = clave => ini[clave] ? ini[clave].giro - Math.PI / 2 : Math.PI;
  // z: altura sobre el terreno de las unidades apoyadas en la muralla (la calcula app.js tras el montaje).
  const fijo = (id, clave, pos, extra = {}) => actor(id, clave, -1, [{ t: 0, x: pos[0], y: pos[1] }], { rumbo0: giroIni(clave), rumboFinal: giroIni(clave), escena: true, z: ini[clave]?.z ?? 0, ...extra });
  // Torreta esfera sobre la muralla: dispara con el cañón (telescopio) a ~1,1 m sobre su base.
  const torreta = fijo(ini.torreta?.id ?? 'torreta-1', 'torreta', sitio('torreta', [201.7, 86.6]), { canon: .65 });
  const tiradores = [torreta];
  if (ini.t1) tiradores.push(fijo(ini.t1.id, 't1', sitio('t1', [198.4, 85.7])));
  // Esfera eléctrica enterrada: lanza un arco al objetivo más cercano dentro de su radio.
  const esfera = ini.esfera ? fijo(ini.esfera.id, 'esfera', sitio('esfera', [212.5, 79])) : null;

  // Transporte: lleva munición del almacén a la torreta durante la llegada y vuelve.
  const [tx, ty] = sitio('transporte', LUGARES.almacen);
  const vt = vel('transporte');
  const idaVuelta = [];
  for (let i = 0; i < 4; i++) idaVuelta.push([torreta.puntos[0].x - 2, torreta.puntos[0].y - 1, 2], [tx, ty, 2]);
  actor(ini.transporte?.id ?? 'transporte-1', 'transporte', -1, ruta(2, vt, [tx, ty, 1], ...idaVuelta), { escena: true, carga: true });

  // ---------- Tramo tierra (20–50 s): orugas y arañas por el vado ----------
  const tierra = [];
  for (let i = 0; i < 4; i++) {
    const y0 = 66 + i * 9 + entre(-2, 2);
    const parada = [LUGARES.vado[0] + 3 + entre(0, 5), LUGARES.vado[1] - 8 + i * 5];
    const r = rutaHasta(30 + i * 3, vel('oruga'), [320, y0], [252, y0 + entre(-3, 3)], parada);
    tierra.push(actor(`oruga-${i + 1}`, 'oruga', r[0].t, r));
  }
  // Las arañas que llegan al vado (las pares) rematan la marcha con un salto hacia delante.
  const saltoDistancia = p['unidad.arana.salto-distancia'] ?? 3.5, saltoAltura = p['unidad.arana.salto-altura'] ?? .9;
  for (let i = 0; i < 6; i++) {
    const y0 = 62 + i * 6 + entre(-2, 2);
    const pts = [[320, y0], [240, y0 + entre(-4, 4)], [LUGARES.vado[0] + entre(-2, 3), LUGARES.vado[1] + entre(-6, 6)]];
    if (i % 2) {
      const { r, salto } = rutaConSalto(27 + i * 2.5, vel('arana'), saltoDistancia, saltoAltura, ...pts);
      tierra.push(actor(`arana-${i + 1}`, 'arana', r[0].t, r, { saltos: [salto] }));
    } else {
      const r = rutaHasta(27 + i * 2.5, vel('arana'), ...pts);
      tierra.push(actor(`arana-${i + 1}`, 'arana', r[0].t, r));
    }
  }

  // ---------- Tramo cielo (50–80 s): enjambre de drones ----------
  const cielo = [];
  for (let i = 0; i < 12; i++) {
    const y0 = 60 + (i % 6) * 7 + entre(-2, 2);
    const r = rutaHasta(62 + i * 1.1, vel('dron'), [330, y0], [250, y0 + entre(-5, 5)], [222 + entre(-6, 6), 70 + entre(0, 22)], [212 + entre(-4, 4), 72 + entre(0, 18)]);
    cielo.push(actor(`dron-${i + 1}`, 'dron', Math.max(r[0].t, 40), r, { vuelo: true }));
  }
  // Primero la esfera (defensa automática): lo que alcanza su arco ya no lo derriba la torreta.
  // Reparto: uno de cada dos atacantes (por orden de llegada) queda para el arco; el resto, para la torreta.
  const paraArco = g => [...g].sort((a, b) => a.nace - b.nace).filter((_, i) => i % 2 === 0);
  const arcados = programarArcos([...paraArco(tierra), ...paraArco(cielo)], 20, 82);
  programarDerribos(tierra.filter(a => !arcados.has(a)), 28, 49.5);
  programarDerribos(cielo.filter(a => !arcados.has(a)), 56, 79);

  // ---------- Tramo asedio (80–110 s): tanques, VEH y WHL ----------
  const tanques = [];
  for (let i = 0; i < 3; i++) {
    const y0 = 70 + i * 10;
    const xParada = LUGARES.puerta[0] + (p['unidad.tanque.alcance'] ?? 40) + i * 5;
    const r = rutaHasta(82 + i * 2, vel('tanque'), [330, y0], [xParada, y0]);
    const a = actor(`tanque-${i + 1}`, 'tanque', Math.max(r[0].t, 60), r, { rumboFinal: Math.PI });
    tanques.push(a);
    // Bombardeo de la muralla junto a la puerta (quemaduras).
    for (let k = 0, t = 84 + i * 1.7; t < 112; k++, t += 5 + entre(0, 1.5)) {
      const objetivo = [LUGARES.puerta[0] + .5, LUGARES.puerta[1] - 14 + entre(0, 28), entre(1.5, 4 * altoMuro)];
      const s = poseEn(a, t);
      suceso(t, 'disparo', a.id, { x: objetivo[0], y: objetivo[1], z: objetivo[2], origen: [s.x - 2, s.y, 1.4], arma: 'obus' });
      suceso(t + 1.6, 'impacto-muralla', a.id, { x: objetivo[0], y: objetivo[1], z: objetivo[2], arma: 'obus' });
    }
  }
  const [vx, vy] = sitio('veh', [201.9, 81.8]);
  const veh = actor(ini.veh?.id ?? 'veh-1', 'veh', -1, ruta(86, vel('veh'), [vx, vy], [LUGARES.puerta[0] + 1, LUGARES.puerta[1]], [226, 92, 30], [LUGARES.puerta[0] + 1, LUGARES.puerta[1]], [vx, vy]), { escena: true, rumbo0: giroIni('veh') });
  const disparosVeh = [];
  for (let t = 96; t < 112; t += 2.2) disparosVeh.push([t + 1.2, Math.floor(entre(0, 3))]);
  // La muralla está cerrada: lo que esperaba en el vano de la puerta aguarda dentro, tras la puerta interior.
  const dentro = ([x, y]) => Math.abs(x - LUGARES.puerta[0]) < 1.6 && Math.abs(y - LUGARES.puerta[1]) < 2.5 ? [LUGARES.puerta[0] - 3, y] : [x, y];
  const [wx, wy] = dentro(sitio('whl', LUGARES.puerta));
  const victima = tanques[1];
  const destino = poseEn(victima, 100);
  const whl = actor(ini.whl?.id ?? 'whl-1', 'whl', -1, ruta(96, vel('whl'), [wx, wy], [LUGARES.puerta[0] + 3, LUGARES.puerta[1]], [destino.x - 1.2, destino.y]), { escena: true, rumbo0: giroIni('whl') });
  const llegada = whl.puntos[whl.puntos.length - 1].t;
  whl.muere = llegada;
  suceso(llegada, 'detonacion', whl.id, { x: destino.x, y: destino.y, z: 0.5, radio: 4 });
  muere(victima, llegada + 0.05, 'derribo');
  whl.renace = 150; // vuelve a su sitio para el bucle (sin suceso)
  // Misiles del VEH: solo a tanques vivos al llegar el misil.
  for (const [t, k] of disparosVeh) {
    const vivos = tanques.filter(a => a.muere > t);
    if (vivos.length) disparo(veh, vivos[k % vivos.length], t, 1.2, 'misil-veh');
  }
  programarPuertas([veh, whl]);

  // ---------- Clímax (110–150 s): oleada final y singularidad ----------
  const oleada = [];
  for (let i = 0; i < 6; i++) {
    const y0 = 64 + i * 6, clave = i % 2 ? 'arana' : 'oruga';
    const r = rutaHasta(126 + i, vel(clave), [320, y0], [LUGARES.singularidad[0] + 6 + entre(-4, 8), LUGARES.singularidad[1] - 10 + i * 4]);
    oleada.push(actor(`oleada-${clave}-${i + 1}`, clave, Math.max(r[0].t, 92), r));
  }
  for (let i = 0; i < 10; i++) {
    const y0 = 62 + i * 4;
    const r = rutaHasta(128 + i * .4, vel('dron'), [330, y0], [LUGARES.singularidad[0] + entre(-6, 10), LUGARES.singularidad[1] + entre(-10, 10)]);
    oleada.push(actor(`oleada-dron-${i + 1}`, 'dron', Math.max(r[0].t, 100), r, { vuelo: true }));
  }
  const [sx, sy] = LUGARES.singularidad;
  suceso(124, 'singularidad-carga', torreta.id, { x: sx, y: sy, z: 0, origen: [torreta.puntos[0].x, torreta.puntos[0].y, torreta.z + 1.2] });
  suceso(132, 'singularidad', torreta.id, { x: sx, y: sy, z: 1.5, radio: p['vfx.singularidad.radio-final'] ?? 12 });
  for (const a of [...oleada, ...tanques.filter(x => x.muere > 132)]) {
    const t = 133 + entre(0, 6) + Math.hypot(poseEn(a, 133).x - sx, poseEn(a, 133).y - sy) * .05;
    // Atraídos hacia el centro antes de desaparecer (espaguetificación en la porción 5).
    const q = poseEn(a, 132);
    a.puntos = a.puntos.filter(k => k.t < 132).concat([{ t: 132, x: q.x, y: q.y }, { t, x: sx + (q.x - sx) * .15, y: sy + (q.y - sy) * .15 }]);
    muere(a, t, 'devorado');
  }
  suceso(141, 'singularidad-fin', torreta.id, { x: sx, y: sy, z: 1.5 });

  sucesos.sort((a, b) => a.paso - b.paso);
  return { actores, sucesos, porId, duracion };

  /** Arco eléctrico de la esfera enterrada: une su emisor con el objetivo durante `dur` s y lo derriba. */
  function rayo(objetivo, t, dur) {
    const o = poseEn(objetivo, t);
    const [ex, ey] = [esfera.puntos[0].x, esfera.puntos[0].y];
    suceso(t - dur, 'rayo', esfera.id, { x: o.x, y: o.y, z: alto(objetivo, o), origen: [ex, ey, .5], objetivo: objetivo.id, duracion: dur });
    suceso(t, 'impacto', objetivo.id, { x: o.x, y: o.y, z: alto(objetivo, o), arma: 'rayo' });
  }
  /** La esfera dispara cada `recarga` s al atacante vivo más cercano dentro de su radio (distancia 3D). */
  function programarArcos(grupo, t0, t1) {
    const arcados = new Set();
    if (!esfera) return arcados;
    const radio = p['unidad.esfera.radio'] ?? 11, recarga = p['unidad.esfera.recarga'] ?? 3, dur = p['unidad.esfera.descarga'] ?? .55;
    const [ex, ey] = [esfera.puntos[0].x, esfera.puntos[0].y];
    for (let t = t0; t < t1; t += .25) {
      let mejor = null, dMejor = radio;
      for (const a of grupo) {
        if (arcados.has(a) || t < a.nace) continue;
        const q = poseEn(a, t);
        const d = Math.hypot(q.x - ex, q.y - ey, alto(a, q) - .5);
        if (d < dMejor) { dMejor = d; mejor = a; }
      }
      if (!mejor) continue;
      arcados.add(mejor);
      rayo(mejor, t + dur, dur);
      muere(mejor, t + dur);
      t += dur + recarga - .25;
    }
    return arcados;
  }
  /** Ventanas de las dos puertas: se abren (la interior primero al salir) cuando una unidad cruza el vano. */
  function programarPuertas(moviles) {
    const [px, py] = LUGARES.puerta;
    const cruces = [];
    for (const a of moviles) {
      let antes = null;
      for (let t = 0; t <= duracion; t += .1) {
        const q = poseEn(a, t);
        if (!q.vivo) { antes = null; continue; }
        const lado = Math.abs(q.y - py) < 3 ? Math.sign(q.x - px) : 0;
        if (lado && antes && lado !== antes) cruces.push({ t, sale: lado > 0 });
        if (lado) antes = lado;
      }
    }
    const ventanas = [];
    for (const c of cruces.sort((a, b) => a.t - b.t)) {
      const v = ventanas[ventanas.length - 1];
      if (v && c.t - 2.4 <= v.t1 + 1) v.t1 = c.t + 1.6;
      else ventanas.push({ t0: c.t - 2.4, t1: c.t + 1.6, sale: c.sale });
    }
    for (const v of ventanas) {
      const [primera, segunda] = v.sale ? ['interior', 'exterior'] : ['exterior', 'interior'];
      suceso(v.t0, 'puerta', null, { puerta: primera, estado: 'abre' });
      suceso(v.t0 + .5, 'puerta', null, { puerta: segunda, estado: 'abre' });
      suceso(v.t1, 'puerta', null, { puerta: primera, estado: 'cierra' });
      suceso(v.t1 + .5, 'puerta', null, { puerta: segunda, estado: 'cierra' });
    }
  }

  /** Reparte derribos deterministas entre t0 y t1, cada uno precedido de su disparo. */
  function programarDerribos(grupo, t0, t1) {
    const orden = [...grupo].sort((a, b) => a.nace - b.nace);
    orden.forEach((a, i) => {
      const enRango = alcanza(a, [torreta.puntos[0].x, torreta.puntos[0].y], 48);
      const t = Math.max(t0 + (t1 - t0) * (i + entre(.2, .8)) / orden.length, Math.min(enRango + 1.5, t1 + 1));
      const tirador = tiradores[i % tiradores.length];
      disparo(tirador, a, t, a.vuelo ? .9 : .7);
      if (entre(0, 1) < .5) disparo(tirador, a, t - 1.6, .7); // fallo previo cerca
      muere(a, t);
    });
  }
}
