# Plan 244
1. `renderCabeceraWizard.js`: si `!saltaPregunta`, el texto es «Más tarde» y el label «Terminar el alta más tarde».
2. `useAccionesOnboarding.saltarOnboarding`: quitar `borrarBorrador?.()` y llamar a `onSaltar(sanitizarNombre(nombre))`.
3. `App.js saltarOnboarding(nombre)` → `marcarOnboardingSaltado(nombre)`.
4. `storage.marcarOnboardingSaltado(nombre)`: si `nombre` es un texto no vacío y `guardado.nombre` está vacío, lo añade.
5. Tests: actualizar los que esperen «Saltar» o el borrado del borrador, y añadir CA-1 a CA-3.
