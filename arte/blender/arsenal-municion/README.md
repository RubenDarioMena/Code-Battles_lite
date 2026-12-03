# Arsenal por munición · propuesta de torretas y robots

3 de diciembre de 2026 · rama `assets-3d` · diseño tentativo para elegir, no integrado en ningún juego.

Ocho modelos nuevos: cuatro torretas y cuatro robots. La regla del set es que **la forma sale de la munición**. Cada
arma enseña lo que dispara sin necesidad de etiqueta: dónde guarda la munición, cómo la carga o la enfría y por dónde
sale. Todos encajan con las unidades actuales (transporte, araña, oruga, tanque, dron de la demo técnica) porque usan
las mismas primitivas de `arte/blender/robots.py`, la misma paleta y la misma escala de juguete.

- **Visor 3D:** [`docs/salidas/2026-12-03-arsenal-municion.html`](../../../docs/salidas/2026-12-03-arsenal-municion.html).
  Incluye girar y acercar, «Ver todos», bando defensa o ataque, la escala del T1 y «Disparar», que lanza el efecto
  propio de cada munición.
- **Foto de familia:** [`previas/familia.jpg`](previas/familia.jpg). La versión de ataque está en
  [`previas/familia-ataque.jpg`](previas/familia-ataque.jpg). A la izquierda aparecen el transporte y la oruga de la demo
  como referencia.
- **Punto de partida:** [`referencias/demo-tecnica-2026-12-03.jpg`](referencias/demo-tecnica-2026-12-03.jpg), con
  capturas de la demo técnica (`Campaign-V2`, `Prototypes/Demo-Tecnica/`) en el guion y de cerca.

## Los ocho

| Modelo | Munición | Locomoción | Qué delata la munición | Triángulos |
|---|---|---|---|---:|
| [`torreta_metralla`](previas/torreta_metralla.jpg) | Balística | Zócalo | La cinta de cartuchos de latón va a la vista desde la caja hasta el cajón. Los seis tubos de un tambor giratorio indican ráfaga, y la ventana de expulsión suelta vainas. Es la única arma sin luz. | 7.640 |
| [`torreta_prisma`](previas/torreta_prisma.jpg) | Láser | Zócalo | No tiene cargador. Lleva un radiador de aletas en la mitad trasera porque se calienta. El cristal de rubí, dentro de su cámara de vidrio, es la fuente del color, y los anillos de enfoque se estrechan hasta la lente. | 7.212 |
| [`torreta_tesla`](previas/torreta_tesla.jpg) | Rayos | Zócalo | No apunta: el arco salta. No tiene cañón ni elevación. Los condensadores cargan, los aisladores de cerámica aíslan y la bobina de cobre eleva la carga hasta el toroide con púas. Es hermana de la esfera eléctrica. | 9.620 |
| [`torreta_riel`](previas/torreta_riel.jpg) | Electromagnética | Zócalo | Los rieles abiertos dejan ver el canal cian; no hay tubo. Cinco aros de bobina marcan las etapas de aceleración. Los seis condensadores llevan anillo de carga y el peine de dardos de acero queda a la vista. | 7.848 |
| [`robot_corrosivo`](previas/robot_corrosivo.jpg) | Ácido | Cuatro patas | En los depósitos de vidrio se ve el nivel, que es la munición restante. La bomba con manómetro y las mangueras alimentan la boquilla de abanico, que gotea. Es bajo y ancho porque el líquido pesa. | 11.040 |
| [`robot_brasa`](previas/robot_brasa.jpg) | Fuego | Orugas | Las bombonas a presión, con franjas de peligro, dominan la silueta y comparten regulador. El arma es corta y lleva camisa de calor, llama piloto siempre encendida y hollín. | 8.860 |
| [`robot_salva`](previas/robot_salva.jpg) | Misiles | Seis ruedas | El lanzador tiene 3 × 3 celdas; las ojivas que asoman indican cuántos quedan. El radar giratorio los guía, lleva misiles de recambio en los costados y deflectores para el chorro. | 10.724 |
| [`robot_escarcha`](previas/robot_escarcha.jpg) | Criogénica | Aerodeslizador | Los termos aislados tienen visor de nivel. Hay hielo y carámbanos en las tapas y la boca, y un serpentín de refrigeración enroscado al cañón. Flota sobre aire frío, sin ruedas que se peguen al hielo. | 8.702 |

Medidas, pivotes y materiales con alfa de cada uno: `previas/<modelo>.json`.

## Reglas del set (para los modelos que vengan)

1. **Familia común.** Cuerpo `crema` con biseles, `grafito` en articulaciones y chasis, `goma` y luces emisivas
   pequeñas: la paleta de `robots.py` más latón, cobre, cerámica, escarcha y negro mate.
2. **Color de bando en `rol`.** Es el único material que el juego recolorea. Por defecto se usa el azul petróleo de la
   defensa (`#247E88`), y el ataque usa el bermellón de la demo (`#BC4635`). Los modelos no tienen otro color de bando.
3. **Firma de munición.** Cada munición tiene un color propio en un material `firma_<munición>`. Aparece siempre en el
   mismo sitio: la **franja** del arma, junto a la boca o la toma, y la **chapa hexagonal** del costado o del zócalo.
   Así se lee el tipo de munición de un vistazo en cualquier bando.

   | Munición | Firma | Material |
   |---|---|---|
   | Balística | latón `#D6A645` (casi sin brillo) | `firma_balistica` |
   | Láser | rubí `#FF2E4D` | `firma_laser` |
   | Rayos | azul eléctrico `#6FB6FF` | `firma_arco` |
   | Electromagnética | cian `#38F2FF` | `firma_electromagnetica` |
   | Ácido | verde ácido `#8DFF2A` | `firma_acido` |
   | Fuego | naranja llama `#FF7A1A` | `firma_fuego` |
   | Misiles | amarillo ojiva `#FFC21A` | `firma_misil` |
   | Criogénica | hielo `#AEEBFF` | `firma_criogenica` |

4. **Pivotes con nombre** para animar por código, como en la demo técnica. Todos los modelos tienen `giro` (guiñada) y
   `boca` (salida del disparo, con el frente en −Z de Three). Todos salvo Tesla tienen `elevacion`, porque Tesla no
   apunta. Los extras son `tambor` (gira sobre su −Z), `expulsion`, `cristal`, `electrodo`, `piloto`, `radar`,
   `plato`, `rotor_ventilador_i/d`, `pata_*` y `rodilla_*` del cuadrúpedo, `rueda_*`, `oruga_*`, `misil_ij` (las
   ojivas cargadas; se ocultan al disparar) y `termo_*` o `deposito_*`. El exportador falla si falta `giro`, `boca` o
   `elevacion`.
5. **Torretas sobre el zócalo común.** Es un octógono grafito con banda `rol`, tapa crema, pernos, corona y la chapa
   de munición delante. Mide 1,24 m de ancho, cabe en un torreón y hace que las cuatro torretas se lean como familia.
6. **Presupuesto.** Cada modelo tiene entre 7.000 y 11.000 triángulos, sin decimar, y el tope del exportador es
   12.000. Es del orden de las unidades de la demo técnica (≤ 8.000 tras decimar) y muy por debajo de la torreta de
   observación (51.000 en L0).
7. **Escala.** 1 m es una casilla. Los robots miden entre 1,5 y 1,9 m de largo, como la oruga, y las torretas entre
   1,1 y 1,7 m de alto. Los modelos miran a +Y en Blender (−Z en glTF/Three). Apoyan en z = 0, salvo Escarcha, que
   flota a 0,16 m.

## Regenerar

Desde la raíz del repositorio, con Blender 5.2:

```sh
B=blender   # o la ruta de Blender 5.2
"$B" -b --factory-startup --python-exit-code 1 --python arte/blender/arsenal-municion/exportar.py
"$B" -b --factory-startup --python-exit-code 1 --python arte/blender/arsenal-municion/familia.py -- --referencias Prototypes/Demo-Tecnica/modelos
"$B" -b --factory-startup --python-exit-code 1 --python arte/blender/arsenal-municion/familia.py -- --ataque --referencias Prototypes/Demo-Tecnica/modelos
```

- `exportar.py [--sin-previas] [modelo …]` escribe `glb/<modelo>.glb`, `previas/<modelo>.jpg`, `previas/mini/` (las
  miniaturas del visor) y `previas/<modelo>.json`.
- `--referencias` es opcional: añade los GLB de la demo técnica, que viven en `Campaign-V2`.
- Archivos:
  - `base.py`: paleta, vidrio, tornos, mangueras, bobinas, franjas de peligro, insignia y zócalo.
  - Un script por modelo.
  - `visor/efectos.js`: disparos y animación de reposo del visor.

## Límites

- Es diseño tentativo: sin reglas de juego, daños ni equilibrio, y ningún juego carga todavía estos GLB.
- Los efectos del visor son una maqueta en three.js para leer cada munición. No son los VFX finales: en la demo, el
  rayo y la singularidad usan shaders propios y las explosiones, flipbooks.
- No hay LOD ni rig `cbl-rig`: solo pivotes con nombre, que es lo que usa la demo técnica (decisión Q22).
- El vidrio usa mezcla alfa y en Three no ordena bien contra otro vidrio. Cada modelo tiene un solo grupo de vidrio
  a la vista.
