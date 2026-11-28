# Tareas — Spec 071
- [x] T1 `utils/momentoComida.js` + tests (RF-2, CA-1)
- [x] T2 `SelectorMomento` y `HojaAnadirReciente` (RF-3, RF-6)
- [x] T3 Nutrición sin chips; foto, manual y recientes con el momento al guardar (RF-1, RF-4, RF-5, RF-6, RF-7; CA-2 a CA-5)
- [x] T4 Tests ajustados y `npm run gate` (CA-6)
- [x] T5 Emulador (Nutrición y Manual)
- [x] T6 Revisión de código (Opus)
- [x] T7 `MEMORY.md`

## Cierre
- Implementada por Claude Code (rol `implementador`). Revisión del plan (Sonnet): PLAN_APROBADO con notas, aplicadas. Revisión de código (Opus): CODIGO_APROBADO con 6 MENOR; se borraron estilos muertos, la hoja se cierra también si el candado está ocupado y el cambio de título de la nota de la IA quedó anotado como RF-9.
- Emulador: Nutrición ya no tiene chips; «Manual» a las 12:13 sugiere «Snack». Recientes y la revisión con foto quedan cubiertos por tests (en el emulador no hay recientes de días previos ni clave de Gemini). Gate en verde (1309 tests).
