// Menús de Campaign · nivel 1 que faltaban en la primera ronda: hitos con lo que enseñan,
// bahía y pedidos, almacén por lugares, energía, recetas, árbol de piezas, ayuda de la API,
// sugerencias, estadísticas y pieles del mapa. Datos de ejemplo sacados de docs/CAMPAIGN-NIVEL-1.md
// (números provisionales). Lo usan R6, R7 y R8; se carga después de planta.js.
(function () {
  const CB = window.CB, P = CB.planta;

  const hitos = {
    H0: { aprende: 'Ejecutar y leer un programa; await', enciende: ['FRK-01', 'BOT-01'] },
    H1: { aprende: 'Bucle, leer el estado, esperar a que haya pieza', enciende: ['PRS-01'] },
    H2: { aprende: 'if / else, prioridades', enciende: ['MLD-01', 'MIX-01'], nota: 'Llega el polímero' },
    H3: { aprende: 'Pedir, descargar, reubicar', enciende: [] },
    H4: { aprende: 'Recetas, etapas, control maestro', enciende: ['ASM-01', 'CTL-01'] },
    H5: { aprende: 'Flujo continuo', enciende: ['BLT-01', 'BOT-02'] },
  };
  // Récords e intentos de los hitos cumplidos (de ejemplo).
  const records = { H0: [38, 1], B1: [44, 2], H1: [61, 1], B2: [52, 3], H2: [95, 2], B3: [58, 1], H3: [140, 4], B4: [63, 2], H4: [262, 3], B5: [66, 1], H5: [298, 2] };

  P.campana = {
    hitos,
    record: (id) => (records[id] ? { t: records[id][0], intentos: records[id][1] } : null),
    pagos: { hito: 50, misil: 35, inicial: 300 },
    // Bahía BAY_1: se piden tarimas de 12; llegan al cabo de un rato.
    materias: [
      { id: 'steel', nombre: 'Acero', precio: 40, tarima: 12, para: 'Prensa → ojivas' },
      { id: 'polymer', nombre: 'Polímero', precio: 60, tarima: 12, para: 'Moldeadora y mezcladora' },
    ],
    pedidos: [{ materia: 'polymer', llega: 18 }],
    lugares: [
      { id: 'BAY_1', tipo: 'Bahía', txt: 'Aquí llegan las tarimas pedidas', piezas: [['polymer', 0]], pend: 1 },
      { id: 'SUP_1', tipo: 'Suministro', piezas: [['steel', 9]], cap: 12 },
      { id: 'SUP_2', tipo: 'Suministro', piezas: [['polymer', 5]], cap: 12 },
      { id: 'LOT_1', tipo: 'Lote', piezas: [['nose', 6]], cap: 12 },
      { id: 'LOT_2', tipo: 'Lote', piezas: [['base', 4]], cap: 12 },
      { id: 'LOT_3', tipo: 'Lote', piezas: [['charge', 3]], cap: 12 },
      { id: 'LOT_4', tipo: 'Lote', piezas: [['motor', 2]], cap: 12 },
      { id: 'LOT_5', tipo: 'Lote', piezas: [], cap: 12 },
      { id: 'PAD_1', tipo: 'Plataforma', txt: 'PRS-01' }, { id: 'PAD_2', tipo: 'Plataforma', txt: 'MIX-01' },
      { id: 'PAD_3', tipo: 'Plataforma', txt: 'libre' }, { id: 'PAD_4', tipo: 'Plataforma', txt: 'libre' },
      { id: 'STK_1', tipo: 'Acopio', piezas: [['steel', 12]], txt: 'Una tarima de reserva' },
      { id: 'DEP_01', tipo: 'Bodega de la muralla', piezas: [['missile', 8]], txt: 'Aquí cuentan los misiles' },
    ],
    piezas: {
      steel: { nombre: 'acero', t: 'S', base: true }, polymer: { nombre: 'polímero', t: 'S', base: true },
      nose: { nombre: 'ojiva', t: 'S', de: ['steel'], en: 'PRS-01 · 2 s' },
      base: { nombre: 'base con aletas', t: 'M', de: ['polymer'], en: 'MLD-01 · 6 s' },
      charge: { nombre: 'carga química', t: 'S', de: ['polymer'], en: 'MIX-01 · 4,5 s' },
      motor: { nombre: 'motor', t: 'M', de: ['base', 'charge'], en: 'ASM-01 · receta "motor"' },
      missile: { nombre: 'misil', t: 'L', de: ['nose', 'motor'], en: 'ASM-01 · receta "missile"' },
    },
    // Suministro y lo que pide cada máquina encendida; con más demanda, todo va más lento.
    energia: {
      suministro: 10,
      consumo: [['PRS-01', 2, true], ['MIX-01', 3, true], ['BLT-01', 1, true], ['MLD-01', 3, false], ['ASM-01', 5, false]],
    },
    recetas: [
      { id: 'motor', de: 'base + carga', tarda: '5 s', ranuras: '1 M + 1 S' },
      { id: 'missile', de: 'ojiva + motor', tarda: '7 s', ranuras: '1 S + 1 M → sale L' },
    ],
    cambioReceta: 6,
    ranurasAsm: '4 S · 2 M · 2 L',
    api: [
      { cat: 'Encargos (tardan: llevan await)', items: [['pickUp(lugar, pieza?)', 'Recoge de una tarima o de una salida'], ['deliver(lugar)', 'Entrega lo que lleva'], ['goTo(lugar)', 'Va a un lugar']] },
      { cat: 'Modos (al instante)', items: [['start()', 'Enciende la máquina'], ['stop()', 'La apaga'], ['light(color)', 'Cambia su luz'], ['setRecipe(receta)', 'Elige "motor" o "missile"'], ['BAY_1.request(materia)', 'Pide una tarima']] },
      { cat: 'Lecturas', items: [['count(lugar, pieza)', '0: no hay · null: no existe'], ['cargo · busy', 'Robots'], ['input · output · outputFull · state', 'Máquinas'], ['recipe · made · running', 'Ensambladora y banda'], ['missiles · power · budget', 'Planta']] },
      { cat: 'Tiempo', items: [['wait(segundos)', 'Deja pasar el tiempo de la planta'], ['Promise.all([...])', 'Espera varios encargos a la vez']] },
    ],
    respuestas: ['"ok"', '"viaje_vacio"', '"sin_tarima"', '"lleno"', '"rechazado"', '"manos_llenas"', '"manos_vacias"', '"ocupado"', '"muy_pesado"', '"no_disponible"'],
    sugerencias: [
      { tipo: 'aviso', txt: 'PRS-01 lleva 20 s con la salida llena: BOT-01 no da abasto.', ir: 'PRS-01', idea: 'Prueba un segundo robot o recoge dos ojivas por viaje.' },
      { tipo: 'energia', txt: 'Si enciendes ASM-01, la demanda pasa a 11/10 y todo irá al 91 %.', ir: 'ASM-01', idea: 'Apaga MIX-01 mientras ensamblas.' },
      { tipo: 'idea', txt: 'Cambiar de receta tarda 6 s: fabrica por lotes.', ir: 'ASM-01', idea: 'Seis motores seguidos y luego seis misiles.' },
      { tipo: 'error', txt: 'Línea 7 · «Falta await»: BOT-01 aún trabajaba para tu programa.', linea: 2, idea: 'Pon await delante de deliver().' },
    ],
    estadisticas: [
      ['Misiles en la bodega', '8'], ['Créditos ganados', '₵ 330'], ['Tiempo de planta', '41:12'],
      ['Encargos hechos', '146'], ['Viajes vacíos', '9'], ['Errores «Falta await»', '3'], ['Ejecuciones', '27'], ['Récord de B5', '1:06'],
    ],
    pieles: [['diorama', 'Diorama low-poly'], ['tecnica', 'Plano técnico'], ['noche', 'Noche']],
  };
  P.nombrePieza = (id) => (P.campana.piezas[id] || { nombre: id }).nombre;
  Object.assign(CB.vigilables, {
    'count(SUP_1, "steel")': () => '9',
    'DEP_01.missiles': () => '8',
    'power': () => '6 / 10',
    'ASM_01.recipe': () => '"missile"',
  });
})();
