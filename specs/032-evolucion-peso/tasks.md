# Tareas — Spec 032
- [x] T1 `evolucionPeso.js` + tests (CA-1, CA-2)
- [x] T2 `GraficaPeso.jsx` (RF-2)
- [x] T3 Montarla en `CambioFisicoView` y actualizar snapshots (CA-4)
- [x] T4 Test de UI (CA-3)
- [x] T5 `npm run gate`
- [x] T6 Revisión de código
- [x] T7 Emulador (CA-5)
- [x] T8 `MEMORY.md`

## Resultado (2026-11-28)
- `npm run gate`: 49 suites, 763 tests en verde.
- Snapshots de caracterización: Jest marca «− 0» en los 4 casos; el diff solo añade la tarjeta (estado de 1 punto con los datos del test, y texto de ayuda sin datos). El `git diff` normal enseña líneas quitadas solo por cómo alinea; con `--patience` son 0.
- Revisión del plan (sonnet): `CAMBIOS_REQUERIDOS` sin bloqueante; incorporados (empates, `creadoEn` ausente, bisiestos, `testID`s, fórmula de altura, `hoy` por prop, CA-4/CA-5 realistas). No se adoptó `accessibilityState` (INC-015).
- Revisión de código: `CODIGO_RECHAZADO` y, tras el arreglo, `CODIGO_APROBADO`. Motivo del rechazo: fechas que se pisaban con 24 barras (la de la barra 3 junto a la 0). Arreglado con `barraLlevaFecha` y un test de separación; también memo del muestreo, cifras agrupadas para el lector y `esFechaValida`.
- Emulador: el emulador no tiene pesos registrados (registrar uno exige fotos y Gemini, y solo vale hoy), así que se ve el texto de ayuda. Para ver la gráfica se metieron 120 días de demostración en el código **sin guardarlos ni commitearlos**: gráfica, cifras y selector correctos; con letra al 130 % «−1,8 kg» se salía de su caja y se pasó el icono junto a «CAMBIO»; las fechas de 24 barras quedaron separadas. Demo quitada y letra devuelta a 1.0.
