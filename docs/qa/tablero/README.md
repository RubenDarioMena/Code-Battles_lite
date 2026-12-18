# Un programa, seis vistas

Para comparar, pulsa **Pausa** y cambia la vista en la parte superior izquierda. La unidad seleccionada, el intento, la carga y los disparos se conservan. Pulsa **Seguir** para ver el efecto de la siguiente orden. El botón ⤢ abre la cámara libre anterior con sus gestos y zoom.

El botón **FX** alterna los efectos adicionales mientras juegas o con la partida detenida. Se conservan el alcance, el progreso, las miras y los impactos básicos. Si el sistema pide reducir el movimiento, FX empieza apagado y se puede activar manualmente. En campos estrechos, los números siguen el orden de esta tabla.

| Vista | En Factory | En War |
| --- | --- | --- |
| 1 · Plano | Los puntos tras R1 toman el color de la carga. Dos círculos marcan la recogida y el procesado. | Estela de puntos y onda concéntrica. |
| 2 · Vector | Flechas de movimiento y arcos segmentados. | Estela a trazos y destello radial. |
| 3 · Cenital | Partículas de carga y procesado vistas desde arriba. | Fogonazo, chispas, aro de daño y humo. |
| 4 · 25° | Las mismas partículas se elevan desde el robot y las máquinas. | Las mismas recetas conservan la altura de cada impacto. |
| 5 · Nocturna | Los faros del T1 muestran hacia dónde avanza. Las puertas reciben luz cálida. | Faros en la dirección del disparo, nieve, humo e impactos ámbar. |
| 6 · Glaciar | El robot rojo contrasta con el hielo. Dos estelas marcan el avance. | Estelas calientes y anillos de energía sobre sombras azules. |

## Un disparo en las seis vistas

![Comparación animada de un disparo de LAU-01 en las seis vistas](war-fx.webp)

Recortes de Chromium a cámara lenta. Se repitió el programa de **Dos lanzadores** con semilla 14. Los fotogramas de cada ejecución se alinearon por el tiempo de juego más cercano entre 15,2 y 17,2 s. Para comparar un paso exacto, usa las capturas en pausa de abajo.

## Referencias y escala

- **KILLDOZER SIMULATOR**. En el tramo nocturno de la primera grabación (0–4 s), los focos puntuales, el pavimento marcado y las sombras sitúan el vehículo. Nocturna usa 10° de inclinación, patios con naves en los bordes y un haz que gira con la unidad. El humo se limita al impacto en War.
- **TerraTech Legion**. En la segunda grabación (0–1 s y 5–6 s), las sombras separan los vehículos del hielo y los destellos cálidos destacan sobre el azul. Glaciar usa 32° para mostrar la altura de los modelos y mantiene los afloramientos rocosos fuera de las rutas. Los aros se limitan a cada evento para no tapar las otras unidades.
- Las dos vistas emplean los modelos de Code Battle y escenarios generados en `js/biomas.js`. Las grabaciones sirven de referencia visual. No se incluyen imágenes ni modelos de los juegos de referencia.
- Las vistas 3 y 4 ejecutan el evaluador y las recetas de [paquetes/vfx en assets-3d](https://github.com/RubenDarioMena/Code-Battles_lite/tree/706c6738c58eba60312ca98b9228a2628d2edc71/paquetes/vfx), copiados en `js/vfx/`. War usa `disparo`, `impacto`, `fallo` y `atasco`. Factory adapta el color de `reparado` al material de carga. La capa `js/efectos.js` proyecta las partículas con la cámara activa y las evalúa con el tiempo de la partida.

## Factory · Contra reloj

R1 acaba de recoger cobre de ENT-2. Busca la carga, la puerta de entrega y la cantidad que queda en cada bodega. Las seis capturas corresponden al mismo paso de la simulación.

| Plano | Vector |
| --- | --- |
| ![Plano original de Factory](factory-2d.png) | ![Transporte vectorial con cobre y ruta a FUN](factory-vector.png) |
| **3D cenital** | **3D a 25°** |
| ![Transporte T1 desde arriba](factory-cenital.png) | ![Brazo del T1 y edificios con inclinación](factory-inclinada.png) |
| **Nocturna · 10°** | **Glaciar · 32°** |
| ![T1 con faros y carga de cobre](factory-nocturna.png) | ![T1 rojo junto a la puerta de recogida](factory-glaciar.png) |

## War · Dos lanzadores

Se ejecutaron los dos programas de partida sin comentarios con semilla 14. A los 16,45 s coinciden dos impactos. Comprueba si puedes localizar la siguiente mira y distinguir los drones de las orugas en cada vista.

| Plano | Vector |
| --- | --- |
| ![Plano original de War](war-2d.png) | ![Salva, orugas y drones vectoriales](war-vector.png) |
| **3D cenital** | **3D a 25°** |
| ![Enjambres y alcances desde arriba](war-cenital.png) | ![Separación de tierra y aire en vista inclinada](war-inclinada.png) |
| **Nocturna · 10°** | **Glaciar · 32°** |
| ![Los dos impactos bajo la nieve](war-nocturna.png) | ![Anillos de energía y sombras sobre el hielo](war-glaciar.png) |

## Decisiones de dibujo

- Plano conserva el dibujo de `main` en `fb593e2`. Vector usa trazos de Canvas, con un chasis de color marfil, carriles, rotores y celdas de misiles. Los números y la ruta siguen visibles sobre el mapa.
- Las cámaras 3D fijas son ortográficas. La inclinación se mide desde la vertical. El encuadre conserva la cuadrícula de 9 × 7 o 32 × 18 y deja espacio para el reloj y las metas. Sin WebGL funcionan Plano y Vector.
- El T1 articulado procede de `assets-3d` en `706c673`, junto con cuatro modelos de `arte/blender/arsenal-municion/glb/`. Salva representa el lanzador, Tesla el sensor, Brasa la oruga y Escarcha los dos tipos de dron. Son adaptaciones visuales. Los tipos de munición, la movilidad y el daño siguen las reglas de War.
- Para reducir polígonos en Blender 4.3 se unieron las mallas de cada modelo de War en reposo, se soldaron vértices a 0,001 m y se aplicó Decimate al 12 % para enemigos y al 23 % para defensas. El visor agrupa por silueta y reutiliza la geometría. El largo de Salva ocupa 1,86 casillas y el de los enemigos, entre 1,26 y 1,32. Los tamaños se ajustan en `js/miniaturas.js`.
- Las capturas son de Chromium de escritorio con la partida en pausa. No permiten medir fluidez ni comodidad táctil. En móvil conviene probar también el mapa ampliado con el divisor.
