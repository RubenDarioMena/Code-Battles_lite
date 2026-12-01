import { cargarAtlas, crearTarjetas } from './vfx/tarjetas.js';
import { crearQuemadura, prepararMuralla } from './vfx/muralla.js';
import { crearPiezas } from './piezas.js';

const TIERRA = 'explosion-tierra', AEREA = 'explosion-aerea';
const IMPACTOS = new Set(['impacto', 'impacto-muralla', 'derribo', 'detonacion']);
const MAX_CHISPAS = 144;
const RAND_MAX = 0x100000000;

function semillaDe({ paso, tipo, unidad, datos }) {
  const clave = [paso, tipo, unidad, datos.x, datos.y, datos.z].join('/');
  let h = 2166136261;
  for (let i = 0; i < clave.length; i++) h = Math.imul(h ^ clave.charCodeAt(i), 16777619);
  return h >>> 0;
}

function muestra(semilla, i) {
  let x = semilla ^ Math.imul(i + 1, 0x9e3779b9);
  x = Math.imul(x ^ x >>> 16, 0x21f0aaad);
  x = Math.imul(x ^ x >>> 15, 0x735a2d97);
  return ((x ^ x >>> 15) >>> 0) / RAND_MAX;
}

function prepararSucesos(THREE, escena, mundo, guion, eventos, dt) {
  const suelo = (x, y) => mundo.alturaEn(x, y);
  const proyectar = prepararMuralla(THREE, escena, mundo);
  const disparos = [], golpes = [], pendientes = new Map(), llegadas = new Map();
  const clave = (unidad, { arma, x, y, z }) => [unidad ?? '', arma ?? '', x, y, z].join('/');
  const roturas = new Set(eventos.filter(s => s.tipo === 'derribo').map(s => s.paso + '/' + s.unidad));

  for (const s of eventos) {
    const d = s.datos, t = s.paso * dt;
    if (s.tipo === 'disparo' && d?.origen) {
      const k = clave(d.objetivo ?? s.unidad, d);
      if (!pendientes.has(k)) pendientes.set(k, []);
      pendientes.get(k).push(s);
      continue;
    }
    if (!IMPACTOS.has(s.tipo) || !d) continue;
    if (s.tipo === 'impacto' || s.tipo === 'impacto-muralla') {
      const cola = pendientes.get(clave(s.unidad, d));
      const disparo = cola?.shift();
      if (disparo) llegadas.set(s, disparo);
    }
    // Un impacto letal terrestre puede venir acompañado por un derribo en el mismo paso.
    const dron = guion?.porId?.get(s.unidad)?.vuelo ?? mundo.unidades.get(s.unidad)?.userData.vocabulario === 'unidad.dron';
    if (s.tipo === 'impacto' && !dron && roturas.has(s.paso + '/' + s.unidad)) continue;
    const h = suelo(d.x, d.y);
    const altura = h + (d.z ?? 0);
    const pared = s.tipo === 'impacto-muralla' && proyectar(d.x, altura, d.y, llegadas.get(s)?.datos.origen);
    const semilla = semillaDe(s);
    const golpe = {
      t, tipo: s.tipo, unidad: s.unidad, x: d.x, y: d.y, suelo: h, altura, pared, semilla,
      aereo: s.tipo === 'derribo' && dron,
      // Feedback del autor (1 dic.): el dron no estalla en el aire; su derribo solo suelta las piezas que caen
      // y la explosión queda en el suelo, la de su impacto.
      soloPiezas: s.tipo === 'derribo' && dron, detona: s.tipo === 'detonacion',
      alcance: d.radio ?? 4, muestra: i => muestra(semilla, i), chispas: new Float32Array(MAX_CHISPAS * 5),
    };
    golpes.push(golpe);
    for (let i = 0; i < MAX_CHISPAS; i++) {
      const f = i * 5, angulo = muestra(semilla, f + 101) * Math.PI * 2;
      const v = 1.5 + 7 * muestra(semilla, f + 102);
      golpe.chispas[f] = Math.cos(angulo) * v;
      golpe.chispas[f + 1] = Math.sin(angulo) * v;
      golpe.chispas[f + 2] = 1 + 5.5 * muestra(semilla, f + 103);
      golpe.chispas[f + 3] = .2 + .58 * muestra(semilla, f + 104);
      golpe.chispas[f + 4] = .046 + .08 * muestra(semilla, f + 105);
    }
  }
  for (const [impacto, disparo] of llegadas) {
    const d = disparo.datos;
    const [x, y, z] = d.origen, t = disparo.paso * dt;
    const pared = golpes.find(g => g.t === impacto.paso * dt && g.x === d.x && g.y === d.y)?.pared;
    const x1 = pared ? pared.punto.x : d.x, y1 = pared ? pared.punto.z : d.y;
    const alto0 = suelo(x, y) + z, alto1 = pared ? pared.punto.y : suelo(d.x, d.y) + (d.z ?? 0);
    const distancia = Math.hypot(x1 - x, y1 - y, alto1 - alto0);
    const duracion = impacto.paso * dt - t;
    if (duracion <= 0) continue;
    disparos.push({
      t, duracion, x, y, alto0, dx: x1 - x, dy: y1 - y, dz: alto1 - alto0,
      velocidad: distancia / duracion, arco: d.arma === 'obus' ? Math.max(4, distancia * .14) : 0,
      semilla: semillaDe(disparo), grueso: d.arma === 'misil-veh' ? .35 : .23,
    });
  }
  return { disparos, golpes };
}

/**
 * sucesos puede ser el guion completo de crearSucesos (con pose/identidad de sus actores)
 * o su lista de sucesos. El grupo ancla usa las coordenadas del mundo.
 */
export async function crearVFX({ THREE, escena, ancla, mundo, sucesos, dt, ruta, renderer }) {
  const guion = Array.isArray(sucesos) ? null : sucesos;
  const eventos = guion?.sucesos ?? sucesos;
  const [tierra, aerea, incendio, estela] = await Promise.all(
    [TIERRA, AEREA, 'incendio', 'estela'].map(nombre => cargarAtlas(THREE, ruta, nombre)),
  );
  const atlas = [tierra, aerea, incendio, estela];
  const grupo = new THREE.Group();
  grupo.name = 'VFX de artillería';
  ancla.add(grupo);
  const tarjeta = (clave, n, opciones) => crearTarjetas(THREE, grupo, 'vfx.' + clave, n, opciones);
  const booms = [
    tarjeta(TIERRA, 48, { atlas: tierra, forma: 'brillo', color: 0xffffff, orden: 2 }),
    tarjeta(AEREA, 48, { atlas: aerea, forma: 'brillo', color: 0xffffff, orden: 2 }),
  ];
  const fuego = tarjeta('incendio', 48, { atlas: incendio, forma: 'fuego', color: incendio ? 0xffffff : 0xe76d21, orden: 1 });
  const humo = tarjeta('humo', 192, { atlas: estela, forma: 'humo', color: 0x393632 });
  const traza = tarjeta('estela', 320, { atlas: estela, forma: 'humo', color: 0xa49d90, orden: 1 });
  const proyectiles = tarjeta('estela', 48, { forma: 'brillo', color: 0xff9b2c, orden: 3 });
  const destello = tarjeta('destello', 48, { forma: 'brillo', color: 0xff852a, orden: 3 });
  const chispas = tarjeta('chispas', 768, { forma: 'brillo', color: 0xff9a30, orden: 3 });
  const ondas = tarjeta('onda', 48, { forma: 'onda', color: 0xc5a37b, horizontal: true, orden: 1 });
  const tarjetas = [...booms, fuego, humo, traza, proyectiles, destello, chispas, ondas];
  const luces = Array.from({ length: 3 }, () => {
    const luz = new THREE.PointLight(0xffa354, 0, 6, 2);
    luz.userData.vocabulario = 'vfx.destello';
    grupo.add(luz);
    return luz;
  });
  const { disparos, golpes } = prepararSucesos(THREE, escena, mundo, guion, eventos, dt);
  const piezas = crearPiezas(THREE, grupo, mundo, guion, dt, golpes.filter(g => g.tipo === 'derribo' || g.detona));
  for (const g of golpes) {
    const m = (g.aereo ? aerea : tierra)?.meta;
    g.meta = m;
    g.capas = m?.capas ?? {};
    g.xVFX = g.pared ? g.pared.punto.x + g.pared.normal.x * .18 : g.x;
    g.yVFX = g.pared ? g.pared.punto.z + g.pared.normal.z * .18 : g.y;
    g.zVFX = g.pared ? g.pared.punto.y + g.pared.normal.y * .18 : g.aereo ? g.altura : g.suelo + .08;
    g.quemadura = g.pared ? crearQuemadura(THREE, grupo, g.pared, Math.max(.7, g.capas.quemadura ?? 1.2), g.semilla) : null;
  }

  const medidas = { particulas: 0, luces: 0, piezas: 0 };
  let longitud, escalaTierra, escalaAerea, vidaFuego, opacidadHumo, intensidad, alcance, cantidad, radio, vidaQuemadura, vidaPiezas;
  let media, maxLuces, ultimo = NaN, destruido = false;
  function aplicar(p) {
    if (destruido) return;
    longitud = p['vfx.estela.longitud'] ?? .84;
    escalaTierra = p['vfx.explosion-tierra.escala'] ?? .88;
    escalaAerea = p['vfx.explosion-aerea.escala'] ?? .72;
    vidaFuego = p['vfx.incendio.duracion'] ?? 15;
    opacidadHumo = p['vfx.humo.opacidad'] ?? .54;
    intensidad = p['vfx.destello.intensidad'] ?? 1.18;
    alcance = p['vfx.destello.luz-alcance'] ?? 6;
    cantidad = p['vfx.chispas.cantidad'] ?? 1;
    radio = p['vfx.onda.radio'] ?? 1;
    vidaQuemadura = p['vfx.quemadura.duracion'] ?? 60;
    vidaPiezas = p['destruccion.piezas.vida'] ?? 8;
    media = p['calidad.render'] === 'media';
    maxLuces = media ? 1 : 3;
    for (let i = 0; i < luces.length; i++) luces[i].visible = i < maxLuces;
    piezas.aplicar(p);
    ultimo = NaN;
  }

  function trayectoria(tiro, edad, capa, tam, alfa, cuadro = 0, semilla = 0, deriva = 0) {
    const k = edad / tiro.duracion;
    const x = tiro.x + tiro.dx * k, y = tiro.y + tiro.dy * k;
    const alto = tiro.alto0 + tiro.dz * k + tiro.arco * 4 * k * (1 - k) + deriva;
    capa.poner(x, Math.max(mundo.alturaEn(x, y) + .04, alto), y, tam, tam, alfa, cuadro, semilla);
  }

  function actualizar(t) {
    if (destruido || t === ultimo) return;
    ultimo = t;
    for (const capa of tarjetas) capa.vaciar();
    for (const tiro of disparos) {
      const edad = t - tiro.t;
      if (edad < 0 || edad >= tiro.duracion) continue;
      trayectoria(tiro, edad, proyectiles, tiro.grueso * 2, 1);
      const cola = Math.min(.7, 5 * longitud / Math.max(tiro.velocidad, 1));
      const n = media ? 7 : 15;
      for (let i = 0; i < n; i++) {
        const k = (i + 1) / n, retraso = k * cola;
        if (retraso > edad) break;
        const tam = tiro.grueso * (1.7 + k * 3);
        trayectoria(tiro, edad - retraso, traza, tam, (1 - .82 * k) * .67,
          k * (estela?.meta.duracion_s ?? 1) * .9, tiro.semilla + i, k * .17);
      }
    }

    let activas = 0;
    for (const g of golpes) {
      const edad = t - g.t;
      g.quemadura?.actualizar(edad, vidaQuemadura);
      if (edad < 0 || g.soloPiezas) continue;
      const duracion = g.meta?.duracion_s ?? .8;
      const x = g.xVFX, y = g.yVFX, z = g.zVFX;
      const escala = (g.aereo ? escalaAerea : escalaTierra) * (g.detona ? .75 + g.alcance * .14 : 1);
      if (edad < duracion) {
        const tam = (g.meta?.encuadre_m ?? 4) * escala;
        booms[g.aereo ? 1 : 0].poner(x, z, y, tam, tam, 1, edad, g.semilla);
      }

      const pulso = .22;
      if (edad < pulso && intensidad > 0) {
        const k = (1 - edad / pulso) ** 3 * intensidad;
        const brillo = k * (g.capas.destello ?? 1);
        destello.poner(x, z + .35, y, escala * 2.7, escala * 2.7, Math.min(1, brillo));
        if (activas < maxLuces && alcance > 0) {
          const luz = luces[activas++];
          luz.position.set(x, z + .65, y);
          luz.distance = alcance;
          luz.intensity = 24 * k * (g.capas.luz ?? 1);
        }
      }

      const tiempoOnda = g.capas.duracion_onda ?? .34;
      if (edad < tiempoOnda && !g.aereo && radio > 0) {
        const k = edad / tiempoOnda;
        const tam = (g.detona ? g.alcance : g.capas.radio_onda ?? 4) * (k + .12) * 2 * radio;
        ondas.poner(x, mundo.alturaEn(x, y) + .08, y, tam, tam, (1 - k) * (g.capas.onda ?? .55) * .55);
      }

      if (edad < .78 && cantidad > 0) {
        const n = Math.min(MAX_CHISPAS, Math.round((g.capas.chispas ?? 42) * cantidad * (media ? .45 : 1)));
        const alto = g.pared || g.aereo ? z : g.altura;
        for (let i = 0; i < n; i++) {
          const f = i * 5, vida = g.chispas[f + 3];
          if (edad >= vida) continue;
          const px = x + g.chispas[f] * edad, py = y + g.chispas[f + 1] * edad;
          const pz = alto + g.chispas[f + 2] * edad - 4.905 * edad * edad;
          if (pz < mundo.alturaEn(px, py) + .03) continue;
          const tam = g.chispas[f + 4] * (1 - .5 * edad / vida);
          chispas.poner(px, pz, py, tam, tam, 1 - edad / vida);
        }
      }

      const persistente = g.detona || g.tipo === 'impacto-muralla';
      if (persistente && edad < vidaFuego) {
        const tam = (incendio?.meta.encuadre_m ?? 2.3) * (g.detona ? 1 : .64);
        fuego.poner(x, z + .03, y, tam, tam, Math.min(1, (vidaFuego - edad) / .8, edad / .35), edad, g.semilla);
      }
      const desde = persistente ? vidaFuego - .8 : duracion * .65;
      const edadHumo = edad - desde;
      if (opacidadHumo > 0 && edadHumo >= 0 && edadHumo < (persistente ? 6 : 3.8)) {
        const n = media ? 2 : 4;
        for (let i = 0; i < n; i++) {
          const tau = edadHumo - i * .33;
          if (tau < 0 || tau >= 3.8) continue;
          const k = tau / 3.8, tam = (1 + 2.2 * k) * escala;
          humo.poner(x + .44 * tau, z + .7 + .76 * tau, y + .16 * tau, tam, tam,
            opacidadHumo * Math.min(1, k * 10) * (1 - k) ** 2, k * (estela?.meta.duracion_s ?? 1), g.semilla + i);
        }
      }
    }

    for (let i = activas; i < maxLuces; i++) luces[i].intensity = 0;
    let total = 0;
    for (const capa of tarjetas) total += capa.cerrar();
    medidas.particulas = total;
    medidas.luces = activas;
    medidas.piezas = piezas.actualizar(t, vidaPiezas);
  }

  aplicar({});
  if (renderer?.initTexture) for (const a of atlas) if (a?.textura) renderer.initTexture(a.textura);
  return {
    aplicar, actualizar,
    medir: () => ({ ...medidas }),
    destruir() {
      if (destruido) return;
      destruido = true;
      grupo.removeFromParent();
      for (const capa of tarjetas) capa.destruir();
      for (const g of golpes) g.quemadura?.destruir();
      for (const a of atlas) a?.textura?.dispose();
      grupo.clear();
      medidas.particulas = medidas.luces = medidas.piezas = 0;
    },
  };
}
