# Tareas Spec 278

- [x] Línea base en verde con las suites de la sección «Tests» del plan
- [x] `planCero.js`: `descansoHoy` (CA-1)
- [x] `TarjetaPlanActivo.jsx`: texto de «Hecho por hoy», «Hoy toca descansar» y línea de mañana (CA-2, CA-3)
- [x] `ModalProgresoEjercicio.jsx`: «Mi peso × N» (CA-4)
- [x] `EntrenamientosView.jsx` `resumenRegistro`: repeticiones o segundos sin peso (CA-5)
- [x] `rutinas.js` `primeraVezEjercicios`, `EntrenamientosView.jsx` al terminar la rutina, `resumenRutina.js` y `TarjetaResumenRutina.jsx` (CA-6)
- [x] `__tests__/spec278.test.js`
- [x] Actualizar los tests que fijan los textos viejos (lista del CA-7) y anotar aquí cada cambio
- [x] `spec139Rutinas.test.js:394-397`: previo de «Remo» con pesos mayores (sigue «Sin récords hoy») y test nuevo «Primera vez con estos ejercicios» con el previo de «Sentadilla» (CA-6, CA-7)
- [x] Mismas suites otra vez y eslint sobre lo tocado
- [ ] Revisión del código y commit

## Notas de la implementación
- Línea base: 12 suites, 184 tests en verde antes de tocar código.
- Tests actualizados a propósito (CA-7):
  - `spec125UI.test.js:241,243`: «Hecho por hoy. Mañana descansa: la siguiente sesión, pasado mañana.» y botón «…es pasado mañana».
  - `spec134ArreglosEntrenos.test.js:455,458,468`: mismos dos textos nuevos.
  - `spec268.test.js:141-147`: «Mi peso × 10», «Mi peso × 8» y «mi peso por 10» (título del test cita la Spec 278).
  - `spec112LenguajeClaroUI.test.js:159-161`: «Mi peso × 12» y comentario.
  - `spec139Rutinas.test.js`: test «sin récords» con `previo('Remo', [[80, 8], [80, 8]])` (sigue «Sin récords hoy»; no hizo falta subir pesos) y test nuevo «Spec 278 (CA-6): primera vez con estos ejercicios».
- Test nuevo `__tests__/spec278.test.js` (12 tests): CA-1 (hoy, ayer, anteayer, mañana, sin sesiones), CA-2/CA-3 (render y plan de caminar), CA-4, CA-5 (reps, segundos, con peso), CA-6 (`primeraVezEjercicios`, `textoRecordsRutina` incl. «Récords: Remo», lectura de `primeraRutina`).
- Después: 16 suites (las del plan + `spec124*` + `spec278`), 233 tests en verde; eslint sin avisos en lo tocado. Sin snapshots.

