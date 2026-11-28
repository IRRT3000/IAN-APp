# Tareas — Spec 045
- [x] T1 `EntradaSuave` + test (RF-1, CA-1)
- [x] T2 `BarraProgreso` animada (RF-3, CA-2)
- [x] T3 Uso en las vistas (RF-2)
- [x] T4 `npm run gate` (CA-3)
- [x] T5 Revisión de código (Opus)
- [x] T6 Emulador (CA-4)
- [x] T7 `MEMORY.md`

## Resultado (2026-11-28)
- Plan: `CAMBIOS_REQUERIDOS` sin BLOQUEANTE (Sonnet); aplicado (sin `interpolateColor`, clave marcada en el primer render, CA-3 con snapshots justificados).
- Implementación: `subagente-motion`.
- `npm run gate`: 67 suites, 990 tests en verde. Snapshots de `caracterizacionCambioFisico` regenerados: el diff (sin espacios) es solo el contenedor de `EntradaSuave` y el margen movido.
- Revisión de código (Opus): `CODIGO_APROBADO`. Arreglado: `test-utils/setupComponentes` reinicia las claves de `EntradaSuave` antes de cada test (los snapshots ya no dependen del orden).
- Emulador: las cinco pestañas se ven igual que en la fase anterior (capturas en `specs/037-rediseno-ui/capturas/fase8/`); la entrada de 220 ms no se aprecia en una captura fija. Con «Quitar animaciones» la cubre `ConfigMovimientoReducido` (Spec 024).
- Queda como propuesta: háptico al cumplir una meta.
- Prueba de humo en web (después del commit de cierre): la entrada animada dejaba los bloques de Inicio apilados con `position: absolute`. Arreglo: `EntradaSuave` no anima en web (commit de corrección aparte). Las cinco pestañas en web sin errores de consola.
