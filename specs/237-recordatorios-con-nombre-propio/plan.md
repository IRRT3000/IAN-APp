# Plan 237
1. `src/components/base/InterruptorFila.jsx`: prop `etiqueta`; `const nombre = etiqueta || titulo;` y usar `nombre` en los dos `accessibilityLabel` (fila nativa y control web).
2. `src/components/configuracion/SeccionRecordatoriosHabito.jsx:356`: `etiqueta={`${habito.etiqueta}: recordatorio`}`.
3. `__tests__/spec118SeccionHabitos.test.js`: los nombres de los interruptores pasan a «X: recordatorio». Test nuevo en `__tests__/spec237.test.js` (nombre propio y que otro interruptor sin `etiqueta` sigue igual).
