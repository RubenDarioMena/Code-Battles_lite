# Puerto de juego

El puerto conecta la interfaz R8 con un motor de juego que se puede cambiar. La interfaz no sabe qué juego hay debajo. Solo habla con `CB.sim` (la partida) y con `CB.juego` (escenario, programas y mapa). Para cambiar de juego se escribe otro adaptador; la interfaz no se toca.

| Motor | Archivo | Qué es |
|---|---|---|
| `guion` | `adaptador-guion.js` | La maqueta de B6: una simulación con guion (`comun/sim.js`) que no ejecuta programas. Es el motor por defecto. |
| `war` | `adaptador-war.js` + `adaptador-war.mjs` | El motor real de War (`paquetes/`). Usa los retos B1–B5 y ejecuta de verdad el programa en JS o Python que se escribe en la ventana de código. |

Elegir motor:
- Con la URL: `r8-hibrido/index.html?motor=war&variante=3#juego`.
- Con el selector de la barra de Juego, que guarda la elección y recarga la página.

## Contrato

### `CB.sim`: la partida

Estado en `sim.estado`:

| Campo | Qué es |
|---|---|
| `estado` | `parado`, `corriendo`, `pausa` o `fin` |
| `t`, `fin` | Tiempo actual y duración estimada, en segundos |
| `vel` | Velocidad: 0.25, 0.5, 1, 2 o 4 |
| `derribos`, `brechas` | Contadores |
| `linea` | Línea activa del programa |
| `lineas` | Opcional: línea activa por unidad, `{id: n}` |
| `eventos` | Lista de sucesos `{t, tipo: info\|aviso\|derribo\|error, txt, linea, u?}` |
| `unidades` | `{id: {vida, estado}}` |
| `resultado` | `{gano, titulo, resumen, causa, idea, linea}`, solo al terminar |
| `ejecuciones`, `arreglado` | Contadores de la maqueta |

Métodos:
- `on(fn(s, ev, motivo))`
- `iniciar`, `pausar`, `reanudar`, `alternar`, `detener`, `reintentar`
- `paso`, `mas`, `menos`, `velocidad(v)`
- `arreglar`: aplica la idea; es opcional según las capacidades.

Los motivos que se avisan incluyen `fin`, `reset`, `vel` y `programa`. La interfaz escucha con `CB.escuchar('sim', …)` y nunca guarda una referencia a `CB.sim` antes de que el puerto arranque.

### `CB.juego`: lo que el motor ofrece a la interfaz

```js
{
  id, nombre, sim,
  capacidades: { arreglar, paso, lenguajes: ['js', 'py', 'seudo'], ejecutaProgramas },
  escenario: {            // null = la interfaz se queda con los datos de la maqueta
    mision: { hito, titulo, texto, pista, metas: { derribos, brechas }, aprenderas },
    unidades,             // filas de «Unidades» y «Vida»
    maquinas,             // fichas de CB.planta; sustituyen al grupo 'combate'
    vigilables,           // { 'expresión': (s) => 'texto' } de la ventana Vigilar
    vigilar,              // expresiones vigiladas al empezar
    siguiente,            // { motor, variante, texto } o null; botón «Seguir» al ganar
  },
  programa(unidad, lang), ponerPrograma(unidad, lang, texto), restaurarPrograma?(unidad, lang),
  usarLenguaje(lang),
  mapa: { montar(el, { seleccion, elegir }) => { destruir } } | null,   // null = mapa de la maqueta
}
```

Qué hace el puerto con esto (`puerto.js`, función `instalar`):
- Vuelca el escenario en `CB.datos` y `CB.planta`.
- Marca `<html>` con `data-motor`, `data-motor-arreglar`, `data-motor-mapa` y `data-motor-lang-*`, para que el CSS esconda lo que el motor no ofrece.
- Pasa a `usarLenguaje` los cambios de lenguaje.

`CB.puerto.alListo(fn)` corre `fn(juego)` justo después de instalar el motor y antes de montar la interfaz.

## Añadir un motor

1. Crea un script clásico que llame a `CB.puerto.registrar('id', { nombre, variantes, crear })`.
   - `variantes`: lista de `{ valor, nombre }` para el selector.
   - `crear({ variante })`: puede ser `async` y devuelve el objeto `CB.juego`. Si falla, el puerto vuelve a la maqueta y lo avisa.
2. Cárgalo en `r8-hibrido/index.html` después de `puerto.js`.
3. Para no cargar el motor si no se elige, haz como `adaptador-war.js`: el registro es pequeño y el motor se importa con `import()` dentro de `crear`.

### Guía para el mapa de Campaign-V2

La rama `Campaign-V2` tiene la demo técnica (`Prototypes/Demo-Tecnica/`) y `paquetes/reglas-campaign-v2`. Un adaptador para ese mapa necesitaría:
- Un `sim` que envuelva su conductor, igual que `adaptador-war.mjs` envuelve el de War: un reloj que llama a `avanzar`, y sucesos y lecturas traducidos a `eventos`.
- Un `escenario` con sus unidades, máquinas y vigilables.
- `mapa.montar`, que dibuje su escena 3D dentro del elemento que da la interfaz y llame a `elegir([id])` al pulsar una unidad.

## Archivos

| Archivo | Qué hace |
|---|---|
| `puerto.js` | Registro, elección, arranque, instalación y selector |
| `adaptador-guion.js` | La maqueta como motor |
| `adaptador-war.js` | Registro ligero de War, con sus variantes |
| `adaptador-war.mjs` | Adapta el motor de War al contrato: reloj, sucesos, resultado y escenario |
| `motor-war.mjs` | Motor de War sin DOM: compone `paquetes/` y funciona en Node y en el navegador |
| `mapa-war.mjs` | Mapa 2D en canvas, leído de `war.escena` |
| `puerto.css` | Estilos del mapa propio y del selector; esconde lo que el motor no ofrece |
| `prueba-motor-war.mjs` | Prueba en Node del motor |

Prueba del motor:

```bash
node Prototypes/UI-prototype-1/puerto/prueba-motor-war.mjs
```
