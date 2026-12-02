# Plan 243
1. `src/utils/barraPestanas.js`: añadir `escalaEtiquetaPestanas`, que reutiliza `pestanasSoloIcono` para comprobar si cabe con cada escala candidata.
2. `BarraNavegacionInferior.jsx`: quitar `soloIcono` y `styles.botonSoloIcono`, pintar siempre el Text con `maxFontSizeMultiplier={escalaEtiqueta}` y `numberOfLines={1}`.
3. Tests: actualizar `barraPestanas.test.js` (los casos de solo icono pasan a tener nombre) y añadir CA-1 al test nuevo.
