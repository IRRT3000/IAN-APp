# Plan — Spec 147
1. `utils/dateUtilsLocal.js`: `fechaLegibleIA(fecha, hoy, { diaSemana = true })` (opción para la fecha de nacimiento) y `humanizarFechasEnRespuesta(valor, hoy)`: recorre arreglos y objetos de forma inmutable; strings → `humanizarFechasISO`; omite claves `/^fecha/i`.
2. `services/gemini.js` (archivo grande, editar por rangos):
   - Análisis físico (~370-470): `fechaHoy`, `p.fecha` del historial y `fechaNacimiento` (sin día de la semana) con `fechaLegibleIA`.
   - Comparación de cambios (~535-560): `edadInfo.fechaNacimiento`, `tiempoInfo.fechaInicio`, `registroAnterior.fecha`, `registroActual.fecha`.
   - Estudio (~1300): `s.fecha` del historial.
   - `ejecutarConFailover` (~882): `return interpretar(humanizarFechasEnRespuesta(json), modelo);`.
3. Tests: helpers (profundidad, claves `fecha*` intactas, no-strings), y que `ejecutarConFailover` entregue a `interpretar` el texto humanizado (si es exportable; si no, probar el helper y revisar el punto de llamada).
4. Rutas «/» en los dos tests de Windows (ya aplicado).
5. `npm test`, `MEMORY.md`, commit y push.

## Ajustes tras la revisión
- Actualizar `__tests__/analizarEstudioGemini.test.js:53` al formato legible.
- `humanizarFechasEnRespuesta` también omite las claves `materia`, `tema`, `ejercicio` y `nombre` (ecos del usuario que la app compara al validar), y es total: nunca lanza (profundidad máxima 8, ignora valores no planos).
- Se prueba el helper; el punto de llamada en `ejecutarConFailover` (no exportada) se revisa en la revisión de código.
