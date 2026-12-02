# Plan 236
1. `src/utils/focoRespaldo.js`: `enfocarPorEtiquetaDiferido(etiqueta, { esperas })`, como `enfocarPorIdDiferido` pero buscando `[aria-label="…"]` (con `CSS.escape` si existe).
2. `LiveModeModal.jsx`: `onSaltar` llama a `saltarDescanso()` y después, con la primera serie sin `hecha`, `enfocarPorEtiquetaDiferido('Serie N hecha')`.
3. `HojaRegistro.jsx` `alDeshacerAgua`: tras quitar, `enfocarPorEtiquetaDiferido('250 ml: sumar un vaso de agua')`.
4. Test en `spec234a236` (la función con un `document` simulado o jsdom si lo hay; y que se llama).
