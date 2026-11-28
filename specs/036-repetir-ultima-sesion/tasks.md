# Tareas — Spec 036
- [x] T1 `ultimaSesionEjercicio` + tests (CA-1)
- [x] T2 `TarjetaUltimaSesion` + `resumenSeriesCorto`
- [x] T3 Live Mode: prop, «sin tocar», `repetirUltimaSesion` y render (RF-2, RF-3)
- [x] T4 `EntrenamientosView`: cálculo y prop (RF-4)
- [x] T5 Tests de UI (CA-2, CA-3, CA-4)
- [x] T6 `npm run gate` (CA-5)
- [x] T7 Revisión de código (Opus)
- [x] T8 Emulador (CA-6)
- [x] T9 `MEMORY.md` / `TROUBLESHOOTING.md`

## Estado (2026-11-28, 05:10 UTC): WIP en pausa
- Plan revisado: `PLAN_APROBADO` (Sonnet, 1 ronda). Hallazgos a incorporar al retomar: caso de `seriesDetalle` mixto en CA-1 (hecho) y test de que un rerender con `draftInicial` nuevo no reinicia la tabla tras «Repetir» (pendiente, CA-2).
- Hecho: `ultimaSesionEjercicio` con tests (usa `esFechaValida`) y `TarjetaUltimaSesion` (sin usar todavía).
- Pausado por orden del dueño: la noche pasa al rediseño completo de la interfaz (Spec 037). T3–T9 se retoman dentro de la fase de Entrenos y Live Mode del rediseño.

## Cierre (2026-11-28)
- T3 a T9 se hicieron dentro de la Spec 040 (rediseño de Entrenos y Live Mode): cableado, tests de UI (`__tests__/entrenosV2.test.js`), gate, revisión de código `CODIGO_APROBADO` y emulador.
