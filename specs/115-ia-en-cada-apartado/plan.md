# Plan de la Spec 115

Reglas: archivos de más de 500 líneas, con grep y por rangos. `aria-*`, roles según INC-035, `mostrarAlerta`, inmutabilidad, fechas locales. Las claves nunca van a logs, tests ni archivos: en los tests se usa una clave falsa como `'clave-de-prueba'` con Gemini simulado.

1. **`src/utils/useClaveIA.js`.** Un estado de módulo con suscriptores (`suscribirCambioClave`, `avisarCambioClave()`). El hook lee `cargarApiKeyGemini()` al montarse y solo guarda `Boolean(clave)`. `PanelConfiguracionLateral` llama a `avisarCambioClave()` al guardar o borrar (cerca de `:154`). `setupComponentes` reinicia el estado entre tests (como en INC-033).
2. **`src/components/base/BotonIA.jsx`.**
   - Props: `texto`, `onPress`, `disponible`, `cargando`, `onIrAConfiguracion` y `etiquetaAccesible`.
   - Usa `Boton` o `Pulsable` con el icono de Feather `zap` o `star` (comprobar cuál se usa hoy en la IA).
   - Sin clave: estilo apagado, `aria-disabled`, sin `disabled` nativo para que se pueda enfocar (ver INC-035) y una nota de texto.
   - El aviso es `mostrarAlerta(TITULO_SIN_CLAVE_IA, …, [Cancelar, Ir a Configuración])`.
   - Se reutilizan los textos de `useExigirClave`, generalizados en `utils/textosIA.js`.
   - Exportar desde `base/index.js`.
3. **Abrir Configuración desde cualquier vista.** Ya hay `onAbrirConfiguracion` en Nutrición. Comprobar cómo lo pasa App y hacerlo llegar a Entrenos, Físico, Estudio e Inicio.
4. **Aplicarlo:**
   - **Nutrición:** `useExigirClave` usa `useClaveIA`. Los botones Foto y Galería mantienen su aviso con «Registrar a mano», pero llevan la marca visual de `BotonIA` sin clave.
   - **Físico:** el botón de analizar y el de comparar (en `renderCabeceraLista` y `useAccionesCambioFisico`) usan `BotonIA`.
   - **Estudio:** el disparador del análisis del día (`useEstudio.js:310` y su botón en `EstudioView`).
   - **Inicio:** `TarjetaConsejoDelDia`. Sin clave muestra el consejo local más un `BotonIA` desactivado «Consejo con IA».
5. **Entrenos, «Analizar mi sesión».**
   - En `gemini.js`, `analizarSesionEntrenoConGemini(contexto)` sigue el patrón de `pedirConsejoDelDiaConGemini`: reintentos, timeout, esquema JSON con `responseSchema` y validación con `validarRespuesta…`.
   - En `utils/analisisSesion.js`, `construirContextoSesion(registrosDelDia, historial)` usa `normalizarNombre`, `formatearPesoSerie` y «La última vez», y `esAnalisisSesionValido`.
   - El guardado va en `@fitness_tracker_analisis_sesion_v1` como `{ [fecha]: analisis }`, con un tope de 60 días y entrada en el respaldo (validador incluido). «Borrar todo» ya funciona por prefijo.
   - En la UI, `entrenamientos/TarjetaAnalisisSesion.jsx` va bajo la lista del día y tiene «Cerrar» y «Volver a analizar».
6. **Privacidad (RF-5).** La marca `iaAvisoVisto: { [apartado]: true }` va en las preferencias existentes. Revisar dónde se guardan y sanearla en el respaldo.
7. **Tests.** `useClaveIA` (cambio en vivo), `BotonIA` (las dos variantes, accesibilidad y doble toque), `analisisSesion` (contexto y validador), RNTL de CA-1 a CA-6 con Gemini simulado, y el ajuste de los tests existentes.
8. **Cierre.** Gate, Playwright con y sin clave falsa (interceptar `generativelanguage.googleapis.com` con `page.route`), un video de 30 s o menos, `tasks.md`, MEMORY.md y TROUBLESHOOTING.md si aplica.

## Ajustes tras la revisión (mandan sobre lo anterior)

**Bloqueantes**
- **B1, `BotonIA` sin clave en la web.** En RNW 0.21, `aria-disabled` se convierte en `disabled` nativo: el botón pierde el foco y deja de llamar a `onPress` (INC-035, `tecladoGrupos.js:92-94`). Por eso `BotonIA` no reutiliza `Boton` cuando no hay clave. Usa su propio `Pulsable`/`Pressable` sin `disabled` ni `aria-disabled`.
  - Aspecto: apagado, con icono de candado pequeño y la nota «Necesita tu clave de Gemini».
  - Nombre accesible: «<texto>. No disponible: necesita tu clave de Gemini.»
  - `onPress` abre el aviso. Con clave, el botón normal.
  - CA-1 se mide también en Chromium: Tab llega al botón, el clic abre el aviso, se pulsa «Ir a Configuración» y hay 0 peticiones a `generativelanguage.googleapis.com` (`page.route`).
- **B2, Inicio.** Con clave, el consejo del día sigue igual: automático, una llamada al día. Sin clave, Inicio muestra una tarjeta compacta, «Consejo del día con IA», con su `BotonIA` sin clave. No hay consejo local inventado, y la spec queda corregida en ese punto. CA-5 se refiere al flujo automático con clave.
- **B3, evento de clave.** `avisarCambioClave()` se emite desde `apiKeyStorage.js`, dentro de `guardarApiKeyGemini` y `eliminarApiKeyGemini`, también en el borrado parcial. Así cubre el panel (`:301`, `:345-350`) y `borrarTodo.js:72`. `useClaveIA` lleva un contador de versión: una lectura vieja de `cargarApiKeyGemini` no pisa el estado de un evento más nuevo (el mismo patrón que `useRefrescoHabitos`). CA-2 suma el caso «Borrar todo» → botones sin clave.

**Importantes**
- **Físico.** Sin clave, el `BotonIA` va en el botón que lanza el análisis dentro del modal de báscula (`confirmarYAnalizarCambioFisico`) y en «Comparar» de cada tarjeta (`renderizarTarjetaCambio.js:190`). Guardar solo el peso sigue sin IA, como hoy. CA-1 cuenta el botón del modal y un «Comparar».
- **Estudio.** El `BotonIA` se pone donde hoy está el botón de analizar (`ResumenEstudioCard.jsx:62-67`, con apuntes). Si no hay apuntes, la tarjeta no cambia. CA-1 en Estudio exige un día con apuntes. `manejarAnalizar` corta sin llamar si no hay clave.
- **`onAbrirConfiguracion`.** Se añade en `App.js` a Estudio, Físico y Entrenos con `abrirConfiguracionGemini`, y en Inicio se cambia por esa misma función.
- **Privacidad.** `iaAvisoVisto` va en las preferencias, con una lista cerrada de apartados (`inicio`, `entrenos`, `nutricion`, `fisico`, `estudio`) y valores booleanos. Se escribe con la misma cola o lectura fresca que `sonidos.js`, sin pisar `sonidos`. `sanearPreferencias` lo filtra (sin `__proto__` ni valores que no sean booleanos), y `recargarPreferenciasEnMemoria` lo reinicia. Se marca como visto al mostrarse, en ese apartado.
- **Análisis de sesión.** La clave va por día con un prefijo (`@fitness_tracker_analisis_sesion_<fecha>`), igual que `PREFIJO_RESUMEN_ESTUDIO`: el respaldo y «Borrar todo» ya la cubren. El validador comprueba la fecha sin usar `new Date`. Se guarda solo si `esGeneracionActual(gen)` (Spec 103). Se analiza el día seleccionado si tiene fuerza, y la tarjeta va en `ListFooterComponent` del `FlatList` (`EntrenamientosView.jsx:~731`).
- **Gemini.** El modelo es el de `consejoDiario`:
  - `ESQUEMA_ANALISIS_SESION`, `construirPromptAnalisisSesion` y `validarAnalisisSesion` van en `utils/analisisSesion.js`.
  - `interpretar` lanza `respuestaIncompleta` cuando no valida.
  - Se añade `'sesion'` a `NIVEL_RAZONAMIENTO` y un caso `'sesion'` en `mensajeParaUsuario`.
  - Se define `TIMEOUT_ANALISIS_SESION_MS` (30000).
  - Los reintentos los pone `ejecutarConFailover`.
  - El validador corta a 240 caracteres y 3 puntos. `sugerencia.ejercicio` debe estar entre los ejercicios enviados; si no, es `null`.
  - Solo viajan los nombres (pasados por `limpiarTextoUsuario`), las series, el peso, las reps, «la última vez» y los récords. Nunca las notas libres.
- **Nutrición.** Se mantienen el orden de los botones, el bloque «Ir a Configuración» (`:900-915`), `claveDesconocida` y `reservarSecundarios`. `useClaveIA` solo cambia el aspecto (Foto y Galería con la marca sin clave). `useExigirClave` sigue leyendo la clave al tocar (Spec 102).
- **Reinicio entre tests.** `__reiniciarClaveIAParaTests` se registra en `setupComponentes.js:67-71`. Con `cargando=true`, `BotonIA` ocupa su hueco a la misma altura y sin texto, para que no haya destellos (Spec 054).

**Menores**
- La tarea 5 se divide en: 5a Gemini y contexto, 5b almacenamiento y respaldo, 5c UI.
- CA-4 se mide en las 5 pantallas.
- Un test comprueba que `useClaveIA` solo expone booleanos.
- **Re-revisión: bloqueantes resueltos, quedan ajustes menores.**
  - El emisor (`avisarCambioClave` y sus suscriptores) vive en un módulo hoja, `src/utils/eventoClaveIA.js`, sin imports de la app. `apiKeyStorage.js` lo importa y `useClaveIA` también. El evento se emite siempre, aunque no quede nada que borrar.
  - El respaldo **no** cubre el prefijo nuevo por sí solo. Hay que añadir a `CLAVES_POR_PREFIJO` (`respaldo.js:128-131`) la entrada `{ prefijo: PREFIJO_ANALISIS_SESION, sufijo: /^\d{4}-\d{2}-\d{2}$/, forma: esObjeto }`, exportar el prefijo `@fitness_tracker_analisis_sesion_` y hacer un test de ida y vuelta.
  - Se anula el paso 5 del plan original («una clave `_v1` con un mapa»): manda la clave por día. Para el tope de 60 días, al guardar se listan las claves con el prefijo y se borran las más antiguas si pasan de 60.
