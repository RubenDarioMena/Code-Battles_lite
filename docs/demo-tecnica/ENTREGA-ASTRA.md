# Code Battle · Maqueta — entrega 3D de Astra

30 de noviembre de 2026 · rama `Campaign-V2` · porciones 1 (montaje fijo) y 2 (arte).

El banco abre con la maqueta completa. Sus selectores recorren los once planos y alternan atardecer y noche. El arrastre y la rueda permiten inspeccionar el contacto con el suelo. [Banco de escena](../../Prototypes/Demo-Tecnica/js/escena/banco.html) · [Composición de seis planos](../../arte/blender/demo-tecnica/previas/montaje.jpg)

## A · Flipbooks de artillería

El horneado se lanzó con `nohup` en el orden solicitado. Usa Mantaflow y Cycles por CPU, las recetas de poder 2 y calidad media de `explosion.py`, y el empaquetador del proyecto. La primera línea del registro indica dónde están los EXR y las cachés temporales. Se utilizó Blender 5.3.0 de macOS en lugar de la 5.2.4 LTS del brief. Blender emitió un diagnóstico de USD sobre el tamaño de la línea de caché durante el arranque. [Receta ejecutable](../../arte/blender/demo-tecnica/flipbooks.sh) · [Registro local](../../arte/blender/demo-tecnica/flipbooks.log) · [Atlas y metadatos](../../Prototypes/Demo-Tecnica/vfx/)

Cada PNG usa RGB premultiplicado codificado en sRGB. Para integrarlo, Claude debe usar el ancla, el encuadre en metros y la rejilla del JSON, y mezclar con `ONE, ONE_MINUS_SRC_ALPHA`. El incendio usa cuadros de solape para cerrar el bucle.

## B y C · Unidades

Cada fila enlaza el render a tres cuartos. El JSON contiguo contiene el recuento sobre el GLB exportado, los nombres exactos de los pivotes y los clips. Las seis unidades miran a +Y en Blender y a −Z en Three.

| Unidad | Triángulos | Mandos y lectura visual |
|---|---:|---|
| [Transporte](../../arte/blender/demo-tecnica/previas/transporte.png) | 7.198 | Orugas, brazo y pinza del original. El clip `ciclo` reúne los canales del cuerpo, brazo y ruedas en dos segundos. |
| [Araña](../../arte/blender/demo-tecnica/previas/arana.png) | 7.238 | Ocho patas articuladas, pantalla original y laca de ataque. Conserva `ciclo` de reserva. |
| [WHL](../../arte/blender/demo-tecnica/previas/whl.png) | 7.262 | Pose de rodadura. `aro`, `nucleo`, `iman_1/2`, cuatro caderas `pata_*` y cuatro `rodilla_*`. |
| [Oruga](../../arte/blender/demo-tecnica/previas/oruga.png) | 5.252 | Chasis bajo, visor ámbar y dos bandas con rodillos. Los ocho id de daño separan proa, centro, popa, motor, electrónica, arma y ambas transmisiones. `oruga_i` y `oruga_d` cuelgan de `oruga-izq` y `oruga-der`. |
| [Dron](../../arte/blender/demo-tecnica/previas/dron.png) | 1.360 | Cuatro hélices `rotor_1` a `rotor_4`, ojo frontal y brazos marfil. Anchura inferior a 0,6 m para leer el enjambre como grupo. |
| [Tanque](../../arte/blender/demo-tecnica/previas/tanque.png) | 6.836 | El tubo escalonado y el freno de boca distinguen su alcance del arma corta de la oruga. Jerarquía `torreta → elevacion → boca`. |

El exportador carga colecciones individuales de los dos archivos Blender originales. Conserva jerarquía y animación al reducir la geometría. Los materiales emisivos forman parte de las mallas. Para regenerar las seis unidades y sus previas desde la raíz.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 \
  --python arte/blender/demo-tecnica/exportar.py -- Prototypes/Demo-Tecnica/modelos
```

Cada unidad admite el mismo comando con su propio script. El montaje carga directamente los tres GLB existentes de CV2 y selecciona su raíz L0. La torreta aporta 51.446 triángulos, T1 aporta 11.016 y VEH aporta 56.592 en ese nivel de detalle. Los prefijos originales `L0_` siguen formando parte de sus nombres.

## D · Montaje y apoyo

- El terreno cubre 400 × 208 m con 16 GLB. El canto colorea y extiende las capas de cartón que ya tienen esas mallas. El decorado y la muralla reutilizan las 1.296 colocaciones. Los 22 lienzos y las seis torres se cuentan dentro de ese total.
- La puerta está en `[207, 81.5]` (este, sur), frente al camino oriental. Los torreones y los tramos proceden de la opción 03 y los nudos de la 07. Los tramos miden 10,5 m en el GLB de estudio. Al 46 % de altura alcanzan 4,83 m en la maqueta y permiten ver a las unidades desde el vado.
- Las esquinas de apoyo se comprueban contra los triángulos reales. Cuando una roca o planta cae entre dos terrazas, se mueve al rellano inmediato. La reserva de la fábrica despeja su perímetro. En la J se conserva la traza y se prolonga la primera hilada hasta la cota de cada apoyo.
- `unidades` contiene las nueve poses iniciales de `escena.json`. `plantillas` produce clones con transformaciones independientes y materiales compartidos para que la recoloración alcance también las copias del guion. `AnimationMixer` puede usar `objeto.animations`. Las mallas llevan `userData.vocabulario` y los pivotes se identifican con `userData.pivote`.
- La fábrica conserva su ancla en `[103, 22]`. Al añadir o retirar H6, la siguiente llamada a `actualizar` incorpora o retira la superficie transitable de `fabrica.losa`. Esta cota sirve también a `alturaEn(x, y)`. El banco aislado apoya sobre el papercraft.

[Descripción editable de la escena](../../Prototypes/Demo-Tecnica/escena.json) · [Montaje Three.js](../../Prototypes/Demo-Tecnica/js/escena/montaje.js)

## E · Dirección de arte

El sol entra desde el suroeste de la maqueta con luz cálida y sombras compartidas por todas las piezas. Un relleno frío conserva la lectura de las caras en sombra. El fondo pizarra y la niebla tenue dejan visible el extremo opuesto del mapa. La noche enfría la luz principal, mantiene visibles las siluetas y da más peso a los emisivos.

La defensa usa azul petróleo `#247E88` y el ataque bermellón `#BC4635`. Los cuerpos marfil, los biseles y las piezas de goma les dan la misma escala de juguete. El rayo toma el núcleo marfil cálido de la receta y la singularidad un disco azul casi negro con borde violeta.

El guion conserva sus seis tramos y 180 s. La cámara baja de la panorámica a la fábrica, cruza la puerta con las orugas, encuadra los drones contra el cielo y mira desde detrás del tanque hacia la muralla. El plano final coincide con el inicial para cerrar el bucle. [Parámetros](../../Prototypes/Demo-Tecnica/parametros.json) · [Planos y tiempos](../../Prototypes/Demo-Tecnica/planos.json)

## Verificación y entrega al motor

- Se regeneraron los seis GLB en Blender 5.3.0. Se revisaron los seis renders y las composiciones de cámara. La lámina de seis planos es un render de inspección en Cycles con la geometría, transformaciones y colores del montaje Three.js, incluida H6. El sombreado final y las texturas de navegador requieren una captura WebGL.
- La prueba local usa Three r180 y su GLTFLoader con las mallas y clips reales. Emula las texturas para ejecutarse sin GPU. Comprueba API, selección de LOD, pivotes, clones, ciclo del transporte, cambio de ambiente, densidad, viento y contacto. Las 192 consultas de altura coinciden con el raycast a menos de 0,0001 m. El desfase máximo en los vértices de apoyo del kit y muralla es **1,62 cm**. Las ocho unidades terrestres apoyan en el terreno y el dron conserva **2,50 m** de vuelo.
- Con H6 conectada, el pie del transporte coincide con la cara superior de la losa a **0,81 m** y vuelve al suelo al retirarla. La escena fija antes de añadir la fábrica registra 356.253 triángulos, 736 mallas y 1.296 instancias. Son recuentos de geometría, independientes de la velocidad de cuadro.
- `node --check` pasa en los módulos del banco. `npm test` dio **94 correctas y 7 fallos**. Las siete suites se detienen por dependencias ausentes (`playwright`, `typescript` y `@electron/packager`).
- El sandbox denegó escuchar en `127.0.0.1:8771` con `EPERM`. Quedan por comprobar la consola de Chrome, las sombras y oclusiones de los efectos en WebGL, las capturas definitivas del guion y los fps del clímax en el Air.

```sh
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON Prototypes/Demo-Tecnica/js/escena/verificar.mjs --con-fabrica
```

**Para Claude.** El montaje y el guion pueden usar las claves actuales. Para el shader del rayo pido `vfx.rayo.color-vaina` (sRGB inicial `#FF7230`) para editar el naranja alrededor del núcleo sin cambiar su brillo marfil. La oclusión de papel viene horneada en los GLB. El pase de oclusión en pantalla puede consumir la clave existente `sombra.ao.intensidad` cuando se integre en el renderer.

## Segunda pasada

30 de noviembre de 2026 · Porciones 2 y 3, revisión de arte y encuadre contra el guion integrado. Las imágenes de la derecha son fotogramas nuevos de 800 × 600.

| Plano | Antes | Después |
|---|---|---|
| `plano.cielo` · 50 s | [La cámara miraba por encima del enjambre.](capturas/2026-11-30/04-cielo.jpg) | Desde el nordeste se ve la torreta por la puerta. Los drones cruzan sobre el camino y a los 60,55 s los diez supervivientes comparten el cuadro con el rayo. [Fotograma](capturas/2026-11-30/04-cielo-segunda.jpg) |
| `plano.oleada` · 110 → 110,6 s | [La rampa ocupaba el primer término y la oleada entraba a espaldas de la cámara.](capturas/2026-11-30/07-oleada.jpg) | El corte coincide con la detonación sobre el tanque central. Desde el este se ve avanzar a las seis unidades de tierra y los diez drones hacia la puerta del fondo. [Fotograma a 112,4 s](capturas/2026-11-30/07-oleada-segunda.jpg) |
| `plano.asedio` · 80 s | [El camino conducía a la puerta y dejaba los cañones fuera de campo.](capturas/2026-11-30/05-asedio.jpg) | Los tres tanques escalonados a la derecha y el impacto a la izquierda permiten seguir el bombardeo de un extremo al otro. [Fotograma a 91,45 s](capturas/2026-11-30/05-asedio-segunda.jpg) |
| `plano.seguir-whl` · 97 s | [El tanque objetivo rozaba el borde superior.](capturas/2026-11-30/06-seguir-whl.jpg) | La cámara sube de 1,65 a 1,80 m y retrocede de 4,2 a 5,7 m. Con un campo vertical de 46° se lee el frontal del tanque por encima de la rueda. [Fotograma a 106,5 s](capturas/2026-11-30/06-seguir-whl-segunda.jpg) |
| `plano.vado` · 37 s | [El humo llenaba la parte alta y cortaba el grupo de arañas.](capturas/2026-11-30/03-vado.jpg) | El encuadre se abre y gana altura. A los 42 s se distinguen las tres arañas vivas, el fogonazo y las piezas que caen en primer término. [Fotograma](capturas/2026-11-30/03-vado-segunda.jpg) |

**Arte.** La opacidad del humo residual baja de 0,54 a 0,40. Las bocanadas del atlas conservan un núcleo oscuro contra el cartón y dejan leer las patas en sus flancos. El cañón y las dos bandas distinguen los tanques en el plano general. A esa distancia los drones se leen por la formación y a su paso por el primer término se separan los rotores. El corte de la WHL usa el suceso `detonacion` a 110,6 s. Los 96–100 s del brief corresponden al arranque de la carrera.

**Noche · porción 6.** Ajusté el color del sol a `#ADCEFA` y la exposición a 1,26 para recuperar el borde de las máquinas en sombra. El alcance de los destellos toma el mismo valor del Vocabulario que al atardecer. Revisé la fábrica, el barrido del rayo y la entrada de la oleada. [El mismo fotograma de cielo a 60,55 s](capturas/2026-11-30/04-cielo-noche.jpg)

**Verificación.** El entorno denegó abrir el puerto 8771 y los navegadores locales no llegaron a dibujar la página. Para estas capturas ejecuté en Node el montaje, los actores, los VFX y la cámara de Guion del repositorio. Busqué los tiempos con `guion.ir(t)` y rendericé con Three r180 sobre ANGLE/SwiftShader en una superficie fuera de pantalla. Usé las texturas y los atlas locales, sombras de 2048 y densidad 1,5. Las imágenes muestran el lienzo 3D con la fábrica en su pose inicial. La interfaz y los fps del Air requieren una comprobación en Chrome.

Proyecté el origen y el blanco durante los seis barridos y comprobé la línea de visión a la torreta contra las mallas. A los 52 s se ven ocho de los doce drones en aproximación. A los 60,55 s entran los diez vivos. En la oleada entran los 16 atacantes a 112,4, 115 y 118 s. Pasaron el verificador del montaje con H6 y las pruebas de guion, motor y VFX.

**Para Claude**

- En `cielo` se aprecia que el rayo nace en el aire. El origen está a 6,2 m sobre el terreno y la torreta llega a 1,1 m en reposo. Conviene tomar el origen del emisor visible en el rig y revisar la oclusión al cruzar la muralla.
- La captura original de `muralla` muestra etiquetas sobre la piedra. El raycast confirma que a 30 s el lienzo tapa a la torreta, T1 y VEH mientras sus chips entran en pantalla. En los planos nuevos ocurre con VEH en `vado` a 42 s y con el transporte durante los barridos de `cielo`.
- Para cerrar la noche falta conectar `fabrica.luces.intensidad` a las luces de estado de H6. El preset ya pide 2,2.

## Pasada 2 · escena (Sol)

1 de diciembre de 2026 · rama `Campaign-V2` · revisión de las porciones 1 y 2.

- `muralla.escalaAlto: 2` duplica la altura de tramos, torreones y nudos. Sus pies se ajustan al relieve. Entre los torreones, las hiladas del kit 03 forman las jambas y el dintel almenado de un vano de 3,20 × 4,20 m en `[207, 81.5]`.
- Las hojas de acero reutilizan `puerta-metal.glb` a ambos lados del vano. Cada una sube y se retranquea por su propia guía hasta quedar dentro del dintel.
- `torreta-1` se apoya en el adarve del torreón sur en `[207, 86.42]`, a 14,42 m de cota mundial. Su consulta de apoyo descarta las almenas en el kit 03. La junta central del torreón queda fuera del centro de apoyo.
- `esfera-1` usa `esfera-electrica.glb` en `[212.5, 79]`. Quedan visibles 49 cm, con el vacío `emisor` en el punto más alto. La franja `maqueta.cable` mide 0,50 m de ancho, sigue los triángulos del terreno y lleva grano y grietas. El Vocabulario ofrece `maqueta.cable.color` y `unidad.esfera.radio` (11 m).
- `transporte-1` combina el carro y el brazo L0 del T1. Conserva los nombres de los pivotes, el clip `ciclo` del carro y la clave `unidad.transporte`. El brazo visible lleva `userData.pivote = 'torreta'` en `L0_torreta`. Los acentos azules del carro y del brazo comparten `#4B92B7`. El dron vuela a 4,25 m.

### API del montaje

```js
const { alturaMuralla, puertas } = await montarEscena(opciones);

alturaMuralla(x, y); // Superficie de muralla en metros del mundo, con alturaEn(x, y) como respaldo.
puertas.interior;   // Object3D, muralla.puerta-interior, cara oeste.
puertas.exterior;   // Object3D, muralla.puerta-exterior, cara este.
puertas.abrir('interior', 0.5); // 0 cerrada, 1 abierta. La pose depende solo de k.
```

Los dos GLB se regeneran con Blender 5.3 en modo fondo. Las mallas de cada modelo se agrupan por material.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 \
  --python arte/blender/demo-tecnica/puerta_y_esfera.py -- Prototypes/Demo-Tecnica/modelos
node Prototypes/Demo-Tecnica/js/escena/verificar.mjs --con-fabrica
```

### Capturas y verificación

Renders de inspección de las geometrías y poses de Three r180, montadas en Node y dibujadas en Cycles. Incluyen la fábrica H6 y la textura procedural del cable. La iluminación es de inspección. [Muralla exterior](capturas/2026-12-01/01-muralla-exterior.png) · [Esfera y cable](capturas/2026-12-01/02-esfera-y-cable.png) · [Vano abierto](capturas/2026-12-01/03-vano-abierto.png) · [Transporte con T1](capturas/2026-12-01/04-transporte-t1.png)

- El verificador de escena pasa con y sin H6. Comprobó rayos a través del vano, altura del adarve, recorrido de las dos hojas, contacto del decal, nodo `emisor`, ambos juegos de pivotes y claves de todas las mallas. El máximo desfase de apoyo en el kit y la muralla es 1,62 cm. La escena fija cuenta 358.026 triángulos, 715 mallas y 1.299 instancias.
- Pasan las cuatro suites de la demo. Durante la pasada, VFX esperaba que `dron-2` produjera fragmentos en el aire. La prueba actualizada con el motor en paralelo ya pasa. Una comprobación integrada en Node confirmó el apoyo de la torreta al buscar tiempos del guion, la apertura y el reinicio de la puerta y los sucesos de arco de la esfera.
- `npm test` dio 97 correctas y los siete fallos previos del entorno. Pasaron también `node --check` en los módulos de escena modificados y `git diff --check`.
- El entorno bloqueó el servidor en el puerto 8771 y el arranque de ego-browser. La consola del navegador y la selección interactiva de «Señalar» quedan sin verificar en WebGL. El montaje y el verificador de escena en Node completan sin avisos de Three.js.
