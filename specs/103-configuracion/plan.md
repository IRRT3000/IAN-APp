# Plan — Spec 103

**Requisitos previos:** Specs 094 (en `ca65554`), 096 y 102 integradas. La 096 cambia `mostrarAlerta` y monta `DialogoApp`. La 102 añade `onAbrirConfiguracion` en Nutrición, y de ella sale `seccionInicial="gemini"`. `PanelConfiguracionLateral.jsx` tiene 1567 líneas: localizar con grep y leer solo rangos. Las líneas citadas son de hoy.

**Por qué un almacén en memoria y no un contexto de React**
- `base/Texto` y `usePreferenciaMovimiento` se usan en cientos de sitios, también dentro de los `Modal` y en tests que montan un componente suelto.
- Un almacén de módulo con `useSyncExternalStore` (el mismo patrón que `utils/movimiento.jsx:16-46`) funciona sin proveedor, y los tests lo reinician con una función `__reiniciar…ParaTests`.

1. **`src/utils/estadoPantalla.js`** (puro, sin AsyncStorage)
   - Estado `{ tamanoTexto: 'normal', quitarAnimaciones: false }`, `obtenerEstadoPantalla()`, `fijarTamanoTexto(v)` (sanea a la lista cerrada), `fijarQuitarAnimaciones(b)`, `suscribirPantalla(fn)` y `__reiniciarPantallaParaTests()`.
   - `FACTORES_TEXTO = { normal: 1, grande: 1.15, muy_grande: 1.3 }` y `useFactorTexto()` con `useSyncExternalStore`.
   - Solo emite si el valor cambia.

2. **`src/utils/escalaTexto.js`**: `escalarEstilo(estilo, factorApp, maxFontSizeMultiplier)` (CA-1).
   - `tope = maxFontSizeMultiplier > 0 ? maxFontSizeMultiplier : TOKENS.escalaTexto.max`;
   - `f = Math.min(factorApp, tope)`;
   - si `f === 1`, devuelve `{ style: estilo, maxFontSizeMultiplier: tope }` sin copiar;
   - si no, `StyleSheet.flatten(estilo)` y luego `{ ...plano, fontSize: plano.fontSize * f, lineHeight: plano.lineHeight ? plano.lineHeight * f : undefined }`, sin claves `undefined`, y `maxFontSizeMultiplier: tope / f`. Sin `fontSize` explícito se toma 14 (el valor por defecto de RN).

3. **`components/base/Texto.jsx:15-21`**
   - `Text` y `TextInput` llaman a `useFactorTexto()` y `escalarEstilo(props.style, factor, props.maxFontSizeMultiplier)`.
   - Pasan `style` y `maxFontSizeMultiplier` resultantes. Con factor 1 el JSX resultante es idéntico al de hoy (no cambia ningún snapshot).

4. **`utils/movimiento.jsx:49-55`**
   - `usePreferenciaMovimiento` combina el sistema con la app: `reducir = sistema || quitarAnimaciones`, con un segundo `useSyncExternalStore(suscribirPantalla, …)`.
   - Devuelve además `{ reducirSistema }` para la frase de RF-3.
   - `ConfigMovimientoReducido` (`:64-67`) no cambia: ya usa el hook.
   - `components/ModalAccesible.jsx:78-81`: `const { reducir } = usePreferenciaMovimiento()` y `animationType={reducir ? 'none' : props.animationType}`, en nativo y en web. Es un hook en la raíz del componente, antes del `if`.

5. **`src/services/preferenciasPantalla.js`** (sigue el patrón de `preferenciaHapticos.js`)
   - `cargarPreferenciasPantalla()`: `leerPreferencias()` de `sonidos.js` y luego `fijar*`. Nunca lanza.
   - `guardarTamanoTexto(v)` y `guardarQuitarAnimaciones(b)`: primero `fijar*` (en vivo), luego `setItem(CLAVE_PREFERENCIAS, { ...preferencias, campo })`. Un error se traga, como en `establecerSonidosActivos`.
   - `App.js:628-633`: añadir `cargarPreferenciasPantalla()` al efecto de arranque.
   - En el panel, `onRestauradoInterno` (`:681-692`) también llama a `cargarPreferenciasPantalla()`.

6. **`PanelConfiguracionLateral.jsx`**
   - **Pantalla** (RF-1 a RF-3): componente nuevo `components/configuracion/SeccionPantalla.jsx`, para no hacer crecer el panel. Va entre el final de Perfil (`:~620`) y `EncabezadoSeccion etiqueta="Sonido"` (`:623`).
     - Chips con `Chip` de `components/base` y `aria-checked`, dentro de un `View accessibilityRole="radiogroup"`.
     - `Switch` con la misma forma que «Vibraciones» (`:644-661`).
     - El ejemplo y la frase del sistema usan tokens y la escala de 4 pt.
   - **Gemini plegada** (RF-5):
     - estado `geminiAbierta` y prop nueva `seccionInicial`;
     - en el efecto de apertura (`:177-198`), `setGeminiAbierta(seccionInicial === 'gemini')`;
     - el bloque `:696-~995` pasa debajo de «Respaldo» (ya lo está) y queda envuelto en `{geminiAbierta ? … : null}`;
     - la cabecera es un `Pulsable` con `aria-expanded`, chevron `chevron-down` girado 180° sin animación con `reducir`, y el estado a partir de `tieneClaveConfigurada`;
     - para desplazar hasta ella, `onLayout` guarda la `y` y, si `seccionInicial === 'gemini'`, `scrollRef.current?.scrollTo({ y, animated: !reducir })` una vez.
   - **Datos** (RF-6): componente nuevo `components/configuracion/SeccionBorrarDatos.jsx` `{ onBorrado }`, después del bloque de Gemini y antes de los créditos (`:~997`).
     - Las dos confirmaciones encadenadas con `mostrarAlerta`, con un candado `useRef`.
     - Después: `anunciar(...)`, `onBorrado({ ok, resultado })`.
     - El panel pasa `onBorrado` a `cerrarDrawer()` y luego a `onDatosBorrados?.()`. También resetea `setSonidosActivosUI(null)` y `setHapticosUI(null)`.
   - **Experiencia** (RF-8, `:555-561`): si `tiempoEntrenoPasaporte.mesesTotales === 0 && tiempoEntrenoPasaporte.dias === 0`, el texto es «Experiencia: empiezas ahora (desde …)».

7. **Escape (RF-7)**
   - Reproducir primero en la build web con Playwright: abrir con el engranaje, pulsar Escape, ver si se llama a `cerrarDrawer` y si `finalizarCierre` llega a ejecutarse.
   - Hipótesis por orden:
     1. RNW no considera activo el modal del panel (pila `activeModalStack`), por ejemplo porque la `RegionAnuncios` o un `Modal` oculto se apiló después;
     2. el `withSpring` de `cerrarDrawer` (`:151-167`) no llama a su callback con `finished` en la web;
     3. `cerrandoRef` quedó en `true` desde un cierre anterior.
   - Arreglo mínimo según la causa. Para (2), el cierre con `reducir` no espera al resorte: `animarSegun(reducir, …)` y luego `finalizarCierre()` directo. Para (3), reset en `finalizarCierre` y al abrir, que ya existe: verificar.
   - El foco vuelve al engranaje con el `gestorModales` de `ModalAccesible` (ya lo hace al desmontar).
   - La causa va a `tasks.md` y, si es general, a TROUBLESHOOTING.

8. **`src/services/borrarTodo.js`**: `borrarTodosLosDatos()` con los pasos 1 a 6 de RF-6.
   - Importa `confirmarPendiente`, `desactivarRecordatorio`, `eliminarApiKeyGemini`, `limpiarRespaldosTemporales` (`respaldo.js:394`), `cargarPreferenciaSonidos`, `cargarHapticos`, `recargarMetaSemanal` y `cargarPreferenciasPantalla`.
   - `PREFIJO_CLAVES_APP = '@fitness_tracker_'`.
   - Fotos nativas: `new Directory(Paths.document, 'fotos')`, con `exists` y luego `delete()`, cargando `expo-file-system` con `require` como `fotosStorage.js:36`. En la web no hace nada (sus fotos son claves con el prefijo).
   - Antes de cerrar, `grep -rn "AsyncStorage.setItem(" src` y confirmar que ninguna clave de la app escapa del prefijo. Las claves de `expo-notifications` u otras librerías no se tocan.
   - Devuelve `{ fotosBorradas, claveBorrada }`.

9. **App.js**
   - `<PanelConfiguracionLateral>` (`:597-609`) recibe `seccionInicial` (estado puesto por `abrirConfiguracion(seccion)`; se limpia en `cerrarConfiguracion`) y `onDatosBorrados`.
   - `abrirConfiguracion` (`:82-85`) acepta un argumento opcional. Hay que comprobar que los llamadores actuales (`:548`, el engranaje) no le pasan un evento: si se lo pasan, se envuelven en `() => abrirConfiguracion()`. Nutrición (Spec 102) llama a `abrirConfiguracion('gemini')`.
   - `onDatosBorrados`: `navegar('bienvenida')` (Inicio) y luego `sincronizarDatos()`. La bienvenida la abre `debeAbrirBienvenida`.

10. **Físico** (RF-8): `cambioFisico/renderCabeceraLista.js:32`, la etiqueta pasa a «Experiencia». `utils/textosPerfil.js:31`, de `'Hoy'` a `'Empiezas'`. Revisar con grep los tests que esperan «Entrenando» u «Hoy».

11. **Tests**
    - `__tests__/escalaTexto.test.js`: CA-1 y CA-2.
    - `__tests__/preferenciasPantalla.test.js`: CA-3, CA-4 (amplía `movimiento.test.js` con `__reiniciarPantallaParaTests`) y CA-5.
    - `__tests__/configuracionPantalla.test.js`: CA-6, CA-7 y CA-12.
    - `__tests__/borrarTodo.test.js`: CA-8 (mock de AsyncStorage con claves ajenas y mock de `expo-file-system`), CA-9 y CA-10 (render de App o test de la función de App).
    - `__tests__/respaldo.test.js`: CA-13.
    - Actualizar `configuracionV2.test.js` y `configuracionWeb.test.js` para desplegar Gemini antes de usar el campo.
    - `setupComponentes` reinicia `estadoPantalla` en `beforeEach`.

12. **Cierre**
    - `npm run gate`, `tasks.md` (CA-11 con la causa del Escape y capturas a 390 px con «Más grande») y revisión de código.
    - Probar en la web el texto «Más grande» en Inicio, Nutrición y Live Mode, y «Quitar animaciones» con la hoja «Registrar» (INC-018: cada cambio de movimiento también en el navegador).
    - En MEMORY: «Spec 103: `estadoPantalla` (tamaño de texto 1/1,15/1,3 y quitar animaciones) en las preferencias; `base/Texto` escala sin pasar del `maxFontSizeMultiplier`; `usePreferenciaMovimiento` = sistema o app; `ModalAccesible` sin `animationType` con `reducir`; `borrarTodosLosDatos` = prefijo `@fitness_tracker_`, clave y `fotos/`, tras `confirmarPendiente`; Gemini plegada».
    - En TROUBLESHOOTING: la causa del Escape si es general, y «`animationType` del `Modal` no pasa por Reanimated: `ModalAccesible` lo apaga con `reducir`».

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS: 2 bloqueantes y menores)
**Bloqueantes**
1. **Escala efectiva compartida con la 104:** `utils/escalaTexto.js` exporta `escalaEfectiva(fontScale, factorApp)` = `min(fontScale × factorApp, TOKENS.escalaTexto.max)` y un hook `useEscalaEfectiva()` (`PixelRatio.getFontScale()` × `useFactorTexto`). La regla de columnas de la 104 (`columnasAnillos`) recibe esa escala, no el `fontScale` del sistema. CA nuevo aquí y en la 104: (ancho 358, fs 1, «Más grande» 1,3) → 2 columnas. Si la 104 entra antes, usa `PixelRatio.getFontScale()` y esta spec la cambia a `useEscalaEfectiva`.
2. **Text anidado:** si el estilo aplanado no tiene `fontSize`, no se escribe `fontSize` (hereda del padre ya escalado); solo se escala `lineHeight` si existe. CA-1/CA-2 añaden «Text anidado sin fontSize no gana fontSize».

**Menores**
- `ModalAccesible.jsx`: el hook va en la raíz, antes del `if (!esWeb)` (~l. 65), y `animationType` se pone después de `{...props}` para que gane. CA con un modal de otro `animationType` (p. ej. `DialogoApp`).
- CA-1: con factor 1, `maxFontSizeMultiplier` sale igual que hoy (1,4 de `Texto.jsx:16`); un valor inválido (≤ 0) se normaliza a 1,4 y se dice así.
- Respaldo: validador explícito de `CLAVE_PREFERENCIAS` para los campos nuevos (`tamanoTexto` ∈ {normal, grande, masGrande}; `quitarAnimaciones === true` estricto). CA-13 añade `"false"`, `1` y `tamanoTexto: 'gigante'` → se ignoran.
- Borrar todo: `eliminarApiKeyGemini` → `claveBorrada` booleano en el resultado; `desactivarRecordatorio` → `recordatoriosCancelados`. Tras borrar, App sube un `key` del árbol de vistas en `onDatosBorrados` para remontarlo entero (nada de estado viejo; un análisis de Gemini en curso se descarta al desmontar). CA nuevo: tras borrar, ninguna vista muestra datos viejos. Se anota que la caché del selector de imágenes y las notificaciones ya entregadas no se limpian.
- `MenuBienvenida.jsx:92`: `scrollTo({ animated: !reducir })`. Test de `EntradaSuave` con `quitarAnimaciones` activo (sin animación de entrada).
- `TextInput` con alto fijo: revisar a 390 px con «Más grande» en Gemini y en los modales con campos; el estilo escalado se memoiza con `useMemo`.
- Escape: el diagnóstico prueba también con `animationType="none"` (`PanelConfiguracionLateral.jsx:427`). CA en Jest: con un `DialogoApp` abierto, Escape cierra primero el diálogo y no Configuración.
- CA-9 fija el orden de las dos alertas y el texto que se anuncia en el error. `tasks.md` guarda la evidencia de CA-11 (Playwright).
