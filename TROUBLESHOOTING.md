# TROUBLESHOOTING.md — Bitácora de Incidencias Técnicas

> **Reglas**: Máximo ~50 líneas. Retener causa raíz y solución accionable. Prohibido almacenar claves/secretos.

### INC-001/010: API Key ausente en APK y expuesta por `EXPO_PUBLIC_*`
- **Causa Raíz:** `.env` no viaja a builds remotos, y toda variable `EXPO_PUBLIC_*` queda incrustada en texto plano en el bundle.
- **Solución:** BYOK con `apiKeyStorage.js` (SecureStore; en web, AsyncStorage protegido por CSP), sin fallbacks públicos en `gemini.js` y con barrera en `bundle-check.js`.
### INC-013: `npm test` en verde sin ejecutar ninguna prueba dentro de worktrees
- **Causa Raíz:** `testPathIgnorePatterns: "/.claude/"` coincidía con la ruta `.claude/worktrees/…` de todo el worktree.
- **Solución:** Patrones con `<rootDir>/.claude/` y `scripts/test-gate.js`, que falla si no corrió ninguna suite.
### INC-014: Registros que desaparecen en web al llenarse `localStorage` (~5 MB)
- **Causa Raíz:** `guardarComida`/`guardarCambioFisico` devolvían `[]` ante un error de escritura y la vista lo tomaba como éxito.
- **Solución:** Los guardados lanzan el error y la vista muestra `mostrarAlerta`. Las miniaturas web tienen tope de 80 con rotación (`fotosStorage.js`); al rotar, las fotos antiguas muestran un marcador gris.
### INC-004: Permisos Nativos de Cámara y Galería en Android 13/14+ (`app.json`)
- **Causa Raíz:** `expo-image-picker` faltaba en el arreglo `plugins` de `app.json`.
- **Solución:** Declarar `expo-image-picker` en `plugins` de `app.json` con `photosPermission` y `cameraPermission`.
### INC-005: Botón de Engrane Inoperante en APK Android (Hit-testing & Modal)
- **Causa Raíz:** `Animated.View` exterior rotaba el contenedor provocando `ACTION_CANCEL` en `ScrollView`.
- **Solución:** Invertir jerarquía (`TouchableOpacity` estático exterior con `hitSlop: 12` + `Animated.View` interior).
### INC-006: Desbordamiento de Drawer y Colisión con Safe Areas / Teclado
- **Causa Raíz:** `GestureHandlerRootView` con `absoluteFillObject` dentro de `Modal` rompía layout de flexión; dimensiones estáticas y sin insets seguros.
- **Solución:** `useSafeInsets` con pisos defensivos, `GestureHandlerRootView` con `flex: 1`, `useWindowDimensions()` y `KeyboardAvoidingView`.
### INC-007: Inoperancia de Botones dentro de Drawer en Android (RNGH Pan Gesture)
- **Causa Raíz:** `activeOffsetX([10, 500])` cancelaba toques en `ACTION_DOWN` (`translationX = 0 < 10`). Además faltaba `expo-clipboard`.
- **Solución:** Configurar `.activeOffsetX(25)`, `.cancelsTouchesInView(false)`, `TouchableOpacity` de RNGH e instalar `expo-clipboard`.
### INC-011: Error 404 en Assets de Metro por Junction Cruzada (C: y D:)
- **Causa Raíz:** Junction NTFS (`C:` a `D:`) genera URLs con `unstable_path=.%2FD%3A%2F...`; Metro rechaza rutas relativas con unidad Windows.
- **Solución:** `metro.config.js` con `enhanceMiddleware` que normaliza `unstable_path` y sirve el asset mediante `fs.createReadStream`.
### INC-012: Incompatibilidad de SecureStore y Alert.alert en Expo Web
- **Causa Raíz:** `expo-secure-store` no existe en Web; `Alert.alert` ignora callbacks de botones en `react-native-web`.
- **Solución:** Fallback web a `AsyncStorage` en `apiKeyStorage.js` y puente `mostrarAlerta` (`alertUtils.js`) con `window.confirm`.
### INC-015: Estado y foco de modales en web (react-native-web 0.21)
- **Causa Raíz:** RNW ignora `accessibilityState` (solo traduce `aria-*`), y su `ModalFocusTrap` del modal de abajo recupera el foco si se enfoca un submodal antes de que termine su animación.
- **Solución:** estado con `aria-checked/selected/disabled/busy`; `ModalAccesible` enfoca el título en `onShow`. La prueba estática prohíbe `accessibilityState`.
### INC-016: Tarjeta de modal con bloque vacío al abrir el teclado en Android
- **Causa Raíz:** con edge-to-edge (SDK 58) el `insets.bottom` dentro del `Modal` crece con el teclado; usado como `paddingBottom` de la tarjeta, encogía el contenido a una franja. `KeyboardAvoidingView` sin `behavior` en Android no compensaba nada.
- **Solución:** padding fijo en la tarjeta, solo `insets.top` en el fondo, `behavior` `height` en Android y `flexShrink: 1` en lugar de `maxHeight: '92%'` (Spec 029).
- **Modales opacos a pantalla completa (Spec 035):** ahí `behavior="height"` no encoge nada. Usar `useAlturaTecladoAndroid` como `paddingBottom` (mide `altoPantalla − screenY`; `endCoordinates.height` se queda corto por la barra de navegación). Fast Refresh no vuelve a montar los oyentes del teclado: cerrar y abrir Expo Go.
### INC-017: Elemento nuevo invisible en Live Mode (Spec 031)
- **Causa Raíz:** la barra inferior (`stickyFooterThumbZone`) es `position: absolute`; lo que se pinte entre el `ScrollView` y la barra queda tapado. Los tests de RNTL pasan igual porque no miden el solape.
- **Solución:** la franja de descanso va dentro de la barra (o encima de la barra del teclado) y el scroll suma padding. Todo lo visual nuevo se confirma en el emulador.
### INC-018: Rediseño v2 — trampas de maquetación (Specs 038–039)
- `MonthBlock` calcula sus celdas como `(ancho − 86) / 7` y dibuja su propia caja: no envolverlo en `Tarjeta` (se desborda y queda caja dentro de caja).
- Tras cambios grandes, Fast Refresh puede no aplicarlos en Expo Go: reiniciar Expo Go antes de las capturas (`am force-stop` y volver a abrir `exp://10.0.2.2:8082`; en Git Bash con `MSYS_NO_PATHCONV=1`).
- Un `const` usado antes de declararse en una rama temprana de un render pasa los tests (Jest y Android lo compilan a `var`) pero en web lanza `ReferenceError` (Spec 047). Declarar las variables antes de cualquier `return` anticipado.
- En web, las animaciones `entering` de Reanimated 4.7 dentro de otra vista con `entering` dejaban los bloques en `position: absolute`, apilados: `EntradaSuave` no anima en web. Probar cada cambio de movimiento también en el navegador (Metro en `localhost:8082`).
- Un contenedor con `alignItems: 'center'` encoge el `Pressable` de `BotonInteractivo` al ancho del icono y anula su `width: '100%'` (botones +/– del onboarding de ~20 dp, Spec 054): usar `alignItems: 'stretch'` en la columna. En el emulador, `keyevent 4` (atrás) abre el diálogo de descartar de Live Mode o sale de la app: cerrar el teclado tocando un texto, no con atrás.
- `keyevent 111` (Escape) con el teclado abierto cierra el modal de Estudio y, si antes se creó una materia en él, el contenido de Estudio deja de responder hasta cambiar de pestaña (28/11). Con `keyevent 4` (Atrás) no pasa en ninguna variante. Para cerrar modales en el emulador, usar Atrás o la X.
### INC-019: Campos opcionales en `null` que se leen como 0 (Spec 069)
- **Causa Raíz:** `Number(null)` es `0` y pasa `Number.isInteger`: un perfil antiguo con `diasEntrenoSemana: null` se calculaba con 0 días y bajaba la meta un 16 %. Los tests no lo vieron porque sus perfiles no traían la clave (`undefined` → `NaN`).
- **Solución:** comprobar `null`/`''` antes de convertir y probar siempre con el objeto tal como lo devuelve `cargarPerfilUsuario`.
### INC-020: Borrar el archivo justo después de `Sharing.shareAsync` (Specs 085 y 086)
- **Causa Raíz:** en Android `shareAsync` resuelve al volver de la hoja de compartir, pero Drive, Gmail o Telegram leen el `content://` después: si se borra, el envío falla sin aviso. **Solución:** no borrar el archivo recién compartido; borrar el anterior en la siguiente captura o dejarlo en la caché. El respaldo tenía el mismo fallo: arreglado en la Spec 086 (`limpiarRespaldosTemporales` solo al empezar la siguiente exportación; nunca al montar una pantalla).
### INC-021: Open Food Facts en la web (Spec 091, sin verificar)
- **Riesgo:** desde la nube no se pudo comprobar CORS (el proxy bloquea el host). Una cabecera no segura (`User-Agent` en Firefox) forzaría un preflight que puede fallar como «Sin conexión». **Solución:** en web no se manda `User-Agent` (se identifica con `app_name=IXN`); si en la preview de Vercel falla, revisar la consola por CORS y la CSP (`connect-src`).
### INC-022: La coma decimal se borraba en las series (Spec 092)
- **Causa Raíz:** `valor.replace(/[^0-9.]/g, '')` quitaba la coma: «82,5» se guardaba como 825 kg; en estudio «12,5» pasaba a 125 min. **Solución:** limpiar con `limpiarDecimal` (coma → punto) o validar el texto crudo; nunca quitar caracteres que cambian el valor. Buscar `replace(/[^0-9` antes de cerrar una spec de entrada numérica.

### INC-018: Fechas inventadas «26/11/2010» en el alta (Spec 095)
- **Causa Raíz:** `parsearFechaLocalYYYYMMDD` (storage) nunca devuelve `null`: ante una fecha vacía o inválida cae en `2010-11-26`, y `calcularEdadExacta`/`calcularTiempoEntrenando` usan el perfil por defecto.
- **Solución:** para datos tecleados, `partesFechaISO` de `utils/validacionAlta.js` (estricta) antes de formatear o calcular. En RNW `accessibilityRole="header"` ya emite `role="heading"` (h1); el foco al título pone `tabindex="-1"` antes de `focus({ preventScroll: true })`.
