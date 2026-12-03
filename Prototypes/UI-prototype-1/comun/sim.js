// Simulación falsa: un guion de sucesos con reloj, sin motor del juego.
// La primera versión del programa pierde (el tirador alcanza a VEH-01);
// «arreglar» aplica la sugerencia (x 214 → 210) y la siguiente ejecución gana.
(function () {
  const CB = (window.CB = window.CB || {});
  const FIN = 70;
  const VELOCIDADES = [0.25, 0.5, 1, 2, 4];

  function guion(arreglado) {
    const x = arreglado ? 210 : 214;
    const ev = [
      { t: 0, tipo: 'info', txt: 'Arranca el programa de VEH-01.', linea: 1 },
      { t: 3, tipo: 'info', txt: 'VEH-01 cruza la puerta interior.', linea: 1, u: { id: 'VEH-01', estado: 'Saliendo' } },
      { t: 5.5, tipo: 'info', txt: 'VEH-01 sale por la puerta exterior.', linea: 1 },
      { t: 9, tipo: 'info', txt: `VEH-01 llega a su puesto (${x}, 79.5).`, linea: 2, u: { id: 'VEH-01', estado: 'En su puesto' } },
      { t: 12, tipo: 'aviso', txt: 'Oleada 1: cuatro drones se acercan por el este.', linea: 4 },
      { t: 30, tipo: 'aviso', txt: 'Oleada 2: un tirador se coloca frente a la puerta.', linea: 4 },
    ];
    const quien = ['VEH-01', 'LAU-01', 'VEH-01', 'LAU-02', 'VEH-01', 'VEH-01', 'LAU-01', 'VEH-01', 'LAU-02'];
    [14, 17, 21, 24, 29, 33, 37, 41, 45].forEach((t, i) =>
      ev.push({ t, tipo: 'derribo', txt: `${quien[i]} derriba un dron${quien[i] === 'VEH-01' ? ' a 6 metros' : ''}.`, linea: quien[i] === 'VEH-01' ? 6 : 0, cuenta: 1 })
    );
    if (arreglado) {
      ev.push({ t: 47, tipo: 'info', txt: 'El tirador no alcanza a VEH-01: está a 8 m y su alcance es de 7 m.', linea: 1 });
      [49, 53, 57, 61, 66].forEach((t, i) =>
        ev.push({ t, tipo: 'derribo', txt: `${i % 2 ? 'LAU-01' : 'VEH-01'} derriba un dron.`, linea: i % 2 ? 0 : 6, cuenta: 1 })
      );
    } else {
      ev.push({ t: 47, tipo: 'aviso', txt: 'El tirador apunta a VEH-01: está a 6 m y su alcance es de 7 m.', linea: 1 });
      ev.push({ t: 49, tipo: 'aviso', txt: 'VEH-01 recibe un impacto (vida 2 de 4).', linea: 1, u: { id: 'VEH-01', vida: 2 } });
      ev.push({ t: 52, tipo: 'error', txt: 'El tirador destruye a VEH-01.', linea: 1, u: { id: 'VEH-01', vida: 0, estado: 'Destruido' } });
      [56, 61].forEach((t) => ev.push({ t, tipo: 'derribo', txt: 'LAU-01 derriba un dron.', linea: 0, cuenta: 1 }));
    }
    return ev.sort((a, b) => a.t - b.t);
  }

  const oyentes = [];
  let reloj = null;
  let pendientes = [];
  const s = {
    estado: 'parado', // parado | corriendo | pausa | fin
    t: 0,
    fin: FIN,
    vel: 1,
    derribos: 0,
    brechas: 0,
    linea: 0,
    arreglado: false,
    ejecuciones: 0,
    eventos: [],
    unidades: {},
    resultado: null,
  };

  function avisar(ev, motivo) {
    oyentes.forEach((fn) => fn(s, ev || null, motivo || ''));
  }

  function reiniciarEstado() {
    s.t = 0;
    s.derribos = 0;
    s.brechas = 0;
    s.linea = 0;
    s.eventos = [];
    s.resultado = null;
    s.unidades = {};
    CB.datos.unidades.forEach((u) => (s.unidades[u.id] = { vida: u.vida, estado: u.estado }));
    pendientes = guion(s.arreglado);
  }

  function aplicar(ev) {
    s.eventos.push(ev);
    if (ev.linea) s.linea = ev.linea;
    if (ev.cuenta) s.derribos += ev.cuenta;
    if (ev.u) Object.assign(s.unidades[ev.u.id], ev.u);
    avisar(ev, 'suceso');
  }

  function terminar() {
    const vivo = s.unidades['VEH-01'].vida > 0;
    const meta = CB.datos.mision.metas;
    const gano = s.derribos >= meta.derribos && s.brechas <= meta.brechas && vivo;
    s.resultado = gano
      ? { gano, titulo: 'Batalla superada', resumen: `Derribaste ${s.derribos} de ${meta.total} drones. No hubo brechas.`, causa: 'VEH-01 aguantó en su puesto, fuera del alcance del tirador.', idea: 'Prueba ahora a sacar también a LAU-02 de la muralla en B7.', linea: 1 }
      : { gano, titulo: 'Aún no', resumen: `Derribaste ${s.derribos} de ${meta.total} drones (hacían falta ${meta.derribos}). No hubo brechas.`, causa: 'El tirador destruyó a VEH-01 a los 52 s. Estaba a 6 metros: más cerca de 7.', idea: 'Prueba un puesto más lejos del tirador, por ejemplo x 210.', linea: 1 };
    s.estado = 'fin';
    parar();
    avisar(null, 'fin');
  }

  function tic(dt) {
    s.t = Math.min(FIN, s.t + dt * s.vel);
    while (pendientes.length && pendientes[0].t <= s.t) aplicar(pendientes.shift());
    if (s.t >= FIN) terminar();
    else avisar(null, 'tic');
  }

  function parar() {
    clearInterval(reloj);
    reloj = null;
  }
  function correr() {
    parar();
    reloj = setInterval(() => tic(0.1), 100);
  }

  CB.sim = {
    estado: s,
    on(fn) {
      oyentes.push(fn);
      fn(s, null, 'inicio');
    },
    iniciar() {
      if (s.estado === 'pausa') return this.reanudar();
      if (s.estado === 'corriendo') return;
      reiniciarEstado();
      s.ejecuciones++;
      s.estado = 'corriendo';
      avisar(null, 'reset');
      correr();
      tic(0);
    },
    reanudar() {
      if (s.estado !== 'pausa') return;
      s.estado = 'corriendo';
      correr();
      avisar(null, 'estado');
    },
    pausar() {
      if (s.estado !== 'corriendo') return;
      s.estado = 'pausa';
      parar();
      avisar(null, 'estado');
    },
    alternar() {
      if (s.estado === 'corriendo') this.pausar();
      else if (s.estado === 'pausa') this.reanudar();
      else this.iniciar();
    },
    detener() {
      parar();
      reiniciarEstado();
      s.estado = 'parado';
      avisar(null, 'reset');
    },
    reintentar() {
      this.detener();
      this.iniciar();
    },
    /** Avanza hasta el siguiente suceso y se queda en pausa. */
    paso() {
      if (s.estado === 'parado' || s.estado === 'fin') {
        reiniciarEstado();
        s.ejecuciones++;
        avisar(null, 'reset');
      }
      parar();
      s.estado = 'pausa';
      const sig = pendientes[0];
      if (!sig) return terminar();
      tic((sig.t - s.t) / s.vel);
      if (s.estado !== 'fin') s.estado = 'pausa';
      avisar(null, 'estado');
    },
    mas() {
      const i = VELOCIDADES.indexOf(s.vel);
      s.vel = VELOCIDADES[Math.min(VELOCIDADES.length - 1, i + 1)];
      avisar(null, 'vel');
    },
    menos() {
      const i = VELOCIDADES.indexOf(s.vel);
      s.vel = VELOCIDADES[Math.max(0, i - 1)];
      avisar(null, 'vel');
    },
    velocidad(v) {
      if (VELOCIDADES.includes(+v)) s.vel = +v;
      avisar(null, 'vel');
    },
    /** Aplica la sugerencia al programa de ejemplo (x 214 → 210). */
    arreglar() {
      if (s.arreglado) return;
      s.arreglado = true;
      const p = CB.datos.programa;
      Object.keys(p).forEach((k) => (p[k][0] = p[k][0].replace('214', '210')));
      avisar(null, 'programa');
    },
    velocidades: VELOCIDADES,
  };

  reiniciarEstado();
})();
