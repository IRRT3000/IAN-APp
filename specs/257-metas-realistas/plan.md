# Plan Spec 257

1. `src/utils/metaNutricional.js`:
   - `export function pesoReferencia(perfil)` (CA-1) con `numeroPositivo` y la estatura del perfil (solo si 100–250 cm; en otro caso, peso actual).
   - `repartoMacros` recibe `pesoRef` opcional (por defecto `peso`) y lo usa para proteína y el mínimo de grasa. `detalleMetaNutricional` le pasa `pesoReferencia(p)` (CA-2). Buscar con grep otras llamadas a `repartoMacros` (revisión semanal, Spec 089) y pasarle también el peso de referencia.
   - `calcularMetaAgua`: `30 * pesoReferencia(p)` (CA-3).
2. `src/utils/siguienteAccion.js` (CA-4): condición extra en la regla `proteina`: `hora < 21 && (!(metaKcal > 0) || metaKcal - kcal >= faltan * 5)`.
3. Tests: `__tests__/spec257.test.js` con CA-1 a CA-4; actualizar los esperados de `metaAguaAuto.test.js`, `metaNutricionalV2.test.js` y otros que fallen solo por este cambio (anotar cuáles en tasks.md).

## Notas de la revisión del plan (PLAN_APROBADO)
- El otro uso de `repartoMacros` es `utils/gastoAdaptativo.js:121` (revisión semanal): pasarle también el peso de referencia.
- Confirmar que `hora` existe en el ámbito de la regla de proteína de `siguienteAccion.js`.
- Tests cuyo valor cambia: `metaAguaAuto`, `metaNutricionalV2`, `metaNutricional`.
