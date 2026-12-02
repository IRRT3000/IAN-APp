# Plan Spec 255

1. `src/utils/resumenSemanaIA.js` (nuevo, CA-4): `resumenSemanaParaIA({ comidas, entrenamientos, fechaHoy })` → `{ diasConComida, kcalMedia, diasConEntreno }` con `fechasPrevias(fechaHoy, 7)` de `utils/consejoDiario` (fechas locales, sin `toISOString`). Un entreno cuenta por su fecha (fuerza o cardio). `textoSemanaIA(r)`: bloque de 3 líneas para los prompts.
2. `src/services/gemini.js`:
   - `construirPromptCambioFisico` (CA-1, CA-5): acepta `semana` en el contexto y añade el bloque «ÚLTIMOS 7 DÍAS (sin hoy)»; regla 4 reescrita; nueva regla 0: «Primero comprueba que las fotos son fotos reales de un cuerpo humano… si no, devuelve "fotoValida": false, explica en "motivoFoto" y pon veredicto 0»; JSON con `"fotoValida": true, "motivoFoto": ""`.
   - `interpretarCambioFisico` (CA-1): si `resultado?.fotoValida === false`, lanzar `new GeminiError(mensaje, { status: 'FOTO_NO_VALIDA' })`.
   - `clasificarFallo`: `'FOTO_NO_VALIDA'` → clase `'FOTO_NO_VALIDA'`. En el bucle de `ejecutarConFailover`, esa clase corta los reintentos y se lanza un `GeminiError` con el mensaje original (igual que se haga hoy con `SEGURIDAD`/`CLAVE`; seguir ese camino).
   - Prompt de comida por foto, regla 7 (CA-3): añadir dibujos, ilustraciones e imágenes generadas.
   - `construirPromptComparacionFisica` (CA-5): acepta `semana` (en `registroActual` no: un 5.º parámetro opcional) y añade el bloque.
   - `compararCambioFisicoConGemini`: acepta `semana` en su objeto y lo pasa.
3. `src/components/cambioFisico/useAccionesCambioFisico.js` (CA-2, CA-5): recibe `comidas` y `entrenamientos` completos (o los carga con `cargarComidas`/`cargarEntrenamientos` justo antes de llamar; elegir lo que ya tenga a mano el componente padre) y pasa `semana: resumenSemanaParaIA(...)` al análisis y a la comparación. Confirmar que el error se muestra con `error.message` y que no se guarda nada.
4. Tests `__tests__/spec255.test.js`: CA-1 (interpretar con fotoValida false y que `ejecutarConFailover` no prueba otro modelo, con `fetch` simulado), CA-3 y CA-5 (textos de prompt), CA-4 (pura).

## Correcciones tras la revisión del plan (ronda 1)
- `ejecutarConFailover` (`gemini.js` ~890): en el `catch`, si `clasificarFallo(error) === 'FOTO_NO_VALIDA'`, `throw error` antes de `fallos.push` y sin pasar por `terminar()` (así sale el mensaje original). Añadir `'FOTO_NO_VALIDA'` al comentario de tipos de `clasificarFallo`.
- `interpretarCambioFisico`: el chequeo `fotoValida === false` va ANTES de `leerVeredicto` y del resumen.
- `useAccionesCambioFisico.js`: la decisión es cargar `cargarComidas()` y `cargarEntrenamientos()` dentro del hook, justo antes de llamar al análisis y a la comparación.
- `fechasPrevias` se importa de `utils/consejoDiario` (firma sin cambios tras la 254).
