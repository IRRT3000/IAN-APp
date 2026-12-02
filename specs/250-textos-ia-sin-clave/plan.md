# Plan 250
1. `src/utils/textosIA.js`: `TITULO_SIN_CLAVE_IA`, `MENSAJE_SIN_CLAVE_IA`, `NOTA_SIN_CLAVE_IA` y `SUFIJO_ACCESIBLE_SIN_CLAVE` (CA-1, CA-2). Se actualizan sus comentarios de ejemplo.
2. `nutricion/useExigirClave.js:16`: «Para que la IA lea la foto, actívala gratis en Configuración: solo necesitas una clave de Google.».
3. `NutricionView.jsx` ~1126: «Para analizar fotos con IA, actívala gratis en Configuración.».
4. `PanelConfiguracionLateral.jsx` ~894: el texto del CA-4.
5. Otros textos con «Gemini» (los respaldos «Gemini no respondió», «Analizando la foto con Gemini…») se anotan en tasks.md para otra spec; no se cambian aquí.
6. Tests: actualizar los que esperen los textos viejos (spec115, 116, 117, 124, nutricionSinClave y nutricionV2) y añadir `__tests__/spec250.test.js`.
