# Code Battle Lite

Juegos de programación para escritorio y móvil con una entrada común: **Factory** y **War**, sobre la aplicación común de Rocket Launcher, y **[Campaign](Prototypes/Sexta/README.md)** (prototipo de diez misiones). Factory programa un robot de recogida con bloques, seudocódigo o JavaScript; War controla lanzadores con JavaScript o seudocódigo.

> **Dirección desde el 15 de noviembre de 2026:** Steam primero (Electron) y Android después, con núcleo de simulación sin pantalla, vistas 2D/3D intercambiables y editor reutilizable. El plan está en [`docs/PLAN-ARQUITECTURA.md`](docs/PLAN-ARQUITECTURA.md). Este README describe el punto de partida y se irá actualizando con cada fase.

## Ejecutar

Desde esta carpeta, sin instalar paquetes ni compilar:

```bash
python3 -m http.server 8770 --bind 0.0.0.0
```

- [Entrada común](http://localhost:8770/).
- War / Rocket Launcher: [abrir defensa](http://localhost:8770/Prototypes/Rocket%20Launcher/).
- Factory: [abrir recogida](http://localhost:8770/Prototypes/Rocket%20Launcher/?serie=factory). `?reto=0` a `?reto=5` elige un reto; `?reto=propio`, el editable.
- `Prototypes/Rocket Launcher/probar.html` muestra teléfono y PC a la vez; acepta `?serie=factory`.
- Para probar desde otro dispositivo de la misma Wi-Fi: `http://IP-DEL-EQUIPO:8770/`.
- Recarga después de editar. El servidor debe permanecer abierto.
- `?forma=movil` y `?forma=escritorio` fuerzan el formato; `?marco=1` activa el teclado simulado del probador.

Alternativa con PowerShell y recarga automática, en localhost:

```powershell
pwsh -NoProfile -File ./server.ps1 -Root "." -Port 8770 -NoBrowser
```

Sirve la entrada y ambos juegos. Mantén como raíz la carpeta completa: los juegos usan los recursos de `shared/`. PowerShell sigue pendiente de comprobación en Windows.

La aplicación sirve Acorn 8.11.3, Three.js r180 y GLTFLoader r180 desde `shared/vendor/`, con licencias y hashes fijados. Usa fuentes instaladas en el dispositivo. Los juegos funcionan desde el servidor local sin CDN ni conexión a Internet. La telemetría remota opcional necesita red para enviar datos.

## Estudio de terreno

[Abrir el editor de terreno](http://localhost:8770/herramientas/terreno/) para esculpir el paisaje de War en un visor de pantalla completa, ampliar/recortar sus bordes, pintar materiales a cualquier altura y preparar bloques con controles XYZ. Incluye inspector plegable para móvil, pinceles de inflar y detalle, y resolución de hasta 25 cm. Usa Three.js r180 local, prefiere WebGPU y dispone de respaldo WebGL 2; el juego usa el renderizador WebGL 2 de la misma versión. No requiere instalación ni compilación.

Incluye ratón/lápiz con presión, cámara táctil, edición de vértices, extrusión de triángulos, unión de mallas, deshacer/rehacer, borrador local, abrir/guardar JSON y exportar altura PNG de 16 bits + mezcla RGBA + máscara de agua. «Probar en War» abre una copia visual del escenario en el juego. El campo jugable conserva altura cero; las reglas y los programas se mantienen. [Uso, formato y límites](docs/EDITOR-TERRENO.md). El S Pen necesita comprobación en dispositivo físico.

Pruebas del formato, las mallas y las texturas: `node pruebas/terreno.cjs`, `node pruebas/terreno-bloques.cjs` y `node pruebas/terreno-png.mjs`. Las suites `pruebas/terreno-navegador.mjs` y `pruebas/terreno-modelado.mjs` exportan `probarTerreno(page)` y `probarModelado(page)` para una Page de Playwright, con servidor de QA en el puerto 8771.

## Estructura

La aplicación común vive en `Prototypes/Rocket Launcher/`. Las rutas siguientes son relativas a esa carpeta:

| Archivo | Responsabilidad |
| --- | --- |
| `index.html` | Mapa, editor, inspector, Ajustes y diálogos. |
| `js/juego.js` | Entrada ES de tres líneas: importa `arrancarJuego()` de `paquetes/app` y la llama. |
| `paquetes/app/juego/paleta.js`, `aplicar-programas.js` (desde la raíz) | Catálogo de atajos y aplicación de borradores Add/Replace, cargados también por las pruebas. |
| `paquetes/anfitrion/` (desde la raíz) | Texto del Web Worker de los programas y despertar del lockstep (antes `js/runtime.js`). El paso fijo está en `paquetes/nucleo/`. |
| `paquetes/reglas-war/`, `paquetes/reglas-factory/`, `paquetes/reglas-campaign/` (desde la raíz) | Reglas, retos y nivel de cada serie, como módulos ES que corren en Node. |
| `paquetes/app/juego/` (desde la raíz) | Composición, proveedor de funciones, programas, pulsos, revisión y telemetría remota como módulos ES. El puente clásico del juego se retiró en el paso 11c. |
| `paquetes/vista-3d/` (desde la raíz) | Visores 3D de War, Factory y Campaign como módulos ES. Leen solo la escena del reglamento (`estado.escena`); cámara, gestos y terreno en módulos propios. |
| `paquetes/vista-2d/` (desde la raíz) | Planos 2D de War, Factory y Campaign y relieve de Campaign, como módulos ES (fase 2; antes `js/vistas.js`, `js/factory-vista.js`, `js/campaign-plano.js` y `js/campaign-terreno.js`). |
| `paquetes/vista-3d/factory.js` (desde la raíz), `modelos/t1.glb` | Escenario 3D de Factory: edificios y transporte T1 con tres LOD (generado por `arte/blender/exportar_t1.py`). |
| `paquetes/interfaz/factory-form.js` (desde la raíz) | Formulario de enunciado, metas y mapa de «Tu reto». |
| `paquetes/interfaz/layout.js`, `layout-panel.js`, `layout-menu.js` (desde la raíz) | Distribución, divisor, preferencias, teclado móvil y tooltips. |
| `paquetes/editor/` (desde la raíz) | Instancia reutilizable, adaptador JS, paletas, símbolos, fichas, historial y vistas Seudo/Bloques. |
| `css/base.css` | Colores, tipografía y apariencia común. |
| `css/componentes.css` | Estilos de componentes. |
| `css/layout.css` | Reparto y adaptación a pantalla/teclado. |
| `probar.html` | Probador con marcos de dispositivos y teclado simulado. |

Los paquetes `editor` y `lenguaje` sirven a las tres series. El editor se importa por `paquetes/editor/index.js`; sus estilos están en `paquetes/editor/estilos/`. La estructura analiza código incompleto; edición mantiene fichas, sugerencias, asas, barra reordenable e historial por documento. Las dos series usan el mismo editor y layout. El modo de programa y su idioma se recuerdan por serie; la distribución de pantalla es común.

En la raíz: `index.html` es la entrada; `campaign/` muestra el anuncio; `server.ps1` es el servidor opcional y `pruebas/` contiene las pruebas. `paquetes/` contiene los paquetes del [plan de arquitectura](docs/PLAN-ARQUITECTURA.md) (en la fase 0, solo sus contratos); `herramientas/partida.mjs` juega una partida sin pantalla sobre el código actual y `pruebas/referencias/` guarda las referencias de paridad. `02_tres_vistas.html` en la raíz es la referencia histórica sin adaptar; la entrada vigente está en `Prototypes/`.

Las simulaciones usan cuadrícula y paso fijo; defensa conserva su RNG con semilla y recogida su secuencia de stock por intento. El código del jugador se instrumenta con Acorn y se ejecuta en Web Workers. La app conecta editor y layout por parámetros. `window.cmg` y `window.__banco` se conservan para depuración/pruebas; `cmg.revisionJuego`, `cmg.pulsos`, `cmg.remota`, `cmg.estructura` y `cmg.factory3d` sustituyen los antiguos globales de diagnóstico.

## Comportamiento actual de Rocket Launcher

- Selección individual/múltiple y borradores con Add/Replace. Cerrar el inspector conserva la selección. El inspector empieza cerrado y solo se abre al elegir una unidad (campo, chips o enlace); abrir un programa no lo despliega. Los borradores sin aplicar duran durante el reto y la sesión.
- Cuadro de selección: arrastre con el botón izquierdo en PC; en táctil, doble toque en el suelo y arrastrar con el segundo toque.
- Cada máquina toma el color de su función principal (provisional). Sin seleccionar muestra un halo difuso; seleccionada, un círculo nítido y su nombre. `?poc=1` abre el selector de paleta, halo, brillo e intensidad.
- Doble clic selecciona cadenas o comentarios `/* … */`. Los elementos envolventes rodean el código seleccionado con bloques, llamadas o pares de símbolos.
- Modo sin teclado: el botón del teclado (junto a la letra en PC; en el teléfono, en la barra superior del código) se tacha en rojo y muestra el código como fichas sin abrir el teclado. Un toque elige un elemento entero (textos con comillas, comentarios completos); el doble toque amplía hasta el siguiente límite semántico. Los valores arrastrados se copian sobre un hueco, un argumento o dentro de `( )`/`[ ]`; las líneas se mueven por el número o por un asa en el borde derecho (Ajustes). El modo se recuerda por dispositivo.
- Al elegir un hueco `/* … */`, un argumento vacío o (sin teclado) un valor de una llamada conocida aparece la lista de valores posibles: tipos, sensores, lugares, propiedades y operadores, según los datos de la máquina. Elegir uno pasa al siguiente hueco de la línea.
- Barra de edición (deshacer, rehacer, cortar, copiar, pegar, borrar, ampliar/reducir selección, duplicar, subir/bajar, línea nueva, desenvolver: quita el if/while/for/do que rodea lo elegido y deja su contenido): en PC con el modo sin teclado o el seudocódigo; en el teléfono, siempre (ver «Editor del teléfono»). Sin contexto seguro (IP de la red local) pegar usa lo último copiado en el juego. Ajustes → «Ordenar botones y grupos…» cambia el orden de grupos y botones arrastrándolos (en el teléfono vale para la barra completa del seudocódigo; la de seis botones es fija).
- La paleta y la barra de edición ocupan una línea cada una y se deslizan (con ratón, la rueda las mueve).
- Seudocódigo (desplegable de lenguaje junto a la letra o Ajustes → Lenguaje del programa, en español o inglés): el mismo programa como frases con valores que se eligen, ladrillos que se tocan o arrastran y la barra de edición sobre el renglón elegido. Se guarda y ejecuta como JavaScript; lo que aún no tiene seudocódigo se queda en JavaScript con un aviso.
- Mantener pulsado un atajo con la esquina marcada (o clic derecho) abre sus variantes: while/for/do…while/break, if/if-else/else if, operadores, `let`/asignación y niveles de `console`.
- Ctrl+Alt+A activa o desactiva el modo sin teclado. Sin teclado, el clic derecho (o mantener el dedo 2 s, con un anillo que se llena) abre las alternativas del elemento: todas las funciones sobre una llamada, operadores de su familia, `const`/`let`, literales y los valores que encajan en su sitio.
- Modo pantalla completa (tableta y teléfono): mantener 2 s el botón de cuatro esquinas. La batalla y el código ocupan cada uno la pantalla; `</>`, ▶ EJECUTAR y el botón del mapa saltan entre ellos. Explicación en Ajustes.
- Bajo el editor, un panel arrastrable alterna entre Inspector (lo que el programa puede usar) y Consola. En el teléfono el panel se retira: Inspector (segunda pestaña) y Consola (la última) están en la ficha ⓘ, que marca los mensajes nuevos. Allí la ficha es una hoja que sube desde una pestaña en la esquina inferior derecha del código, con un asa para cambiar su alto (se recuerda).
- Ajustes ofrece distribución automática o fija; posiciones del mapa independientes para izquierda/derecha y arriba/abajo, con vistas previas.
- El divisor permite ocupar toda la pantalla con uno de los paneles y recuperar el otro mediante el asa.
- En PC las barras auxiliares se pliegan juntas con ▴; plegadas, su botón flota con borde rojo. En el teléfono la barra superior ya es mínima y no se pliega. Las coordenadas manuales se activan en Ajustes.
- **Editor del teléfono** ([lineamientos](docs/REDISENO-EDITOR-MOVIL.md)): de arriba abajo, barra mínima (programas, ▶, sin teclado, mapa y pantalla completa cuando corresponden, y ⋯ con Registro, Órdenes, Escenario y Ajustes), código, barra de edición y barra metálica de inserción; con el teclado abierto, las dos barras quedan justo encima de él y la antigua barra de símbolos no aparece. Lenguaje, letra y colores se eligen en Ajustes (sección Editor). La barra de edición tiene seis botones alrededor del **ProtoMouse** (deshacer · rehacer · selección | ProtoMouse | cortar · copiar · pegar): arrastrar en la franja mueve el cursor como un trackpad sin abrir ni cerrar el teclado; con la selección encendida (luz azul) amplía lo elegido. Lo demás aparece manteniendo pulsado su pariente: Selección → ampliar, reducir, subir, bajar; Cortar → borrar, desenvolver; Copiar → duplicar; Pegar → línea nueva, sangrar, quitar sangría. La barra de inserción empieza con línea nueva (debajo de la línea actual), tab (mantener: quitar sangría), comentar, borrar (sin portapapeles), pares `( ) [ ] { } " "` (rodean lo elegido) y puntuación `. , ; :`; después vienen los bloques. En modo sin teclado los bloques pasan delante y la edición y los signos, detrás. En seudocódigo vuelve la barra de edición completa. El teléfono en horizontal sigue con la distribución de PC.
- La ficha móvil permite recorrer las estadísticas manteniendo visible únicamente el cierre.
- Cada unidad se programa en JavaScript o en **Python** (desplegable de lenguaje o Ajustes). Python se traduce a JS con las mismas líneas y corre en el mismo worker; al elegirlo, el JavaScript se convierte si cabe y se conserva. [Reglas de Python](docs/REGLAMENTO.md#python). La interfaz ofrece español e inglés; el seudocódigo ES/EN se elige de forma independiente.
- La traducción conserva `let`/`const`/`var`, las reasignaciones y el nombre y alcance del contador de un `for`. Bloques independientes, comparaciones con coerción (`==`/`!=`) y llamadas calculadas no representables se conservan en JavaScript con aviso.

## Factory

- Seis retos y «Tu reto», sobre el mapa 9 × 7 y el runtime común. Bloques, seudocódigo y JS son vistas del mismo programa; lo que no se puede representar se conserva en JS con aviso.
- API principal `pickUp`, `deliver`, `wait`, `count`; `yo.` opcional y alias españoles compatibles. Edificios como `ENT_1` o `FUN`, referencias reutilizables y IDs de texto aceptados.
- Victoria al cumplir metas; las entregas llenas conservan la carga. `count` devuelve 0 para edificio vacío y null si no existe. [Reglamento completo](docs/REGLAMENTO.md).
- Importación única de programas y preferencias desde `cmg-banco02:*`, sin escribir en ese banco. Los programas comunes usan `cmg-banco03:prog-factory-*`; el árbol antiguo se convierte a JS cuando era la fuente activa.
- Récord por tiempo con versión de reglas, telemetría local separada y stock determinista por intento. War conserva sus claves y telemetría remota.
- Vista 3D (por defecto) o plano, recordada por serie. R1 es el transporte T1 de Blender: el brazo alcanza el edificio al recoger o entregar y lleva la caja con el color del material. El nivel de detalle (LOD0–2) depende del tamaño del robot en pantalla. El cargador glTF r180 ESM local se carga solo en Factory.
- Comparación histórica: 28 casos, con [13 diferencias aprobadas](pruebas/factory-deltas.json) y 15 resultados idénticos. El [oráculo original](pruebas/factory-oraculo.md) se conserva.
- El Factory original (`Prototypes/Tres vistas/`) está retirado: sus URL y `Prototypes/02_tres_vistas.html` redirigen aquí conservando query y hash. Su código queda en el historial de git (`b76411b`).

## Campaign · nivel 1 (prototipo)

- [Abrir](http://localhost:8770/Prototypes/Rocket%20Launcher/?serie=campaign): una planta continua con seis hitos (H0–H5), de la primera tarima a la munición en la muralla. Mismo editor, JS y Python.
- Ejecutar arranca los programas y el mundo sigue en vivo; cada hito guarda un checkpoint (pestaña Historial, botón «↺ Checkpoint»).
- Mapa de 200 × 104 m en 3D low-poly o plano; el botón «Batalla» deja solo la cuadrícula.
- Reglas, API y límites: [docs/CAMPAIGN-NIVEL-1.md](docs/CAMPAIGN-NIVEL-1.md). Pruebas: `node pruebas/campaign-reglas.cjs`.

## Preparar Netlify

El repositorio incluye `netlify.toml`. Para conectar el repo en Netlify, usa la raíz del repositorio como base; el comando es `node scripts/preparar-netlify.mjs` y el directorio publicado es `dist`. No requiere `npm install` ni backend. El comando usa Node.js 22 y copia una lista permitida: entrada, Campaign, aplicación común, recursos compartidos y entradas heredadas.

Para una subida manual o una revisión local del paquete:

```bash
node scripts/preparar-netlify.mjs
node pruebas/publicacion.mjs
```

Sube el **contenido de `dist/`**. La carpeta es generada e ignorada por Git. Incluye el editor de terreno y únicamente los tres módulos compartidos del motor de revisión que el juego ya carga; excluye las páginas y proyectos del laboratorio de animación, sus dependencias, documentos, pruebas y metadatos del repositorio. Incluye una página 404; conserva las URL existentes bajo `Prototypes/`. No hay una redirección global de SPA que oculte recursos ausentes.

La preparación no publica nada. Al cambiar a un dominio Netlify, localStorage empieza separado del origen local: aún no existe importación/exportación de programas. El paquete incluye las dependencias locales.

## Idioma de la interfaz

La portada y Ajustes permiten elegir español o inglés sin recargar ni modificar programas. La preferencia de interfaz es independiente de JavaScript/Python y del idioma del seudocódigo. Están migrados la portada, Ajustes, navegación, controles principales, barras de edición y paletas de inserción, textos estáticos de los diálogos y fichas/estados/métricas del inspector, además de los formularios de Factory y War y los títulos, objetivos, lecciones, pistas e indicadores de metas de los retos incluidos; también se traducen las ayudas, las fichas de enemigos, los resultados y los avisos y diagnósticos del juego. El código, los valores de la API y los textos escritos por el jugador conservan su idioma original.

Los textos nuevos de las zonas migradas deben añadirse a los catálogos ES/EN de `shared/i18n/`, sin traducir IDs, valores de la API ni guardados. El [contrato de idiomas y el glosario](docs/IDIOMAS-INTERFAZ.md) describe cómo ampliar la migración por lotes y ejecutar sus comprobaciones. La suite de navegador puede ejecutarse con `node pruebas/ejecutar-idiomas.cjs` en un entorno con Playwright/Chromium y el servidor dedicado 8771 activo; el juego no requiere esos paquetes.

## Verificar

```bash
npm ci                      # una vez: TypeScript, Playwright y tipos de Node
npm test                    # suites de lógica, fronteras y referencias de paridad
npm run test:navegador      # además: idiomas, Campaign H0–H5 y contraste con el juego real (Chromium de Playwright, puerto 8771)
npm run tipos               # tsc --noEmit sobre paquetes/ y herramientas/
```

El [oráculo histórico y sus deltas](pruebas/factory-oraculo.md) verifican las reglas migradas; las suites comunes cubren las tres vistas, importación y edición. Estado de cada etapa en [PROGRESO.md](PROGRESO.md) y el [plan](docs/PLAN-UNIFICACION.md).

```bash
node pruebas/interaccion.cjs
node pruebas/editor-contrato.cjs
node pruebas/editor-lenguajes.cjs
node pruebas/editor-python.cjs
node pruebas/python-traductor.cjs
node pruebas/python-semantica-regresiones.cjs
node pruebas/python-conversion-regresiones.cjs
node --check "Prototypes/Rocket Launcher/js/juego.js"
node --check paquetes/interfaz/layout.js
node --check paquetes/interfaz/layout-panel.js
node --check paquetes/interfaz/layout-menu.js
node --check paquetes/editor/edicion.js
node --check paquetes/editor/nucleo-ui.js
node --check pruebas/editor-movil.mjs
node --check pruebas/editor-movil-regresiones.mjs
node --check paquetes/editor/iconos.js
node --check paquetes/lenguaje/estructura.js
node pruebas/juego-identificadores.mjs
node pruebas/imports-juego.mjs
node pruebas/factory-reglas.cjs
node paquetes/anfitrion/pruebas/anfitrion.mjs
node --check paquetes/reglas-factory/mundo.js
node --check pruebas/navegador.mjs
node --check pruebas/factory-comun.mjs
node --check pruebas/factory-editor-comun.mjs
node --check pruebas/factory-vistas-comunes.mjs
node --check pruebas/factory-3d.mjs
node --check pruebas/entrada.mjs
node --check scripts/preparar-netlify.mjs
node --check pruebas/publicacion.mjs
```

Las regresiones de conversión JS → Python usan `python3` como referencia CPython.

Para la suite de navegador usa otro puerto, porque modifica programas y preferencias del origen de prueba:

```bash
python3 -m http.server 8771 --bind 127.0.0.1
```

En otra terminal, con Ego Browser instalado y desde esta carpeta:

```bash
ego-browser nodejs <<'JS'
const task = await taskSpace("Code Battle Lite QA " + Date.now());
const { probar } = await import("file:///Users/rubenmena/Documents/Dev/Code-battle-lite/pruebas/navegador.mjs");
const { probarFactoryComun } = await import("file:///Users/rubenmena/Documents/Dev/Code-battle-lite/pruebas/factory-comun.mjs");
const { probarFactoryVistas } = await import("file:///Users/rubenmena/Documents/Dev/Code-battle-lite/pruebas/factory-vistas-comunes.mjs");
const { probarFactoryEditorComun } = await import("file:///Users/rubenmena/Documents/Dev/Code-battle-lite/pruebas/factory-editor-comun.mjs");
const { probarFactory3D } = await import("file:///Users/rubenmena/Documents/Dev/Code-battle-lite/pruebas/factory-3d.mjs");
const { probarEntrada } = await import("file:///Users/rubenmena/Documents/Dev/Code-battle-lite/pruebas/entrada.mjs");
const { probarPythonJuego } = await import("file:///Users/rubenmena/Documents/Dev/Code-battle-lite/pruebas/python-juego.mjs");
const { probarPythonEjecucion } = await import("file:///Users/rubenmena/Documents/Dev/Code-battle-lite/pruebas/python-ejecucion.mjs");
const { probarEditorMovil } = await import("file:///Users/rubenmena/Documents/Dev/Code-battle-lite/pruebas/editor-movil.mjs");
await probar(task.page("p1")); // War / Rocket Launcher
await probarFactoryComun(task.page("p1"));
await probarFactoryVistas(task.page("p1"));
await probarFactoryEditorComun(task.page("p1"));
await probarFactory3D(task.page("p1"));
await probarPythonJuego(task.page("p1"));
await probarPythonEjecucion(task.page("p1")); // E5: equivalencia JS/Python
await probarEditorMovil(task.page("p1")); // teléfono: barra mínima, ProtoMouse, selección, variantes, ⓘ y Ajustes
await probarEntrada(task.page("p1")); // generar dist/ primero
await task.finish({ keep: [] });
JS
```

Adapta la ruta del import si mueves el proyecto. El teclado simulado no sustituye probar teclado real, selección táctil e inspector en Android y Safari/iPhone. Al modificar CSS/JS incrementa su versión `?v=N` en el `index.html` correspondiente.

Para evaluar la recuperación del editor sin teclado de Rocket Launcher, consultar [el ciclo, la matriz de 10 intentos y el prompt para el agente](docs/CICLO-RECUPERACION-EDITOR.md). El arnés externo de `pruebas/recuperacion-editor.mjs` introduce perturbaciones con semilla mediante clics reales en el origen 8771, exporta evidencia detallada solo ante incidencias y admite contadores de tokens. Su calibración sintética se ejecuta con `probarArnes(page)` de `pruebas/recuperacion-harness.mjs`; no sustituye el piloto sobre la nueva UI.

## Origen y continuidad

Separado el 28 de octubre de 2026 del juego HTML de Codemageddon. Se copió el estado real del worktree `agente/codex/revision-html`, incluidos cambios sin commit y las pruebas nuevas. La base publicada de origen era `259ac33`.

El directorio no depende de otras carpetas de Codemageddon. Se dejaron fuera Godot, demos antiguas, modelos, imágenes no utilizadas, logs generales, dependencias instaladas y metadatos Git del origen. El repositorio propio es [RubenDarioMena/Code-Battles_lite](https://github.com/RubenDarioMena/Code-Battles_lite), en la rama `main`.

Las claves locales heredadas (`cmg-banco03`, `cmg-juego-*`, `cmg-probar-*`) se conservan para evitar un cambio de formato de guardado durante la migración. El almacenamiento depende del origen: los datos de `:8769` no aparecen automáticamente en `:8770`. El proyecto aún no incorpora una transferencia de esas preferencias y programas.

Consulta [PROGRESO.md](PROGRESO.md) para la sesión y la migración, [docs/VISION.md](docs/VISION.md) para el alcance y [AGENTS.md](AGENTS.md) para trabajar en el código.


## Editor y lenguajes

[Plan por etapas](docs/PLAN-EDITOR-LENGUAJES.md) y [contrato inicial D1/D2](docs/EDITOR-D1-D2.md). El proveedor declara nombres Python y esperas. Python se edita con el adaptador de `paquetes/editor/` (E4), se traduce con `paquetes/lenguaje` y su preludio en el worker (E5–E6) y se convierte desde JS con `paquetes/lenguaje` (E7).

El paso 10 de la fase 2 mueve la [instancia reutilizable del editor](paquetes/editor/README.md) a `paquetes/editor/` como módulos ES; i18n, presentación, Acorn y Lezer se inyectan mediante `configurar`. El juego carga esas mismas fábricas; conserva sus fachadas y claves locales. La suite de lógica carga módulos completos. La [referencia de suites](paquetes/editor/REFERENCIA-E0.json) distingue resultados actuales de cifras históricas.


### Demo del editor

[Dos editores independientes](paquetes/editor/demo/demo.html), también accesibles desde el enlace al pie de la portada. Prueba documentos, historial, fichas, símbolos, solo lectura y recrear. Juego y demo cargan el mismo código de `paquetes/editor/`: una corrección se aplica a ambos. El proveedor de la demo es declarativo y no inicia simulación ni ejecución. Sus documentos y preferencias duran la sesión.

La prueba `pruebas/editor-demo.mjs` se importa con un puerto de navegador como las demás suites. La validación se hizo con Chromium de escritorio y móvil emulado; los límites de la suite War quedan registrados en el [reporte](docs/qa/editor-e1-e2-2026-11-04/REPORTE.md).
