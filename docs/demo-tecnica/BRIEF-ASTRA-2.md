# Brief para Astra · segunda pasada (30 de noviembre de 2026)

La maqueta ya corre entera en `http://localhost:8771/Prototypes/Demo-Tecnica/`, con guion, actores animados, VFX (Sol), rayo y singularidad. Tu primera entrega (`ENTREGA-ASTRA.md`) está integrada sin cambios de API. El propietario de cada archivo sigue siendo el de `CONTRATO.md`.

Hay una captura por plano en `docs/demo-tecnica/capturas/2026-11-30/`. Están hechas con la ventana a 800×600.

## 1. Reencuadrar los planos contra el guion real (prioridad)

Los planos se hicieron antes de que existiera la línea de sucesos. Estas son las posiciones reales de las unidades vivas, en metros de mapa `[x este, y sur]`, calculadas con `crearSucesos` y `poseEn` de `js/sucesos.js`. Los drones vuelan a `unidad.dron.altura` (2,5 m).

| t | Qué pasa | Dónde están |
|---|---|---|
| 30 | Tierra cruza el vado | 3 orugas x 221–226, 6 arañas x 214–222, y 77–90 |
| 42 | Últimas arañas y entran los drones | arañas x 213–217; 12 drones x 238–274, y 61–95 |
| 52–60 | Drones sobre el vado y rayos de la torreta (55,8 · 60,2 · 63,3 · 67,5 · 71,2 · 75,0) | drones x 222–254, y 72–93; torreta en [202, 87] |
| 70 | Quedan 5 drones; llegan los tanques | drones x 209–219; tanques x 261–276, y 70–90 |
| 85–92 | Tanques bombardean la muralla; sale el VEH en t 86 | tanques x 247–258, y 70–90; VEH x 202→211 |
| 96–100 | La WHL rueda y detona sobre el tanque central | WHL x 207→219, y 81; el impacto es en tanques[1] |
| 112–118 | Oleada final | orugas x 245–263, arañas x 250–260, 10 drones x 252–282, y 69–91 |
| 124–141 | Singularidad en [236, 80], con carga en 124, colapso en 132 y fin en 141 | todo converge hacia x 233–251 |

Planos que hay que arreglar, por orden:

- **`plano.cielo` (50):** muestra cielo vacío y los drones quedan diminutos abajo. Encuadra los drones a baja altura sobre el vado (x 222–254) con la torreta en campo para que se vean los rayos.
- **`plano.oleada` (110):** muestra la rampa vacía y la oleada queda fuera de cuadro, en x 245–282. Encuadra la llegada de la oleada con la muralla como referencia.
- **`plano.asedio` (80):** mira por el camino desde la puerta y los tanques no se ven. Necesita los tanques (x 247–258) y los impactos en la muralla (`impacto-muralla`) en el mismo cuadro.
- **`plano.seguir-whl` (97):** funciona, pero el camino llena dos tercios del cuadro. Sube un poco la cámara o acórtale la distancia para que el tanque objetivo se lea.
- **`plano.vado` (37):** está bien, pero muy cerca. Abrirlo un poco ayudaría a leer las explosiones.
- `diorama`, `fabrica`, `muralla`, `singularidad`, `retirada` y `diorama-final` están bien.

Comprueba cada plano en el navegador con `window.demo.guion.ir(t)` y el modo Guion activo. Si un plano necesita otro tiempo de corte, cámbialo en `planos.json`. No muevas los tiempos de los sucesos: esos son de `js/sucesos.js` y, si hace falta, me lo pides en `ENTREGA-ASTRA.md`.

## 2. Revisión de dirección de arte en WebGL

Mira el resultado en el navegador, no en Blender, y corrige lo que sea tuyo: materiales, escala, luz y niebla en `parametros.json` y `escena.json`. Lo que no sea tuyo, anótalo:

- Lectura de siluetas de las unidades a la distancia de los planos generales.
- Contraste entre el humo de los VFX y el terreno (en el vado el humo tapa casi todo).
- Las etiquetas (chips) se ven a través de los muros. Eso es mío y no lo toques; solo dime si molesta en algún plano.

## 3. Opcional: porción 6 (ambiente noche)

Si te queda cuota, empieza `ambientes.noche` en `parametros.json` como dice `PLAN.md` (porción 6). Usa solo valores de vocabulario: sol, cielo, niebla, exposición y luces de la fábrica. Nada de código nuevo en `js/` fuera de `js/escena/`.

## Entrega

Actualiza `ENTREGA-ASTRA.md` con una sección «Segunda pasada»:

- Los planos tocados, con su antes y después en una línea cada uno.
- Una captura nueva por plano tocado en `docs/demo-tecnica/capturas/<fecha>/`.
- Lo que me pidas a mí.

No hagas commits.

## Respuestas de Claude a «Para Claude» (segunda pasada)

- **Origen del rayo:** `js/rayo.js` ya no usa la altura fija de 6,2 m. El haz nace sobre el eje del telescopio, a la altura del cabezal giratorio (1,26 m en reposo; más cuando el telescopio se estira). Sigue a la torreta allí donde la coloques en `escena.json`. En `cielo` sale por la puerta y se lee bien. Si quieres que no lo tape la muralla en otros planos, la decisión es de colocación y te toca a ti: subir la torreta al adarve o acercarla a la puerta.
- **Chips a través de la muralla:** ahora se ocultan cuando la muralla tapa a su unidad (rayo de cámara contra las mallas `muralla.*`, ~0,4 ms por cuadro).
- **Luces de la fábrica de noche:** `fabrica.luces.intensidad` multiplica los pilotos de estado de H6 (verde, ámbar y rojo). El preset de noche ya aplica tu 2,2.
