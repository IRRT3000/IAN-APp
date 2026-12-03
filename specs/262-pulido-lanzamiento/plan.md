# Plan Spec 262

Cada punto se localiza con grep (los archivos grandes solo por rangos) y se cambia lo mínimo.
1. CA-1: `src/utils/progresoGemini.js` y el evento `onProgreso` de reintento en `src/services/gemini.js` (`ejecutarConFailover`): añadir `status` al evento si falta; texto de red.
2. CA-2: grep `modeloUsado` en `src/components`; quitar solo lo que se pinta.
3. CA-3: `Platform.OS === 'web'` en los dos textos de `PanelConfiguracionLateral.jsx`.
4. CA-4: `src/services/respaldo.js` `nombreArchivoRespaldo` y `PREFIJO_RESPALDO` (lista de prefijos para la limpieza).
5. CA-5: `src/components/entrenamientos/TarjetaAnalisisSesion.jsx` y quien lo envuelve (buscar el segundo «Cerrar»); fila de acciones con `flexWrap` (INC-036: en RNW `flex: N` no baja de línea; usar bases en px o `flexWrap` con anchos mínimos).
6. CA-6: grep en `src/components/cambioFisico/` de la fecha cruda; usar el formateador de fechas ya existente (`etiquetaFecha` o el que use Entrenos).
7. CA-7: grep `toFixed(` y `String(` de pesos en la tarjeta de compartir y en Físico; usar `formatearDecimal`/`formatearPesoSerie`; unificar miles con el formateador que ya agrupa (ver cuál produce «15 255»).
8. CA-8: paso de fecha del alta (`components/onboarding/`) y la ficha de perfil (`useDerivadosOnboarding.js:145`).
9. Tests `__tests__/spec262.test.js` para CA-1 a CA-4 y CA-8; revisión visual web para CA-5 a CA-7.

## Correcciones tras la revisión del plan (ronda 1)
- CA medibles (sustituyen la redacción de CA-5 a CA-8):
  - CA-5: test de render: el análisis de sesión tiene exactamente un botón «Cerrar»; en Playwright a 360 y 412 px, el botón «Volver a analizar» tiene `scrollWidth <= clientWidth` y su texto ocupa una línea.
  - CA-6: test: la función que forma la fecha de un chequeo de Físico con `fecha: '2026-12-07'` y `hora12h: '07:36'` no contiene `/\d{4}-\d{2}-\d{2}/`.
  - CA-7: test: los textos de la tarjeta de rutina terminada y del análisis de sesión con volumen 15255,5 y 5977,5 kg usan el mismo formateador (misma función, mismo resultado que `formatearPesoSerie`); la tarjeta de compartir con 28,5 da «28,5».
  - CA-8: test: el paso de fecha de nacimiento no tiene ningún `Text` «—» suelto; la ficha de perfil sin `fechaInicioEntreno` ni experiencia no muestra la fila de experiencia (cambiar quien la pinta, no el valor por defecto de `useDerivadosOnboarding.js`).
- CA-4: `PREFIJO_RESPALDO` pasa a lista `['respaldo-fitness-', 'respaldo-ixn-']`; actualizar `respaldo.test.js`, `spec197AvisosRespaldoAgua.test.js` y `spec119Servicio.test.js`.
- CA-1: el evento de reintento (`gemini.js` ~935) añade `status: error?.status`; `textoProgresoGemini` usa `status === 'RED'`.
- CA-2: solo `ResumenEstudioCard.jsx:509` pinta el modelo.
- CA-3: cambian los textos de `PanelConfiguracionLateral.jsx` ~358 y ~1073; el ~366 se deja igual salvo que también diga «teléfono».
- Snapshots de Físico (`caracterizacionCambioFisico.test.js.snap`) se regeneran con justificación en tasks.md.
