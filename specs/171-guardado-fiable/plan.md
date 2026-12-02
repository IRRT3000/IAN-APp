# Plan — Spec 171

1. `LiveModeModal.jsx` (CA-1): `ultimoGuardadoRef` con la hora del último guardado correcto; `terminarSesion` sale si `esToqueDemasiadoPronto(ultimoGuardadoRef.current)` (de `utils/guardaToqueFantasma`).
2. `LiveModeModal.jsx` (CA-2): `seriesPendientesRef` guarda las series del autoguardado programado; el temporizador se pone a `null` al dispararse. Un efecto escucha `AppState` y, si el estado no es `active` y hay temporizador, lo cancela y llama a `persistirDraftInmediato` con esas series. En RN-web, `AppState` cambia con `visibilitychange`, que también salta al recargar. Se pone el temporizador a `null` en `terminarSesion` y en «Descartar» (eran los dos sitios que lo cancelaban sin anularlo).
3. `utils/objetivoSerie.js` (CA-3): en `detectarEstancamiento`, si el valor de la última sesión es mayor que el de la penúltima, `null`.
4. `utils/validacionComida.js` + `ModalComidaManual.jsx` (CA-4): `kcalDesdeMacros`; si no hay calorías, se usan esas kcal al guardar y se muestra la frase; el aviso «Sin calorías…» solo sin macros.
5. Tests (CA-5): `spec171GuardadoFiable.test.js` (doble toque con guardas encendidas; AppState en fondo), `objetivoSerie` (caso de Diego; el caso 40→37,5→40 deja de ser estancamiento), `validacionComida` (`kcalDesdeMacros`), `nutricionManualUI` (el test «0 kcal con proteína» pasa a esperar 20 kcal).
6. Comprobado en el navegador: recarga a 50 ms conserva el borrador; doble clic guarda una vez.
