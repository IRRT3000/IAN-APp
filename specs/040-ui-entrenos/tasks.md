# Tareas — Spec 040
- [x] T1 Lista de Entrenos v2 (RF-1 a RF-7)
- [x] T2 Live Mode v2 (RF-8)
- [x] T3 Repetir última sesión cableado (RF-9) y placeholders (RF-10)
- [x] T4 Tests (CA-1 a CA-5)
- [x] T5 `npm run gate` (CA-6)
- [x] T6 Revisión de código (Opus)
- [x] T7 Emulador y capturas (CA-7)
- [x] T8 Cerrar `specs/036-repetir-ultima-sesion/tasks.md`, `MEMORY.md`

## Resultado (2026-11-28)
- Plan: `PLAN_APROBADO` (Sonnet) con notas aplicadas (búsqueda solo hoy, etiqueta «Nuevo récord personal», volumen derivado de las series, `metricM` en Live Mode).
- `npm run gate`: 61 suites, 939 tests en verde. Tests nuevos en `__tests__/entrenosV2.test.js`; en `editarEjercicioUI.test.js` solo cambia la consulta de la fecha ISO.
- Revisión de código (Opus): `CODIGO_APROBADO`. Arreglados: «Ver progreso» visible, chips con `formatearKg`, sin «máx 0 kg», volumen de la tarjeta derivado de las series (cuadra con el resumen), pesos repetidos y en gris con un decimal.
- Emulador: ejercicio de prueba «Press declinado con barra» (60 × 8, 60 × 10). Al reabrirlo sale «La última vez · sábado 28 de noviembre» con los valores en gris; «Repetir» llena la tabla. Capturas en `specs/037-rediseno-ui/capturas/fase3/` (1.0 y 130 %). Registro y sesión de prueba borrados; letra devuelta a 1.0.
- Metro se quedó colgado («Failed to download remote update»): se paró el proceso huérfano y se volvió a arrancar.
