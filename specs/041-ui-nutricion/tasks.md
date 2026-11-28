# Tareas — Spec 041
- [x] T1 `comidasRecientes` + tests (CA-1)
- [x] T2 Nutrición v2: encabezado, resumen, registrar, lista y vacío (RF-1 a RF-4, RF-6, RF-7)
- [x] T3 Recientes (RF-5)
- [x] T4 Tests de UI (CA-2, CA-3, CA-4)
- [x] T5 `npm run gate` (CA-5)
- [x] T6 Revisión de código (Opus)
- [x] T7 Emulador y capturas (CA-6)
- [x] T8 `MEMORY.md`

## Resultado (2026-11-28)
- Plan: `PLAN_APROBADO` (Sonnet) con notas aplicadas (ventana con aritmética local, booleano de la clave con `.catch`, guardia de doble toque, tests con clave ficticia).
- `npm run gate`: 63 suites, 951 tests en verde. Tests nuevos: `comidasRecientes.test.js` y `nutricionV2.test.js`; `nutricionManualUI.test.js` sin cambios.
- Revisión de código (Opus): `CODIGO_APROBADO`. Arreglados: `Chip` solo expone `aria-checked` en radio y checkbox, «Foto» corto como secundario, ancho máximo en los chips de recientes. Etiquetas visibles de macros cortas (Proteína, Carbos, Grasa) con la accesible completa.
- Emulador: capturas en `specs/037-rediseno-ui/capturas/fase4/` (1.0 y 130 %). El emulador no tiene clave de Gemini: se ve el estado guiado con «Manual» como principal. Los recientes no se ven porque solo hay comidas de hoy (cubiertos por tests). La comida real del día sigue intacta; no se añadieron datos.
- Queda sin uso la prop `onAbrirEdicionPerfil` de Nutrición (el perfil se abre desde Físico y Configuración).
