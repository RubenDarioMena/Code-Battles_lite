# Code Battle Lite · La sexta carcasa

En la portada elige Campaign. La partida sigue F1–F5 y después B1–B5. **Ensayo F3** abre un guardado separado con cinco placas. El botón para probar la muralla aparece al superar la meta. Las plantillas son ejercicios. «Ver solución» permite consultar un ejemplo sin reemplazar el código.

## Probar

- Con un servidor estático desde la raíz, abre `/Prototypes/Sexta/` o `/Prototypes/Sexta/?ensayo=1`. Añade `lang=en` para el catálogo de campaña inglés. Algunos controles heredados siguen en español.
- Para generar un archivo sin servidor, ejecuta `node scripts/sexta-portatil.mjs ruta-de-salida.html`. Conserva las bibliotecas locales y los nueve modelos. Requiere un navegador moderno con import maps. El almacenamiento de las páginas file depende del navegador y de la ruta. Guarda una copia de tus programas antes de cambiar de navegador o mover el archivo.
- `node pruebas/sexta.mjs` ejecuta la campaña en ambos lenguajes y comprueba masa, duración, repetición y construcción de la planta 3D sin GPU.

## Qué hace el programa

El intérprete de trunk entrega órdenes con await. El reloj avanza 50 ms por paso. La velocidad visual solo cambia el número de pasos por cuadro. Reintentar usa los programas actuales y reconstruye el inicio de la misión con la misma semilla.

| Orden | Resultado |
| --- | --- |
| `await feed()` | Alimenta la prensa y retira el domo. |
| `await supply("steel")` o `await supply("polymer")` | Entrega una unidad a la mezcladora. |
| `await cut("saw", "recycle", "stock")` | Transporta una placa, forma el domo, corta, guarda la carcasa y retira el recorte. Alternativas `laser`, `none` o `store`, y `backup` en F5. |
| `count("out","shell")` | Lee el inventario de un puesto. |
| `autoTarget()` o `auto_target()` | Devuelve una muestra con id, hp, age y confidence, o ningún dato. Consultar otra vez no adelanta el sensor. |
| `await guard(t.id, t.hp)` | Consume una o dos cargas de defensa. |
| `await wait(0.1)` | Cede dos pasos. |

Cada carcasa entregada suma un punto de muralla. El metal recuperado en defensa aporta créditos cada 12 kg. Swarm compara el nivel de un prototipo con el del equipo actual antes de gastar. Los beneficios se aplican al iniciar un intento. Los costes, la resistencia y los porcentajes de desgaste son valores provisionales para jugar y ajustar.

## Integración

La base es trunk 6330c0e. La carpeta r8 adapta las ventanas y los mosaicos de 9619636 a paneles persistentes. El motor, las máquinas, los terrenos y los vehículos proceden de 412867b. La defensa usa reglas propias en lugar del guion de la demo. Los programas previos de War y Factory conservan sus entradas originales. Esta campaña usa su propia API.

Los guardados locales v1 están separados por campaña y ensayo. Al avanzar se conservan los totales de producción, materiales, programas por misión y unidad, proyectos y logros. Cada misión recibe su lote de trabajo. No se guarda el transporte en curso ni se restaura la pila del intérprete a mitad de un intento.
