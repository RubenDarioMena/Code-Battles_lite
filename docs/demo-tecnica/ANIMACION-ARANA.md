# Demo técnica · animación de la araña

Dos animaciones procedurales para `unidad.arana`: **caminar** y **saltar hacia delante**, con cinemática inversa (IK) en las ocho patas. Sustituyen al clip horneado `ciclo` del GLB, que queda de reserva. El GLB no cambia: se usan sus pivotes `pata_*` (coxa), `femur_*` y `rodilla_*`.

- **Banco:** [`Prototypes/Demo-Tecnica/arana.html`](../../Prototypes/Demo-Tecnica/arana.html). Muestra la araña sola sobre un terreno plano, ondulado o en terrazas, con línea de tiempo, deslizadores y marcadores del IK.
- **En la maqueta:** las arañas 2, 4 y 6 del tramo de tierra llegan al vado y rematan la marcha con un salto (hacia los 28,6, 33,6 y 38,6 s). Todas las demás arañas andan con IK.

## Cómo funciona

| Pieza | Archivo | Qué hace |
|---|---|---|
| IK | `js/arana/ik.js` | Resuelve cada pata de forma analítica. El giro de la coxa sale de un `atan2` hacia el pie. El fémur y la rodilla salen de la ley de los cosenos, con dos huesos y la rodilla hacia arriba. Es matemática pura y se prueba en Node. |
| Marcha | `js/arana/marcha.js` | Planifica, una vez por actor, cada paso de cada pata a lo largo de su recorrido del guion. Es un tetrápodo alterno: I1, D2, I3 y D4 frente a D1, I2, D3 e I4, así que siempre hay cuatro patas en el suelo. Un pie sigue clavado hasta que su **sitio ideal** bajo el cuerpo se aleja más que el umbral. Entonces da un paso hacia donde estará ese sitio a mitad de su próximo apoyo. Como el recorrido completo se conoce de antemano, el plan se hornea y la pose es una función pura de `t`: saltar en la línea de tiempo da la misma pose que llegar reproduciendo. |
| Animador | `js/arana/animador.js` | Lleva el plan a los pivotes en cada cuadro. Coloca el cuerpo según la altura de los pies, con cabeceo, alabeo y balanceo de la marcha, y resuelve las ocho patas. Las fases del salto (agacharse, vuelo y amortiguación) cambian el cuerpo y las patas. El animador solo escribe rotaciones de pivotes y la pose del nodo `cuerpo`. |
| Guion | `js/sucesos.js` | `rutaConSalto` hace el recorrido completo: llega, asienta las patas 0,45 s, se agacha 0,4 s, vuela en parábola durante √(8·altura/9,81) s y amortigua 0,5 s. `poseEn` devuelve `z`, la altura de la parábola, y los disparos apuntan a esa altura. |

Detalles que importan:

- **Terrazas de la maqueta.** El terreno de papel tiene escalones verticales de unos 0,45 m. La altura del cuerpo y su inclinación se calculan con la altura real de cada pie. Si un pie está en el aire, se mezclan el suelo del despegue y el del destino, así que el cuerpo no da saltos cuando un pie cambia de terraza. Si un pie apoyado queda en una terraza más baja, el cuerpo baja lo justo para que la pata llegue.
- **Giros.** El cuerpo empieza a girar 0,35 s antes de cada esquina del recorrido, como mucho a 1,6 rad/s. Con giros más rápidos, la alternancia no daba abasto en una esquina de 90°.
- **Arranque.** El primer paso tras estar parada es corto, para que los dos grupos se desfasen enseguida.
- **Salto.** El impulso ocurre al final de la anticipación, con la araña aún quieta y los pies clavados: se agacha y estira las patas de golpe. Al despegar, todos los pies dejan el suelo. En el aire las patas pasan de colgar a recogerse y, al final, a estirarse hacia los puntos de aterrizaje.

## Vocabulario

| Clave | Valor | Efecto |
|---|---|---|
| `unidad.arana.velocidad` | 0,9 m/s | Marcha (ya existía). |
| `unidad.arana.zancada` | 0,42 m | Avance de cada pie por paso a la marcha nominal. |
| `unidad.arana.altura-paso` | 0,09 m | Altura del pie en un paso largo. |
| `unidad.arana.salto-distancia` | 3,5 m | Distancia del salto de las arañas del vado. |
| `unidad.arana.salto-altura` | 0,9 m | Altura de la parábola. De ella sale la duración del vuelo. |

Las constantes finas, como la duración del paso, el giro máximo y los tiempos del salto, están en `MARCHA` (`marcha.js`) y en `SALTO` (`sucesos.js`).

## Comprobación

- `pruebas/demo-tecnica-arana.mjs`, inscrita en `npm test`, comprueba cinco cosas:
  - el IK, contra 500 objetivos aleatorios con cinemática directa;
  - la cadena del GLB;
  - la marcha horneada: determinista, con cuatro apoyos o más al andar y sin que los dos grupos vuelen a la vez;
  - el GLB real sobre terreno ondulado y en terrazas: cada pie apoyado a menos de 2 mm del suelo, sin resbalar, con la pose idéntica al saltar en el tiempo y el cuerpo por encima de 0,75 m en el salto;
  - el guion: quién salta, cuánto avanza, la parábola y la dependencia del Vocabulario.
- `?aceptacion` (C2, «pies en el suelo») mide cada pie apoyado de la araña contra el suelo que tiene debajo. En pleno salto no apoya ninguno y no se mide.
- Capturas en `capturas/2026-12-03/`: [marcha lateral](capturas/2026-12-03/01-banco-marcha-lateral.jpg), [salto en el banco sobre terrazas](capturas/2026-12-03/02-banco-salto-terrazas.jpg) y [salto de `arana-2` en la maqueta](capturas/2026-12-03/03-maqueta-salto-arana-2.jpg).

## Siguiente paso posible

- Elegir los apoyos según el terreno, para no pisar el canto de una terraza.
- Un salto que suba a un escalón o a la muralla.
- Más arañas que salten durante la oleada final.
