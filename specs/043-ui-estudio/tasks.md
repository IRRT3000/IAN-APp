# Tareas — Spec 043
- [x] T1 Token `escalaConcentracion` + contraste
- [x] T2 `EstudioView` v2 (RF-1 a RF-6)
- [x] T3 Paleta a tokens en las tres piezas de estudio (RF-7)
- [x] T4 Tests (CA-1, CA-2)
- [x] T5 `npm run gate` (CA-3)
- [x] T6 Revisión de código (Opus)
- [x] T7 Emulador y capturas (CA-4)
- [x] T8 `MEMORY.md`

## Resultado (2026-11-28)
- Plan: `PLAN_APROBADO` (Sonnet) con notas aplicadas (token `escalaComprension` con las claves reales, condición `sesionesDelDia.length > 0 || entradaResumen`, contraste de la escala).
- `npm run gate`: 65 suites, 964 tests en verde. Tests nuevos en `estudioV2.test.js`; `tokensV2` vigila que los cuatro archivos de Estudio no tengan hex.
- Revisión de código (Opus): `CODIGO_APROBADO`. Arreglados: `hitSlop` en las pastillas de materia (36 → 44), relleno del badge personal en `surfaceElevated`, y `fechaEncabezado` llevada a `utils/etiquetasFecha` (estaba copiada en cinco vistas).
- Emulador: capturas en `specs/037-rediseno-ui/capturas/fase6/` (1.0 y 130 %). El emulador no tiene sesiones de estudio: se ve el estado vacío y el resumen con IA oculto. Sin datos de prueba; letra devuelta a 1.0.
