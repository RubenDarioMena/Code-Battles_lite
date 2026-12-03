// Datos de ejemplo de la planta y de los menús de Campaign · nivel 1 (máquinas, ficha, enemigas,
// guardado, biblioteca, historial, investigación y expresiones para Vigilar). No vienen del juego.
// Lo usan R6, R7 y R8; se carga después de datos.js y sim.js.
(function () {
  const CB = (window.CB = window.CB || {});
  const D = CB.datos;

  const maquinas = [
    { id: 'VEH-01', clase: 'Unidad móvil', grupo: 'combate', que: 'Sale por la puerta y defiende fuera de la muralla. Dispara a 9 m.', vitales: [['Vida', 'u:VEH-01:vida'], ['Estado', 'u:VEH-01:estado'], ['Misiles', '10/10']], ordenes: ['moveTo(punto)', 'arrive()', 'regularShoot(blanco)'], lecturas: ['hp', 'position', 'missiles', 'state'], prog: 'Salida · JS' },
    { id: 'LAU-01', clase: 'Torreta esfera', grupo: 'combate', que: 'Defiende desde la muralla. Alcance 11 m.', vitales: [['Vida', 'u:LAU-01:vida'], ['Estado', 'u:LAU-01:estado']], ordenes: ['autoTarget()', 'regularShoot(blanco)', 'burstFire(blanco)'], lecturas: ['hp', 'heat'], prog: 'Defensa · JS' },
    { id: 'LAU-02', clase: 'Torreta esfera', grupo: 'combate', que: 'Defiende desde la muralla. Alcance 11 m.', vitales: [['Vida', 'u:LAU-02:vida'], ['Estado', 'u:LAU-02:estado']], ordenes: ['autoTarget()', 'regularShoot(blanco)', 'burstFire(blanco)'], lecturas: ['hp', 'heat'], prog: 'Defensa · JS' },
    { id: 'WHL-01', clase: 'Rueda', grupo: 'combate', que: 'Patrulla caminos. Se desbloquea en B7.', vitales: [['Estado', 'bloqueada']], ordenes: ['patrol(a, b)'], lecturas: ['hp'], bloqueada: true },
    { id: 'BOT-01', clase: 'Robot obrero', grupo: 'obreros', que: 'Lleva una pieza cada vez: la recoge de una tarima o de la salida de una máquina y la entrega en otra máquina, una tarima, la banda o la bodega.', vitales: [['Carga', 'acero'], ['Encargos', '14'], ['Metros', '212']], ordenes: ['pickUp(lugar, pieza)', 'deliver(lugar)', 'goTo(lugar)'], lecturas: ['cargo', 'busy'], prog: 'Prensa en bucle · JS' },
    { id: 'BOT-02', clase: 'Robot obrero', grupo: 'obreros', que: 'Igual que BOT-01. Llegó en H5 para ayudar.', vitales: [['Carga', '—'], ['Encargos', '6']], ordenes: ['pickUp(lugar, pieza)', 'deliver(lugar)', 'goTo(lugar)'], lecturas: ['cargo', 'busy'], prog: 'Cadena H5 · Python' },
    { id: 'FRK-01', clase: 'Montacargas', grupo: 'carga', que: 'Mueve tarimas completas y máquinas ligeras (hasta 2 t) a una plataforma libre.', vitales: [['Carga', 'una tarima'], ['Movidos', '9']], ordenes: ['pickUp(lugar)', 'deliver(lugar)', 'goTo(lugar)'], lecturas: ['cargo', 'busy'], prog: 'Llegada · JS' },
    { id: 'PRS-01', clase: 'Prensa', grupo: 'maquinas', que: 'Convierte acero en ojivas en 2 s. Guarda 4 piezas en la entrada y 3 en la salida.', vitales: [['Entrada', '3/4'], ['Salida', '1/3'], ['Ciclo', '2 s'], ['Energía', '2']], ordenes: ['start()', 'stop()', 'light(color)'], lecturas: ['input', 'output', 'outputFull', 'state'], ligera: true, peso: '1,2 t' },
    { id: 'MLD-01', clase: 'Moldeadora', grupo: 'maquinas', que: 'Convierte polímero en bases con aletas en 6 s.', vitales: [['Entrada', '2/3'], ['Salida', '0/3'], ['Ciclo', '6 s'], ['Energía', '3']], ordenes: ['start()', 'stop()', 'light(color)'], lecturas: ['input', 'output', 'state'], peso: '2,6 t' },
    { id: 'MIX-01', clase: 'Mezcladora', grupo: 'maquinas', que: 'Convierte polímero en cargas químicas en 4,5 s.', vitales: [['Entrada', '1/3'], ['Salida', '2/3'], ['Ciclo', '4,5 s'], ['Energía', '3']], ordenes: ['start()', 'stop()', 'light(color)'], lecturas: ['input', 'output', 'state'], ligera: true, peso: '1,6 t' },
    { id: 'ASM-01', clase: 'Ensambladora', grupo: 'maquinas', que: 'Monta motores (base + carga) o misiles (ojiva + motor). Cambiar de receta tarda 6 s.', vitales: [['Receta', '"missile"'], ['Ranuras', '4 S · 2 M · 2 L'], ['Hechas', '8'], ['Energía', '5']], ordenes: ['setRecipe(receta)', 'start()', 'stop()'], lecturas: ['recipe', 'state', 'made'], peso: '4 t' },
    { id: 'BLT-01', clase: 'Banda transportadora', grupo: 'logistica', que: 'Lleva los misiles de la ensambladora a la bodega de la muralla.', vitales: [['Estado', 'en marcha · 2'], ['Por la banda', '8']], ordenes: ['start()', 'stop()'], lecturas: ['running', 'items'] },
    { id: 'CTL-01', clase: 'Control maestro', grupo: 'control', que: 'Su programa puede dar órdenes a cualquier unidad de la planta y coordinar varios robots a la vez.', vitales: [['Programa', 'Maestro H4'], ['Unidades', '9']], ordenes: ['BOT_01.pickUp(…)', 'ASM_01.setRecipe(…)', 'BLT_01.start()'], lecturas: ['budget', 'power'], prog: 'Maestro H4 · JS' },
  ];

  CB.planta = {
    grupos: [
      ['combate', 'Combate'], ['obreros', 'Robots obreros'], ['carga', 'Montacargas'],
      ['maquinas', 'Máquinas'], ['logistica', 'Logística'], ['control', 'Control maestro'],
    ].map(([id, nombre]) => ({ id, nombre, unidades: maquinas.filter((m) => m.grupo === id).map((m) => m.id) })),
    maquinas,
    maquina: (id) => maquinas.find((m) => m.id === id),
    enemigas: [
      { id: 'Dron', conocido: 0.8, txt: 'Vuela en línea recta hacia la muralla. Una vida. Llega en grupos de cuatro.' },
      { id: 'Oruga', conocido: 0.55, txt: 'Avanza por el carril de la puerta. Blindada por delante.' },
      { id: 'Tirador', conocido: 0.3, txt: 'Se coloca frente a la puerta y dispara a 7 m a lo que está quieto.' },
    ],
    ranuras: [
      { nombre: 'Antes de B6', detalle: 't = 0 s · ₵ 300 · hoy 10:42' },
      { nombre: 'H5 terminado', detalle: 't = 412 s · ₵ 280 · ayer 19:05' },
      null,
      null,
    ],
    biblioteca: [
      { carpeta: 'Defensa', programas: ['Defensa · JS', 'Ráfaga B4 · JS'] },
      { carpeta: 'Fábrica', programas: ['Cadena H5 · Python', 'Prensa en bucle · JS', 'Maestro H4 · JS'] },
      { carpeta: 'Sin carpeta', programas: ['Salida · JS'] },
    ],
    historial: D.hitos.filter((h) => h.estado === 'hecho').map((h, i) => ({ hito: h.id, nombre: h.nombre, t: 40 + i * 37, presupuesto: 300 - (i % 3) * 20 })),
    investigacion: [
      { nombre: 'Ráfaga · burstFire', estado: 'hecho' },
      { nombre: 'Sensor térmico', estado: 'hecho' },
      { nombre: 'Vehículo VEH-01', estado: 'hecho' },
      { nombre: 'Rueda WHL-01', estado: 'curso', progreso: 0.6, nota: 'Se abre en B7' },
      { nombre: 'Minas MIN-01', estado: 'bloqueado', nota: 'Necesita la Rueda' },
      { nombre: 'Ingeniería inversa · Tirador', estado: 'bloqueado', nota: '₵ 120 · 4 energía · 30 s de I+D' },
    ],
    pistas: [
      D.mision.pista,
      'El tirador dispara a 7 m. Mira a qué distancia queda VEH-01 cuando llega a su puesto.',
      'Cambia el destino de moveTo: con x 210 queda a 8 m del tirador.',
    ],
    simbolos: ['(', ')', '{', '}', '[', ']', ';', '.', ',', '=', '===', '<', '>', '+', '-', '!', '"', 'await', 'while', 'if', 'else', 'const', 'true', 'wait(0.5)'],
    letras: ['JetBrains Mono', 'Fira Code', 'Source Code Pro', 'IBM Plex Mono'],
  };

  // Expresiones que se pueden «vigilar»: leen el estado de la simulación falsa.
  const u = (s, id) => s.unidades[id] || {};
  CB.vigilables = {
    'VEH-01.hp': (s) => `${u(s, 'VEH-01').vida} / 4`,
    'VEH-01.state': (s) => `"${u(s, 'VEH-01').estado}"`,
    'derribos': (s) => `${s.derribos} / ${D.mision.metas.derribos}`,
    'brechas': (s) => `${s.brechas} / ${D.mision.metas.brechas}`,
    't': (s) => CB.fmt(s.t),
    'distanceTo(tirador)': (s) => (s.t < 30 ? 'null' : s.arreglado ? '8 m' : '6 m'),
    'enemiesInRange().length': (s) => (s.estado !== 'parado' && s.t > 12 && s.t < 46 ? '2' : '0'),
    'LAU-01.hp': (s) => `${u(s, 'LAU-01').vida} / 6`,
    'BOT-01.cargo': (s) => (Math.floor(s.t / 3) % 2 ? '"steel"' : 'null'),
    'PRS_01.output': (s) => String(Math.floor(s.t / 2) % 4),
    'ASM_01.state': (s) => (s.estado === 'corriendo' ? '"working"' : '"idle"'),
    'budget': () => '₵ 300',
  };
})();
