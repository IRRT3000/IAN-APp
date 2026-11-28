# Tareas — Spec 069
- [x] T1 Cálculo en `utils/metaNutricional.js` y `utils/metaAgua.js` + tests (CA-1, CA-2, CA-3)
- [x] T2 Campos de metas en el perfil (RF-6)
- [x] T3 Flujo del asistente, `BarraPasos`, 5 preguntas y resumen (RF-1 a RF-4, CA-4, CA-5)
- [x] T4 Modo metas: Configuración, editor de metas y App (RF-5, CA-6)
- [x] T5 `npm run gate` y emulador (CA-7)
- [x] T6 Revisión de código (Opus)
- [x] T7 `MEMORY.md`

## Cierre
- Implementada por Claude Code (rol `implementador`). Revisión del plan (Sonnet): CAMBIOS_REQUERIDOS con 1 BLOQUEANTE (el guardado de metas ponía el peso actual igual al inicial), aplicada en el plan. Revisión de código (Opus): CODIGO_RECHAZADO con 2 BLOQUEANTE (`Number(null)` = 0 días bajaba la meta de los perfiles antiguos un 16 %; «Recalcular» con un perfil sin completar lo marcaba como completo); arreglados y re-revisión CODIGO_APROBADO.
- Emulador (perfil de 16 años, Mantenimiento): Configuración → «Recalcular mis metas» → 5 pasos → 2610 kcal, P 118 · C 371 · G 73 y 3,0 L, con el aviso para menores; Nutrición e Inicio muestran 2610 kcal y 3 L sin reiniciar. «Recalcular con preguntas» desde el editor abre el asistente sin doble Modal. Capturas en `capturas/`.
- Gate en verde (1276 tests). Snapshots del onboarding regenerados: 11 segmentos de progreso, contador `/ 11` y escenas nuevas; el del perfil enviado en el paso 6 no cambió.
- Aprendizaje: `Number(null)` es 0 y pasa `Number.isInteger`; en campos opcionales que se guardan como `null`, comprobar `null`/`''` antes de convertir.
