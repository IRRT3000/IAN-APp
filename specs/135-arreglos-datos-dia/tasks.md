# Tareas — Spec 135

- [x] **D1.** `estudioStorage.guardarSesionEstudio` y `actualizarSesionEstudio` validan la materia solo con la lista
  leída de `STORAGE_KEY_MATERIAS` dentro de `encolar` (ya no reciben `materias`). `useEstudio` deja de pasarla.
- [x] **D2.** Nuevo `src/utils/useFechaHoy.js`:
  - `useFechaHoy()`: `useState(obtenerFechaLocal)`, temporizador hasta las 00:00:01 locales (tope de 1 h) que se
    reprograma siempre en su callback (contador `tick`), `AppState` 'active' y `visibilitychange` en la web;
  - `useFechaSeleccionadaDeHoy(fechaHoy)`: ajuste de estado en el render con `hoyPrevio` (si la fecha elegida era el
    «hoy» de antes, pasa al nuevo; si se eligió otro día, se respeta).
- [x] **D2.** Lo usan `App.js` (`fechaHoy`), `NutricionView`, `EntrenamientosView` (`hoyDinamico`),
  `useEstadoCambioFisico` y `useEstudio`. Revisados sin cambio: `NutricionView` 451/620/1228 (se evalúan al pulsar
  o en cada render), `SelectorSemanal` 168 y `ModalCardio` 52 (se evalúan en el render, que se repite al cambiar el
  «hoy» del padre).
- [x] **D3.** `gastoAdaptativo.estimarGasto`: `seriePeso(..., { hoy })` (el peso de hoy cuenta); las kcal siguen
  excluyendo el día del último pesaje.
- [x] **D3.** Alta nueva (`useAccionesOnboarding.guardarPerfilBase`, solo con `altaNueva`): tras guardar el perfil, si
  el peso es válido y no hay un peso de hoy, `guardarCambioFisico({ soloPeso: true, ... })` en try/catch (no bloquea
  el alta) y aviso a la app con `onCambioFisicoActualizado` (App pasa `manejarCambioFisico`). Edición, modo metas y
  alta saltada no crean nada.
- [x] **D4.** `formatoHora.formatearHora24DeValores`: hora con dos cifras («05:39»). `horaParaMostrar` ya pasa por
  él, así que las horas guardadas sin cero se muestran con cero.
- [x] **Pruebas.** `__tests__/spec135ArreglosDatos.test.js` (15 casos). Ajustados: `gastoAdaptativo`,
  `formatoNumeroHora`, `resumenEstudio`, `hooksExtraidos`, `estudioLigero`, `estudioSemanasAnteriores`,
  `cronometroEstudioUI` y `caracterizacionCambioFisico` (+ su snapshot: «8:15»→«08:15», «7:00»→«07:00»).
- [x] `npx eslint .`, `npx jest` (235 suites, 3919 tests) y `npm run gate` sin fallos.
