# Plan — Spec 035

## Archivos
- `src/components/LiveModeModal.jsx` (>500 líneas; rangos): importar `KeyboardAvoidingView` de `react-native` y cambiar el `<View style={[styles.contenedorModal, { paddingTop: insets.headerPaddingTop }]}>` raíz (y su cierre) por `<KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[...mismo estilo...]}>`. `Platform` ya está importado.
- `src/components/SesionEstudioModal.jsx`: el mismo cambio con su `<View style={[styles.contenedorModal, { paddingTop: insets.top }]}>`.
- Nada más cambia: la barra del teclado ya está en el flujo (no absoluta) y la barra inferior absoluta solo se pinta sin teclado.
- Test nuevo `__tests__/tecladoModales.test.js`: renderiza ambos modales con `Platform.OS` forzado a `android` y a `ios` (con `jest.replaceProperty` o mock de `Platform`) y busca el `KeyboardAvoidingView` por tipo con `UNSAFE_getByType` si existe en RNTL 14; si no, comprueba el código fuente con una prueba estática (lectura del archivo) que exija `KeyboardAvoidingView` y el `behavior` condicional.

## Cambio tras la revisión del plan y la prueba en el emulador
- La revisión pidió un test medible y montar también `SesionEstudioModal`: el test captura los oyentes de `Keyboard.addListener` con `jest.spyOn`, fuerza `Platform.OS` y comprueba el `paddingBottom` de la raíz por `testID`.
- En el emulador `behavior="height"` no movió la barra (seguía en y=2288–2379 con el teclado desde y=1633). Se cambió a `useAlturaTecladoAndroid` + `paddingBottom`; con `endCoordinates.height` la barra quedaba 44 px tapada, y con `altoPantalla − screenY` queda justo encima (y=1522–1614).

## Riesgos
- `behavior="height"` puede dejar un hueco si el teclado no informa la altura bien con edge-to-edge; la Spec 029 lo probó en Nutrición y funcionó. Se verifica en el emulador.

## Cierre
`npm run gate`, revisión de código, emulador (CA-3), `MEMORY.md`/`TROUBLESHOOTING.md` (ampliar INC-016), commit local.
