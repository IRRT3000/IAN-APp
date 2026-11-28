# Tareas — Spec 038
- [x] T1 Tokens v2 + test (CA-1)
- [x] T2 Componentes base + `index.js` + tests (CA-2)
- [x] T3 Barra de pestañas v2 (RF-3)
- [x] T4 Tira semanal (RF-4)
- [x] T5 Hueco de la barra en las vistas (RF-5)
- [x] T6 Test estático sin hex (CA-3)
- [x] T7 `npm run gate` y snapshots revisados (CA-4, CA-5)
- [x] T8 Revisión de código (Opus)
- [x] T9 Emulador y capturas (CA-6)
- [x] T10 `MEMORY.md` / `TROUBLESHOOTING.md`

## Resultado (2026-11-28)
- Plan: `CAMBIOS_REQUERIDOS` (Sonnet) por un BLOQUEANTE de contraste; corregido (`surfaceInteractive` se queda en `#222222`) y re-revisión `PLAN_APROBADO`.
- `npm run gate`: 59 suites, 920 tests en verde. Snapshots regenerados (11, en `caracterizacionCambioFisico` y `caracterizacionOnboarding`): el diff revisado es de estilo (hex, radios, tamaños) más la estructura de la tira semanal, que pierde «HOY» y «22/11» a propósito.
- Revisión de código (Opus): `CODIGO_APROBADO`. Arreglados: el saludo de Inicio se ajusta al ancho con letra grande, `Tarjeta` aplica `style` a la caja también con `onPress`, `BarraProgreso` sin `aria-value*` cuando no hay meta, `BannerHistorial` anuncia con `anunciar`, `.set()` en la barra y fuera la fórmula muerta `bottomBarClearance` de `useSafeInsets`. Aceptados: `Metrica` como nodo accesible sin rol y la tira sin marca propia de «hoy» cuando está seleccionada.
- Emulador (medium_phone, Expo Go, Metro 8082): capturas en `specs/037-rediseno-ui/capturas/fase1/` (1.0) y `fase1/130/`. Barra anclada sin tapar listas, etiquetas sin cortes al 130 %, tira de 56 pt. Letra devuelta a 1.0. No se crearon datos de prueba.
- Pendiente para las fases siguientes: los encabezados de cada vista (Entrenos arranca pegado a la barra de estado), los textos con jerga y los hex `#0A0A0A` de `CatalogoEjerciciosModal` y `DetalleSesionEstudioModal`.
