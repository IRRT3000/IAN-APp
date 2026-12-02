# Plan 216
1. `src/theme/tokens.js`: `layout.anchoMaxApp: 540` con comentario Spec 216.
2. `src/utils/barraPestanas.js`: `export const ANCHO_MAX_APP = TOKENS.layout.anchoMaxApp;` (importar TOKENS si falta).
3. `App.js` `contenedorPrincipal`: `maxWidth: TOKENS.layout.anchoMaxApp`.
4. `src/components/LiveModeModal.jsx`: envolver el `KeyboardAvoidingView` en `<View style={styles.fondoModal}>` (`flex: 1`, `canvas`); `contenedorModal` suma `width: '100%'`, `maxWidth: TOKENS.layout.anchoMaxApp`, `alignSelf: 'center'`. En la línea ~1326 usar `Math.min(anchoVentana, TOKENS.layout.anchoMaxApp)`.
5. Test en `__tests__/spec213a216.test.js`: el estilo de `teclado-live-mode` trae el maxWidth y el centrado; `ANCHO_MAX_APP` es el token.
