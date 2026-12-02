# Plan 249
1. `onboarding/base.js`:
   - `PASOS_ALTA = [NOMBRE, SEXO, NACIMIENTO, MEDIDAS, OBJETIVO]`.
   - `pasosDelFlujo({ ..., conExperiencia = false })`: la edición devuelve `PASOS_PERFIL`. En modo metas devuelve `conExperiencia ? [PASO_EXPERIENCIA, ...metas] : metas`. En el modo completo devuelve `PASOS_ALTA`.
   - `textoDuracionAlta()` devuelve «Menos de 1 minuto para empezar.».
2. `OnboardingBienvenidaModal.jsx:66`: pasar `conExperiencia: modo === 'metas' && perfilInicial?.metasPendientes === true`.
3. `useAccionesOnboarding.js`:
   - `seleccionarNoEntreno` construye `flujoSinEntreno` con el mismo `conExperiencia` (`modo === 'metas' && metasPendientes`).
   - En `guardarPerfilBase`, `fechaInicioEntreno` es `flujo.includes(PASO_EXPERIENCIA) ? fechaInicioEntrenoEfectiva : obtenerFechaLocal()`, también en la comprobación de `faltaDato`.
   - En `handleAvanzarPaso`, con `modo === 'metas' && metasPendientes && escena === PASO_EXPERIENCIA`, se guarda `guardarPerfilCompletoUsuario({ fechaInicioEntreno: fechaInicioEntrenoEfectiva, actualizarPesoActual: false })` con candado y luego se pasa al siguiente.
   - Al reanudar el borrador, si el paso no está en `flujo` se va a `PASO_OBJETIVO`.
4. Tests: actualizar los que recorren el alta larga o cuentan 11 o 12 pasos, y el snapshot de caracterización. Añadir CA-1 a CA-6 en `__tests__/spec249.test.js`.
