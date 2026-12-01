# Revisión · Campaign-V2 · sin commit

Veredicto: necesita cambios

## Hallazgos

### R1 · Un corte con transición de 0 s deja la cámara en NaN
- Gravedad: media
- Dónde: `Prototypes/Demo-Tecnica/js/camara.js:79`
- Esperado / observado: Con duración cero, el nuevo plano debe entrar en el mismo instante del corte. En ese instante `desde / transicion` es `0 / 0`. La interpolación escribe NaN en la posición y la orientación. Si el guion está en pausa, la cámara permanece inválida.
- Fundamento: `camara.transicion.duracion` admite 0, y la línea de tiempo permite entrar en el instante exacto de un plano.
- Cómo reproducirlo: Pausar, poner la duración a 0 y llevar la línea de tiempo a 9,0 s. Reproducido en Node con Three r180 y los planos actuales.
- Confianza: alta

### R2 · El primer arrastre o pellizco cambia a Libre pero pierde el gesto
- Gravedad: media
- Dónde: `Prototypes/Demo-Tecnica/js/camara.js:48`, `:57`
- Esperado / observado: El gesto que toma el control debe poder mover o acercar la cámara. OrbitControls recibe los `pointerdown` deshabilitado y sale antes de capturar los punteros. Cuando el motor lo habilita al detectar movimiento, ese contacto ya no se puede usar para arrastrar ni pellizcar. La primera rueda también llega al control deshabilitado, antes del manejador que cambia de modo.
- Fundamento: PLAN Q16. Además, al activar OrbitControls se aplican sus límites inmediatamente. En el plano de cielo el cambio por sí solo desplaza la cámara unos 4 m.
- Cómo reproducirlo: En Guion, situarse en 53 s y arrastrar sin levantar el dedo. La barra indica Libre y la cámara no responde al resto del arrastre. Reproducido con eventos táctiles sintéticos y OrbitControls r180 en Node.
- Confianza: alta

### R3 · El plano «sigue» coloca la cámara delante de la WHL
- Gravedad: media
- Dónde: `Prototypes/Demo-Tecnica/js/camara.js:26`
- Esperado / observado: La cámara de seguimiento se debe colocar detrás según el rumbo. `Object3D.getWorldDirection()` devuelve el +Z de la unidad y el montaje declara −Z como frente local. Restar la dirección coloca la cámara por delante, mirando el vehículo de frente.
- Fundamento: Convención de modelos en `Prototypes/Demo-Tecnica/escena.json:3` y `distancia` del plano `plano.seguir-whl` en `planos.json:42`.
- Cómo reproducirlo: Ir a 105 s con la WHL posada. En Node, con su giro de −1,46 rad, el desplazamiento de cámara proyectado sobre el frente real da +4,2 m.
- Confianza: alta

### R4 · El campo numérico aplica valores que contradicen el deslizador
- Gravedad: media
- Dónde: `Prototypes/Demo-Tecnica/js/panel.js:41`
- Esperado / observado: Ambos controles deben representar el mismo valor y respetar `rango`. El campo numérico asigna su texto al deslizador, que lo acota o redondea, y luego aplica al motor el número original. Vaciar el campo además aplica 0. Los campos vectoriales también convierten componentes vacíos en 0. Hay valores iniciales que ya discrepan por el paso calculado, como 2,75 en el deslizador de intensidad (paso de 0,04).
- Fundamento: PLAN §7. El rango forma parte de la definición del término y los cambios se aplican en caliente, aun si el campo está en estado inválido.
- Cómo reproducirlo: Escribir 20 como intensidad del sol y salir del campo. El deslizador muestra su máximo, 8, y el Vocabulario guarda 20. Vaciar el campo de exposición y salir aplica 0 pese al mínimo 0,2.
- Confianza: alta

### R5 · «Copiar cambios» pierde los decimales de parámetros válidos
- Gravedad: media
- Dónde: `Prototypes/Demo-Tecnica/js/vocabulario.js:7`
- Esperado / observado: El texto debe permitir comunicar el ajuste aplicado. El formateo redondea a tres decimales incluso para parámetros cuya resolución es mayor. Afecta a números y componentes de vectores.
- Fundamento: PLAN §7 pide líneas listas para pegar en el feedback. La densidad de niebla parte de 0,00065 y su deslizador admite pasos de 0,00005.
- Cómo reproducirlo: Cambiar `cielo.niebla.densidad` de 0,00065 a 0,00070 y copiar. Reproducido en Node: `cielo.niebla.densidad: 0,001 → 0,001`.
- Confianza: alta

### R6 · Cambiar de ambiente puede dejar cambios que coinciden con la base
- Gravedad: baja
- Dónde: `Prototypes/Demo-Tecnica/js/vocabulario.js:48`, `:63`
- Esperado / observado: Si un ajuste coincide con el valor del ambiente activo, el feedback de ese ambiente debería omitir esa línea. El contador y la copia usan todas las claves guardadas aunque la nueva base iguale el valor local.
- Fundamento: El propio motor descarta ajustes iguales a la base al editar y la suite comprueba esa propiedad. El caso se pierde al cambiar de ambiente. Se puede conservar el ajuste guardado aunque no se muestre como diferencia en ese ambiente.
- Cómo reproducirlo: En Atardecer, poner la intensidad del sol en 0,92 y cambiar a Noche. Reproducido en Node: la copia contiene `luz.sol.intensidad: 0,92 → 0,92` y se cuentan dos cambios.
- Confianza: alta

### R7 · «Señalar» puede mostrar el nombre del objeto que ya salió del puntero
- Gravedad: media
- Dónde: `Prototypes/Demo-Tecnica/js/app.js:224`, `Prototypes/Demo-Tecnica/js/senalar.js:27`
- Esperado / observado: La pista debe corresponder a lo que queda bajo el cursor. Solo se recalcula en `pointermove`, así que queda obsoleta al moverse el guion o al hacer zoom sin mover el puntero. Incluso con movimiento, se lanza el rayo antes de renderizar y puede usar matrices de cámara u objetos del cuadro anterior. Al salir del lienzo se oculta la pista, pero una consulta pendiente puede volver a mostrarla.
- Fundamento: PLAN §6.8 y §7. La identificación debe seguir el objeto visible que se señala.
- Cómo reproducirlo: Señalar una unidad justo antes de un travelling y dejar quieto el cursor. En Node con Three r180, un rayo al centro después de girar la cámara pero antes de actualizar su matriz conserva el objeto anterior. También se reprodujo que la pista reaparece al emitir `pointermove` y `pointerleave` antes de `actualizar()`.
- Confianza: alta

### R8 · «Señalar» abre un Vocabulario vacío para objetos con clave válida
- Gravedad: media
- Dónde: `Prototypes/Demo-Tecnica/js/panel.js:131`, `Prototypes/Demo-Tecnica/js/app.js:89`
- Esperado / observado: Pulsar un objeto muestra su nombre y lleva a una entrada pertinente del panel, o deja clara la ausencia de parámetros. Si no hay fila exacta ni descendientes, la apertura automática coloca la clave en el filtro y oculta todos los grupos sin mensaje. El contrato usa claves de objeto válidas que no siempre son términos ajustables.
- Fundamento: PLAN Q17 y §6.8, CONTRATO §3 y §5. `unidad.t1` y `unidad.transporte` figuran como claves de modelos y carecen de fila o descendientes en los parámetros actuales.
- Cómo reproducirlo: Activar Señalar y pulsar el T1 posado. La ficha muestra `unidad.t1` y el Vocabulario se abre vacío con ese filtro.
- Confianza: alta

### R9 · Espacio activa Pausa desde cualquier botón y bloquea su acción
- Gravedad: media
- Dónde: `Prototypes/Demo-Tecnica/js/app.js:205`
- Esperado / observado: Espacio sobre un botón enfocado debe activarlo. El manejador global llama a `preventDefault()` y alterna la pausa aunque el foco esté en un botón diferente o en el resumen de un grupo.
- Fundamento: Activación nativa por teclado de `button` y `summary`. El filtro del atajo solo contempla campos de entrada.
- Cómo reproducirlo: Enfocar «Vocabulario», «Señalar» o «Copiar cambios» con Tab y pulsar Espacio. Cambia la pausa y el control enfocado no actúa.
- Confianza: alta

### R10 · Selectores, colores y casillas del Vocabulario carecen de nombre accesible
- Gravedad: baja
- Dónde: `Prototypes/Demo-Tecnica/js/panel.js:16`, `:75`, `Prototypes/Demo-Tecnica/index.html:38`
- Esperado / observado: El nombre del término debe acompañar al control al recibir foco. El `label` se inserta como hermano del control, sin `for`, y varias ramas tampoco añaden `aria-label`. La búsqueda solo tiene placeholder.
- Fundamento: Asociación de etiquetas con controles de formulario, incluidos los que escogen el ambiente o el preset.
- Cómo reproducirlo: Inspeccionar el nombre accesible de `ambiente.activo`, `guion.bucle` o `luz.sol.color` en el panel. La etiqueta visible queda desvinculada del campo.
- Confianza: alta

### R11 · El bucle repite trabajo aunque el cuadro permanezca estático
- Gravedad: baja
- Dónde: `Prototypes/Demo-Tecnica/js/app.js:139`, `:220`, `Prototypes/Demo-Tecnica/js/senalar.js:54`
- Esperado / observado: Con el guion en pausa y la cámara quieta, el motor sigue renderizando con sombras activas, proyectando chips y escribiendo el reloj y la línea de tiempo en cada cuadro. Al mover el cursor en modo Señalar, también reemplaza el nodo de la pista aun si la clave se conserva.
- Fundamento: PLAN §6.5. Las proyecciones y cambios de DOM pueden depender de cambios reales de la vista o del texto. El coste en fps queda por medir en el equipo de referencia.
- Cómo reproducirlo: Pausar en un plano cercano con chips y dejar la cámara en Guion. El contador sigue registrando renders y el bucle sigue escribiendo el mismo reloj. Desplazar el puntero por un objeto con una misma clave recrea el contenido de la pista.
- Confianza: alta

### R12 · Editar cualquier término vuelve a dimensionar el framebuffer dos veces
- Gravedad: baja
- Dónde: `Prototypes/Demo-Tecnica/js/app.js:106`, `:126`
- Esperado / observado: Cambiar luminancia, título o color debería preservar el tamaño del buffer. Cada edición llama a `renderer.setPixelRatio()`, que en r180 ejecuta `setSize()`, y después a `redimensionar()`, que ejecuta otro `setSize()`. Ocurre en cada evento `input` de un deslizador.
- Fundamento: Las dos llamadas escriben las dimensiones del canvas aun con un tamaño idéntico y también se recalcula la proyección. El trabajo es ajeno al parámetro editado.
- Cómo reproducirlo: Arrastrar el deslizador de exposición con el guion en pausa e inspeccionar las llamadas a `renderer.setSize`. Se producen dos por aviso del Vocabulario con la ventana del mismo tamaño.
- Confianza: alta

### R13 · Al terminar sin bucle, el control todavía ofrece Pausa
- Gravedad: baja
- Dónde: `Prototypes/Demo-Tecnica/js/guion.js:25`, `Prototypes/Demo-Tecnica/js/app.js:175`
- Esperado / observado: Al llegar al final sin bucle, el icono y el nombre del botón deben reflejar que el guion se ha detenido. `avanzar()` cambia `pausado` directamente y el botón solo se actualiza en el manejador de pausa. Volver a pulsar en 180 s reactiva el guion un cuadro, que lo vuelve a detener.
- Fundamento: Controles de pausa y reproducción, PLAN Q1.
- Cómo reproducirlo: Desactivar `guion.bucle`, buscar 179 s y esperar. El reloj para en 3:00 y el botón conserva el símbolo y el nombre «Pausa».
- Confianza: alta

### R14 · El preset Media no reduce el coste de sombras en el motor
- Gravedad: media
- Dónde: `Prototypes/Demo-Tecnica/js/app.js:106`
- Esperado / observado: Elegir Media debe bajar el coste de sombras. El motor configura la densidad y el mapa con sus valores individuales y nunca consulta `calidad.render`. El selector se guarda, se cuenta y se copia aunque aplicar Media no cambie la configuración que usa el renderer.
- Fundamento: PLAN §6.5 y §8, y descripción de `calidad.render` en `parametros.json:5`. Las partículas y la lente corresponden a porciones posteriores. Las sombras son el coste de la escena fija que este motor ya configura.
- Cómo reproducirlo: Con el tamaño de sombras por defecto, cambiar Alta a Media. La rama que modifica el mapa no se ejecuta porque `calidad.sombras.tamano` sigue en 2048.
- Confianza: alta

## Preguntas de especificación

- ¿Los ajustes de Vocabulario deben aplicarse a todos los ambientes o conservarse por ambiente? El motor guarda un solo valor local por clave que prevalece al cambiar de ambiente. R6 se reproduce con ese comportamiento.

## Fuera del cambio (ya existía)

- El índice de bugs recoge BUG-0001 para el encuadre inicial de Campaign-V2. Es otra pantalla y no corresponde a los casos de cámara de esta demo.

## Verificación

- Pasaron `node pruebas/demo-tecnica-motor.mjs` y `node --check` en los siete módulos del alcance. La suite cubre Vocabulario y reloj de guion en Node. El aviso de Node sobre módulos ES sin tipo declarado sale durante esa ejecución.
- Reproducciones adicionales en Node con los datos actuales, Three r180 y eventos sintéticos. Los casos de controles HTML se revisaron por lectura. Quedaron pendientes navegador, móvil físico, capturas y mediciones de fps.
- En `docs/pantallas/` solo hay spec del editor, una pantalla distinta. Se usaron PLAN y CONTRATO para esta demo. Los nueve archivos revisados son nuevos y están sin seguimiento, por lo que se leyeron completos. Se consultaron los JSON como datos de entrada. La implementación de `js/escena/` y `js/fabrica-viva.js` quedó fuera del alcance.

## Decisión del autor

Claude, 30 de noviembre de 2026 (sin commit todavía):

- **R1 corregido**: con transición 0 el plano entra entero (`k = 1`).
- **R2 corregido**: la órbita se prepara en fase de captura del `pointerdown`/`wheel`, antes que OrbitControls, así que el mismo gesto mueve la cámara; un toque sin arrastre la devuelve al guion. Inclinación ampliada a casi 180° para que pasar a libre desde un plano que mira al cielo no salte.
- **R3 corregido**: la cámara de seguimiento se coloca en el +Z del mundo de la unidad (su espalda; el frente es −Z).
- **R4 corregido**: el campo numérico acota al rango y descarta valores vacíos o no finitos (también en vectores); deslizador con paso fino.
- **R5 corregido**: hasta 6 cifras significativas en «copiar cambios».
- **R6 corregido**: contador, marca y copia ignoran ajustes iguales a la base del ambiente activo (el ajuste se conserva).
- **R7 corregido**: la pista se recalcula después de dibujar, con el puntero quieto cada 100 ms; `pointerleave` cancela la consulta pendiente.
- **R8 corregido**: una clave sin término propio muestra su grupo y la ficha lo explica.
- **R9 corregido**: los atajos no actúan con el foco en botones, resúmenes, enlaces ni campos.
- **R10 corregido**: `aria-label` con la clave en todos los controles del panel.
- **R11 corregido**: el bucle solo dibuja si avanza el guion, se mueve la cámara o algo pide cuadro; DOM solo cuando cambia el texto.
- **R12 corregido**: `setPixelRatio`/`setSize` solo si cambian.
- **R13 corregido**: suceso `fin` del guion actualiza el botón; reproducir al final empieza de nuevo.
- **R14 corregido**: `calidad.render = media` recorta sombras a 1024 y densidad a 1 (valores efectivos que también recibe el montaje); la lente de la singularidad baja a media resolución.
- **Pregunta de especificación**: los ajustes son globales a todos los ambientes. Queda como pregunta al usuario.
