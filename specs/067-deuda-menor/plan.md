# Plan — Spec 067

## Archivos
- **`src/theme/tokens.js`**: añadir el bloque `hitSlop: { textoCompacto: { top: 12, bottom: 12, left: 12, right: 12 } }`. Hay que comprobar si `tokensV2.test.js` valida la forma de los tokens y añadir el bloque a lo que espere.
- **`TarjetaMotivacion.jsx`** y **`nutricion/TarjetaAgua.jsx`**: usar `TOKENS.hitSlop.textoCompacto`. Quitar la constante y su importación.
- **`PanelConfiguracionLateral.jsx`**: `ES_WEB` es una constante de módulo que se calcula al importar. Por eso el test web tiene que fijar `Platform.OS` **antes** de importar el panel, con `jest.isolateModules` o con `require` dentro del test tras `Platform.OS = 'web'`, y restaurarlo en `afterEach`.
- **Tests**:
  - Nuevo `__tests__/configuracionWeb.test.js` (RF-2), con los mismos mocks que `configuracionV2`.
  - Nuevo `__tests__/analisisComidaTextos.test.js` (RF-3). Se simula `analizarComidaGemini` (o el nombre que use `ModalAnalisisComida`; buscarlo con grep) con una promesa que se resuelve después. Así se puede comprobar primero el texto de progreso y después el de revisión.

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS sin BLOQUEANTE, Sonnet)
- **Token.** `tokens.js` es un único literal, así que `hitSlop.textoCompacto` se escribe con el valor 12 y un comentario que lo relaciona con `spacing.ms`. `tokensV2` no limita las claves.
- **Test web.** No se usa `isolateModules`. En su propio archivo, se fija `require('react-native').Platform.OS = 'web'` (o `jest.replaceProperty`) antes de hacer `require` del panel, y se restaura en `afterAll`.
- **Análisis por foto.** El servicio se llama `analizarComidaConGemini`. Se copia el patrón de `anuncios.test.js` y `feedbackResultados.test.js` (`jest.spyOn` y avanzar el modal hasta la revisión). El texto de progreso se comprueba con una promesa diferida.

## Riesgos
- En la web, el panel puede depender de otras ramas de `Platform` (teclado, alturas). El test solo comprueba textos.
