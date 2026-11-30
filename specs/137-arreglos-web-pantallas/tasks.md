# Tareas — Spec 137

- [x] **W1.** `public/index.html`: `h1:focus, h2:focus, h3:focus, [role="heading"][tabindex="-1"]:focus { outline: none; }`
  (solo títulos). Comprobado que la regla llega al `index.html` del build web.
- [x] **W2.** `gestorModales.abrir(id, opener)`: usa `opener` si es enfocable y está conectado; si no, `obtenerActivo()`.
  `ModalAccesible` guarda `document.activeElement` en un `useLayoutEffect` al pasar `visible` a true y lo pasa al gestor.
- [x] **W3.** `PanelConfiguracionLateral`: el cierre animado pasa a `withTiming(ANCHO_DRAWER, { duration: 200 })` con
  `finalizarCierre` en su callback (`finished`, protegido por `cerrandoRef`); el fundido del fondo también dura 200 ms.
  La apertura sigue con su resorte; sin animaciones, nada cambia. El arrastre cierra por `cerrarDrawer`.
- [x] **W4.** `SelectorSemanal`: `minWidth` de cada día de 40 a 36 (7 × 36 + 6 × 4 = 276 ≤ 280). `gap: 2` no bastaba
  (7 × 40 + 6 × 2 = 292 > 280) y además movía la tira a 390 px.
- [x] **W5, chip.** `base/Chip.jsx`: `paddingVertical: 4` solo con escala efectiva > 1,2 (con letra normal los
  «Recientes» de Nutrición ya van en dos líneas y habrían crecido 8 px a 390).
- [x] **W5, botón.** `base/Boton.jsx`: la fila no pasa del ancho del botón (`maxWidth: '100%'`) y, con escala efectiva
  > 1,2, `numberOfLines={2}` y texto centrado.
- [x] **W5, «Empiezas».** `base/FilaMetricas.jsx` (`columnas={2}`): una columna con escala ≥ 1,3 (antes > 1,3) bajo 340 px.
  `flexShrink` en el valor de `Metrica` no sirve en la web: una sola palabra no baja de su ancho mínimo y
  `adjustsFontSizeToFit` no existe en react-native-web.
- [x] **W5, alta.** `renderPaso4Objetivo` / `estilosParte2.js`: la tarjeta tiene `padding: 16` y ningún alto fijo; crece
  con el texto. Sin cambios.
- [x] **Pruebas.** `__tests__/spec137WebPantallas.test.js` (19 pruebas). Ajustados: `barraYTiraV2.test.js` (40 → 36) y los
  4 snapshots de `caracterizacionCambioFisico` (minWidth 36, botón con 2 líneas/centrado/`maxWidth`, relleno del chip;
  Jest monta con letra del sistema grande).
- [x] **Verificación** en Playwright (320, 360 y 390 px). Ver la nota de mediciones en `spec.md`.
- [x] `npx eslint .`, `npx jest` (235 suites, 3920 pruebas) y `npm run bundle:check` en verde.
