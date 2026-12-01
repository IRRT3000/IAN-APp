# Spec 147 — Fechas legibles en el resto de la IA + tests que fallaban en Windows

## Problema
1. La Spec 146 dejó fuera los prompts de `services/gemini.js`: el análisis físico (fecha de hoy, historial de pesos, comparación entre dos chequeos) y el análisis de estudio (historial de 7 días) siguen pasando fechas `AAAA-MM-DD`, y la IA puede copiarlas en su respuesta.
2. `spec109Grupos` y `spec112LenguajeClaro` fallan en Windows: comparan rutas con «/» y `path.relative` devuelve «\».

## Criterios de aceptación
- **CA-1:** En `gemini.js`, las fechas `AAAA-MM-DD` que entran a los prompts del análisis físico, de la comparación de cambios físicos y del análisis de estudio se escriben con `fechaLegibleIA` (la fecha de nacimiento, sin día de la semana).
- **CA-2:** Red general: `ejecutarConFailover` pasa la respuesta JSON por `humanizarFechasEnRespuesta` antes de `interpretar`: toda cadena del objeto (a cualquier profundidad) con una fecha `AAAA-MM-DD` válida queda legible; claves cuyo nombre empiece por `fecha` no se tocan; números, booleanos y `null` no cambian.
- **CA-3:** Fecha local (sin `toISOString` ni `new Date('AAAA-MM-DD')`); sin lookbehind en regex.
- **CA-4:** `spec109Grupos` y `spec112LenguajeClaro` normalizan rutas a «/» y pasan en Windows.
- **CA-5:** Tests nuevos en `__tests__/spec147FechasIAResto.test.js`; `npm test` completo en verde.
