# Tareas Spec 258
- [x] Media de Nutrición sin hoy, sin días sin calorías y sin días a medias
- [x] Texto «días completos»
- [x] Semana pasada con umbral y diasPosibles
- [x] Prompt de semana con N
- [x] Tests spec258
- [x] Regenerar snapshots afectados (con justificación): ninguno afectado; los 3 snapshots relacionados pasan sin cambios, así que no se regeneró nada.

## Notas de implementación
- Esperados actualizados a propósito: `resumenNutricion.test.js` (campo `diasExcluidos`; «hoy» un día después en dos casos porque hoy ya no cuenta; el caso de valores no numéricos ahora deja fuera los días sin calorías) y `mediaSemanal.test.js` («días completos»; las comidas de hoy pasan a ayer y se añade una de hoy que no cuenta).
- `UMBRAL_DIA_COMPLETO` (0,4) se exporta desde `utils/resumenNutricion.js` y lo reutiliza `constancia.js`.
