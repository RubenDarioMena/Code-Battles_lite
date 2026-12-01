# Demo técnica · contrato motor ↔ escena

Reparto fijado por el usuario el 30 de noviembre de 2026 (precisa la tabla Q18 de [`PLAN.md`](PLAN.md)):

- **Astra (Codex, `gpt-6.2-astra`)**: todo el 3D — Blender (brief, §3) **y el montado de la escena en Three.js**: maqueta, decorado, muralla, materiales, luz, sombras, ambientes y posado de cada unidad.
- **Claude (con modelos ligeros de apoyo)**: el motor — página, interfaz de papel, bucle y calidad, guion y línea de tiempo, cámaras, fábrica viva, Vocabulario («señalar», panel, «copiar cambios») y, más adelante, VFX y shaders.

## 1. Quién escribe qué

| Ruta (en `Prototypes/Demo-Tecnica/`) | Dueño |
|---|---|
| `index.html`, `css/`, `js/*.js` (fuera de `js/escena/`) | Claude |
| `js/escena/**` | Astra |
| `escena.json` | Astra |
| `modelos/**`, `vfx/**` | Astra |
| `parametros.json`, `planos.json` | Astra. Claude no los edita mientras Astra trabaja: las claves que pida el motor van a `docs/demo-tecnica/CLAVES-MOTOR.md` y se fusionan al cerrar cada porción. |
| `arte/blender/demo-tecnica/**`, `docs/demo-tecnica/ENTREGA-ASTRA.md` | Astra |

Nadie toca `paquetes/`, `shared/` ni `Prototypes/Campaign-V2/` sin acordarlo. Ninguno hace commit ni push.

## 2. Coordenadas y unidades

- Metros de la maqueta: `[x este, y sur]`, origen en la esquina noroeste (`arte/blender/papercraft/mapa-ampliado.json`), 400 × 208 m.
- En Three: `(x, altura, y)`. Giro de `colocaciones.json`: `−giro` sobre Y.
- Three.js **r180** desde `shared/vendor/three-r180/` con import map (`three`, `three/addons/` → `shared/vendor/three-r180/`).
- Las rutas de datos y GLB se resuelven con la función `ruta(relativa)` que da el motor (en raw.githack los binarios se piden a raw.githubusercontent, como en `papercraft/visor/visor.js`).

## 3. API de `js/escena/montaje.js`

```js
export async function montarEscena({ THREE, renderer, escena, parametros, ruta, cargarGLB }) → {
  raiz,                 // THREE.Group ya añadido a `escena`
  sol,                  // DirectionalLight principal (única que proyecta sombra)
  anclas: {             // Group vacíos donde el motor cuelga lo suyo
    fabrica,            // origen de la fábrica de CV2 (antiguo origen [103, 22]); el motor monta dentro la fábrica viva
    vfx,                // para efectos
  },
  unidades,             // Map<id, Object3D>: una instancia posada por unidad de la escena (ids de escena.json, p. ej. "torreta-1")
  plantillas,           // Map<clave Vocabulario, () => Object3D>: clona una unidad nueva (para el guion: «unidad.arana», «unidad.dron»…)
  alturaEn(x, y),       // altura del terreno en metros (raycast o tabla); la usan el guion y «pies en el suelo»
  aplicar(parametros),  // reaplica luz, ambiente, materiales y colores al cambiar el Vocabulario (sin recargar)
  actualizar(dt, t),    // animación ambiental propia (viento del decorado…); dt y t en segundos
  medir(),              // { triangulos, mallas, instancias } para el panel de calidad
}
```

- `parametros` es un objeto plano `{ "luz.sol.intensidad": 2.2, … }` con los valores ya resueltos para el ambiente activo.
- `cargarGLB(rutaRelativa)` devuelve el `gltf` y comparte la carga entre instancias.
- **Todo** objeto visible lleva `userData.vocabulario` con su clave (`maqueta.terreno-1-2`, `decorado.pino-alto`, `muralla.tramo`, `unidad.oruga`, `fabrica.prensa`…). Los subobjetos con pivote llevan además `userData.pivote = '<nombre>'`.
- Pivotes: los Empties con nombre del GLB se conservan; el motor los busca con `getObjectByName`.
- Sin primitivas de reemplazo (aceptación 1). Si un GLB aún no existe, la unidad no se monta y `montarEscena` lo anota con `console.info`, no con error ni aviso.

## 4. `escena.json` (Astra)

Describe el montaje: trozos de terreno, kit (desde `colocaciones.json`), muralla en «J» (tramos, nudos, torreones), canto y fondo, posición y giro de la fábrica, y la pose inicial de cada unidad (`{ id, clave, x, y, giro, pose? }`). El formato lo decide Astra y lo documenta en la cabecera del propio JSON.

## 5. Lo que usa el motor de la escena

- `unidades` y `plantillas` para el guion (porción 3).
- `alturaEn` para mover unidades por el terreno.
- `anclas.fabrica` para la fábrica viva.
- `aplicar` para el panel Vocabulario.
- `userData.vocabulario` para «señalar».
