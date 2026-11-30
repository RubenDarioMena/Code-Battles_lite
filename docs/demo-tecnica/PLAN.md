# Demo técnica · «Code Battle · Maqueta»

Plan acordado en el grill del 30 de noviembre de 2026. Manda sobre cualquier documento anterior para todo lo que toque esta demo. No cambia nada de Campaign-V2.

## 1. Qué es y qué no es

**Es** una ventana 3D independiente: una batalla con guion (~3 min en bucle) sobre la maqueta papercraft entera, con **todos los modelos finales** y **todos los VFX** bien integrados. Sirve para juzgar assets, luz, efectos y cámara.

**No es** una versión del juego: no hay editor de código, reglas de CV2 o War, misiones, recursos, vistas 2D ni vista «Batalla». No debe verse el juego anterior por debajo aunque reutilice código.

## 2. Decisiones del grill

| # | Tema | Decisión |
|---|---|---|
| Q1 | Interacción | Primero, guion autónomo (cámara, pausa, velocidad). Después, el **Banco de pruebas** (Q20). |
| Q2 | Arte | Papercraft, montado como **diorama**: el mapa ampliado de `arte/blender/papercraft/` (400 × 208 m, ampliación ×4 del de campaign-nivel-1), con canto y fondo oscuro. |
| Q3 | Modelos | Solo la versión final de cada uno. Sin variantes de torreta ni las 10 murallas. |
| Q4 | Fábrica | La fábrica completa de CV2, viva y en bucle, separada de la batalla por la muralla. |
| Q5 | VFX | Todos: tiempo real, flipbooks de artillería, rayo láser y singularidad como clímax. |
| Q6 | Vistas | Una sola vista 3D. |
| Q7 | Interfaz | Barra inferior, chips flotantes (`FRK-01`, `12 steel`…) y ficha de unidad. Sin HUD de juego. |
| Q8 | Ubicación | `Prototypes/Demo-Tecnica/` en la rama `Campaign-V2`, reutilizando `paquetes/vista-3d/cv2` sin las reglas. |
| Q9, Q26, Q31 | Plataforma | Escritorio. Referencia: **MacBook Air 16 GB, Chrome**, densidad de píxeles limitada a 1,5 y sombras de 2048 px. En móvil basta con que abra. |
| Q10 | Motor | **Guion propio**: línea de tiempo determinista de sucesos con la forma del protocolo (`{ paso, tipo, unidad?, datos? }`), que las recetas de `paquetes/vfx` ya leen. |
| Q11 | Bandos | Defensa: torreta de observación, T1, VEH, WHL, rayo y singularidad; el transporte, en la fábrica. Ataque: **araña**, **oruga** (minitanque), **drones** y **tanque a distancia**. Fuera, el escarabajo. |
| Q12 | Material | Miniaturas pintadas sobre maqueta de papel, unidas por la misma luz, sombras de contacto y AO. |
| Q13 | Técnica de VFX | Humo, fuego y explosiones: flipbooks horneados. Rayo y singularidad: shaders en tiempo real. Destello, chispas, onda y quemadura: capas en tiempo real. |
| Q14 | Destrucción | Enemigos rotos por piezas (lógica de `destruccion-piezas`). La muralla solo recibe quemaduras. **Siguiente iteración:** muralla de vóxeles (`muralla-voxeles`/`muralla-tension`). |
| Q15 | Ambiente | Atardecer obligatorio. **Noche** elegible (no es un ciclo) y lo primero que se recorta si sube el riesgo o el gasto. |
| Q16 | Cámara | Cinematográfica, guiada por el guion. Se pasa a cámara libre con un gesto y se puede quedar ahí; un botón vuelve al guion. |
| Q17 | Vocabulario | `parametros.json` + `planos.json`. En la demo: panel Vocabulario, modo «señalar» y botón «copiar cambios». Glosario HTML en `docs/salidas/`. |
| Q18, Q24 | Reparto | Claude: motor, integración, guion técnico, shaders del rayo y la singularidad, y Vocabulario. **Astra**: todo lo de Blender (GLB de los `.blend`, 3 unidades nuevas y flipbooks) y la **dirección de arte**, con libertad creativa. |
| Q30 | Frontera | **El Vocabulario es la frontera.** Astra dirige el arte editando `parametros.json` y `planos.json` y entregando assets; no toca el código del motor. Si le falta un parámetro, lo pide en su entrega. |
| Q22 | Animación | Por código sobre los pivotes con nombre de los `.blend`. Sin el solver de `exportador-rig`. El transporte usa su ciclo horneado. |
| Q21 | Maqueta | Entera: 16 trozos, las 1296 colocaciones del kit (instanciadas), muralla en «J» y canto. La batalla ocurre alrededor de la puerta. |
| Q27 | Identidad | Interfaz **de papel** (recortes de cartulina crema, tinta oscura) con nombre propio: «Code Battle · Maqueta». |
| Q28 | Audio | Ninguno en esta iteración. |

## 3. Reparto de modelos

| Id del Vocabulario | Origen | Estado de partida | Bando |
|---|---|---|---|
| `unidad.transporte` | `arte/blender/robots.blend` (`robot_transporte`) | Fuente; exportador sin usar | Fábrica |
| `unidad.arana` | `robots.blend` (`robot_arana`) | Fuente | Ataque |
| `unidad.veh` | `Prototypes/Campaign-V2/modelos/vehiculo_tubular.glb` | GLB en CV2 | Defensa |
| `unidad.whl` | `arte/blender/unidades_batalla.blend` (rueda kamikaze) | Fuente; «no exporta GLB» | Defensa |
| `unidad.torreta` | `Prototypes/Campaign-V2/modelos/torreta_observacion.glb` | GLB con rig en CV2 | Defensa |
| `unidad.t1` | `Prototypes/Campaign-V2/modelos/t1.glb` | GLB en CV2 | Defensa |
| `unidad.oruga` | **Nuevo** (Astra). Despiece base en `paquetes/reglas-campaign-v2/danio/vehiculos.js` | — | Ataque |
| `unidad.dron` | **Nuevo** (Astra). Hoy es un bloque en War | — | Ataque |
| `unidad.tanque` | **Nuevo** (Astra), tanque a distancia. No existe | — | Ataque |
| `decorado.*` | `arte/blender/papercraft/glb/kit/` (10 piezas) | GLB | — |
| `muralla.tramo`, `muralla.nudo`, `muralla.torreon` | `papercraft/glb/muralla/opcion-03-*`, `opcion-07-nudo` | GLB | — |
| `maqueta.terreno-F-C` | `papercraft/glb/mapa/` (16) | GLB | — |
| `fabrica.*` | Máquinas de CV2 (`paquetes/vista-3d/cv2/fabrica.js`) | En uso | Fábrica |

## 4. Guion (~3 min en bucle)

| Tramo | Tiempo | Plano | Qué pasa | Qué luce |
|---|---|---|---|---|
| `tramo.llegada` | 0:00–0:20 | Diorama → fábrica | La fábrica produce y el transporte lleva munición a la torreta | Maqueta, kit, robots |
| `tramo.tierra` | 0:20–0:50 | Muralla y vado | Orugas y arañas por tierra; disparan la torreta y el T1 | Estelas, impactos en tierra, oruga rota en piezas |
| `tramo.cielo` | 0:50–1:20 | Cielo del frente | Enjambre de drones | Explosiones aéreas, barrido del rayo |
| `tramo.asedio` | 1:20–1:50 | Muralla bajo fuego | Los tanques bombardean desde lejos; sale el VEH y la WHL se lanza contra ellos | Incendio, quemaduras, misiles del VEH, estallido de la WHL |
| `tramo.climax` | 1:50–2:30 | Clímax | Oleada final; la singularidad carga el piso y la devora | Lichtenberg, lente, espaguetificación |
| `tramo.calma` | 2:30–3:00 | Retirada al diorama | Humo y fuegos residuales | Cicatrices; vuelve al principio |

Los tiempos y planos viven en `planos.json` y los decide Astra (dirección de arte). Los sucesos de cada tramo los escribe Claude en el guion.

## 5. Porciones

★ = punto de revisión del autor.

| # | Porción | Quién | Entrega |
|---|---|---|---|
| 0 | Plan, brief de Astra, esqueleto de `parametros.json` y `planos.json` | Claude | Este documento, `BRIEF-ASTRA.md` y los dos JSON |
| 1 | **Escena fija**: página, interfaz de papel, maqueta entera, fábrica viva en bucle, todos los modelos disponibles posados, atardecer, «señalar» y panel Vocabulario | Claude | Página abierta ★ |
| 2 | GLB de los `.blend` y de las 3 unidades nuevas, flipbooks de artillería y primera pasada de dirección de arte | Astra (en paralelo con 1 y 3) | Assets y JSON |
| 3 | **Guion y cámaras**: línea de tiempo, animación por pivotes y paso a cámara libre | Claude | ★ |
| 4 | VFX en tiempo real, destrucción por piezas y flipbooks integrados | Claude | — |
| 5 | **Rayo y singularidad** (shaders) | Claude | ★ |
| 6 | Ambiente de noche (opcional) | Claude + Astra | Se recorta si complica |
| 7 | Banco de pruebas, glosario HTML en `docs/salidas/` y una captura por plano | Claude | ★ final |

Cada porción la revisa el otro agente (`harness/REGLAS.md` §6). Los bucles de corrección tienen un tope de 3 rondas.

## 6. Aceptación

1. **Cero primitivas de reemplazo**: todo lo visible sale de un GLB.
2. **Pies en el suelo**: nada flota ni se hunde (raycast contra el terreno, tolerancia de 2 cm).
3. **Una sola luz de sol**: todo proyecta y recibe sombra.
4. **VFX bien ocluidos**: los tapan el terreno y la muralla, y las explosiones dejan una luz breve en el entorno.
5. **≥ 60 fps en `tramo.climax`** en el MacBook Air de referencia con `calidad.render = alta`; `media` existe por si se calienta.
6. **Consola sin errores ni avisos.**
7. **Una captura fija por plano**, comparable entre iteraciones.
8. **Todo tiene nombre**: «señalar» nunca responde «desconocido».

## 7. Vocabulario

- **Claves con puntos**, que son a la vez el nombre en el código, en el panel y en el feedback: `luz.sol.altura`, `vfx.explosion-tierra.escala`, `unidad.arana.velocidad`.
- **`parametros.json`**: cada término lleva `valor`, `describe` y, cuando aplica, `unidad`, `rango` u `opciones`. El bloque `ambientes` redefine valores por ambiente (`atardecer`, `noche`).
- **`planos.json`**: tramos del guion y su plano de cámara.
- **«Copiar cambios»** genera líneas como `luz.sol.intensidad: 2,2 → 2,8`, listas para pegar en el feedback.
- **«Señalar»**: cada objeto de la escena guarda su clave (`userData.vocabulario`).

## 8. Riesgos

- **Escala.** La maqueta mide 400 m y una casilla es 1 m, así que en el plano de diorama las unidades son puntos. Los planos cercanos y los chips resuelven la lectura. No se reescala el mapa.
- **Blender en la nube.** Hay que instalar Blender 5.2 (~400 MB) en cada sesión de Astra, y los flipbooks tardan unas 1,5 h de CPU (`arte/blender/vfx/README.md`).
- **Peso.** Los atlas de flipbook pesan varios MB cada uno. Presupuesto inicial: 40 MB en total para la demo; se revisa en la porción 4.
- **Rendimiento en el Air.** Sombras, partículas y la lente de la singularidad juntas en el clímax son lo más caro. Primero se recorta `calidad.render`, luego la noche.

## 9. Siguiente iteración (fuera de esta)

Muralla de vóxeles con daño real, audio, escarabajo y variantes, y la integración en Campaign-V2 de lo que funcione aquí.
