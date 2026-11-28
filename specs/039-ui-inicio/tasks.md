# Tareas — Spec 039
- [x] T1 `useMetaNutricionActiva` + test (CA-5)
- [x] T2 Inicio v2 en `MenuBienvenida` (RF-1 a RF-4, RF-6)
- [x] T3 `TarjetaMotivacion` v2 (RF-5, CA-4)
- [x] T4 `App.js`: margen y datos (RF-7, RF-8)
- [x] T5 Test de UI de Inicio (CA-1 a CA-3)
- [x] T6 `npm run gate` (CA-6)
- [x] T7 Revisión de código (Opus)
- [x] T8 Emulador y capturas (CA-7)
- [x] T9 `MEMORY.md`

## Resultado (2026-11-28)
- Plan: `CAMBIOS_REQUERIDOS` (Sonnet) por un BLOQUEANTE (`resolverMetaActiva` nunca devuelve `null` y la meta caía a 182 cm / 74 kg); resuelto con `perfilCompleto` y `resolverMetaParaMostrar`; re-revisión `PLAN_APROBADO`.
- `npm run gate`: 60 suites, 931 tests en verde, sin cambios de snapshots. Tests en `__tests__/inicioV2.test.js` (CA-1 a CA-3 y CA-5, este último dentro del mismo archivo).
- Revisión de código (Opus): `CODIGO_APROBADO`. Arreglados: unidad «/ 2800 kcal», el mes sale de `fechaHoy`, la tarjeta de perfil no sale si hay meta manual, tope de escala en las cifras de la semana; anotado el desvío del mes sin tarjeta.
- Emulador: capturas en `specs/037-rediseno-ui/capturas/fase2/` (1.0 y 130 %). El botón principal se ve sin desplazar; nada se corta al 130 %. Sin datos de prueba; letra devuelta a 1.0.
- `tsconfig.json` lo regenera Expo al arrancar Metro: no se commitea.
