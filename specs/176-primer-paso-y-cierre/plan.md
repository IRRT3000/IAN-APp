# Plan · Spec 176

1. `utils/siguienteAccion.js`: regla `primer-entreno` antes de `entreno`, con `d.totalEntrenos === 0`. `MenuBienvenida` pasa `totalEntrenos` y el manejador `planes` (→ `onRegistrar('planes')`).
2. `utils/registroRapido.js`: destino `planes` (vista tracker, formulario planes). `App.js` pasa `abrirRutinasAlEntrar`; `EntrenamientosView` lo usa como valor inicial de `rutinasVisible`.
3. `utils/resumenEntreno.js`: `RESUMEN_VACIO` y `sumarAlResumen` (puro, inmutable; usa `resumirSeries(seriesDeRegistro())`).
4. `EntrenamientosView`: `resumenPasadaRef` se vacía al empezar o reanudar una pasada; suma cada ejercicio guardado de la rutina con su récord; al terminar la rutina, `setResumenEntreno` y se muestra `entrenamientos/HojaResumenEntreno.jsx`.
5. Tests: `siguienteAccion`, `registroRapido`, `inicioV2`, `rutinaLiveMode` (hoja con y sin récord) y `spec176ResumenEntreno`.
