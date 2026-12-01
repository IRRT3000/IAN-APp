# Plan — Spec 153
1. Constante `REGLA_NUMEROS_CON_CIFRAS` en `src/utils/textoIA.js` (nuevo, solo el texto) para no repetir la frase.
2. Añadirla como regla numerada al final de las REGLAS en `construirPromptAnalisisSesion` (analisisSesion.js), `construirPromptExplicacionProgreso` (explicacionProgreso.js), `construirPromptExplicacionSemana` (explicacionSemana.js) y `construirPromptConsejo` (consejoDiario.js).
3. No tocar `construirPromptResumenDia`.
4. Tests `__tests__/spec153NumerosCifras.test.js`; `npm run gate`; MEMORY.md.

## Ajuste tras probar con la IA real
Con solo la regla, el modelo siguió escribiendo «diez repeticiones». Se añade: (a) un ejemplo bien/mal junto a la regla (`EJEMPLO_NUMEROS_CON_CIFRAS`) y (b) una red `cifrasEnTexto` en `textoIA.js` que convierte número con letra **seguido de una unidad** (repeticiones, series, kilos→kg, días, minutos…) a cifras, aplicada en `humanizarFechasEnRespuesta` (red general de `ejecutarConFailover`). No toca «un/uno/una» ni números sin unidad.
