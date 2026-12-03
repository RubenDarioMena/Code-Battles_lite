// R8 · Híbrido — Ajustes generados desde una tabla. Reúne los de trunk (lenguaje, letra, colores,
// edición sin teclado, asa, barra, Replace, efectos, pantalla completa, girar el campo) con los de
// Campaign (lenguaje fuera del juego, clic derecho para ordenar, batalla automática) y los propios de R8.
(function () {
  const CB = window.CB, R = CB.r8, $$ = R.$$, esc = R.esc;
  const op = (nombre, valores, def) => ({ op: [nombre, valores, def] });
  const sw = (nombre, def) => ({ sw: [nombre, def] });

  const SEC = [
    ['ventanas', 'Ventanas', [
      { t: 'Abrir ventanas nuevas como', d: 'Desde «Ventanas» o desde un enlace, como «Programar» en una ficha.', ...op('abrir-como', [['flota', 'Flotando'], ['boton', 'Botón'], ['ancla', 'Anclada a la derecha']], 'flota') },
      { t: 'Tamaño por defecto', d: 'Cada ventana empieza con un tamaño pensado para lo que muestra. Doble clic en su cabecera la ajusta al contenido.', ...op('tam-ventanas', [['compacto', 'Compacto'], ['normal', 'Normal'], ['amplio', 'Amplio']], 'normal') },
      { t: 'Opacidad del vidrio', d: 'Ventanas, barras y HUD sobre el mapa.', rango: ['opacidad', 60, 100, 2, '--opacidad', '%', 88] },
      { t: 'Óvalo de agarre en los bordes', d: 'Va en medio de cada división y de cada borde que se arrastra.', ...op('ovalo', [['siempre', 'Siempre'], ['pasar', 'Solo al pasar']], 'siempre') },
      { t: 'Tamaño del óvalo', ...op('ovalo-tam', [['normal', 'Normal'], ['grande', 'Grande (táctil)']], 'normal') },
      { t: 'Cabeceras de ventana', ...op('cabeceras', [['completas', 'Completas'], ['compactas', 'Compactas']], 'completas') },
    ]],
    ['mosaico', 'Mosaico', [
      { t: 'Al entrar en la partida', ...op('vista-inicio', [['ultima', 'La última vista'], ['mapa', 'Vista de mapa'], ['mosaico', 'Mosaico']], 'ultima') },
      { t: 'Grosor de las divisiones', ...op('grosor', [['fino', 'Fino'], ['normal', 'Normal'], ['grueso', 'Grueso']], 'normal') },
      { t: 'Al unir dos paneles', d: 'Unir reduce menús y deja más espacio. Con pestañas no se pierde nada.', ...op('unir', [['pestanas', 'Todo como pestañas'], ['activa', 'Solo la ventana activa']], 'pestanas') },
      { t: 'Doble clic en una división', ...op('doble-div', [['mitad', 'Mitad y mitad'], ['nada', 'Nada']], 'mitad') },
    ]],
    ['codigo', 'Código', [
      { t: 'Lenguaje del programa', d: 'Se elige aquí y no en la pantalla del juego. El seudocódigo es otra vista del mismo programa.', ...op('lenguaje', [['bloques', 'Bloques'], ['seudo', 'Seudocódigo'], ['js', 'JavaScript'], ['py', 'Python']], 'js') },
      { t: 'Idioma del seudocódigo', ...op('idioma-seudo', [['es', 'Español'], ['en', 'English']], 'es') },
      { t: 'Tamaño de la letra del código', rango: ['letra-codigo', 11, 22, 1, '--letra-cod', 'px', 14] },
      { t: 'Colores del código', ...op('colores', [['noche', 'Noche'], ['claro', 'Claro'], ['contraste', 'Alto contraste']], 'noche') },
      { t: 'Edición sin teclado', d: 'Los signos ocupan dos líneas y abajo aparecen la letra y el modo ratón.', ...sw('sin-teclado', 'no') },
      { t: 'Asa para mover líneas', ...op('asa', [['numero', 'En el número de línea'], ['borde', 'En el borde derecho']], 'numero') },
      { t: 'Barra del código', d: 'Qué grupos se ven. También desde ⚙ en cada ventana de código.', barra: true },
      { t: 'Confirmar antes de sustituir programas con Replace', ...sw('confirmar-replace', 'si') },
    ]],
    ['mapa', 'Mapa y HUD', [
      { t: 'Vista del mapa', ...op('vista', [['3d', '3D'], ['plano', '2D']], '3d') },
      { t: 'Modo batalla automático', d: 'Sin texturas de paisaje cuando hay combate o práctica de combate.', ...sw('batalla-auto', 'si') },
      { t: 'Clic derecho en el mapa', d: 'Izquierdo elige, derecho ordena. La orden es suelta: el bucle lo hace el programa.', ...op('clic-derecho', [['orden', 'Orden suelta'], ['menu', 'Menú del navegador']], 'orden') },
      { t: 'Metas en el mapa', ...sw('hud-metas', 'si') },
      { t: 'Recursos en el mapa', ...sw('hud-rec', 'si') },
      { t: 'Ficha compacta', ...sw('hud-ficha', 'si') },
      { t: 'Sucesos sobre el mapa', ...sw('hud-sucesos', 'si') },
      { t: 'Mostrar coordenadas manuales', ...sw('coordenadas', 'no') },
    ]],
    ['campana', 'Campaña', [
      { t: 'Piel del mapa', d: 'También desde el menú Planta de Operaciones.', ...op('piel', [['diorama', 'Diorama'], ['tecnica', 'Plano técnico'], ['noche', 'Noche']], 'diorama') },
      { t: 'La planta sigue en marcha durante las batallas', d: 'El mundo es continuo: Ejecutar solo arranca los programas.', ...sw('planta-viva', 'si') },
      { t: 'Checkpoint automático al cumplir un hito', ...sw('auto-checkpoint', 'si') },
      { t: 'Sugerencias de la planta', d: 'Atascos, energía, lotes y errores, con un atajo a la causa.', ...op('sugerencias', [['todas', 'Todas'], ['errores', 'Solo errores'], ['no', 'Ninguna']], 'todas') },
      { t: 'Avisar cuando la energía pasa del suministro', ...sw('aviso-energia', 'si') },
      { t: 'Confirmar antes de pedir tarimas', ...sw('confirmar-pedido', 'no') },
      { t: 'Nombres en el código', d: 'En pantalla las unidades llevan guion (PRS-01); en el código, guion bajo (PRS_01).', ...op('nombres-codigo', [['guion-bajo', 'PRS_01'], ['cadena', '"PRS-01"']], 'guion-bajo') },
    ]],
    ['pantalla', 'Pantalla', [
      { t: 'Efectos visuales', d: 'Automático usa calidad alta, o baja si el sistema pide movimiento reducido.', ...op('efectos', [['auto', 'Automático'], ['alto', 'Alto'], ['medio', 'Medio'], ['bajo', 'Bajo'], ['no', 'Sin efectos']], 'auto') },
      { t: 'Modo pantalla completa', ...sw('pantalla-completa', 'no') },
      { t: 'Con la pantalla en vertical, girar el campo 90°', ...sw('girar-campo', 'no') },
      { t: 'Movimiento', ...op('movimiento', [['normal', 'Normal'], ['reducido', 'Reducido']], 'normal') },
      { t: 'Idioma de la interfaz', ...op('idioma', [['es', 'Español'], ['en', 'English']], 'es') },
    ]],
  ];
  const TECLAS = [['Espacio', 'Ejecutar o detener'], ['P', 'Pausa o seguir'], ['N', 'Avanzar un suceso'], ['+ / −', 'Más o menos velocidad'], ['V', 'Mapa 3D o 2D'], ['Clic', 'Elegir unidad'], ['Mayús + clic', 'Sumar a la selección'], ['Clic derecho', 'Orden suelta a la selección'], ['Arrastrar cabecera', 'Mover; cerca de un borde, anclar; sobre una barra, botón'], ['Doble clic en cabecera', 'Ajustar la ventana a su contenido'], ['Flechas en un óvalo', 'Mover la división (Mayús: más rápido)'], ['Intro en un óvalo', 'Unir, igualar o girar la división'], ['Esc', 'Cerrar desplegable, menú o panel maximizado']];

  function fila(f) {
    const id = `aj-${(f.op || f.sw || f.rango || ['barra'])[0]}`;
    let ctl = '';
    if (f.op) ctl = `<div class="seg" role="group" aria-labelledby="${id}" data-opciones data-ajuste="${f.op[0]}">${f.op[1].map(([v, t]) => `<button type="button" data-valor="${v}" class="${v === f.op[2] ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    if (f.sw) ctl = `<button type="button" class="sw${f.sw[1] === 'si' ? '' : ' off'}" role="switch" aria-checked="${f.sw[1] === 'si'}" aria-labelledby="${id}" data-ajuste="${f.sw[0]}"></button>`;
    if (f.rango) { const [n, mn, mx, p, v, u, d] = f.rango; ctl = `<label class="rango"><input type="range" min="${mn}" max="${mx}" step="${p}" value="${d}" data-ajuste="${n}" data-var="${v}" data-unidad="${u}" aria-labelledby="${id}"><output data-salida="${n}">${d}${u}</output></label>`; }
    if (f.barra) ctl = `<div class="r8-aj-barra">${R.GRUPOS.map(([g, t]) => `<label><input type="checkbox" data-grupo-barra="${g}"${R.barra[g] ? ' checked' : ''}> ${t}</label>`).join('')}<button type="button" class="bt" data-aviso="Ordenar botones y grupos: en el juego real se arrastran aquí">Ordenar botones y grupos…</button></div>`;
    return `<div class="r8-aj-fila" data-filtro-item><div><b id="${id}">${f.t}</b>${f.d ? `<p>${esc(f.d)}</p>` : ''}</div>${ctl}</div>`;
  }
  const cont = document.getElementById('r8-aj-cont');
  cont.innerHTML = SEC.map(([id, t, filas], i) => `<section data-panel="aj:${id}" data-filtro-grupo${i ? ' hidden' : ''} aria-label="${t}"><h2 class="h">${t.toUpperCase()}</h2>${filas.map(fila).join('')}${id === 'mosaico' ? '<div class="r8-aj-fila"><div><b>Probar</b><p>Abre el juego en la vista mosaico con sus divisiones, óvalos y pestañas.</p></div><a class="bt" href="#juego" data-ir-mosaico>Ir al mosaico</a></div>' : ''}</section>`).join('')
    + `<section data-panel="aj:teclas" data-filtro-grupo hidden aria-label="Teclas"><h2 class="h">TECLAS Y RATÓN</h2><table class="r8-aj-teclas">${TECLAS.map(([k, t]) => `<tr data-filtro-item><th><kbd>${k}</kbd></th><td>${t}</td></tr>`).join('')}</table></section>`;

  cont.addEventListener('change', (e) => { const c = e.target.closest('[data-grupo-barra]'); if (c) R.cambiarGrupo(c.dataset.grupoBarra, c.checked); });
  CB.escuchar('r8-barra', () => $$('[data-grupo-barra]', cont).forEach((c) => (c.checked = !!R.barra[c.dataset.grupoBarra])));
  CB.escuchar('ajuste', ({ nombre, valor }) => {
    const o = cont.querySelector(`[data-salida="${nombre}"]`);
    if (o) o.textContent = valor + (cont.querySelector(`input[data-ajuste="${nombre}"]`).dataset.unidad || '');
    if (nombre === 'idioma' && valor === 'en') CB.aviso('English: en el prototipo los textos siguen en español');
  });
  // Pestañas verticales: flechas arriba y abajo.
  document.querySelector('.r8-aj-tabs').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const tabs = $$('[role="tab"]', e.currentTarget), i = tabs.indexOf(e.target);
    const sig = tabs[(i + (e.key === 'ArrowDown' ? 1 : tabs.length - 1)) % tabs.length];
    sig.focus(); sig.click(); e.preventDefault();
  });
  CB.escuchar('pestana', () => $$('.r8-aj-tabs [role="tab"]').forEach((b) => b.setAttribute('aria-selected', b.classList.contains('on'))));
})();
