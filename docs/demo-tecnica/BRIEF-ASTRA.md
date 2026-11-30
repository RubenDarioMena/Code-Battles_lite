# Brief para Astra · Demo técnica «Code Battle · Maqueta»

Lo redacta Claude a partir del grill del 30 de noviembre de 2026. El plan completo está en [`PLAN.md`](PLAN.md); de él solo necesitas las secciones 2 a 4 y 6.

## 1. Contexto en cuatro líneas

Code Battle Lite es un juego de programación. Esta iteración **no toca el juego**: es una demo técnica en Three.js r180, una batalla con guion de unos 3 minutos sobre la maqueta papercraft entera. Su objetivo es ver todos los modelos y VFX bien integrados. Claude construye el motor y la integración. **Tú haces todo lo que pasa por Blender y llevas la dirección de arte, con libertad creativa.**

## 2. Qué lees (y nada más)

- `arte/blender/robots.py` y `arte/blender/unidades_batalla.py`: estética, paleta, pivotes y exportador.
- `arte/blender/vfx/README.md`: recetas y empaquetado de flipbooks.
- `arte/blender/papercraft/README.md`, `estudio.json` y `paleta.json`: luz y material del mapa.
- `paquetes/reglas-campaign-v2/danio/vehiculos.js`: despiece de la oruga blindada.
- `Prototypes/Demo-Tecnica/parametros.json` y `planos.json`: tu herramienta de dirección de arte.

No necesitas leer el código del juego ni el de la vista.

## 3. Entregables

### 3.1 GLB de los `.blend` existentes

Exporta a `Prototypes/Demo-Tecnica/modelos/` (un GLB por unidad):

| Archivo | Fuente | Nota |
|---|---|---|
| `transporte.glb` | `robot_transporte` en `robots.py` | Con su animación «ciclo» |
| `arana.glb` | `robot_arana` | Pivotes intactos; el ciclo es solo de reserva |
| `whl.glb` | Rueda kamikaze en `unidades_batalla.py` | Pivotes `aro`, `nucleo`, `iman_1/2`, `pata_X`, `rodilla_X` |

La torreta, el T1 y el VEH ya están en GLB en `Prototypes/Campaign-V2/modelos/`. No los rehagas.

### 3.2 Tres unidades nuevas (un solo intento, sin rondas de corrección)

Hoy son bloques o no existen. Interprétalas con libertad dentro de la estética de `robots.py`: «fábrica de juguete», biseles generosos, paleta `PALETA`/`EMISIVOS`, luces como material emisivo y nunca como lámpara. Son **el bando atacante**, así que se tienen que distinguir de la defensa a primera vista. El color de bando es tuyo; propónlo en `parametros.json` (`bando.ataque.color`).

| Archivo | Unidad | Pistas | Pivotes mínimos |
|---|---|---|---|
| `oruga.glb` | Oruga o minitanque, por tierra, lenta y blindada | Parte del despiece de `vehiculos.js` (proa, centro, popa, orugas, motor, arma, electrónica; unos 2 × 1,3 m). **Cada componente debe ser un objeto propio con el mismo `id`**: la destrucción por piezas los suelta por separado | `arma` (giro Z), `oruga_i`, `oruga_d` |
| `dron.glb` | Dron de enjambre, vuela a unos 2,5 m | Pequeño (≤ 0,6 m) y legible desde lejos. Salen muchos a la vez: **≤ 2 000 triángulos** | `rotor_N` (giro) |
| `tanque.glb` | Tanque a distancia: bombardea la muralla desde lejos | Cañón largo o mortero; tiene que leerse como «dispara desde muy lejos» | `torreta` (giro Z), `elevacion` (giro X), `boca` (Empty en la salida del proyectil) |

### 3.3 Flipbooks de artillería

Con `arte/blender/vfx/explosion.py` y `empaquetar.py`, genera los atlas y su JSON en `Prototypes/Demo-Tecnica/vfx/`:

- `explosion-tierra`
- `explosion-aerea`
- `incendio`
- `estela`

Puedes ajustar las recetas. Si hornearlo todo excede el tiempo de la sesión, prioriza en ese orden y deja anotado lo pendiente.

El rayo y la singularidad **no** se hornean: Claude los hace como shaders. Tú decides su aspecto mediante sus parámetros (`vfx.rayo.*` y `vfx.singularidad.*`), partiendo de `rayo_config.json` y `singularidad_config.json`.

### 3.4 Dirección de arte

Edita **solo** `parametros.json` y `planos.json`:

- La luz y los dos ambientes: `atardecer`, obligatorio, y `noche`, opcional.
- Los planos de cámara y los tiempos de cada tramo.
- La composición del diorama.
- Los colores de bando y la escala o intensidad de cada VFX.

No toques código del motor. Si necesitas un control que no existe, pídelo en tu entrega con un nombre de clave propuesto y una línea de qué hace.

## 4. Convenciones (obligatorias)

- **Escala:** 1 m = 1 casilla. Cada modelo centrado en el origen, apoyado en z = 0 y mirando a +Y de Blender (−Z en glTF).
- **Pivotes:** Empties con nombre fijo. Exporta con los nodos y sus nombres intactos, que son la API con la que Claude anima por código.
- **Materiales:** los nombres de la paleta (`crema`, `rol`, `grafito`…). El color de rol o bando va en un material llamado `rol`, para que el juego lo recoloree.
- **Presupuesto:** ≤ 8 000 triángulos por unidad (dron ≤ 2 000), sin texturas salvo pantallas. Si hay LOD, sufijos `_L0`/`_L1`.
- **Blender:** 5.2 oficial (instalación en `arte/blender/vfx/README.md`). Los scripts deben regenerar cada entrega sin ventana: `blender -b --factory-startup --python <script> -- <carpeta>`.

## 5. Cómo entregas

1. Scripts nuevos en `arte/blender/demo-tecnica/`, uno por unidad, más el exportador.
2. Assets en `Prototypes/Demo-Tecnica/modelos/` y `Prototypes/Demo-Tecnica/vfx/`.
3. Una previa por unidad (render 3/4 y lista de pivotes) en `arte/blender/demo-tecnica/previas/`.
4. `docs/demo-tecnica/ENTREGA-ASTRA.md` con:
   - qué hiciste;
   - las decisiones de arte y por qué;
   - los triángulos por GLB;
   - los parámetros que pides;
   - lo que no terminaste.

Fuera de alcance: el código del motor y de la vista, el escarabajo, las variantes de torreta o muralla, la muralla de vóxeles y el audio.
