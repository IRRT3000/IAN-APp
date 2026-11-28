# Tareas — Spec 064
- [x] T1 Respaldo saneado (RF-1) + test (CA-1)
- [x] T2 Franjas según el día elegido (RF-2) + test (CA-2)
- [x] T3 `.catch` en `App.js` (RF-3)
- [x] T4 `npm run gate` (CA-3)
- [x] T5 Revisión de código (Opus)
- [x] T6 Emulador (CA-4)
- [x] T7 `MEMORY.md`

## Cierre
- Implementada por Claude Code (rol `implementador`). Revisión del plan: PLAN_APROBADO; el test de CA-2 fija la fecha (miércoles 25) solo en su `describe`. Revisión de código (Opus): CODIGO_APROBADO.
- Además se quitó el `eslint-disable` sin uso de `App.js` (el aviso de lint que arrastraba la rama). Ahora el lint queda sin avisos.
- Emulador: Entrenos carga normal, sin franjas (no hay ninguna celebración activa) ni datos de prueba. Captura en `specs/037-rediseno-ui/capturas/fase18/entrenos-064.png`.
