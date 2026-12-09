# Prototipo de interfaz 1

Ocho direcciones de interfaz para Code Battle Lite que se pueden recorrer: botones, ventanas, menús, pestañas, atajos y ajustes funcionan, pero **no hay motor de juego**. La batalla es una simulación falsa de la B6 (`comun/sim.js`) que repite un guion fijo: el primer intento pierde, el resultado explica la causa y enlaza a la línea del código, se aplica la idea (x 214 → 210) y el segundo intento gana.

Entrada: [`index.html`](index.html). Cada dirección tiene cuatro pantallas por hash: `#campana`, `#juego`, `#movil` y `#ajustes`. La pestaña **Prototipo** del borde derecho salta entre pantallas y direcciones y restablece los ajustes.

| Carpeta | Dirección | Idea |
| --- | --- | --- |
| `r1-mando/` | Puesto de mando | Todo a la vista en una pantalla densa y ordenable; ajustes con vista previa. |
| `r2-cuaderno/` | Cuaderno de campo | La batalla como página con pasos Leer, Escribir, Probar y Revisar; notas al margen. |
| `r3-tactico/` | Táctico | Mapa a pantalla completa, paneles de vidrio, cajón de código y atajos reasignables. |
| `r4-mosaico/` | Mosaico | Paneles que se arrastran, se intercambian, se redimensionan y se guardan como distribuciones. |
| `r5-foco/` | Foco | Accesibilidad primero: un paso cada vez, botones grandes, contraste, narración y voz. |
| `r6-consola/` | Consola RTS | Mapa arriba y consola de mando abajo (retrato, terminal de código, tarjeta de órdenes en rejilla reasignable); selección con caja y grupos. |
| `r7-mando/` | Mando | Para mando o Steam Deck: páginas con LB/RB, menú radial, avisos de botones, código editable sin teclado, carrusel de hitos. |
| `r8-hibrido/` | Híbrido R3 + R4 | Mapa con ventanas flotantes, ancladas a las barras o convertidas en botones; ☰ pasa a un mosaico que se divide y se une. |

Las maquetas estáticas de partida (auditoría y R1–R5) están en el lienzo de Claude Design; este prototipo las convierte en páginas navegables.

### R8 conectado a un motor (`puerto/`)

R8 ya no depende de la maqueta: habla con un **puerto de juego** (`puerto/`) con adaptadores que se pueden cambiar. Contrato y guía en [`puerto/README.md`](puerto/README.md).

- `?motor=guion` (por defecto): la maqueta de B6 de siempre.
- `?motor=war&variante=1…5`: el motor real de War de `paquetes/`, con los retos B1–B5.
  - Se escribe el programa en la ventana de código, en JS o Python, y se ejecuta de verdad.
  - El mapa 2D, la consola, Vigilar, el resultado y la línea activa salen del motor.
- El selector de la barra de Juego cambia de motor y recarga la página.
- Con `file://` el motor War no carga, porque usa módulos ES; la página vuelve a la maqueta y lo avisa.

### Revisión de R1–R5 (usuario) y segunda ronda

- **R1:** buena en móvil; adaptar botones de trunk; la línea de tiempo de escritorio desperdicia espacio.
- **R2:** muy interesante para la interfaz de código; espacio desaprovechado, sobre todo en escritorio.
- **R3:** extremadamente interesante: nuevas formas de mover y desplegar la interfaz y modo móvil horizontal. Reutilizar ideas.
- **R4:** modularidad muy versátil; falta un mapa por defecto estable, equilibrar los botones de trunk con la ventana de código y optimizar el tamaño por defecto de cada widget; «Vigilar» acierta; el teléfono necesita trabajo.
- **R5:** mucho espacio desaprovechado; parece una web.

De ahí salen R6 y R7 (dos estilos de interfaz jugable, no de página) y R8 (mezcla de R3 y R4 pedida explícitamente). Las tres añaden menús de la Campaña nivel 1 a partir de `comun/planta-campana.js`.

## Cómo está hecho

HTML, CSS y JavaScript sin compilación ni dependencias, con scripts clásicos y un objeto global `window.CB`, para que funcione desde raw.githack y desde `file://`. Cada dirección carga, en este orden:

1. `comun/datos.js`: datos de ejemplo de la B6 (hitos, misión, unidades, programa en JS, Python y seudocódigo, paleta).
2. `comun/sim.js`: `CB.sim`, la simulación falsa (70 s, velocidades ¼× a 4×, `iniciar`, `pausar`, `alternar`, `detener`, `reintentar`, `paso`, `mas`, `menos`, `velocidad`, `arreglar`).
3. `comun/proto.js`: comportamientos comunes declarados con atributos `data-*`.
4. R6–R8 añaden `comun/iconos.js` (`CB.ico(nombre)`, iconos SVG de trazo), `comun/planta.js` (`CB.planta`: máquinas de B6, grupos, biblioteca, historial, investigación, pistas; `CB.vigilables`) y `comun/planta-campana.js` (`CB.planta.campana`: hitos H0–H5, lugares y piezas, energía, recetas, pedidos, sugerencias, estadísticas, pieles).
5. El código propio de la dirección, que registra sus oyentes y llama a `CB.iniciar()`.

### Contrato de `comun/proto.js`

- **Pantallas:** `<section data-pantalla="nombre" data-titulo="…">`; `<body data-dir="rN" data-inicio="campana">`. `CB.ir(nombre)` cambia el hash; la pantalla actual queda en `<html data-pantalla-actual>`. En ventanas estrechas (`max-width: 700px` o `max-height: 500px`) `#juego` lleva a `#movil`.
- **Capas:** `data-abrir="id"` y `data-cerrar`. Un `<dialog>` se abre como modal; un `[data-capa]` empieza oculto (salvo `data-inicio-abierta`); `data-menu` se cierra al hacer clic fuera; `data-fija` sobrevive al cambio de pantalla. Esc cierra la última.
- **Pestañas:** `data-tab="grupo:valor"` y `data-panel="grupo:valor [grupo:otro]"`; flechas en `role="tablist"`.
- **Ajustes:** `data-opciones data-ajuste="nombre"` con hijos `data-valor`, `role="switch" data-ajuste`, `select`/`input data-ajuste` (casilla → `si`/`no`; `data-var` + `data-unidad` fijan una variable CSS). Cada ajuste se refleja como `data-nombre` en `<html>` y se guarda en `localStorage` (`cbl-proto-ui:rN`). `data-restablecer` (con nombres opcionales) vuelve a los valores del marcado.
- **Otros:** `data-tecla="space p mod+s …"` (solo elementos visibles; no mientras se escribe, salvo combinaciones con Ctrl/Cmd), `data-aviso="texto"`, `data-ir-linea="n"`, `data-filtrar="selector"` sobre `[data-filtro-item]`, `a[href="#"]` avisa de que esa parte no está.
- **Simulación:** `data-sim="accion[:arg]"`; `<html data-sim data-arreglo data-resultado>`; `data-sim-txt` (t, vel, derribos, brechas, linea, estado, ejecuciones, `u:ID:vida`, `u:ID:estado`), `data-sim-barra`, `data-ver-sim="estados"`, `data-sim-unidad`, `data-sim-vel`, `data-sim-registro="arriba|abajo"` con `data-max`, `data-sim-marcas`, `data-sim-subtitulo`, `data-res="…"` y `data-al-terminar`. Clases de ayuda en `base.css`: `.si-gano`, `.si-perdio`, `.si-arreglo`, `.si-sin-arreglo`.
- **Repintado:** `CB.repintarSim()` vuelve a rellenar los `data-sim-*` de un HTML recién insertado.
- **Eventos:** `CB.escuchar(nombre, fn)` para `ajuste`, `pantalla`, `abrir`, `cerrar`, `pestana`, `linea`, `sim` y `listo`.

## Límites

- Sin motor: el mapa es una imagen y los sucesos un guion. Nada de esto se conecta todavía con `paquetes/`.
- Solo en español y con los textos en el HTML: no están en los catálogos de traducción. Elegir «English» en R5 solo avisa.
- Letras de Google Fonts; sin conexión se usa la del sistema.
- La voz de R5 usa `speechSynthesis` del navegador, si existe.
- Ajustes guardados por navegador (`localStorage`); sin él duran hasta recargar.

## Verificación

Con Playwright (Chromium) sobre un servidor local, en 1440×900 y 390×844: cada pantalla de cada dirección sin errores de consola ni de página, recorridos de clic (pestañas, diálogos, menús, simulación hasta el final, aplicar la idea, ajustes que cambian el juego, restablecer) y capturas revisadas a mano. En R4 además: arrastrar y soltar paneles, intercambio desde el menú ⋯, biblioteca y modo «colocar», maximizar con Esc para salir, bordes con flechas y guardado en «★ Mi taller». En R5: tamaño de texto 4 con contraste claro, atajos de una tecla apagados y restablecidos, pausa automática tras cada aviso y anuncio para lector de pantalla. En R6: selección con caja, órdenes con clic derecho, grupos, tarjeta de órdenes, reasignar teclas, menús de hito y planta, teléfono vertical y horizontal. En R7: páginas con Q/E, radial con Y y clic derecho, editar x 214 → 210 con flechas y ganar, pausa, carrusel y radial del hito, glifos en vivo, teléfono vertical y horizontal. En R8: invocar, anclar y convertir ventanas en botón, mosaico (dividir, unir, arrastrar pestañas, maximizar, distribuciones), menú contextual del hito, menú Planta, energía por encima del suministro, recetas, ajustes de Campaña y teléfono. No se ha probado con un lector de pantalla real, con un mando físico ni en un teléfono físico.
