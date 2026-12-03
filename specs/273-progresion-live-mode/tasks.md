# Tareas Spec 273
- [ ] Comprobar que la 271 y la 272 están implementadas y en verde (`spec271`, `spec272`)
- [ ] Test de caracterización de `LiveModeModal` sin `sugerencia` (sin rutina, rutina normal y plan), en verde ANTES de tocar Live Mode (CA-4)
- [ ] `src/services/progresionPendiente.js`: cargar, guardar, quitar, poda a 20 y generación (CA-1)
- [ ] `utils/progresionSugerida.js`: `sugerenciaVigente`, `textoSeriesSugerencia`, `filasDeSugerencia`, `todasSugerenciaSinTocar` (CA-2, CA-5, CA-8)
- [ ] `TarjetaProximaSesion.jsx`: «Usar en mi próxima sesión», «Lista para tu próxima sesión» y «Quitar» (CA-3)
- [ ] `ModalProgresoEjercicio.jsx`: prop opcional `onSugerenciaCambiada`
- [ ] `EntrenamientosView.jsx`: pendientes, `sugerencia` y prop a Live Mode (CA-9)
- [ ] `LiveModeModal.jsx`: prop, ref, rama de preparación, `AvisoSugerencia`, «Usar lo de la última vez», sin «Subir a…» con sugerencia y pregunta «¿Hiciste la sugerencia tal cual?» (CA-4 a CA-8, CA-10)
- [ ] Tests `__tests__/spec273.test.js`
- [ ] Revisión visual en la web a 320 px y con pantalla baja; en el emulador, que la barra inferior no tape el aviso
- [ ] `npm run gate` una vez al final (CA-11)

## Notas
- Si la revisión del plan ve el cambio de Live Mode demasiado grande, partir en 273a (guardado y botón de la tarjeta) y 273b (Live Mode).

## Tareas añadidas tras la revisión
- [ ] 273a: servicio, utils, botón en la tarjeta y prop (commit propio)
- [ ] Caracterización ampliada de Live Mode en verde
- [ ] 273b: Live Mode con CA-12 y CA-13 (commit propio)
- [ ] Revisión del código de cada etapa
- [ ] Evaluar TROUBLESHOOTING.md
- [ ] Actualizar MEMORY.md
