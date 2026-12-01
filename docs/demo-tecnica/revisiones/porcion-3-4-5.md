# Revisión · Demo Técnica · Porciones 3–5

## Hallazgos

### R1 · El brillo del Lichtenberg se vuelve negativo al colapsar
- **Archivo:** `Prototypes/Demo-Tecnica/js/singularidad.js:199`
- **Defecto:** después de `tFin`, la expresión resta `.8` cuando el brillo ya cayó a cero. Entre `tFin` y `tFin + 1`, el shader recibe brillo `-0.8` y la luz local recibe intensidad negativa.
- **Escenario:** al avanzar o saltar a 141–142 s, durante el destello final, las ramas pueden oscurecer la escena y la luz de la singularidad resta iluminación.
- **Arreglo propuesto:** limitar el brillo a cero después de `tForma` y no restar `.8` tras `tFin`; el destello final ya tiene su propio término de luz.

Sin defectos reales encontrados en determinismo del guion, actores, fugas de recursos, protocolo y DT, rendimiento visible en `actualizar(t)`, disparos a unidades muertas ni integración/carreras de `montarVFX`.

Verificación ejecutada: `node pruebas/demo-tecnica-motor.mjs`, `node pruebas/demo-tecnica-guion.mjs` y `node pruebas/demo-tecnica-vfx.mjs` (las tres pasan).

## Decisión del autor

- **R1 · corregido.** Se quita el término `-.8` tras `tFin`: el brillo del Lichtenberg queda acotado en [0, 1] y la luz nunca es negativa. El destello final ya lleva su propio término de luz.
