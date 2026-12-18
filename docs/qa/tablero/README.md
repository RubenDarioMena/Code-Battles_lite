# Un programa, cuatro vistas

Para comparar, pulsa **Pausa** y cambia la vista en la parte superior izquierda. La unidad seleccionada, el intento, la carga y los disparos se conservan. Pulsa **Seguir** para ver el efecto de la siguiente orden. El botón ⤢ abre la cámara libre anterior con sus gestos y zoom.

## Factory · Contra reloj

R1 acaba de recoger cobre de ENT-2. Busca la carga, la puerta de entrega y la cantidad que queda en cada bodega. Las cuatro capturas corresponden al mismo paso de la simulación.

| Plano | Vector |
| --- | --- |
| ![Plano original de Factory](factory-2d.png) | ![Transporte vectorial con cobre y ruta a FUN](factory-vector.png) |
| **3D cenital** | **3D a 25°** |
| ![Transporte T1 desde arriba](factory-cenital.png) | ![Brazo del T1 y edificios con inclinación](factory-inclinada.png) |

## War · Dos lanzadores

Se ejecutaron los dos programas de partida sin comentarios con semilla 14. A los 16,8 s hay dos misiles en vuelo. Sigue cada estela hasta su mira y comprueba si puedes distinguir drones, orugas y sensores cuando se cruzan.

| Plano | Vector |
| --- | --- |
| ![Plano original de War](war-2d.png) | ![Salva, orugas y drones vectoriales](war-vector.png) |
| **3D cenital** | **3D a 25°** |
| ![Enjambres y alcances desde arriba](war-cenital.png) | ![Separación de tierra y aire en vista inclinada](war-inclinada.png) |

## Decisiones de dibujo

- Plano conserva el dibujo de `main` en `fb593e2`. Vector usa trazos de Canvas, con un chasis de color marfil, carriles, rotores y celdas de misiles. Los números y la ruta siguen visibles sobre el mapa.
- Las cámaras 3D fijas son ortográficas. La inclinación se mide desde la vertical. El encuadre conserva la cuadrícula de 9 × 7 o 32 × 18 y deja espacio para el reloj y las metas. Sin WebGL funcionan Plano y Vector.
- El T1 articulado procede de `assets-3d` en `706c673`, junto con cuatro modelos de `arte/blender/arsenal-municion/glb/`. Salva representa el lanzador, Tesla el sensor, Brasa la oruga y Escarcha los dos tipos de dron. Son adaptaciones visuales. Los tipos de munición, la movilidad y el daño siguen las reglas de War.
- Para reducir polígonos en Blender 4.3 se unieron las mallas de cada modelo de War en reposo, se soldaron vértices a 0,001 m y se aplicó Decimate al 12 % para enemigos y al 23 % para defensas. El visor agrupa por silueta y reutiliza la geometría. El largo de Salva ocupa 1,86 casillas y el de los enemigos, entre 1,26 y 1,32. Los tamaños se ajustan en `js/miniaturas.js`.
- Las capturas son de Chromium de escritorio con la partida en pausa. No permiten medir fluidez ni comodidad táctil. En móvil conviene probar también el mapa ampliado con el divisor.
