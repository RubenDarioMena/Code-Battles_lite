// R8 · Híbrido — botonera de código de trunk dentro de la ventana de código.
// Iconos: los mismos SVG de paquetes/editor/iconos.js y paquetes/interfaz/factory-iconos.js (trunk).
// En reposo van en una tinta; al pasar el cursor cada parte toma su color (clases t1/t2/t3 y s1/s2/s3).
(function () {
  const CB = window.CB, R = CB.r8, P = CB.planta;
  const $$ = R.$$;
  const ICONOS = {
    comentar: {"t":"Comentar · //","a":"Comentar","s":"<path class=\"s1\" stroke-width=\"2.4\" stroke-linejoin=\"round\" d=\"M5.5 5h21a2.5 2.5 0 0 1 2.5 2.5v12.5a2.5 2.5 0 0 1-2.5 2.5H14l-6.5 5v-5H5.5A2.5 2.5 0 0 1 3 20V7.5A2.5 2.5 0 0 1 5.5 5z\"/><path class=\"t2\" d=\"M10.6 18.8l4.2-10.6h2.8l-4.2 10.6zM16.4 18.8l4.2-10.6h2.8l-4.2 10.6z\"/>"},
    whileTrue: {"t":"Siempre · while (true) { }","a":"Repetir siempre","s":"<path class=\"s1\" stroke-width=\"2.6\" stroke-linecap=\"round\" d=\"M6.2 13.5A10.2 10.2 0 0 1 22.6 7.6\"/><path class=\"t1\" d=\"M26.2 4.4l.3 7.2-7-1.4z\"/><path class=\"s1\" stroke-width=\"2.6\" stroke-linecap=\"round\" d=\"M25.8 18.5A10.2 10.2 0 0 1 9.4 24.4\"/><path class=\"t1\" d=\"M5.8 27.6l-.3-7.2 7 1.4z\"/><path class=\"s2\" stroke-width=\"2.4\" stroke-linejoin=\"round\" d=\"M10.4 16c0-2.1 1.4-3.1 2.9-3.1 2.9 0 4.5 6.2 7.4 6.2 1.5 0 2.9-1 2.9-3.1s-1.4-3.1-2.9-3.1c-2.9 0-4.5 6.2-7.4 6.2-1.5 0-2.9-1-2.9-3.1z\"/>"},
    para: {"t":"Repetir ×3 · for (let i = 0; i &lt; 3; i++)","a":"Repetir tres veces","s":"<path class=\"s1\" stroke-width=\"2.6\" stroke-linecap=\"round\" d=\"M6.2 13.5A10.2 10.2 0 0 1 22.6 7.6\"/><path class=\"t1\" d=\"M26.2 4.4l.3 7.2-7-1.4z\"/><path class=\"s1\" stroke-width=\"2.6\" stroke-linecap=\"round\" d=\"M25.8 18.5A10.2 10.2 0 0 1 9.4 24.4\"/><path class=\"t1\" d=\"M5.8 27.6l-.3-7.2 7 1.4z\"/><text class=\"t2 letra\" x=\"16\" y=\"19.6\" font-size=\"8.6\" text-anchor=\"middle\">×3</text>"},
    hacer: {"t":"Hacer… mientras · do { } while ()","a":"Hacer mientras","s":"<rect class=\"s1\" stroke-width=\"2.2\" x=\"5\" y=\"4\" width=\"22\" height=\"9\" rx=\"2\"/><path class=\"s1\" stroke-width=\"2.4\" stroke-linecap=\"round\" d=\"M16 13v4.4M26.6 23.6A10.6 10.6 0 0 1 5.4 23.6\"/><path class=\"t1\" d=\"M2.6 21.4l5.6.8-2.6 4.6z\"/><path class=\"s2\" stroke-width=\"2\" stroke-linejoin=\"round\" d=\"M16 16.4l4 4-4 4-4-4z\"/>"},
    salir: {"t":"Salir del bucle · break","a":"Salir del bucle","s":"<path class=\"s1\" stroke-width=\"2.6\" stroke-linecap=\"round\" d=\"M20.8 6.4A10.4 10.4 0 1 0 25.4 20\"/><path class=\"s2\" stroke-width=\"2.6\" stroke-linecap=\"round\" d=\"M15 16h13.4\"/><path class=\"t2\" d=\"M30 16l-5.4 4.2v-8.4z\"/>"},
    mientras: {"t":"Mientras · while (condición) { }","a":"Mientras","s":"<path class=\"s1\" stroke-width=\"2.6\" stroke-linecap=\"round\" d=\"M6.2 13.5A10.2 10.2 0 0 1 22.6 7.6\"/><path class=\"t1\" d=\"M26.2 4.4l.3 7.2-7-1.4z\"/><path class=\"s1\" stroke-width=\"2.6\" stroke-linecap=\"round\" d=\"M25.8 18.5A10.2 10.2 0 0 1 9.4 24.4\"/><path class=\"t1\" d=\"M5.8 27.6l-.3-7.2 7 1.4z\"/><path class=\"s2\" stroke-width=\"2\" stroke-linejoin=\"round\" d=\"M16 9.6l6.4 6.4-6.4 6.4-6.4-6.4z\"/><text class=\"t2 letra\" x=\"16\" y=\"19.2\" font-size=\"8.5\" text-anchor=\"middle\">?</text>"},
    siNo: {"t":"Si / si no · if () { } else { }","a":"Si, si no","s":"<path class=\"s1\" stroke-width=\"2\" stroke-linejoin=\"round\" d=\"M16 2.2l5.6 5.6-5.6 5.6-5.6-5.6z\"/><text class=\"t1 letra\" x=\"16\" y=\"10.4\" font-size=\"7\" text-anchor=\"middle\">?</text><path class=\"s1\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M10.4 7.8H7.4v8.4M21.6 7.8h3v8.4\"/><rect class=\"s2\" stroke-width=\"2\" x=\"2.4\" y=\"17.6\" width=\"10\" height=\"10\" rx=\"2\"/><path class=\"s2\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M4.9 22.6l2.1 2.1 3.2-4\"/><rect class=\"s3\" stroke-width=\"2\" x=\"19.6\" y=\"17.6\" width=\"10\" height=\"10\" rx=\"2\"/><path class=\"s3\" stroke-width=\"2.2\" stroke-linecap=\"round\" d=\"M22.4 20.4l4.4 4.4M26.8 20.4l-4.4 4.4\"/>"},
    si: {"t":"Si · if () { }","a":"Si","s":"<path class=\"s1\" stroke-width=\"2\" stroke-linejoin=\"round\" d=\"M16 2.2l5.6 5.6-5.6 5.6-5.6-5.6z\"/><text class=\"t1 letra\" x=\"16\" y=\"10.4\" font-size=\"7\" text-anchor=\"middle\">?</text><path class=\"s1\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M16 13.4v4.2\"/><rect class=\"s2\" stroke-width=\"2\" x=\"10.6\" y=\"17.6\" width=\"10.8\" height=\"10.2\" rx=\"2\"/><path class=\"s2\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M13.4 22.8l2.1 2.1 3.2-4\"/>"},
    siSino: {"t":"Si · si no si · else if","a":"Si, si no si","s":"<path class=\"s1\" stroke-width=\"2\" stroke-linejoin=\"round\" d=\"M16 1.8l5 5-5 5-5-5z\"/><text class=\"t1 letra\" x=\"16\" y=\"9.3\" font-size=\"6.2\" text-anchor=\"middle\">?</text><path class=\"s1\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M11 6.8H5.2v10.6M16 11.8v5.6M21 6.8h5.8v10.6\"/><rect class=\"s2\" stroke-width=\"1.8\" x=\"1.6\" y=\"18.6\" width=\"7.4\" height=\"8\" rx=\"1.6\"/><path class=\"s1\" stroke-width=\"1.8\" stroke-linejoin=\"round\" d=\"M16 18.2l3.4 3.4-3.4 3.4-3.4-3.4z\"/><rect class=\"s3\" stroke-width=\"1.8\" x=\"23\" y=\"18.6\" width=\"7.4\" height=\"8\" rx=\"1.6\"/>"},
    y: {"t":"Y · &amp;&amp;","a":"Y","s":"<text class=\"t1 letra\" x=\"16\" y=\"21\" font-size=\"14\" text-anchor=\"middle\" letter-spacing=\"-1.5\">&amp;&amp;</text><path class=\"s2\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M5 26.5h22\"/>"},
    o: {"t":"O · ||","a":"O","s":"<text class=\"t1 letra\" x=\"16\" y=\"21.4\" font-size=\"16\" text-anchor=\"middle\" letter-spacing=\"1\">||</text><path class=\"s2\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M5 26.5h22\"/>"},
    no: {"t":"No · !","a":"No","s":"<text class=\"t1 letra\" x=\"16\" y=\"22\" font-size=\"19\" text-anchor=\"middle\">!</text><path class=\"s2\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M5 26.5h22\"/>"},
    igual: {"t":"Igual · ===","a":"Igual","s":"<text class=\"t1 letra\" x=\"16\" y=\"20.6\" font-size=\"12\" text-anchor=\"middle\" letter-spacing=\"-1.6\">===</text><path class=\"s2\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M5 26.5h22\"/>"},
    mayor: {"t":"Mayor · &gt;","a":"Mayor que","s":"<path class=\"s1\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M10 8.4l12 7.6-12 7.6\"/><path class=\"s2\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M5 28h22\"/>"},
    esperar: {"t":"Esperar · await wait(0.5)","a":"Esperar","s":"<rect class=\"t1\" x=\"6.5\" y=\"2.6\" width=\"19\" height=\"3.2\" rx=\"1.2\"/><rect class=\"t1\" x=\"6.5\" y=\"26.2\" width=\"19\" height=\"3.2\" rx=\"1.2\"/><path class=\"s1\" stroke-width=\"2\" stroke-linejoin=\"round\" d=\"M9.8 5.8v3.4c0 3.2 6.2 4.8 6.2 6.8s-6.2 3.6-6.2 6.8v3.4M22.2 5.8v3.4c0 3.2-6.2 4.8-6.2 6.8s6.2 3.6 6.2 6.8v3.4\"/><path class=\"t2\" d=\"M12.4 9.6h7.2c-.8 1.7-3.6 3-3.6 4.6 0-1.6-2.8-2.9-3.6-4.6zM11.6 25.6c.5-2.6 4.4-4 4.4-6.6 0 2.6 3.9 4 4.4 6.6z\"/>"},
    variable: {"t":"Variable · const valor = …","a":"Variable","s":"<path class=\"s1\" stroke-width=\"2.2\" stroke-linejoin=\"round\" d=\"M4.6 11.2h22.8v16.2H4.6zM4.6 11.2l3.2-5.4h16.4l3.2 5.4\"/><rect class=\"s2\" stroke-width=\"1.8\" x=\"9.6\" y=\"14.6\" width=\"12.8\" height=\"9.4\" rx=\"1.2\"/><path class=\"s2\" stroke-width=\"2.2\" stroke-linecap=\"round\" d=\"M13.2 16.8l5.6 5M18.8 16.8l-5.6 5\"/>"},
    apuntar: {"t":"Apuntar · autoTarget()","a":"Apuntar","s":"<circle class=\"s1\" stroke-width=\"2.4\" cx=\"16\" cy=\"16\" r=\"9\"/><path class=\"s1\" stroke-width=\"2.4\" stroke-linecap=\"round\" d=\"M16 2.4v6.2M16 23.4v6.2M2.4 16h6.2M23.4 16h6.2\"/><circle class=\"t2\" cx=\"16\" cy=\"16\" r=\"3.2\"/>"},
    disparo: {"t":"Disparo · regularShoot()","a":"Disparo","s":"<g transform=\"rotate(45 16 16)\"><path class=\"t1\" d=\"M16 2.5c3.2 2.6 4.3 6.3 4.3 10.4v8.3h-8.6v-8.3c0-4.1 1.1-7.8 4.3-10.4z\"/><path class=\"t2\" d=\"M11.7 15.5l-3.9 4.4v4.6l3.9-2.4zM20.3 15.5l3.9 4.4v4.6l-3.9-2.4z\"/><path class=\"t3\" d=\"M13.2 22.4h5.6L16 30z\"/></g>"},
    rafaga: {"t":"Ráfaga · burstFire()","a":"Ráfaga","s":"<g transform=\"translate(9.5 11.5) rotate(45) scale(.52) translate(-16 -16)\"><path class=\"t1\" d=\"M16 2.5c3.2 2.6 4.3 6.3 4.3 10.4v8.3h-8.6v-8.3c0-4.1 1.1-7.8 4.3-10.4z\"/><path class=\"t2\" d=\"M11.7 15.5l-3.9 4.4v4.6l3.9-2.4zM20.3 15.5l3.9 4.4v4.6l-3.9-2.4z\"/><path class=\"t3\" d=\"M13.2 22.4h5.6L16 30z\"/></g><g transform=\"translate(16 18) rotate(45) scale(.52) translate(-16 -16)\"><path class=\"t1\" d=\"M16 2.5c3.2 2.6 4.3 6.3 4.3 10.4v8.3h-8.6v-8.3c0-4.1 1.1-7.8 4.3-10.4z\"/><path class=\"t2\" d=\"M11.7 15.5l-3.9 4.4v4.6l3.9-2.4zM20.3 15.5l3.9 4.4v4.6l-3.9-2.4z\"/><path class=\"t3\" d=\"M13.2 22.4h5.6L16 30z\"/></g><g transform=\"translate(22.5 24.5) rotate(45) scale(.52) translate(-16 -16)\"><path class=\"t1\" d=\"M16 2.5c3.2 2.6 4.3 6.3 4.3 10.4v8.3h-8.6v-8.3c0-4.1 1.1-7.8 4.3-10.4z\"/><path class=\"t2\" d=\"M11.7 15.5l-3.9 4.4v4.6l3.9-2.4zM20.3 15.5l3.9 4.4v4.6l-3.9-2.4z\"/><path class=\"t3\" d=\"M13.2 22.4h5.6L16 30z\"/></g>"},
    detener: {"t":"Detener · stopFire()","a":"Detener el fuego","s":"<path class=\"s1\" stroke-width=\"2.2\" stroke-linejoin=\"round\" d=\"M11.2 2.6h9.6l8.6 8.6v9.6l-8.6 8.6h-9.6l-8.6-8.6v-9.6z\"/><rect class=\"t2\" x=\"11\" y=\"15\" width=\"10.4\" height=\"9.4\" rx=\"3.4\"/><rect class=\"t2\" x=\"11\" y=\"9.4\" width=\"2.3\" height=\"8\" rx=\"1.15\"/><rect class=\"t2\" x=\"13.7\" y=\"7.8\" width=\"2.3\" height=\"9\" rx=\"1.15\"/><rect class=\"t2\" x=\"16.4\" y=\"7.8\" width=\"2.3\" height=\"9\" rx=\"1.15\"/><rect class=\"t2\" x=\"19.1\" y=\"9.4\" width=\"2.3\" height=\"8\" rx=\"1.15\"/>"},
    recoger: {"t":"Recoger · pickUp(lugar, material)","a":"Recoger","s":"<path class=\"s1\" stroke-width=\"2\" stroke-linejoin=\"round\" d=\"M5 15l11-5 11 5v12H5zM5 15l11 5 11-5M16 20v7\"/><path class=\"s2\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M16 3v11m-4-4l4 4 4-4\"/>"},
    entregar: {"t":"Entregar · deliver(lugar)","a":"Entregar","s":"<path class=\"s1\" stroke-width=\"2\" stroke-linejoin=\"round\" d=\"M5 15l11-5 11 5v12H5zM5 15l11 5 11-5M16 20v7\"/><path class=\"s2\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M16 14V3m-4 4l4-4 4 4\"/>"},
    sensor: {"t":"{{sensorTit}}","a":"{{sensorNom}}","s":"<circle class=\"t1\" cx=\"11\" cy=\"13.5\" r=\"5.2\"/><rect class=\"t1\" x=\"9.9\" y=\"17.5\" width=\"2.2\" height=\"9\"/><rect class=\"t1\" x=\"5.4\" y=\"26.2\" width=\"11.2\" height=\"2.8\" rx=\"1\"/><path class=\"s2\" stroke-width=\"2.2\" stroke-linecap=\"round\" d=\"M18.6 9.6a5.6 5.6 0 0 1 0 7.8M22 6.6a10 10 0 0 1 0 13.8M25.4 3.6a14.4 14.4 0 0 1 0 19.8\"/>"},
    aviso: {"t":"Consola · console.log()","a":"Consola","s":"<path class=\"s1\" stroke-width=\"2.4\" stroke-linejoin=\"round\" d=\"M16 3.6l13 23.2H3z\"/><rect class=\"t2\" x=\"14.8\" y=\"11\" width=\"2.4\" height=\"9\" rx=\"1.2\"/><circle class=\"t2\" cx=\"16\" cy=\"23.4\" r=\"1.6\"/>"},
  };
  // Textos que inserta cada botón, por lenguaje. Las órdenes son las de las series War y Factory.
  const SN = {
    js: { comentar: ['// nota'], whileTrue: ['while (true) {', '}'], para: ['for (let i = 0; i < 3; i++) {', '}'], hacer: ['do {', '} while (/* condición */);'], salir: ['break;'], mientras: ['while (/* condición */) {', '}'], siNo: ['if (/* condición */) {', '} else {', '}'], si: ['if (/* condición */) {', '}'], siSino: ['if (/* a */) {', '} else if (/* b */) {', '} else {', '}'], y: ['/* a */ && /* b */'], o: ['/* a */ || /* b */'], no: ['!/* condición */'], igual: ['/* a */ === /* b */'], mayor: ['/* a */ > /* b */'], esperar: ['await wait(0.5);'], variable: ['const valor = /* … */;'], apuntar: ['const pos = autoTarget(/* tipo de enemigo */, /* sensor */);'], disparo: ['regularShoot(/* lugar */);'], rafaga: ['burstFire(/* lugar */);'], detener: ['stopFire();'], sensor: ['const pos = sensor.detect(/* tipo de enemigo */);'], recoger: ['await pickUp(/* lugar */, /* material */);'], entregar: ['await deliver(/* lugar */);'], aviso: ['console.log(/* mensaje */);'] },
    py: { comentar: ['# nota'], whileTrue: ['while True:', '    pass'], para: ['for i in range(3):', '    pass'], hacer: ['while True:', '    if not condicion:', '        break'], salir: ['break'], mientras: ['while condicion:', '    pass'], siNo: ['if condicion:', '    pass', 'else:', '    pass'], si: ['if condicion:', '    pass'], siSino: ['if a:', '    pass', 'elif b:', '    pass', 'else:', '    pass'], y: ['a and b'], o: ['a or b'], no: ['not condicion'], igual: ['a == b'], mayor: ['a > b'], esperar: ['await wait(0.5)'], variable: ['valor = None'], apuntar: ['pos = auto_target(tipo, sensor)'], disparo: ['regular_shoot(lugar)'], rafaga: ['burst_fire(lugar)'], detener: ['stop_fire()'], sensor: ['pos = sensor.detect(tipo)'], recoger: ['await pick_up(lugar, material)'], entregar: ['await deliver(lugar)'], aviso: ['print(mensaje)'] },
    seudo: { comentar: ['nota: …'], whileTrue: ['repetir siempre:', 'fin repetir'], para: ['repetir 3 veces:', 'fin repetir'], hacer: ['hacer:', 'mientras (condición)'], salir: ['salir del bucle'], mientras: ['mientras (condición):', 'fin mientras'], siNo: ['si (condición):', 'si no:', 'fin si'], si: ['si (condición):', 'fin si'], siSino: ['si (a):', 'si no, si (b):', 'si no:', 'fin si'], y: ['(a) y (b)'], o: ['(a) o (b)'], no: ['no (condición)'], igual: ['(a) es igual a (b)'], mayor: ['(a) es mayor que (b)'], esperar: ['esperar 0,5 s'], variable: ['valor ← …'], apuntar: ['pos ← buscar (tipo de enemigo)'], disparo: ['disparar a (lugar)'], rafaga: ['ráfaga a (lugar)'], detener: ['dejar de disparar'], sensor: ['pos ← el sensor detecta (tipo)'], recoger: ['recoger (material) en (lugar)'], entregar: ['entregar en (lugar)'], aviso: ['mostrar (mensaje)'] },
  };
  // Botón que se enciende según la clase de unidad y la fase de la batalla.
  const EST = {
    veh: { listo: 'apuntar', corriendo: 'rafaga', perdio: 'esperar', gano: 'detener' },
    lau: { listo: 'sensor', corriendo: 'disparo', perdio: 'detener', gano: 'sensor' },
    bot: { listo: 'recoger', corriendo: 'entregar', perdio: 'mientras', gano: 'recoger' },
  };
  const VARIANTES = { whileTrue: ['para', 'hacer', 'salir'], siNo: ['si', 'siSino'] };
  const ORDENES = { veh: ['apuntar', 'disparo', 'rafaga', 'detener'], lau: ['apuntar', 'disparo', 'rafaga', 'detener', 'sensor'], bot: ['recoger', 'entregar'] };
  const NOMBRE = { veh: 'vehículo', lau: 'torreta', bot: 'obrero' };
  const COMUN = ['whileTrue', 'mientras', 'siNo', 'y', 'o', 'no', 'igual', 'mayor', 'esperar', 'variable'];

  R.botonera = { pieles: [['abismo', 'Abismo'], ['trunk', 'Trunk']] };
  R.pielBot = R.cargar('cbl-proto-r8-botonera', 'abismo');
  const pila = [];

  const contexto = (id) => { const m = P.maquina(id) || {}; return /^LAU/.test(id) ? 'lau' : m.grupo === 'combate' ? 'veh' : 'bot'; };
  function fase() {
    const s = CB.sim && CB.sim.estado;
    if (!s || s.estado === 'parado') return 'listo';
    if (s.estado === 'fin') return s.resultado && s.resultado.gano ? 'gano' : 'perdio';
    return 'corriendo';
  }
  const boton = (id, sug) => { const i = ICONOS[id]; return `<button type="button" class="b8 i-${id}${id === sug ? ' vivo' : ''}" data-b8="${id}" title="${R.esc(i.t)}" aria-label="${R.esc(i.a)}"><svg viewBox="0 0 32 32" aria-hidden="true">${i.s}</svg></button>`; };
  function grupo(id, sug, abiertos) {
    const vs = VARIANTES[id];
    if (!vs) return boton(id, sug);
    const ab = abiertos.has(id);
    return `<span class="g8">${boton(id, sug)}<button type="button" class="car8" data-car8="${id}" aria-expanded="${ab}" aria-label="Variantes de ${R.esc(ICONOS[id].a)}" title="Variantes">${ab ? '‹' : '›'}</button></span>${ab ? `<span class="vars8">${vs.map((v) => boton(v, sug)).join('')}</span>` : ''}`;
  }

  /** Pinta la botonera de una ventana de código para la unidad `u`. */
  R.botonera.pintar = function (el, u) {
    const ctx = contexto(u), sug = EST[ctx][fase()], ab = el._abiertos || (el._abiertos = new Set());
    el.dataset.ctx = ctx;
    el.className = `v-bot8 sk-${R.pielBot}`;
    el.innerHTML = `<div class="cab8"><span class="lbl">Órdenes · <b>${R.esc(u)}</b> <small>${NOMBRE[ctx]}</small></span>
      <span class="piel8 seg chico" role="group" aria-label="Piel de la botonera">${R.botonera.pieles.map(([p, t]) => `<button type="button" data-piel8="${p}" class="${p === R.pielBot ? 'on' : ''}" aria-pressed="${p === R.pielBot}">${t}</button>`).join('')}</span></div>
      <div class="bot8" role="toolbar" aria-label="Botonera de código de ${R.esc(u)}">
      ${boton('comentar', sug)}<i class="sep8"></i>${COMUN.map((id) => grupo(id, sug, ab)).join('')}<i class="sep8"></i>
      ${ORDENES[ctx].map((id) => boton(id, sug)).join('')}<i class="sep8"></i>${boton('aviso', sug)}</div>`;
  };
  const todas = () => $$('.v-cod .v-bot8').forEach((b) => R.botonera.pintar(b, b.closest('.v-cod').dataset.unidad || 'VEH-01'));
  R.botonera.repintar = todas;

  function marcarNuevas(u, desde, k) {
    $$('.ln.nueva').forEach((l) => l.classList.remove('nueva'));
    $$('.v-cod').forEach((cod) => {
      if (cod.dataset.unidad !== u) return;
      for (let i = desde; i < desde + k; i++) cod.querySelector(`.ln[data-linea="${i}"]`)?.classList.add('nueva');
      R.editor.irALinea(cod, desde + k - 1);
      cod.querySelector(`.ln[data-linea="${desde + k - 1}"]`)?.scrollIntoView({ block: 'nearest' });
    });
  }

  /** Inserta el texto del botón debajo de la línea del cursor, con la sangría del bloque. El texto vive en el motor. */
  function insertar(cod, id) {
    const u = cod.dataset.unidad, lang = R.lang, arr = CB.juego.programa(u, lang).split('\n');
    const cur = cod.querySelector('.ln.cursor'), n = cur ? +cur.dataset.linea : arr.length;
    const base = arr[n - 1] || '', ind = base.match(/^\s*/)[0];
    const abre = /[{:]\s*$/.test(base), sang = abre ? ind + (lang === 'js' ? '  ' : '    ') : ind;
    const nuevas = (SN[lang] || SN.js)[id].map((l) => sang + l);
    arr.splice(n, 0, ...nuevas);
    CB.juego.ponerPrograma(u, lang, arr.join('\n'));
    pila.push({ u, lang, n, k: nuevas.length });
    R.editor.sincronizar(u);
    marcarNuevas(u, n + 1, nuevas.length);
    CB.aviso(`${ICONOS[id].a} · ${nuevas.length === 1 ? `línea ${n + 1}` : `líneas ${n + 1} a ${n + nuevas.length}`}`);
  }
  /** Quita la última inserción de la botonera. Devuelve false si no queda ninguna. */
  R.botonera.deshacer = function () {
    const d = pila.pop();
    if (!d) return false;
    const arr = CB.juego.programa(d.u, d.lang).split('\n');
    arr.splice(d.n, d.k);
    CB.juego.ponerPrograma(d.u, d.lang, arr.join('\n'));
    R.editor.sincronizar(d.u);
    $$('.v-cod').forEach((cod) => { if (cod.dataset.unidad === d.u) R.editor.irALinea(cod, Math.max(1, d.n)); });
    CB.aviso(`Deshecho: ${d.k === 1 ? 'una línea' : `${d.k} líneas`}`);
    return true;
  };

  /** Engancha la botonera a una ventana de código ya pintada. */
  R.botonera.montar = function (cod, u) {
    cod.dataset.unidad = u;
    const el = cod.querySelector('.v-bot8');
    R.botonera.pintar(el, u);
    el.addEventListener('click', (e) => {
      const t = e.target;
      const car = t.closest('[data-car8]');
      if (car) {
        const id = car.dataset.car8;
        if (el._abiertos.has(id)) el._abiertos.delete(id); else el._abiertos.add(id);
        R.botonera.pintar(el, cod.dataset.unidad);
        el.querySelector(`[data-car8="${id}"]`)?.focus();
        return;
      }
      const p = t.closest('[data-piel8]');
      if (p) { R.pielBot = p.dataset.piel8; R.guardar('cbl-proto-r8-botonera', R.pielBot); todas(); return; }
      const b = t.closest('[data-b8]');
      if (b) insertar(cod, b.dataset.b8);
    });
  };
  R.botonera.cambiarUnidad = (cod, u) => { cod.dataset.unidad = u; R.botonera.pintar(cod.querySelector('.v-bot8'), u); };

  // Cuando cambia la fase de la batalla, se enciende otro botón.
  let faseAntes = null;
  // Se escucha el aviso de la interfaz (no CB.sim): el motor se instala después de cargar este archivo.
  CB.escuchar('sim', () => { const f = fase(); if (f !== faseAntes) { faseAntes = f; todas(); } });
})();
