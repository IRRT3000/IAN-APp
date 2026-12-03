# Tareas Spec 266
- [x] Prompt de foto: `fotoValida` y `motivoFoto` en la regla 7 y en el JSON (CA-1)
- [x] `JSON_INGREDIENTES` con `unidad` y constante `REGLA_UNIDAD` en los dos prompts (CA-4)
- [x] `interpretarComida` lanza `FOTO_NO_VALIDA` con el mensaje y el motivo (CA-2)
- [x] `analizarComidaPorTexto` con `temperature: 0` (CA-7)
- [x] `utils/ingredientes`: conservar `unidad: 'ml'` al sanear y al guardar; `unidadDe` y `nombreUnidad` (CA-5)
- [x] `ListaIngredientes`: unidad en el detalle, etiquetas accesibles, botones y título (CA-6)
- [x] `ModalAnalisisComida`: estado `sinComida`, «Cerrar» en lugar de «Analizar con IA», borrar el bloque de la Spec 070 y anuncio con unidad (CA-3, CA-6)
- [x] `ModalComidaManual`: anuncio con unidad (CA-6)
- [x] Tests `spec266` y ajuste de `analisisFotoYDescripcion.test.js` (CA-8)
- [ ] `npm run gate` una vez al final (pendiente: lo corre la sesión principal)

## Notas de la implementación
- Sin desviaciones del plan. Números de línea adaptados tras la Spec 265 (`interpretarComida` en `gemini.js:990`, la comida por texto con `temperature: 0` en `gemini.js:~1130`).
- `__tests__/spec266.test.js` nuevo (CA-1 a CA-7) y `analisisFotoYDescripcion.test.js` ajustado para rechazar con `FOTO_NO_VALIDA`.
- Tests relacionados en verde (14 suites, 176 tests): spec266, analisisFotoYDescripcion, spec255, comidaPorTexto, spec253, codigoBarrasUI, spec264, registrarYSaltar, spec113, spec256, limiteDescripcionComida, spec122BuscarPlato, ingredientes, geminiNutricion. ESLint sin avisos en los archivos tocados. Sin cambios de snapshots.
