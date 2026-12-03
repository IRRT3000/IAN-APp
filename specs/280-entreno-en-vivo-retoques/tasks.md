# Tareas Spec 280

- [x] Línea base en verde con las suites de la sección «Tests» del plan
- [x] `LiveModeModal.jsx`: estado `retomadoConSugerencia`, rama del borrador, `volverASugerencia` y aviso (CA-1 a CA-3)
- [x] `LiveModeModal.jsx`: peso vacío en peso corporal en `repetirUltimaSesion` y `usarObjetivo` (CA-4)
- [x] `LiveModeModal.jsx`: `saltoRecienteRef` en «Saltar ejercicio» y «Cómo se hace» (CA-5)
- [x] `LiveModeModal.jsx`: copia del peso en cascada en `alternarHecha` (CA-6)
- [x] `__tests__/spec280.test.js`
- [x] Actualizar los tests que fijan la copia de una sola fila o el «0» en peso corporal y anotar aquí cada cambio
- [x] Mismas suites otra vez y eslint sobre lo tocado
- [ ] Revisión del código y commit

## Notas
- La Spec 218 (CA-1) pedía copiar solo a la fila N+1. Esta spec amplía ese criterio (R3-26).
- Línea base: 10 suites, 184 tests en verde. Después: 11 suites (con `spec280`), 194 tests en verde; eslint limpio en lo tocado.
- Tests actualizados a propósito:
  - `spec217a221.test.js` (Spec 218, CA-1): la serie 3 ya no queda vacía; ahora toma el peso en cascada (CA-6).
  - `spec273LiveMode.test.js` («un borrador con otras series gana…»): antes sin aviso; ahora sale «Retomaste tus series. Tu sugerencia: …» (CA-1 y CA-2).
  - `spec125UI.test.js` (plancha y Revisión M1) y `rutinaLiveMode.test.js` (CA-15): saltaban dos ejercicios seguidos en menos de 600 ms; ahora el reloj avanza 1 s entre saltos (`adelantarReloj`, CA-5).
  - `spec121HojaOpciones.test.js` («Repetir» copia el tipo y la asistida…): la serie de calentamiento con DOMINADAS (Corporal) esperaba peso `'0'`; ahora `''` (CA-4).
- No hubo snapshots que regenerar.
- `spec280.test.js`, CA-5: usa `Date.now` simulado (no el reloj falso de Jest) y «Prensa de piernas 45°» como ejercicio siguiente, porque tiene pasos de «Cómo se hace»; el padre se simula con `rerender`.
