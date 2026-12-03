// Banco de la porción 7 (PLAN §6). Se ejecuta una vez al abrir ?aceptacion.
import { claveDe } from './senalar.js';
import { DT, poseEn } from './sucesos.js';
import { apoyosArana } from './arana/animador.js';

const demo = window.demo;
const { THREE, escena, guion, camara, cam, renderer, voc, pedirCuadro } = demo;
const TIEMPOS_SUELO = [5, 30, 42, 85, 100, 115, 130];
const TOLERANCIA = .02;
const INICIO_FPS = 124;
const DURACION_FPS = 10_000;
const UMBRAL_FPS = 60;
const siguienteCuadro = () => new Promise(resolve => requestAnimationFrame(resolve));
const redondear = (n, decimales = 2) => Number(n.toFixed(decimales));

function describir(valor) {
  if (valor instanceof Error) return valor.stack ?? valor.message;
  try { return String(valor); } catch { return '[objeto sin representación de texto]'; }
}

function observarConsola() {
  const inicio = performance.now(), mensajes = [];
  const originales = { error: console.error, warn: console.warn };
  const envueltos = {};
  for (const nivel of Object.keys(originales)) {
    envueltos[nivel] = (...args) => {
      mensajes.push({ nivel, mensaje: args.map(describir).join(' ') });
      originales[nivel].apply(console, args);
    };
    console[nivel] = envueltos[nivel];
  }
  const alError = e => mensajes.push({ nivel: 'error', mensaje: describir(e.error ?? e.message) });
  const alRechazo = e => mensajes.push({ nivel: 'error', mensaje: describir(e.reason) });
  window.addEventListener('error', alError);
  window.addEventListener('unhandledrejection', alRechazo);
  return () => {
    window.removeEventListener('error', alError);
    window.removeEventListener('unhandledrejection', alRechazo);
    for (const nivel of Object.keys(originales)) {
      if (console[nivel] === envueltos[nivel]) console[nivel] = originales[nivel];
    }
    // La API de consola carece de historial. Resource Timing puede recuperar algunos fallos HTTP.
    const recursos = performance.getEntriesByType('resource')
      .filter(r => r.responseStatus >= 400)
      .map(r => ({ url: r.name, estado: r.responseStatus, previo: r.responseEnd <= inicio }));
    return {
      ok: mensajes.length === 0 && recursos.length === 0,
      resumen: `${mensajes.length} errores o avisos desde la carga del banco y ${recursos.length} fallos HTTP visibles`,
      mensajes, recursos, detalle: [
        ...mensajes.map(m => `${m.nivel} · ${m.mensaje}`),
        ...recursos.map(r => `HTTP ${r.estado} · ${r.url}${r.previo ? ' · antes del banco' : ''}`),
        'Consola previa y diagnósticos internos del navegador sin historial accesible.',
      ],
    };
  };
}

const cerrarConsola = observarConsola();

function nodo(etiqueta, texto, clase) {
  const elemento = document.createElement(etiqueta);
  if (texto) elemento.textContent = texto;
  if (clase) elemento.className = clase;
  return elemento;
}

function crearInforme() {
  const panel = nodo('aside', '', 'recorte panel');
  panel.id = 'aceptacion';
  panel.setAttribute('aria-labelledby', 'aceptacion-titulo');
  const titulo = nodo('h2', 'Banco de aceptación');
  titulo.id = 'aceptacion-titulo';
  const estado = nodo('p', 'Comprobando el guion…');
  estado.setAttribute('role', 'status');
  const cuerpo = nodo('div', '', 'terminos');
  panel.append(titulo, estado, cuerpo);
  document.body.append(panel);
  return {
    estado,
    mostrar(criterios) {
      for (const [id, criterio] of Object.entries(criterios).sort()) {
        const fila = nodo('details', '', 'grupo-terminos');
        const marca = criterio.ok === null ? '·' : criterio.ok ? '✓' : '✗';
        fila.append(nodo('summary', `${marca} ${id} · ${tituloCriterio(id)}`), nodo('p', criterio.resumen));
        const lineas = criterio.detalle ?? [];
        if (lineas.length) {
          const lista = nodo('ul');
          for (const linea of lineas) lista.append(nodo('li', linea));
          fila.append(lista);
        }
        if (criterio.capturas?.length) {
          const lista = nodo('ul');
          for (const captura of criterio.capturas) {
            const enlace = nodo('a', captura.archivo);
            enlace.href = captura.png;
            enlace.download = captura.archivo;
            const item = nodo('li');
            item.append(enlace);
            lista.append(item);
          }
          fila.append(lista);
        }
        cuerpo.append(fila);
      }
      estado.textContent = 'Comprobación terminada.';
    },
  };
}

function tituloCriterio(id) {
  return {
    C1: 'Cero primitivas de reemplazo', C2: 'Pies en el suelo', C3: 'Una luz de sol',
    C4: 'Oclusión y luz de los VFX', C5: 'Rendimiento del clímax', C6: 'Consola limpia',
    C7: 'Una captura por plano', C8: 'Todo tiene nombre',
  }[id];
}

function mallaVisible(o) {
  const materiales = Array.isArray(o.material) ? o.material : [o.material];
  return o.isMesh && o.count !== 0 && o.geometry?.instanceCount !== 0 && materiales.some(m => m?.visible);
}

function crearInspeccion() {
  const mallas = new Set(), primitivas = new Map(), sinNombre = new Map();
  const anclas = demo.mundo?.anclas;
  const tiposThree = new Set(Object.keys(THREE).filter(k => k.endsWith('Geometry') && typeof THREE[k] === 'function'));
  tiposThree.delete('BufferGeometry');
  tiposThree.delete('InstancedBufferGeometry');

  function inspeccionar(raiz, t, pasadaVFX = false) {
    raiz.traverseVisible(o => {
      if (!mallaVisible(o)) return;
      const clave = claveDe(o)?.clave ?? 'desconocido';
      const geometria = o.geometry?.type;
      const ficha = { nombre: o.name || clave, clave, geometria, segundo: t };
      if (!pasadaVFX) {
        mallas.add(o);
        if (clave === 'desconocido' && !sinNombre.has(o)) sinNombre.set(o, ficha);
      }
      if (!tiposThree.has(geometria)) return;
      const excepcion = pasadaVFX ? 'pasada de VFX' : motivoExcepcion(o, anclas);
      if (!primitivas.has(o)) primitivas.set(o, { ...ficha, excepcion });
    });
  }

  return {
    inspeccionar,
    resultados(muestras) {
      const fichas = [...primitivas.values()];
      const excepciones = fichas.filter(f => f.excepcion);
      const fallos = fichas.filter(f => !f.excepcion);
      const desconocidas = [...sinNombre.values()];
      const completa = Boolean(demo.mundo && demo.actores && demo.vfx && demo.fabrica && mallas.size);
      const formato = f => `${f.nombre} (${f.geometria}, ${f.segundo} s)`;
      const alcance = completa ? [] : ['Inspección incompleta: faltan componentes de la escena.'];
      return {
        C1: {
          ok: completa && fallos.length === 0,
          resumen: `${fallos.length} primitivas fuera de las excepciones y ${excepciones.length} excepciones`,
          muestras, excepciones, fallos,
          detalle: [...alcance, ...fallos.map(formato), ...excepciones.map(f => `${formato(f)} · ${f.excepcion}`)],
        },
        C8: {
          ok: completa && desconocidas.length === 0,
          resumen: `${desconocidas.length} mallas sin nombre de ${mallas.size} inspeccionadas`,
          muestras, desconocidas,
          detalle: [...alcance, ...desconocidas.map(formato)],
        },
      };
    },
  };
}

function motivoExcepcion(objeto, anclas) {
  for (let o = objeto; o; o = o.parent) {
    const clave = o.userData?.vocabulario ?? '';
    if (o === anclas?.vfx || /^vfx(?:\.|$)/.test(clave)) return 'VFX';
    if (o === anclas?.fabrica || /^fabrica(?:\.|$)/.test(clave)) return 'fábrica';
    if (o.name.startsWith('terreno-') || clave.startsWith('maqueta.terreno-')) return 'terreno';
  }
  return null;
}

function medirSuelo(filas, t) {
  const { mundo, sucesos } = demo;
  if (!mundo || !sucesos) return;
  const caja = new THREE.Box3(), cajaInstancias = new THREE.Box3();
  const posicion = new THREE.Vector3(), vertice = new THREE.Vector3();
  for (const a of sucesos.actores) {
    // La esfera eléctrica va enterrada a propósito (asoma ~0,5 m): no tiene pies que apoyar.
    if (a.vuelo || a.clave === 'unidad.dron' || a.clave === 'unidad.esfera' || !poseEn(a, t).vivo) continue;
    const objeto = mundo.unidades.get(a.id);
    // La araña apoya cada pie por IK y la maqueta tiene terrazas: se mide cada pie apoyado contra el suelo que
    // tiene debajo (no el punto más bajo contra el centro). En pleno salto no apoya ninguno y no se mide.
    const pies = objeto && apoyosArana(objeto);
    if (pies) {
      if (!pies.length) continue;
      let diferencia = 0;
      for (const pie of pies) {
        const d = pie.base - mundo.alturaEn(pie.x, pie.z);
        if (!(Math.abs(d) <= Math.abs(diferencia))) diferencia = d;
      }
      filas.push({ actor: a.id, segundo: t, diferenciaCm: redondear(diferencia * 100, 4), ok: Math.abs(diferencia) <= TOLERANCIA });
      continue;
    }
    caja.makeEmpty();
    objeto?.traverseVisible(o => {
      if (!mallaVisible(o)) return;
      o.updateWorldMatrix(true, false);
      if (o.isInstancedMesh) {
        o.computeBoundingBox();
        caja.union(cajaInstancias.copy(o.boundingBox).applyMatrix4(o.matrixWorld));
        return;
      }
      const cantidad = o.geometry.attributes.position?.count ?? 0;
      for (let i = 0; i < cantidad; i++) {
        o.getVertexPosition(i, vertice);
        caja.expandByPoint(vertice.applyMatrix4(o.matrixWorld));
      }
    });
    let suelo = NaN;
    if (objeto && !caja.isEmpty()) {
      objeto.getWorldPosition(posicion);
      // alturaEn consulta el triángulo superior bajo la vertical del actor, y la losa cuando corresponde.
      // Las unidades con apoyo «muralla» (la torreta del torreón) pisan el adarve, no el terreno.
      suelo = objeto.userData.apoyo === 'muralla' && mundo.alturaMuralla
        ? mundo.alturaMuralla(posicion.x, posicion.z) : mundo.alturaEn(posicion.x, posicion.z);
    }
    const diferencia = caja.min.y - suelo;
    const medida = Number.isFinite(diferencia);
    filas.push({
      actor: a.id, segundo: t, diferenciaCm: medida ? redondear(diferencia * 100, 4) : null,
      ok: medida && Math.abs(diferencia) <= TOLERANCIA,
    });
  }
}

function resultadoSuelo(filas) {
  const fallos = filas.filter(f => !f.ok);
  const tiempos = TIEMPOS_SUELO.map(segundo => ({ segundo, actores: filas.filter(f => f.segundo === segundo).length }));
  return {
    ok: tiempos.every(t => t.actores > 0) && fallos.length === 0,
    resumen: `${fallos.length} fuera de tolerancia (±2 cm) de ${filas.length} mediciones`,
    tiempos, filas,
    detalle: [
      ...tiempos.map(t => `${t.segundo} s · ${t.actores} actores terrestres vivos`),
      ...fallos.map(f => `${f.segundo} s · ${f.actor} · ${f.diferenciaCm === null ? 'sin malla visible o sin suelo' : f.diferenciaCm + ' cm'}`),
    ],
  };
}

function comprobarSol() {
  const luces = [];
  escena.traverseVisible(o => {
    if (o.isDirectionalLight && o.castShadow) luces.push(o.name || o.type);
  });
  return {
    ok: luces.length === 1 && renderer.shadowMap.enabled,
    resumen: `Direccionales visibles con sombra: ${luces.length}`,
    luces, detalle: [...luces, `Sombras del renderer ${renderer.shadowMap.enabled ? 'activas' : 'desactivadas'}.`],
  };
}

function inspeccionarGuion(inspeccion) {
  const segundos = new Set([...TIEMPOS_SUELO, guion.duracion]);
  for (let t = 0; t < guion.duracion; t++) segundos.add(t);
  for (const a of demo.sucesos?.actores ?? []) {
    for (const t of [a.nace, a.renace]) if (Number.isFinite(t) && t >= 0 && t <= guion.duracion) segundos.add(t);
  }
  for (const s of demo.sucesos?.sucesos ?? []) {
    // También muestrea efectos breves que pueden caer entre dos segundos enteros.
    const t = (s.paso + 1) * DT;
    if (t >= 0 && t <= guion.duracion) segundos.add(t);
  }
  const tiempos = [...segundos].sort((a, b) => a - b);
  const suelo = [];
  for (const t of tiempos) {
    guion.ir(t);
    demo.actores?.actualizar(t);
    demo.vfx?.actualizar(t);
    demo.rayos?.actualizar(t);
    demo.singularidad?.actualizar(t);
    inspeccion.inspeccionar(escena, t);
    if (TIEMPOS_SUELO.includes(t)) medirSuelo(suelo, t);
  }
  return { C2: resultadoSuelo(suelo), muestras: tiempos.length };
}

async function capturarPlanos(inspeccion) {
  const capturas = [], fallos = [];
  for (const plano of guion.planos) {
    const t = plano.en + 2;
    await colocarCamara(t);
    try {
      if (guion.t !== t || guion.plano().actual !== plano || cam.modo !== 'guion') throw new Error('Cámara fuera del plano del guion.');
      if (plano.sigue && !demo.mundo?.unidades.has(plano.sigue) &&
          ![...(demo.mundo?.unidades.values() ?? [])].some(o => o.visible && claveDe(o)?.clave === plano.sigue)) {
        throw new Error(`Sin unidad a la que seguir (${plano.sigue}).`);
      }
      if (renderer.getContext().isContextLost()) throw new Error('Contexto WebGL perdido.');
      const png = dibujar(inspeccion, true);
      if (!png?.startsWith('data:image/png;base64,')) throw new Error('El lienzo no devolvió un PNG.');
      capturas.push({ id: plano.id, segundo: t, archivo: `plano-${plano.id}.png`, png });
    } catch (error) {
      fallos.push(`${plano.id} · ${error.message}`);
    }
  }
  const transicion = voc.valor('camara.transicion.duracion') ?? 2.5;
  if (transicion > 2) fallos.push(`La transición dura ${transicion} s. A +2 s el encuadre sigue interpolado.`);
  if (!demo.mundo) fallos.push('La maqueta no se montó.');
  return {
    ok: capturas.length > 0 && capturas.length === guion.planos.length && fallos.length === 0,
    resumen: `${capturas.length} PNG de ${guion.planos.length} planos`, capturas, fallos, detalle: fallos,
  };
}

async function colocarCamara(t) {
  guion.ir(t);
  pedirCuadro();
  // El primer cuadro actualiza las unidades. El segundo resuelve el seguimiento con esas poses.
  await siguienteCuadro();
  await siguienteCuadro();
}

function dibujar(inspeccion, capturar = false) {
  const render = renderer.render;
  const t = guion.t;
  let png;
  try {
    renderer.render = function (raiz, camaraDePasada) {
      const pantalla = renderer.getRenderTarget() === null;
      if (raiz !== escena && pantalla) inspeccion.inspeccionar(raiz, t, true);
      render.call(this, raiz, camaraDePasada);
      if (capturar && pantalla) png = renderer.domElement.toDataURL('image/png');
    };
    if (!demo.singularidad?.render(escena, camara)) renderer.render(escena, camara);
  } finally {
    renderer.render = render;
  }
  return png;
}

async function medirFPS() {
  const calidad = voc.valor('calidad.render');
  const velocidadAnterior = guion.velocidad;
  const tramo = guion.tramos.find(t => t.id === 'tramo.climax');
  const velocidadMotor = voc.valor('guion.velocidad') ?? 1;
  if (!tramo || INICIO_FPS < tramo.desde || INICIO_FPS + DURACION_FPS / 1000 > tramo.hasta || velocidadMotor <= 0) {
    return { ok: false, resumen: 'El tramo no admite la ventana de reproducción solicitada.', calidad };
  }
  guion.ir(INICIO_FPS);
  await siguienteCuadro();
  const inicio = await siguienteCuadro();
  let anterior = inicio, termino = inicio, tFinal = INICIO_FPS;
  const intervalos = [];
  guion.velocidad = 1 / velocidadMotor;
  guion.pausado = false;
  try {
    while (termino - inicio < DURACION_FPS) {
      termino = await siguienteCuadro();
      if (termino > anterior) intervalos.push(termino - anterior);
      anterior = termino;
    }
    tFinal = guion.t;
  } finally {
    guion.pausado = true;
    guion.velocidad = velocidadAnterior;
  }
  const media = intervalos.length * 1000 / (termino - inicio);
  const ordenados = intervalos.map(ms => 1000 / ms).sort((a, b) => a - b);
  const percentil5 = ordenados[Math.max(0, Math.ceil(ordenados.length * .05) - 1)];
  // Los timestamps pueden situar el último cuadro unas milésimas por debajo de 60 en una pantalla de 60 Hz.
  const fpsMedios = redondear(media);
  const fpsP5 = redondear(percentil5);
  return {
    ok: fpsMedios >= UMBRAL_FPS && calidad === 'alta' && Boolean(demo.mundo && demo.vfx) && tFinal > INICIO_FPS,
    resumen: `${fpsMedios} fps de media y ${fpsP5} fps en el percentil 5`,
    calidad, cuadros: intervalos.length, ms: redondear(termino - inicio),
    desde: INICIO_FPS, hasta: redondear(tFinal), fpsMedios, fpsP5,
    detalle: [
      `Guion de ${INICIO_FPS} a ${redondear(tFinal)} s, calidad ${calidad ?? 'sin configurar'}.`,
      `${intervalos.length} intervalos de requestAnimationFrame en ${redondear((termino - inicio) / 1000, 3)} s reales.`,
      'Umbral de 60 fps de media en calidad alta. El resultado corresponde a este navegador y equipo.',
    ],
  };
}

async function ejecutar() {
  const informe = crearInforme();
  const criterios = {
    C4: { ok: null, resumen: 'Revisión visual pendiente de oclusión por terreno y muralla, y luz breve de explosión.' },
  };
  const tInicial = guion.t;
  guion.pausado = true;
  cam.aGuion();
  const inspeccion = crearInspeccion();

  async function comprobar(ids, fn) {
    try { await fn(); }
    catch (error) {
      for (const id of ids) criterios[id] = { ok: false, resumen: 'Comprobación interrumpida.', detalle: [describir(error)] };
    }
  }

  try {
    // La fábrica registra su losa en el primer cuadro. Los atlas de VFX se cargan en segundo plano.
    await siguienteCuadro();
    const limite = performance.now() + 10_000;
    while (demo.mundo && !demo.vfx && performance.now() < limite) await siguienteCuadro();
    let muestras = 0;
    await comprobar(['C1', 'C2', 'C8'], () => {
      const resultados = inspeccionarGuion(inspeccion);
      criterios.C2 = resultados.C2;
      muestras = resultados.muestras;
    });
    await comprobar(['C3'], () => { criterios.C3 = comprobarSol(); });
    await comprobar(['C7'], async () => { criterios.C7 = await capturarPlanos(inspeccion); });
    if (muestras) {
      Object.assign(criterios, inspeccion.resultados(muestras));
      await comprobar(['C1'], async () => {
        const formacion = demo.singularidad?.tiempos.tForma;
        if (Number.isFinite(formacion)) {
          // La lente es una pasada aparte y el PNG de su plano puede caer antes de que se active.
          await colocarCamara(formacion);
          dibujar(inspeccion);
          criterios.C1 = inspeccion.resultados(muestras).C1;
        }
      });
    }
    informe.estado.textContent = 'Midiendo 10 s de reproducción en el clímax…';
    await comprobar(['C5'], async () => { criterios.C5 = await medirFPS(); });
  } finally {
    criterios.C6 = cerrarConsola();
    guion.ir(tInicial);
    guion.pausado = true;
    const boton = document.getElementById('reproducir');
    boton.textContent = '▶';
    boton.setAttribute('aria-label', 'Reproducir');
    boton.title = 'Reproducir (espacio)';
    pedirCuadro();
    demo.aceptacion = { criterios };
    informe.mostrar(criterios);
  }
}

await ejecutar();
