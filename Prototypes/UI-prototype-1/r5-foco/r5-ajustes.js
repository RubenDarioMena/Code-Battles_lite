// R5 · Foco: ajustes de accesibilidad. Se generan desde una tabla y cada uno cambia algo
// visible en todo el prototipo (CSS por atributos data-* o el código de abajo).
(function () {
  const CB = window.CB;
  const $ = (s) => document.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const raiz = document.documentElement;
  const CATS = [
    { id: 'vision', nombre: 'Visión', filas: [
      { aj: 'texto', t: 'Tamaño del texto', d: 'Interfaz y código crecen juntos.', op: ([['1', 'A'], ['2', 'A'], ['3', 'A'], ['4', 'A']]), def: '2', tam: true },
      { aj: 'contraste', t: 'Contraste', op: ([['alto', 'Alto'], ['normal', 'Normal'], ['claro', 'Claro']]), def: 'alto' },
      { aj: 'roles', t: 'Colores de unidades y enemigos', d: 'Además del color, cada rol lleva forma y nombre: ▲ ofensiva, ● defensa, ◇ rastreo.', sel: [['normal', 'Normal'], ['deuteranopia', 'Deuteranopía'], ['protanopia', 'Protanopía'], ['tritanopia', 'Tritanopía']] },
      { aj: 'foco', t: 'Grosor del foco del teclado', d: 'El borde que marca dónde estás.', op: ([['fino', 'Fino'], ['grueso', 'Grueso']]), def: 'grueso' },
      { aj: 'cursor', t: 'Cursor grande en el mapa', sw: false },
      { aj: 'mapa', t: 'Vista del mapa por defecto', d: 'El plano se lee mejor con poca visión; el 3D sigue a un toque.', op: ([['plano', 'Plano'], ['3d', '3D']]), def: 'plano' },
    ] },
    { id: 'movimiento', nombre: 'Movimiento y destellos', filas: [
      { aj: 'sin-destellos', t: 'Sin destellos de explosiones', d: 'Los avisos se marcan con un borde fijo, sin parpadeo.', sw: true },
      { aj: 'sin-sacudidas', t: 'Cámara sin sacudidas', d: 'La cámara no tiembla con los impactos (se guarda para el juego).', sw: true },
      { aj: 'movimiento', t: 'Animaciones', op: ([['normal', 'Normales'], ['reducido', 'Reducidas']]), def: 'reducido' },
      { aj: 'vel-inicial', t: 'Velocidad al empezar', d: 'Durante la batalla se puede bajar hasta ¼×.', op: ([['0.5', '½×'], ['1', '1×']]), def: '1' },
    ] },
    { id: 'audicion', nombre: 'Audición', filas: [
      { aj: 'subtitulos', t: 'Subtítulos de sucesos', d: 'Lo que pasa en la batalla, escrito sobre el mapa.', sw: true },
      { aj: 'avisos-visuales', t: 'Avisos visuales', d: 'Cada aviso enciende el borde del mapa además de sonar.', sw: true },
      { aj: 'vol-efectos', t: 'Volumen de los efectos', rango: [0, 100, 60] },
      { aj: 'vol-voz', t: 'Volumen de la voz', rango: [0, 100, 80] },
    ] },
    { id: 'control', nombre: 'Control y tiempo', filas: [
      { aj: 'un-paso', t: 'Un paso a la vez', d: 'La batalla se pausa sola tras cada aviso; sigue con P o «Seguir».', sw: false },
      { aj: 'atajos', t: 'Atajos de una sola tecla', d: 'Espacio, P, C, + y −. Apágalos si los pulsas sin querer: los botones siguen ahí.', sw: true },
      { aj: 'objetivo', t: 'Tamaño de los botones', op: ([['grande', 'Grande'], ['enorme', 'Muy grande']]), def: 'grande' },
      { aj: 'duracion', t: 'Los avisos se quedan', op: ([['3', '3 s'], ['6', '6 s'], ['12', '12 s']]), def: '6' },
    ] },
    { id: 'comprension', nombre: 'Comprensión', filas: [
      { aj: 'llano', t: 'Explicaciones al terminar', d: 'Cómo se cuenta qué pasó.', op: ([['si', 'Lenguaje sencillo'], ['no', 'Técnicas']]), def: 'si' },
      { aj: 'pistas', t: 'Mostrar pistas', sw: true },
      { aj: 'palabras', t: 'Explicar palabras nuevas', d: 'Las palabras subrayadas muestran su significado al tocarlas.', sw: true },
      { aj: 'iconos', t: 'Iconos junto al texto', sw: true },
    ] },
    { id: 'lector', nombre: 'Lector de pantalla', filas: [
      { aj: 'anunciar', t: 'Anunciar sucesos', d: 'Qué lee el lector de pantalla mientras corre la batalla.', op: ([['todos', 'Todos'], ['importantes', 'Solo avisos'], ['ninguno', 'Ninguno']]), def: 'importantes' },
      { aj: 'describir', t: 'Describir el mapa con texto', d: 'Una frase bajo el mapa dice dónde está cada unidad.', sw: true },
      { aj: 'voz', t: 'Leer en voz alta', d: 'Usa la voz del sistema, si el navegador la tiene.', sw: false },
    ] },
    { id: 'idioma', nombre: 'Idioma', filas: [{ aj: 'idioma', t: 'Idioma', d: 'Este prototipo solo tiene los textos en español.', op: ([['es', 'Español'], ['en', 'English']]), def: 'es' }] },
    { id: 'codigo', nombre: 'Código', filas: [
      { aj: 'lenguaje', t: 'Lenguaje del programa', sel: [['js', 'JavaScript'], ['py', 'Python'], ['seudo', 'Seudocódigo']] },
      { aj: 'botones', t: 'Botones «Añadir en la línea»', d: 'Órdenes completas con un toque, sin teclear.', sw: true },
      { aj: 'resaltar', t: 'Resaltar la línea que se ejecuta', sw: true },
      { aj: 'tam-cod', t: 'Tamaño del código', op: ([['igual', 'Como el texto'], ['mayor', 'Mayor']]), def: 'igual' },
    ] },
  ];

  function fila(f) {
    const id = `aj-${f.aj}`;
    let c;
    if (f.op) c = `<div class="op" role="radiogroup" aria-labelledby="${id}" data-opciones data-ajuste="${f.aj}">${f.op.map(([v, t], i) => `<button type="button" role="radio" data-valor="${v}" class="${v === f.def ? 'on' : ''}"${f.tam ? ` style="font-size:${0.85 + i * 0.25}rem" aria-label="Tamaño ${i + 1} de 4"` : ''}${v === 'en' ? ' lang="en"' : ''}>${t}</button>`).join('')}</div>`;
    else if (f.sel) c = `<select data-ajuste="${f.aj}" aria-labelledby="${id}">${f.sel.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`;
    else if (f.rango) c = `<input type="range" min="${f.rango[0]}" max="${f.rango[1]}" value="${f.rango[2]}" data-ajuste="${f.aj}" aria-labelledby="${id}">`;
    else c = `<button type="button" class="sw" role="switch" aria-checked="${!!f.sw}" data-ajuste="${f.aj}" aria-labelledby="${id}"></button>`;
    return `<div class="r5-fila"><div class="col g4 flex1"><h3 id="${id}">${f.t}</h3>${f.d ? `<p>${f.d}</p>` : ''}</div>${c}</div>`;
  }
  $('#r5-cats').innerHTML = CATS.map((c, i) => `<button type="button" role="tab" class="r5-cat ${i ? '' : 'on'}" aria-selected="${!i}" data-tab="cat:${c.id}">${c.nombre}</button>`).join('');
  $('#r5-aj-cont').innerHTML = CATS.map((c, i) => `<section data-panel="cat:${c.id}" aria-labelledby="h-cat-${c.id}" ${i ? 'hidden' : ''}><h2 id="h-cat-${c.id}">${c.nombre}</h2>${c.filas.map(fila).join('')}</section>`).join('');

  // Flechas arriba y abajo en la lista vertical de categorías.
  $('#r5-cats').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const tabs = $$('[role="tab"]', e.currentTarget);
    const sig = tabs[(tabs.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : tabs.length - 1)) % tabs.length];
    sig.focus();
    sig.click();
    e.preventDefault();
  });
  CB.escuchar('pestana', (v) => {
    if (!v.startsWith('cat:')) return;
    const c = CATS.find((x) => x.id === v.slice(4));
    const b = $('#r5-rest-cat');
    b.dataset.restablecer = c.filas.map((f) => f.aj).join(' ');
    b.textContent = `Restablecer ${c.nombre}`;
  });

  // ---- Efectos que necesitan código ----
  function atajos(on) {
    $$('[data-tecla]').forEach((b) => {
      if (!b.dataset.teclaOrig) b.dataset.teclaOrig = b.dataset.tecla;
      b.dataset.tecla = on ? b.dataset.teclaOrig : b.dataset.teclaOrig.split(' ').filter((k) => k.startsWith('mod+')).join(' ') || 'sin-tecla';
    });
  }
  function resumenMov() {
    const d = raiz.dataset;
    $('#r5-resumen-mov').textContent = `${d.sinDestellos === 'si' ? 'Sin destellos' : 'Con destellos'} · ${d.sinSacudidas === 'si' ? 'cámara sin sacudidas' : 'cámara con sacudidas'} · animaciones ${d.movimiento === 'reducido' ? 'reducidas' : 'normales'} · velocidad mínima ¼×`;
  }
  const LENGUAJES = { js: 'JavaScript', py: 'Python', seudo: 'Seudocódigo' };
  CB.escuchar('ajuste', ({ nombre, valor }) => {
    if (nombre === 'texto') $$('[data-rapido="texto"]').forEach((s) => (s.setAttribute('aria-checked', String(+valor >= 3)), s.classList.toggle('off', +valor < 3)));
    if (nombre === 'contraste') $$('[data-rapido="contraste"]').forEach((s) => (s.setAttribute('aria-checked', String(valor === 'alto')), s.classList.toggle('off', valor !== 'alto')));
    if (nombre === 'voz') $$('[data-voz-txt]').forEach((s) => (s.textContent = valor === 'si' ? 'sí' : 'no'));
    if (nombre === 'duracion') CB.duracionAviso = +valor * 1000;
    if (nombre === 'atajos') atajos(valor === 'si');
    if (nombre === 'vel-inicial' && CB.sim && CB.sim.estado.estado === 'parado') CB.sim.velocidad(+valor);
    if (['sin-destellos', 'sin-sacudidas', 'movimiento'].includes(nombre)) resumenMov();
    if (nombre === 'lenguaje') {
      $$('[data-r5-cod]').forEach((c) => (c.dataset.codigo = valor));
      $$('[data-lang-nombre]').forEach((s) => (s.textContent = LENGUAJES[valor]));
      CB.emitir('codigo-repintar');
    }
  });
  document.addEventListener('click', (e) => {
    const r = e.target.closest('[data-rapido]');
    if (r) {
      const on = r.getAttribute('aria-checked') === 'true';
      if (r.dataset.rapido === 'texto') CB.ajuste('texto', on ? '3' : '2');
      else CB.ajuste('contraste', on ? 'alto' : 'normal');
    }
    if (e.target.closest('[data-ajuste="idioma"] [data-valor="en"]')) CB.aviso('This prototype is only in Spanish for now. El inglés llegará con los catálogos de traducción.');
  });
  $('#r5-probar-voz').addEventListener('click', () => {
    if (!('speechSynthesis' in window)) return CB.aviso('Este navegador no tiene voz del sistema');
    try {
      const u = new SpeechSynthesisUtterance('VEH-01 derriba un dron a seis metros.');
      u.lang = 'es-ES';
      u.volume = (+raiz.dataset.volVoz || 80) / 100;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
      CB.aviso('Leyendo una frase de prueba');
    } catch (err) {
      CB.aviso('No se pudo usar la voz del sistema');
    }
  });
  CB.r5 = { CATS, LENGUAJES };
})();
