# Plan — Spec 127

1. `src/utils/dateUtilsLocal.js`
   - `fechaLegibleIA(fechaStr)`: si es `AAAA-MM-DD` válida (mes 1-12, día existente) devuelve «domingo 29 de noviembre» (día de la semana en minúsculas, sin año) usando `parsearFechaLocal` y `DIAS_SEMANA_COMPLETOS` / `NOMBRES_MESES_COMPLETOS` en minúsculas; si no, devuelve la cadena original.
   - `humanizarFechasISO(texto)`: reemplaza cada `\b\d{4}-\d{2}-\d{2}\b` por `fechaLegibleIA(m)` (las inválidas quedan igual). Si `texto` no es string, lo devuelve tal cual.
2. `src/utils/analisisSesion.js`: en el prompt, `La última vez (${fechaLegibleIA(...)})` y `SESIÓN (${fechaLegibleIA(c.fecha)})`; regla 7: «Si mencionas una fecha, escríbela como "el domingo 29 de noviembre" o "la última vez"; nunca en formato AAAA-MM-DD.» En la normalización, `recortar(humanizarFechasISO(...))` para resumen, puntos y texto de sugerencia (humanizar antes de recortar).
3. `src/utils/explicacionProgreso.js`: puntos del prompt con `fechaLegibleIA(p.fecha)`; misma regla; humanizar `resumen` y `consejo` antes de recortar.
4. `src/utils/resumenDiaIA.js`: `HOY (${fechaLegibleIA(c.fecha)})`; misma regla; humanizar `resumen` y `animo`.
5. No tocar claves, firmas ni `c.fecha` en los objetos de contexto (CA-4).
6. Tests `__tests__/spec127FechasIA.test.js`: helper (válida, inválida, sin fecha, no-string), los tres prompts sin `\d{4}-\d{2}-\d{2}` y con la regla, y la normalización de las tres respuestas reemplazando una fecha ISO.
7. `npm test` completo; actualizar `MEMORY.md` y valorar `TROUBLESHOOTING.md`.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS, sin bloqueantes)
- Actualizar `__tests__/spec115Logica.test.js:160` a la fecha legible.
- Regex con lookarounds: `(?<!\d)\d{4}-\d{2}-\d{2}(?!\d)`.
- `fechaLegibleIA` valida con ida y vuelta (rechaza «2026-02-30» y «2026-13-45»); añade el año solo si difiere del año actual.
- Limitación aceptada: los análisis ya guardados con fechas ISO no se reescriben.
