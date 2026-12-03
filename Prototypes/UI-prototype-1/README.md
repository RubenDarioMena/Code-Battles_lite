# Prototipo de interfaz 1

Cinco direcciones de interfaz para Code Battle Lite que se pueden recorrer: botones, ventanas, menús, pestañas, atajos y ajustes funcionan, pero **no hay motor de juego**. La batalla es una simulación falsa de la B6 (`comun/sim.js`) que repite un guion fijo: el primer intento pierde, el resultado explica la causa y enlaza a la línea del código, se aplica la idea (x 214 → 210) y el segundo intento gana.

Entrada: [`index.html`](index.html). Cada dirección tiene cuatro pantallas por hash: `#campana`, `#juego`, `#movil` y `#ajustes`. La pestaña **Prototipo** del borde derecho salta entre pantallas y direcciones y restablece los ajustes.

| Carpeta | Dirección | Idea |
| --- | --- | --- |
| `r1-mando/` | Puesto de mando | Todo a la vista en una pantalla densa y ordenable; ajustes con vista previa. |
| `r2-cuaderno/` | Cuaderno de campo | La batalla como página con pasos Leer, Escribir, Probar y Revisar; notas al margen. |
| `r3-tactico/` | Táctico | Mapa a pantalla completa, paneles de vidrio, cajón de código y atajos reasignables. |
| `r4-mosaico/` | Mosaico | Paneles que se arrastran, se intercambian, se redimensionan y se guardan como distribuciones. |
| `r5-foco/` | Foco | Accesibilidad primero: un paso cada vez, botones grandes, contraste, narración y voz. |

Las maquetas estáticas de partida (auditoría y R1–R5) están en el lienzo de Claude Design; este prototipo las convierte en páginas navegables.

## Cómo está hecho

HTML, CSS y JavaScript sin compilación ni dependencias, con scripts clásicos y un objeto global `window.CB`, para que funcione desde raw.githack y desde `file://`. Cada dirección carga, en este orden:

1. `comun/datos.js`: datos de ejemplo de la B6 (hitos, misión, unidades, programa en JS, Python y seudocódigo, paleta).
2. `comun/sim.js`: `CB.sim`, la simulación falsa (70 s, velocidades ¼× a 4×, `iniciar`, `pausar`, `alternar`, `detener`, `reintentar`, `paso`, `mas`, `menos`, `velocidad`, `arreglar`).
3. `comun/proto.js`: comportamientos comunes declarados con atributos `data-*`.
4. El código propio de la dirección, que registra sus oyentes y llama a `CB.iniciar()`.

### Contrato de `comun/proto.js`

- **Pantallas:** `<section data-pantalla="nombre" data-titulo="…">`; `<body data-dir="rN" data-inicio="campana">`. `CB.ir(nombre)` cambia el hash; la pantalla actual queda en `<html data-pantalla-actual>`. En ventanas estrechas (`max-width: 700px` o `max-height: 500px`) `#juego` lleva a `#movil`.
- **Capas:** `data-abrir="id"` y `data-cerrar`. Un `<dialog>` se abre como modal; un `[data-capa]` empieza oculto (salvo `data-inicio-abierta`); `data-menu` se cierra al hacer clic fuera; `data-fija` sobrevive al cambio de pantalla. Esc cierra la última.
- **Pestañas:** `data-tab="grupo:valor"` y `data-panel="grupo:valor [grupo:otro]"`; flechas en `role="tablist"`.
- **Ajustes:** `data-opciones data-ajuste="nombre"` con hijos `data-valor`, `role="switch" data-ajuste`, `select`/`input data-ajuste` (casilla → `si`/`no`; `data-var` + `data-unidad` fijan una variable CSS). Cada ajuste se refleja como `data-nombre` en `<html>` y se guarda en `localStorage` (`cbl-proto-ui:rN`). `data-restablecer` (con nombres opcionales) vuelve a los valores del marcado.
- **Otros:** `data-tecla="space p mod+s …"` (solo elementos visibles; no mientras se escribe, salvo combinaciones con Ctrl/Cmd), `data-aviso="texto"`, `data-ir-linea="n"`, `data-filtrar="selector"` sobre `[data-filtro-item]`, `a[href="#"]` avisa de que esa parte no está.
- **Simulación:** `data-sim="accion[:arg]"`; `<html data-sim data-arreglo data-resultado>`; `data-sim-txt` (t, vel, derribos, brechas, linea, estado, ejecuciones, `u:ID:vida`, `u:ID:estado`), `data-sim-barra`, `data-ver-sim="estados"`, `data-sim-unidad`, `data-sim-vel`, `data-sim-registro="arriba|abajo"` con `data-max`, `data-sim-marcas`, `data-sim-subtitulo`, `data-res="…"` y `data-al-terminar`. Clases de ayuda en `base.css`: `.si-gano`, `.si-perdio`, `.si-arreglo`, `.si-sin-arreglo`.
- **Eventos:** `CB.escuchar(nombre, fn)` para `ajuste`, `pantalla`, `abrir`, `cerrar`, `pestana`, `linea`, `sim` y `listo`.

## Límites

- Sin motor: el mapa es una imagen y los sucesos un guion. Nada de esto se conecta todavía con `paquetes/`.
- Solo en español y con los textos en el HTML: no están en los catálogos de traducción. Elegir «English» en R5 solo avisa.
- Letras de Google Fonts; sin conexión se usa la del sistema.
- La voz de R5 usa `speechSynthesis` del navegador, si existe.
- Ajustes guardados por navegador (`localStorage`); sin él duran hasta recargar.

## Verificación

Con Playwright (Chromium) sobre un servidor local, en 1440×900 y 390×844: cada pantalla de cada dirección sin errores de consola ni de página, recorridos de clic (pestañas, diálogos, menús, simulación hasta el final, aplicar la idea, ajustes que cambian el juego, restablecer) y capturas revisadas a mano. En R4 además: arrastrar y soltar paneles, intercambio desde el menú ⋯, biblioteca y modo «colocar», maximizar con Esc para salir, bordes con flechas y guardado en «★ Mi taller». En R5: tamaño de texto 4 con contraste claro, atajos de una tecla apagados y restablecidos, pausa automática tras cada aviso y anuncio para lector de pantalla. No se ha probado con un lector de pantalla real ni en un teléfono físico.
