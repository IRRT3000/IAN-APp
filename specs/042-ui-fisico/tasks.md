# Tareas — Spec 042
- [x] T1 Encabezado, vacío y `ctxRender` en `CambioFisicoView` (RF-1, RF-7)
- [x] T2 Cabecera de lista v2: historial, perfil, peso, nuevo chequeo y sección (RF-2 a RF-6)
- [x] T3 Estilos a tokens y limpieza de huérfanos
- [x] T4 Test de UI (CA-1) y snapshots revisados (CA-2)
- [x] T5 `npm run gate` (CA-3, CA-4)
- [x] T6 Revisión de código (Opus)
- [x] T7 Emulador y capturas (CA-5)
- [x] T8 `MEMORY.md`

## Resultado (2026-11-28)
- Plan: `PLAN_APROBADO` (Sonnet) con notas aplicadas (`fechaHoy` del hook, desvío documentado: sin tarjeta «Peso» propia, un solo primario en «Nuevo chequeo»).
- `npm run gate`: 64 suites, 953 tests en verde. Snapshots de `caracterizacionCambioFisico` regenerados a propósito tras revisar el diff (solo textos y estructura v2). El test de caracterización ahora busca «Galería».
- Revisión de código (Opus): `CODIGO_APROBADO`. Arreglados: coma decimal en peso y altura, botón «Galería» sin «(1–10)» (se cortaba al 130 %; el límite ya lo dice el texto «Elige de 1 a 10 fotos» y la etiqueta accesible), `EncabezadoSeccion` admite dos líneas.
- Emulador: capturas en `specs/037-rediseno-ui/capturas/fase5/` (1.0 y 130 %). Sin datos de prueba; letra devuelta a 1.0.
- Nota: el engranaje gris que tapa la primera letra de los títulos en las capturas es el botón de herramientas de Expo Go, no de la app.
