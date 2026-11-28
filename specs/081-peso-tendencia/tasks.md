# Tareas — Spec 081
- [ ] T1. `utils/tendenciaPeso.js` + tests (CA-1 a CA-3).
- [ ] T2. `services/preferenciaPesoObjetivo.js` + tests (CA-4).
- [ ] T3. `ModalPesoObjetivo.jsx` y cambios en `GraficaPeso.jsx` + tests de UI (CA-5, CA-6).
- [ ] T4. Snapshots justificados y `npm run gate` (CA-7).

## Estado (2026-11-28)
- T1–T4 hechas. Plan: PLAN_APROBADO tras 1 re-revisión. Código: CODIGO_APROBADO (0 bloqueantes).
- Decisiones tras la revisión de código: «Guardar» del modal solo se deshabilita con el campo vacío y valida al pulsar (error con rol de alerta), porque un botón apagado sin explicación confunde; las líneas de tendencia y meta salen con 2 o más pesos en todo el historial (no del rango elegido); la carga tardía de la meta no pisa una meta recién guardada; si la proyección cae antes de hoy (último dato de hasta 21 días), se muestra hoy.
