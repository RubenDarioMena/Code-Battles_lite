// Datos de ejemplo compartidos por las cinco direcciones del prototipo de interfaz.
// No vienen del juego: imitan el estado de la Batalla B6 del Nivel 1.
(function () {
  const CB = (window.CB = window.CB || {});

  const hitos = [
    ['H0', 'Llegada', '12 acero en PAL-1', 'Mueve el acero de la bodega a la paleta.'],
    ['B1', 'Primer blanco', 'Bucle con espera', 'Derriba los drones con un bucle que espera entre disparos.'],
    ['H1', 'Máquina rápida', '6 ojivas', 'Fabrica seis ojivas con la máquina rápida.'],
    ['B2', 'Prioridades', 'Orugas, luego drones', 'Elige primero a las orugas y después a los drones.'],
    ['H2', 'Dos brazos', 'Función reutilizable', 'Escribe una función que sirva para los dos brazos.'],
    ['B3', 'Niebla', 'Sensor térmico', 'Encuentra a los enemigos con el sensor térmico.'],
    ['H3', 'Máquina lenta', 'Sincronizar', 'Sincroniza la máquina lenta con la cinta.'],
    ['B4', 'Enjambre', 'burstFire', 'Frena el enjambre con ráfagas.'],
    ['H4', 'Ensamblaje', 'Energía', 'Reparte la energía entre las máquinas.'],
    ['B5', 'Dos lanzadores', 'Un programa cada uno', 'Coordina dos lanzadores con un programa cada uno.'],
    ['H5', 'La cadena entera', '8 misiles', 'Fabrica ocho misiles con la cadena completa.'],
    ['B6', 'Fuera de la muralla', 'Nuevo: VEH-01', 'Saca el vehículo por la puerta y no dejes pasar más de dos enemigos.'],
    ['B7', 'La rueda', 'Nuevo: WHL-01', 'Patrulla el camino con la rueda.'],
    ['B8', 'Siembra', 'Nuevo: MIN-01', 'Siembra minas en el vado.'],
    ['H6', 'Carcasas', 'Reciclaje', 'Recicla las carcasas de la batalla.'],
  ].map(([id, nombre, clave, meta], i) => ({
    id,
    nombre,
    clave,
    meta,
    tipo: id[0] === 'H' ? 'fabrica' : 'batalla',
    estado: i < 11 ? 'hecho' : i === 11 ? 'actual' : 'bloqueado',
  }));

  CB.datos = {
    nivel: { nombre: 'Nivel 1 · La muralla', hechos: 11, total: 15 },
    hitos,
    mision: {
      hito: 'B6',
      titulo: 'Fuera de la muralla',
      texto: 'Saca el vehículo por la puerta y no dejes pasar más de dos enemigos.',
      pista: 'Las torretas solas dejan pasar enemigos porque persiguen drones. Un vehículo fuera de la muralla cubre el hueco.',
      metas: { derribos: 12, total: 14, brechas: 2 },
      aprenderas: ['moveTo()', 'await arrive()'],
    },
    recursos: { bodega: 31, creditos: 300, energia: '6/10' },
    unidades: [
      { id: 'VEH-01', tipo: 'Unidad móvil', rol: 'Ofensiva', forma: '▲', vida: 4, vidaMax: 4, estado: 'En la bodega', programa: 'Salida · JS', arma: 'regularShoot · alcance 9 m' },
      { id: 'LAU-01', tipo: 'Torreta esfera', rol: 'Defensa', forma: '●', vida: 6, vidaMax: 6, estado: 'Vigilando', programa: 'Defensa · JS', arma: 'Descarga · alcance 11 m' },
      { id: 'LAU-02', tipo: 'Torreta esfera', rol: 'Defensa', forma: '●', vida: 6, vidaMax: 6, estado: 'Vigilando', programa: 'Defensa · JS', arma: 'Descarga · alcance 11 m' },
      { id: 'WHL-01', tipo: 'Rueda', rol: 'Rastreo', forma: '◇', vida: 3, vidaMax: 3, estado: 'Se desbloquea en B7', programa: '—', arma: 'Sin arma', bloqueada: true },
    ],
    archivo: ['Defensa · JS', 'Salida · JS', 'Cadena H5 · Python', 'Prioridades B2 · JS'],
    programa: {
      js: [
        'moveTo({x: 214, y: 79.5});',
        'await arrive();',
        'while (true) {',
        '  const objetivo = autoTarget();',
        '  if (objetivo) {',
        '    regularShoot(objetivo);',
        '  }',
        '  await wait(0.5);',
        '}',
      ],
      py: [
        'move_to(x=214, y=79.5)',
        'await arrive()',
        'while True:',
        '    objetivo = auto_target()',
        '    if objetivo:',
        '        regular_shoot(objetivo)',
        '',
        '    await wait(0.5)',
        '',
      ],
      seudo: [
        'ir a (x 214, y 79.5)',
        'esperar a llegar',
        'repetir siempre:',
        '    objetivo ← buscar un dron',
        '    si hay objetivo:',
        '        disparar a objetivo',
        '    fin si',
        '    esperar 0,5 s',
        'fin repetir',
      ],
    },
    paleta: [
      { cat: 'Movimiento', items: [['moveTo', 'Ir a un punto'], ['arrive', 'Esperar a llegar'], ['patrol', 'Patrullar entre puntos']] },
      { cat: 'Ataque', items: [['autoTarget', 'Buscar un dron'], ['regularShoot', 'Disparar'], ['burstFire', 'Ráfaga']] },
      { cat: 'Sensores', items: [['distanceTo', 'Distancia a algo'], ['enemiesInRange', 'Enemigos al alcance']] },
      { cat: 'Control', items: [['while', 'Repetir mientras'], ['if', 'Si… entonces'], ['wait', 'Esperar segundos']] },
    ],
  };

  // Resaltado mínimo para mostrar el programa; no es el editor del juego.
  const PALABRAS = /^(while|if|else|const|let|await|true|false|True|False|def|return|for|in|not|and|or)$/;
  function resaltar(linea) {
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return linea.replace(/([A-Za-z_]\w*)(?=\s*\()|([A-Za-z_]\w*)|(\d+(?:[.,]\d+)?)|([^\w]+)/g, (m, fn, pal, num, otro) => {
      if (fn) return `<span class="tk-fn">${fn}</span>`;
      if (pal) return PALABRAS.test(pal) ? `<span class="tk-kw">${pal}</span>` : esc(pal);
      if (num) return `<span class="tk-num">${num}</span>`;
      return esc(otro);
    });
  }

  /** HTML de las líneas del programa: <div class="ln" data-linea="n"><i>n</i><code>…</code></div> */
  CB.codigoHTML = function (lang, unidad) {
    // Con un motor conectado al puerto (puerto/puerto.js), el programa es suyo y va por unidad.
    const texto = CB.juego && CB.juego.programa ? CB.juego.programa(unidad, lang) : null;
    const lineas = texto != null ? String(texto).split('\n') : CB.datos.programa[lang] || CB.datos.programa.js;
    return lineas
      .map((l, i) => `<div class="ln" data-linea="${i + 1}"><i aria-hidden="true">${i + 1}</i><code>${resaltar(l) || ' '}</code></div>`)
      .join('');
  };

  CB.hito = (id) => hitos.find((h) => h.id === id);
})();
