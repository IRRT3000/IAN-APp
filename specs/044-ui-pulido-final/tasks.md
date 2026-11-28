# Tareas — Spec 044
- [x] T1 «Tu año» con volver (RF-1) y `App.js`
- [x] T2 Colores a tokens con script y revisión manual (RF-2)
- [x] T3 Borrar `HeatmapSemanal.jsx` (RF-3)
- [x] T4 Tests (CA-1, CA-2)
- [x] T5 `npm run gate` y snapshots (CA-3)
- [x] T6 Revisión de código (Opus)
- [x] T7 Emulador y capturas (CA-4)
- [x] T8 `MEMORY.md` / `TROUBLESHOOTING.md`

## Resultado (2026-11-28)
- Plan: `CAMBIOS_REQUERIDOS` (Sonnet) por un BLOQUEANTE (el encabezado interno de `MapaCalorAnual` seguía diciendo «Motor Vaso de Agua»); corregido y re-revisión `PLAN_APROBADO`.
- `npm run gate`: 66 suites, 979 tests en verde. Snapshots de onboarding y cambio físico regenerados: el diff revisado solo cambia colores (`transparent`, textos negros sobre blanco, velos a `scrim`, borde `danger`).
- Revisión de código (Opus): `CODIGO_APROBADO`. Aplicado: volver a la izquierda del título (`EncabezadoPantalla` con `volver`), `borderFocus` en el día de hoy y textos sin jerga en Configuración.
- Emulador: «Ver año» → «Tu año» → «Volver a Inicio» funciona; Configuración abre y cierra. Capturas en `specs/037-rediseno-ui/capturas/fase7/` (1.0 y 130 %). Ajustes sin tocar; letra devuelta a 1.0.
- Queda fuera (propuesta): Configuración como pantalla completa y onboarding por pasos.
