# Tareas — Spec 134

- [x] **E1.** `agregarSerie` marca la fila copiada con `copiaAuto` (solo en pantalla, solo si la fila anterior tenía
  valores y fuera de edición). La marca se quita en `actualizarCampoSerie` (también los ±), `alternarHecha`,
  `cambiarOpcionesSerie` y `subirPesoPlan`. `prepararSeriesParaGuardar` y el borrador ya la descartan.
- [x] **E1.** `terminarSesion` pregunta con `mostrarAlerta` (Cancelar / Guardar sin ella(s) / Guardar N series) si al
  final quedan copias sin tocar y queda al menos una serie útil sin ellas. Mismo candado que `motivoValorRaro`; el
  valor raro se sigue confirmando después (`confirmarValoresYGuardar`). Lógica pura en `src/utils/copiaSerie.js`.
- [x] **E2.** En una rutina (no en segundos), las filas con peso y sin reps toman `valorAnterior(i, 'repeticiones')`
  al guardar (`rellenarRepsObjetivo`).
- [x] **E3.** `asegurarAreaEntreno()` en `services/preferenciaAreas.js`, llamado al empezar un plan
  (`ModalRutinas.jsx`) y en «Repetir el plan» (`EntrenamientosView.jsx`). Aviso con `mostrarConfirmacion` y en el
  anuncio del lector.
- [x] **E4.** `lineasProgresion(plan)` sin planchas en los planes sin ejercicios en segundos (sin argumento, igual que
  antes); `HojaComoVaPlan` le pasa el plan. «Ver ejercicios» (`TarjetaPlanCero`) muestra «Caminata: 10 min (sube
  hasta 20 min)» como primera fila de la sesión.
- [x] **E5.** `TarjetaPlanActivo` con `hechaHoy`: «Hecho por hoy. La siguiente sesión, mañana.» en lugar de la nota y
  de «La próxima…»; «Empezar sesión» desactivado y su nombre lo dice.
- [x] **Pruebas.** `__tests__/spec134ArreglosEntrenos.test.js`. Ajustado `__tests__/spec125UI.test.js` (tarjeta tras
  terminar la sesión: texto nuevo y botón desactivado por E5).
- [x] `npx eslint .` y `npx jest` completos en verde.
