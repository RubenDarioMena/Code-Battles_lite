# BUG-0002 · Demo técnica: la torreta atraviesa el suelo durante la carga de la singularidad

Estado corregido · Pantalla demo-tecnica · Claves torreta, terreno, singularidad · Detectado el 30 de noviembre de 2026 en el árbol de trabajo de Campaign-V2 sobre `560581b`.

## Síntoma

La base de la caja envolvente visible de `torreta-1` queda 48,39 cm por debajo de la superficie a los 130 s. C2 de la demo técnica admite una diferencia de hasta 2 cm en cualquier dirección.

## Reproducción mínima

1. Abre `Prototypes/Demo-Tecnica/index.html?aceptacion` y deja terminar el banco.
2. Despliega C2 y busca `torreta-1` a los 130 s. También se puede consultar `window.demo.aceptacion.criterios.C2.filas`.

## Evidencia

La comprobación en Node montó los GLB, el terreno y las poses originales con Three.js r180. En la vertical del actor, la diferencia entre el vértice visible más bajo y `mundo.alturaEn` fue −48,3926 cm. Fue la única de 83 mediciones que excedió la tolerancia. La observación visual en WebGL queda pendiente.

## Investigación

El banco excluye los drones y los objetos ocultos. La torreta está viva y visible en este instante.

## Causa

El animador de la torreta en `js/actores.js` estiraba el telescopio sumando a `position.y` local de cada tramo `carga · 0,18 · (i + 1)`. En el GLB los cuatro tramos van anidados (cada uno es hijo del anterior), y el +Y local del padre apunta hacia abajo en el mundo. Por eso los tramos bajaban, y el desplazamiento se acumulaba nivel a nivel hasta atravesar la losa.

## Arreglo

Cada tramo sube un paso fijo (0,18 m · carga) respecto a su padre, en la dirección de la vertical del mundo expresada en el marco del padre (fila Y de su `matrixWorld`). Con el banco `?aceptacion` en el navegador, C2 pasa con 83 de 83 mediciones; a 138 s la base de la torreta queda en la cota del terreno (0,16 m).
