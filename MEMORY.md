# MEMORY.md — IXN (antes Fitness Tracker)
Memoria viva del proyecto entre sesiones. Máximo ~50 líneas: resumir o eliminar lo obsoleto.

## Estado Actual (2026-11-28)
- **Dónde nos quedamos (28/11/2026):** `main` (v2.3.0) tiene las Specs 027–030. En la rama local `noche/mejoras-2026-11-28` (sin push) están las Specs 031–035, la 036 (repetir última sesión, cerrada dentro de la 040) y el **rediseño completo de la interfaz** (Spec 037: investigación y `diseno.md`; fases 038 base, 039 Inicio, 040 Entrenos y Live Mode, 041 Nutrición con «Recientes» y estado sin clave, 042 Físico, 043 Estudio, 044 «Tu año», Configuración y colores sueltos, 045 movimiento sutil, 046 Configuración a pantalla completa, 047 anotar peso sin fotos, 048 onboarding sin jerga; ronda 3: 049 perfil real, 050 onboarding de 6 preguntas con «Saltar por ahora», 051 registrar y editar días pasados, 052 copiar comidas del día anterior, 053 celebración de la meta semanal, 054 pulido visual). Falta que el dueño lo revise. Supabase queda fuera por decisión del dueño.
- La rama local `claude/app-status-c09be7` (una "Spec 020" de accesibilidad paralela) quedó **obsoleta**: lo útil se portó a la 026. No fusionarla.
- Specs completadas: 001–011, 013–035 con `CODIGO_APROBADO`. La 012 está archivada: la app es BYOK por decisión del dueño (Q16).
- **020 Seguridad:** CSP y cabeceras en `vercel.json`, `public/index.html` (`lang="es"`) y manifiesto PWA. `scripts/test-gate.js` existe porque Jest ignoraba los worktrees. SDK 58.0.26 y `npm audit` en 0 altas. Fotos permanentes en `fotosStorage.js` (`foto-doc:` en nativo, `foto-local:` en web con tope de 80). Los guardados lanzan el error en vez de devolver `[]`.
- **021 Gemini:** un único motor `ejecutarConFailover` con reintentos, tope de 90 s, `thinkingLevel: 'low'` y mensajes claros. Cadena: `3.5-flash-lite` → `3.6-flash` → `3-flash-preview`. Con clave gratuita, Flash-Lite acertó 10/12 dentro de los rangos USDA.
- **022 Refactor:** Onboarding 3015 → 133 líneas y CambioFisico 2191 → 76, con hooks y renders en `onboarding/` y `cambioFisico/`. El DOM es idéntico, verificado por hash, y hay 12 snapshots de caracterización.
- **023 Accesibilidad:** 0 táctiles sin nombre o rol (test AST); `textMuted` en `#898989` (AA); anuncios con `anunciar`/`RegionAnuncios`; `base/Texto` limita la escala de letra a 1.4×; acción accesible «Borrar».
- **024 Movimiento y feedback:** `usePreferenciaMovimiento` (una suscripción compartida) y `<ConfigMovimientoReducido/>` en `App.js`, que aplica el cambio en vivo a todas las animaciones; hápticos de éxito y error; 5 sonidos sintetizados (`expo-audio` sin micrófono) con interruptor en Configuración. Q14 (opacidad de pulsación) está **pendiente** de que el usuario vea un video.
- **025 Respaldo:** `services/respaldo.js` + `SeccionRespaldo` en Configuración. Lista cerrada de claves (nunca la API key), validación de archivos no confiables, restauración atómica con vuelta atrás y fotos opcionales con topes (8 MB por foto, 45 MB en total). Usa `expo-sharing` y `File.pickFileAsync`.
- **026 Accesibilidad (complementos):** rama `claude/spec-026-accesibilidad-complementos` sobre la del PR #11. Etiqueta en los 19 campos (Live Mode: «Peso en kilogramos, serie N»), fechas legibles (`utils/etiquetasFecha.js`), estado solo con `aria-*` (RNW 0.21 ignora `accessibilityState`), `ModalAccesible` (web: `#root` inert, foco al título en `onShow` y de vuelta con pila de `utils/gestorModales.js`, región de anuncios en el modal superior) y texto mínimo de 11 px (`tamanoTexto.test.js`). Probada en preview de Vercel y en Android (emulador, Expo Go).
- **Pendiente del usuario:**
  - aceptar la enmienda de CA-4 de la 020 (parche de SDK);
  - probar en un teléfono real: TalkBack/VoiceOver, caché de fotos, «Quitar animaciones», sonidos, análisis con Gemini y restaurar un respaldo (en el emulador ya se probaron flujos, persistencia, exportar respaldo y el árbol de accesibilidad);
  - rotar la API key compartida en el chat;
  - confirmar si la fecha por defecto `2010-11-26` es intencional.

## Decisiones Técnicas Clave
- **Progreso por ejercicio (Spec 030):** lógica pura en `utils/progresoEjercicio.js` (Epley hasta 12 reps, legado expandido a `series` series, nombres normalizados sin acentos, índice `indexarHistoriales` para no recorrer la lista por tarjeta). La gráfica es de `View`, sin dependencias, con fechas solo en algunas columnas y las de los extremos alineadas hacia dentro.
- **Editar y descanso (Spec 031):** `actualizarEntrenamiento` comparte `normalizarSeriesYAgregados` con `guardarEntrenamiento`. Live Mode con `registroEditando` no toca el borrador. El descanso es el hook `useTemporizadorDescanso` (marca de fin con `Date.now`, en silencio si el fin pasó en segundo plano) y la duración vive como `descansoSegundos` en las preferencias de `sonidos.js`. La barra inferior de Live Mode es absoluta: lo nuevo va dentro de ella (INC-017).
- **Onboarding v3 (Spec 050):** escenas con constantes en `onboarding/base.js` (0 bienvenida, 1–6 pasos, 7 celebración; nunca números sueltos). «Saltar» llama a `onCerrar` sin guardar. El snapshot del perfil guardado no debe cambiar.
- **Días pasados (Spec 051):** los 7 días de la tira se pueden editar; la `fecha` viaja en el borrador de Live Mode; en días pasados no hay descanso ni foto.
- **Copiar comidas (Spec 052):** `guardarVariasComidas` escribe una sola vez y comparte `normalizarComidaNueva` con `guardarComida`; el botón solo sale si el día elegido está vacío.
- **Celebración (Spec 053):** `useCelebracionMetaSemanal` celebra una vez por semana (clave `@fitness_tracker_celebraciones_v1`, fuera del respaldo) solo si sube `diasEntrenados`. Pendiente: punto de partida tras la carga de entrenos en `App.js`.
- **Pulido (Spec 054):** `datosEstudioCargados` es la bandera de carga común (`cargado`, puesta en un `finally`); sin cargar no se pinta el estado vacío. `accentDisabled` = `#222222`.
- **Perfil real (Spec 049):** `cargarPerfilUsuario` devuelve un perfil por defecto si no hay ninguno; `perfilCompleto` exige `onboardingCompletado === true` para tratarlo como real.
- **Peso sin fotos (Spec 047):** un `cambioFisico` con `soloPeso: true` (sin fotos ni análisis); la comparación salta esos registros y busca el anterior por `id`. Borrar un registro no devuelve `pesoKgActual` del perfil a su valor previo.
- **Evolución del peso (Spec 032):** lógica pura en `utils/evolucionPeso.js` (un punto por día, rangos con fechas locales, muestreo a 24 barras) y tarjeta `cambioFisico/GraficaPeso.jsx` insertada dentro de `renderCabeceraLista` para que el snapshot solo sume líneas. Las utilidades puras importan fechas de `utils/dateUtilsLocal`, no de `storage` (arrastra AsyncStorage).
- **Rachas y estadísticas (Spec 033):** `utils/rachas.js` (`rachaDias`: la racha sigue viva si hubo actividad ayer) es genérica y la usa también Entrenos; `utils/estadisticasEstudio.js` con semanas de lunes a domingo. `esFechaValida` vive en `utils/dateUtilsLocal`.
- **Motivación (Spec 034):** `useMotivacionEntrenos` (Inicio y Entrenos) usa `rachaDias` con los días de descanso como puentes. La meta semanal (`metaSemanalEntrenos`, 1–7, por defecto 3) vive en las preferencias de `sonidos.js` y se sincroniza por suscripción (`preferenciaMetaSemanal.js`). `versionDescansos` en `App.js` fuerza la recarga de descansos.
- **Rediseño v2 (Specs 037–038):** contrato visual en `specs/037-rediseno-ui/diseno.md`. Tokens v2 (canvas `#000`, un solo acento `accent` `#4ADE80` solo para «meta cumplida», escala tipográfica `display`…`metricM` sin color; los alias v1 conservan color y no llevan `lineHeight`). Componentes en `components/base/` (`Boton`, `Chip`, `Tarjeta`, `EncabezadoPantalla`, `Metrica`, `FilaMetricas`, `BarraProgreso`, `EstadoVacio`, `BannerHistorial`, `Pulsable`). `EntradaSuave` anima la primera vez por clave y sesión (los tests la reinician en `setupComponentes`). Barra de pestañas anclada; altura con `altoBarraPestanas`; listas con `TOKENS.layout.bottomBarClearance`. `surfaceInteractive` no puede subir de `#222222` (contraste de `textMuted`).
- **Modales con teclado en Android (Spec 029):** en formularios con teclado, no sumar `insets.bottom` como padding (en edge-to-edge puede incluir el teclado); `KeyboardAvoidingView` con `height` en Android y tarjeta con `flexShrink: 1`, sin `maxHeight` en %.
- **Nutrición sin IA (Spec 028):** registro manual (`ModalComidaManual`), edición de comidas de hoy con `actualizarComida` (conserva id, fecha, foto y `detalles`) y meta diaria en `utils/metaNutricional.js` (Mifflin-St Jeor × 1.55, ajuste por objetivo). La meta propia vive en `@fitness_tracker_meta_nutricion_v1` y viaja en el respaldo.
- **Marca IXN (Spec 027):** solo cambian los nombres visibles (`expo.name`, web, manifiesto, saludo y onboarding). `slug`, `package`, `bundleIdentifier`, `APP_RESPALDO = 'mi-fitness-app'`, las claves `@fitness_tracker_*` y el nombre del APK no se tocan para no romper actualizaciones ni respaldos.
- **Antes de cada PR:** probar la preview de Vercel de la rama (enlace compartible por el conector) y Android con Expo Go (`npx expo start` + emulador `medium_phone` vía `adb`), y dejar el QR listo para el usuario.
- **Puerta de calidad** (`npm run gate`): lint → `test-gate` (falla si no corre ninguna suite) → `bundle:check`.
- **Claves:** nunca en el código ni en la URL. En nativo, SecureStore; en web, AsyncStorage protegido por la CSP (`connect-src` solo permite Gemini).
- **Gemini con clave gratuita:**
  - Las peticiones con imagen dan 503/429 con frecuencia: usar Flash-Lite con reintentos.
  - Gemini 4 necesita facturación.
  - `3.8-flash`/`3.7-flash` siguen prohibidos (503).
- **Fechas:** siempre locales `YYYY-MM-DD` (`obtenerFechaLocal()`). Prohibido `toISOString()`.
- **Persistencia:** inmutable, con claves mensuales para estudio (CursorWindow). Las fotos nunca van dentro de las listas.
- **Componentes partidos (Spec 022):**
  - Los renders se invocan como funciones con `ctxRender`.
  - `contextoRender.test.js` vigila que el contexto esté completo.
  - Cualquier cambio visual debe actualizar los snapshots y justificar el diff.
- **Accesibilidad:**
  - Todo táctil lleva `accessibilityLabel` + `accessibilityRole`.
  - Los radios y casillas usan `aria-checked`; las pestañas, `aria-selected`.
  - El texto se importa de `components/base/Texto`, no de `react-native`.
- **Alertas:** usar siempre `mostrarAlerta` (`Alert.alert` no muestra nada en web).
- **Tests de componentes:** importar `test-utils/setupComponentes`, con RNTL 14 (API async) y el resolver de Jest de Reanimated.
- **UI:** cero emojis, iconos `Feather`, tokens Dark Luxury OLED. Objetivos táctiles ≥ 44 pt y acciones primarias en la zona del pulgar.
- **Archivos de más de 500 líneas** (storage.js, PanelConfiguracionLateral, gemini.js): localizar con `grep` y leer por rangos.
- **Reparto de roles:** Claude Code planifica y revisa; Antigravity implementa. Cualquiera de los dos asume todos los roles si el otro no está disponible.
