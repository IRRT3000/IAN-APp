# Tareas de la Spec 286
- [x] Separador, Seccion, FilaLista, CifraHeroe (CA-1 a CA-5)
- [x] Boton secundario, Chip inactivo y BotonIA sin borde visible (CA-6)
- [x] Exportar en base/index.js (CA-7)
- [x] `__tests__/spec286PiezasSinCaja.test.js`
- [x] Tests actualizados a propósito por CA-6:
  - `__tests__/spec167IA.test.js` («mismo alto, radio y colores que el Boton secundario»): fondo y borde pasan de `surfaceElevated`/`borderStrong` a `surfaceInteractive`.
- [x] DialogoApp secundario alineado (paso 7b) y su test:
  - `__tests__/dialogoApp.test.js` (CA-7 de la Spec 096): el fondo de «Cancelar» pasa de `surfaceElevated` a `surfaceInteractive`.
- [x] Snapshots de caracterización regenerados (solo colores) y anotados:
  - `__tests__/__snapshots__/caracterizacionCambioFisico.test.js.snap`: 20 nodos (Chip sin seleccionar y Boton secundario) pasan de `#1C1B19`/`#3D3B37` a `#21201D` en fondo y borde. Nada más cambia.
  - `caracterizacionOnboarding.test.js.snap` no falló con los colores nuevos, así que no se regeneró.
- [x] `npm run gate`: lint 0 errores, 344 suites y 5385 tests en verde, 20 snapshots, bundle:check limpio.

## Tras la revisión de código
- Corregido: `FilaLista` y `CifraHeroe` anuncian un valor 0 y no dicen «undefined» (menor de los dos revisores).
- Pendiente para la Spec 295: un `Boton` secundario deshabilitado se ve igual que uno habilitado (`accentDisabled` = `surfaceInteractive`); solo cambia el texto.
- Pendiente para 290–297: en web, `FilaLista` y `CifraHeroe` sin `onPress` se leen por partes; `FilaLista` no trae sangría propia.
