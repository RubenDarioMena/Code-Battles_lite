import { crearRng, DT } from '../../../paquetes/nucleo/index.js';
import { catalogoFabrica, moduloFabrica, niveles, motorFabrica as motor } from '../../../paquetes/reglas-campaign-v2/index.js';
import { crearFabricaCV2 } from '../../../paquetes/vista-3d/index.js';

const { MAQUINAS, TARIMA_CAP } = catalogoFabrica;
const PASOS_VUELTA = Math.round(90 / DT);
const PASOS_TRANSICION = Math.round(.65 / DT);
const ALTO_LOSA_MAQUETA = .65;
const RUTA_PLANTAS = 'Prototypes/Campaign-V2/datos/plantas-demo.json';
const reglas = moduloFabrica(niveles['nivel-1']);
const def = reglas.nivel.NIVEL;

function crearVuelta(inicial, semilla) {
  const mundo = motor.crear(def, inicial), conexion = motor.conectar(mundo);
  mundo.activo = true;
  const { porId } = mundo, destinos = new Map();
  const cortes = crearRng(semilla)() < .5 ? ['SAW-01', 'LSR-01'] : ['LSR-01', 'SAW-01'];
  let turno = 0, encargo = 0;
  const tarima = id => motor.tarimaDe(mundo, porId[id]);
  const cabe = id => {
    const lugar = porId[id];
    if (lugar.clase === 'lugar') return (tarima(id)?.piezas.length ?? TARIMA_CAP) < TARIMA_CAP;
    return motor.totalEntrada(lugar) < MAQUINAS[lugar.clase].entrada;
  };
  const ordenar = (robot, verbo, ...args) => conexion.iniciarOrden(robot, { id: ++encargo, verbo, args });
  const llevar = (robot, origen, destino, pieza) => {
    destinos.set(robot, destino);
    ordenar(robot, 'pickUp', origen, ...(pieza ? [pieza] : []));
  };

  function montacargas() {
    const id = 'FRK-01', robot = porId[id];
    const bahia = tarima('BAY-1'), mezcla = porId['MIX-01'], ensamblaje = porId['ASM-01'];
    if (!bahia && !mundo.bahia.pedidos.length && mezcla.zona.length < MAQUINAS.mezcladora.zona) {
      const enRuta = destinos.get(id) === 'MIX-01' ? mundo.tarimaPorId[robot.carga?.id]?.piezas[0] : null;
      const falta = ['steel', 'polymer'].find(pieza => pieza !== enRuta && !conexion.cuantos('MIX-01', pieza));
      if (falta) conexion.aplicarModo('BAY-1', 'request', [falta]);
    }
    if (robot.tarea) return;
    if (robot.carga) { ordenar(id, 'deliver', destinos.get(id)); return; }
    if (bahia?.piezas[0] === 'plate' && !tarima('PAL-6')) return llevar(id, 'BAY-1', 'PAL-6');
    if (!tarima('PAL-4')) return llevar(id, 'STK-1', 'PAL-4');
    if (!tarima('PAL-2')) return llevar(id, 'STK-1', 'PAL-2');
    if (!mezcla.tarimaSalida) return llevar(id, 'STK-1', 'MIX-01');
    if (bahia && bahia.piezas[0] !== 'plate' && mezcla.zona.length < MAQUINAS.mezcladora.zona) return llevar(id, 'BAY-1', 'MIX-01');
    if (ensamblaje.zona.length < MAQUINAS.ensambladora.zona) {
      for (const [origen, pieza] of [['PAL-2', 'nose'], ['PAL-4', 'base'], ['MIX-01', 'charge']]) {
        if (!conexion.cuantos('ASM-01', pieza) && conexion.cuantos(origen, pieza) >= 3) return llevar(id, origen, 'ASM-01');
      }
    }
  }

  function brazo(id, entrada, maquina, salida, materia, producto) {
    const robot = porId[id];
    if (robot.tarea) return;
    if (robot.carga) {
      const destino = robot.carga === producto ? salida : maquina;
      if (cabe(destino)) ordenar(id, 'deliver', destino);
    } else if (porId[maquina].salida.includes(producto) && cabe(salida)) llevar(id, maquina, salida, producto);
    else if (conexion.cuantos(entrada, materia) && cabe(maquina)) llevar(id, entrada, maquina, materia);
  }

  function taller() {
    const id = 'BOT-01', robot = porId[id], fundidora = porId['FND-01'];
    if (robot.tarea) return;
    if (robot.carga) {
      const destino = destinos.get(id);
      if (cabe(destino)) ordenar(id, 'deliver', destino);
      return;
    }
    for (const corte of cortes) {
      for (const [pieza, destino] of [['shell', 'PAL-7'], ['scrap', 'PAL-8']]) {
        if (porId[corte].salida.includes(pieza) && cabe(destino)) return llevar(id, corte, destino, pieza);
      }
    }
    if (fundidora.salida.includes('plate') && cabe('PAL-6')) return llevar(id, 'FND-01', 'PAL-6', 'plate');
    const recortes = conexion.cuantos('PAL-8', 'scrap');
    if (recortes > 0 && (fundidora.entrada.scrap ?? 0) + recortes >= 3 && cabe('FND-01')) return llevar(id, 'PAL-8', 'FND-01', 'scrap');
    if (porId['EMB-01'].salida.includes('dome')) {
      const corte = cortes[turno];
      if (cabe(corte)) { turno = 1 - turno; return llevar(id, 'EMB-01', corte, 'dome'); }
    }
    if (conexion.cuantos('PAL-6', 'plate') && cabe('EMB-01')) llevar(id, 'PAL-6', 'EMB-01', 'plate');
  }

  return {
    mundo,
    paso() {
      montacargas();
      brazo('ARM-01', 'PAL-1', 'PRS-01', 'PAL-2', 'steel', 'nose');
      brazo('ARM-02', 'PAL-3', 'MLD-01', 'PAL-4', 'polymer', 'base');
      taller();
      conexion.paso(DT, { sinHitos: true });
    },
  };
}

export async function montarFabricaViva({ THREE, ancla, cargarGLTFLoader, parametros, rutaRepo, altoLosa = ALTO_LOSA_MAQUETA }) {
  const respuesta = await fetch(rutaRepo ? rutaRepo(RUTA_PLANTAS) : new URL(`../../../${RUTA_PLANTAS}`, import.meta.url));
  if (!respuesta.ok) throw new Error(`plantas-demo.json: HTTP ${respuesta.status}`);
  const { fabrica, semillaFabrica } = (await respuesta.json()).hitos.h6;
  const clases = new Map(fabrica.unidades.map(unidad => [unidad.id, unidad.clase]));
  if (clases.size !== def.unidades.length || !def.unidades.every(unidad => clases.get(unidad.id) === unidad.clase)) {
    throw new Error('plantas-demo.json: la planta H6 no coincide con las unidades de la misión');
  }
  const inicial = { ...fabrica, rev: def.revision };
  let vuelta = crearVuelta(inicial, semillaFabrica), pasos = 0, vueltas = 0, acum = 0, destruida = false;
  const estado = { get escena() { return vuelta.mundo; }, seleccionadas: new Set() };
  const vista = crearFabricaCV2(estado, { THREE, cargarGLTFLoader, mapa: def.mapa, reglas, montarEn: ancla, altoLosa });
  vista.construir();
  vista.intensidadLuces(parametros?.['fabrica.luces.intensidad'] ?? 1);
  vista.actualizar(0, 0);
  const robots = [];
  vista.planta.traverse(objeto => {
    if (objeto.userData.id && objeto.userData.vocabulario.startsWith('fabrica.robot.')) robots.push(objeto);
  });
  let posiciones;

  return {
    aplicar(valores) { parametros = valores; vista.intensidadLuces(valores?.['fabrica.luces.intensidad'] ?? 1); },
    actualizar(dt) {
      if (destruida || !Number.isFinite(dt) || dt < 0) return;
      const velocidad = parametros?.['fabrica.velocidad'] ?? 1;
      if (!Number.isFinite(velocidad) || velocidad <= 0) return;
      acum += dt * velocidad;
      while (acum + 1e-9 >= DT) {
        acum = Math.max(0, acum - DT);
        vuelta.paso();
        if (++pasos === PASOS_VUELTA) {
          posiciones = robots.map(robot => robot.position.clone());
          vuelta = crearVuelta(inicial, semillaFabrica);
          pasos = 0;
          vueltas++;
        }
      }
      vista.actualizar(acum, (pasos * DT + acum) * 1000);
      if (posiciones && pasos < PASOS_TRANSICION) {
        const peso = 1 - (pasos * DT + acum) / (PASOS_TRANSICION * DT);
        robots.forEach((robot, indice) => robot.position.lerp(posiciones[indice], peso * peso));
      } else posiciones = null;
    },
    medir({ estado: incluirEstado = false } = {}) {
      let triangulos = 0, mallas = 0;
      vista.planta.traverseVisible(objeto => {
        if (!objeto.isMesh) return;
        mallas++;
        triangulos += (objeto.geometry.index?.count ?? objeto.geometry.attributes.position.count) / 3;
      });
      const medida = { triangulos, mallas, instancias: 0, pasos, vueltas };
      if (incluirEstado) medida.estado = { ...motor.serializar(vuelta.mundo), unidades: structuredClone(vuelta.mundo.unidades) };
      return medida;
    },
    destruir() {
      if (destruida) return;
      destruida = true;
      vista.destruir();
    },
  };
}
