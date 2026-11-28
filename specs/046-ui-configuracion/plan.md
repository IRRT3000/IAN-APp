# Plan — Spec 046

## Archivos
- **`src/components/PanelConfiguracionLateral.jsx`** (≈1430 líneas, por rangos):
  - `ANCHO_DRAWER = windowWidth` (el resto de la animación y el gesto usan esa constante y no cambian).
  - Cabecera: botón de volver (`Pulsable` o `TouchableOpacity` con rol, etiqueta «Cerrar configuración», `hitSlop`) a la izquierda y título `title1`; se quita el botón X.
  - `EncabezadoSeccion` antes de la tarjeta de perfil, el bloque de sonidos, `SeccionRespaldo` y el bloque de estado de la clave.
  - Estilos: `drawerContenedor` con fondo `canvas`, sin `borderLeft`, sombra ni `elevation`; `paddingHorizontal: TOKENS.layout.screenMargin`; cabecera sin borde inferior.
- **Tests**: `__tests__/configuracionV2.test.js` (CA-1) con los servicios de clave, sonidos y respaldo simulados.

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS sin BLOQUEANTE, Sonnet)
- El velo (`backdrop`) se queda: con el panel a ancho completo no se ve, pero sigue siendo el botón «Cerrar panel de configuración» (RF-4).
- La cabecera es un `TouchableOpacity` (rol, etiqueta, 44 pt) más el título `title1`; no se reutiliza `EncabezadoPantalla` porque el panel ya aplica `insets.headerPaddingTop`.
- Estilos nuevos solo con tokens (el test de la Spec 044 prohíbe hex y `rgba(` en este archivo).
- Test de UI: monta el panel con `test-utils/setupComponentes` (mock de Reanimated y `jestSetup` de Gesture Handler) y los servicios de clave simulados; comprueba encabezado, secciones y que «Cerrar configuración» termina llamando a `onCerrar` (con temporizadores reales y `waitFor`). Si el callback del resorte no se dispara en el mock, se comprueba solo el botón y se documenta.

## Decisiones
- Se mantiene el componente y su lógica (montaje, animación de entrada y salida, gesto) para no tocar el flujo de la clave de API ni el respaldo; solo cambian anchura, cabecera, secciones y estilos.

## Riesgos
- Con ancho completo, el umbral del gesto (25 % del ancho) pide un deslizamiento más largo; se acepta (sigue el botón y Atrás).
