# Tareas de la Spec 311
- [x] CA-1 a CA-5
  - CA-1 `inicio/AnillosDelDia.jsx`: cifra y meta en un `Text` (`lineaCifra`); `filaCifra` borrado. `styles.meta` conserva `flexShrink`/`maxWidth` (los pide spec304) aunque dentro de un `Text` no tengan efecto.
  - CA-2 `ModalComidaManual.jsx`: `View` con `inputSimple` + `campoNombre` + `marcoNombre` envuelve al `TextInput` (`textoNombre`, sin borde).
  - CA-3 `BarraNavegacionInferior.jsx`: `tecladoAbierto` con `keyboardDidShow`/`keyboardDidHide` solo en Android; `return null` tras los hooks.
  - CA-4 `CambioFisicoView.jsx` + `cambioFisico/renderCabeceraLista.js` + `base/Seccion.jsx` (acepta `onLayout`): la posición de la bandeja es la suma de los `y` de la cabecera, la sección «Fotos» y la bandeja; la primera medida de la bandeja recién montada llama a `scrollToOffset` (margen = `barHeight` + `spacing.md`, por la barra compacta). Los `alMedir*` van en `useCallback`; el `Object.assign(ctxRender…)` lleva `eslint-disable-next-line react-hooks/refs` justificado (las refs solo se leen en `onLayout`).
  - CA-5a `cambioFisico/renderModalBascula.js`: texto visible «Analizar con IA»; el nombre accesible (`etiquetaAccesible` de `BotonIA` y `accessibilityLabel` del `Tocable`) también pasa a «Analizar con IA», para que contenga el texto visible (WCAG 2.5.3, revisión de código).
  - CA-5b `EntrenamientosView.jsx`: cada métrica de la fila lleva `metricaValorArriba` (`flexDirection: 'column-reverse'`, valor arriba y etiqueta abajo). `base/Metrica` no cambia; se mantienen `filaMetricasArriba` y `lineasEtiqueta: 2`.
- [x] Test (`__tests__/spec311AndroidUltimaMilla.test.js`) y gate
## Tests actualizados a propósito
- `__tests__/spec307AndroidPulido.test.js` (f): el estilo `[styles.inputSimple, propios.campoNombre]` pasa al `View` que envuelve, con `propios.marcoNombre` (CA-2).
- `__tests__/caracterizacionCambioFisico.test.js`: busca el texto visible «Analizar con IA» (CA-5a).
- `__tests__/__snapshots__/caracterizacionCambioFisico.test.js.snap`: regenerado; solo `onLayout` nuevos en la cabecera, la sección «Fotos» y la bandeja (CA-4) y el texto y el `accessibilityLabel` «Analizar con IA» (CA-5a).
- `__tests__/registrarYSaltar.test.js` (267, 274), `__tests__/spec162Esqueletos.test.js` (142), `__tests__/spec115Apartados.test.js` (155) y `__tests__/spec307AndroidPulido.test.js` (66): buscan el botón por el nombre accesible nuevo «Analizar con IA» (CA-5a, WCAG 2.5.3).
- `__tests__/spec311AndroidUltimaMilla.test.js` (CA-5a): exige `etiquetaAccesible` y `accessibilityLabel` «Analizar con IA» y que no quede «Analizar con Gemini» como etiqueta.
