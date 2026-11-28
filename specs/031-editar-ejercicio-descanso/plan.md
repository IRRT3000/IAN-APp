# Plan — Spec 031

## Archivos
- **`src/services/storage.js`**: se edita por rangos.
  - Se extrae la normalización de series y agregados de `guardarEntrenamiento` (aprox. líneas 535–575) a un helper interno `normalizarSeriesYAgregados(seriesDetalle)`, y `guardarEntrenamiento` lo usa sin cambiar su resultado. Las pruebas existentes del guardado sirven de red.
  - Se añade `actualizarEntrenamiento(id, seriesDetalle)` según RF-3: carga la lista, busca por `String(id)`, hace spread del original con los agregados nuevos, escribe y lanza error si algo falla.
- **Nuevo `src/services/preferenciaDescanso.js`**:
  - `DURACIONES_DESCANSO = [0, 60, 90, 120, 180]`.
  - `cargarDescansoSegundos()` lee `CLAVE_PREFERENCIAS` y nunca lanza.
  - `guardarDescansoSegundos(s)` hace merge con el objeto existente; lanza si `s` no está en la lista o si falla la escritura.
- **Nuevo `src/utils/useTemporizadorDescanso.js`**:
  - El hook recibe `{ onTerminar }` y devuelve `{ activo, restante, iniciar(segundos), sumar(segundos), saltar() }`.
  - Guarda el fin en un `useRef` y lleva un `setInterval` de 250 ms que recalcula `restante = ceil((fin - Date.now()) / 1000)`.
  - Al llegar a 0, limpia el intervalo y llama a `onTerminar` (con un ref para tener siempre la versión más reciente).
  - Limpieza al desmontar.
  - Escucha `AppState` en `active` para recalcular al volver del segundo plano.
- **Nuevo `src/components/entrenamientos/FranjaDescanso.jsx`**: es la franja de RF-4, sin lógica. Recibe `restante`, `terminado`, `onSumar` y `onSaltar`. El tiempo se muestra como `m:ss`. Los botones tienen 44 pt de alto y etiquetas «Sumar 15 segundos» y «Saltar descanso». La cuenta va con `aria-hidden` y sin región en vivo (ver «Decisiones»).
- **`src/components/LiveModeModal.jsx`**: 801 líneas, se edita por rangos.
  - Nueva prop `registroEditando`. Si está, `esEdicion = true`.
  - `persistirDraftInmediato` y el debounce no hacen nada en edición.
  - El efecto de carga toma las series de `registroEditando.seriesDetalle` (convertidas a texto). Si el registro es antiguo y no tiene detalle, se expande con `seriesDeRegistro` de la Spec 030.
  - `confirmarDescarte` usa el texto de RF-2 y no borra el borrador.
  - `terminarSesion` llama a `await onTerminarEjercicio({ ..., idRegistro })`, que devuelve un booleano (ver «Decisiones»).
  - Textos «EDITANDO» y «Guardar cambios».
  - El temporizador vive en el modal con el hook. `agregarSerie` llama a `iniciar(duracion)` si no es edición y la duración es mayor que 0. La duración se carga al abrir con `cargarDescansoSegundos`. Se renderizan la fila de radios debajo de la tabla y la franja encima del footer, y la franja también se ve con el teclado abierto.
  - Tras un guardado exitoso, al descartar o con `visible=false` se llama a `saltar()`.
- **`src/components/EntrenamientosView.jsx`**:
  - Estado `registroEditando`.
  - Botón «Editar» en `TarjetaEntrenamientoItem` (prop `onEditar`, solo `esHoy`), en una fila nueva junto a «Ver progreso».
  - `manejarTerminarLiveMode` distingue edición: llama a `actualizarEntrenamiento`, no borra el borrador y deja Live Mode abierto si falla.
  - `ejercicioActivo` en edición se arma con `{ id: null, nombre, grupoMuscular, implemento }` del registro.
  - RF-6: `numberOfLines={1}` y `maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}` en `etiquetaMetrica`.
- **Tests**:
  - `__tests__/actualizarEntrenamiento.test.js` (CA-1).
  - `__tests__/preferenciaDescanso.test.js` (CA-5).
  - `__tests__/temporizadorDescanso.test.js` (CA-4, con `renderHook` de RNTL y timers falsos).
  - `__tests__/editarEjercicioUI.test.js` (CA-2, CA-3 y CA-6). Monta `LiveModeModal` aislado y `EntrenamientosView` con los mocks de la Spec 030.

## Riesgos
- El efecto de carga de Live Mode depende de `[visible, ejercicioActivo, draftInicial]`, así que hay que añadir `registroEditando`. Hay que verificar que entrar a editar con un borrador activo no lo pise.
- Con una sesión activa sin terminar, Live Mode ya se reabre a pantalla completa al montar la vista (`EntrenamientosView` ~línea 356), así que no se puede pulsar Editar mientras hay borrador. Aun así, `esEdicion` nunca lee ni escribe el borrador, y al salir de la edición `draftSesion` vuelve a `null` solo si se estaba editando.
- Snapshots: ninguno cubre estas vistas.

## Cierre
`npm run gate`, revisión de código, prueba en el emulador, `MEMORY.md` y `TROUBLESHOOTING.md`.

## Decisiones tras la revisión del plan
- **Accesibilidad de la franja:** sin región en vivo; cuenta con `aria-hidden` y `accessibilityElementsHidden`; anuncios solo al empezar y terminar (los hace el modal con `anunciar`, no la franja). Las opciones de duración usan `radiogroup`/`radio` con `aria-checked` (el repo prohíbe `accessibilityState`), 44 pt y `base/Texto`. Sin altura fija en la franja.
- **Hook:** devuelve `{ activo, terminado, restante, iniciar, sumar, saltar }`. El cierre de 3 s es un `setTimeout` dentro del hook, cancelado en `iniciar`, `saltar` y al desmontar. Al volver de `AppState` con el fin vencido: `saltar()` en silencio. `onTerminar` solo se llama si el fin se alcanza en primer plano.
- **Live Mode en edición:** `esEdicion` entra en los deps de los `useCallback`; `persistirDraftInmediato` y `programarAutoSaveDebounce` salen en edición, así que `agregarSerie`, `eliminarSerie` y `actualizarCampoSerie` tampoco escriben borrador. El efecto de carga en edición ignora `draftInicial`. Las series legado salen de `seriesDeRegistro` con `serie: i + 1` y valores a texto.
- **Estado estable:** en la vista, `registroEditando` y el `ejercicioActivo` de edición se guardan en estado una sola vez al pulsar Editar; nunca se arman inline en el render.
- **Guardado:** `terminarSesion` con `guardandoRef`; `onTerminarEjercicio` asíncrono que devuelve booleano; el feedback de éxito o error va después. `saltar()` del temporizador tras un guardado exitoso, y además un efecto `if (!visible) saltar()`.
- **Storage:** el helper compartido no captura errores. `actualizarEntrenamiento` no copia el `catch` que devuelve `[]` de `guardarEntrenamiento`; lanza con mensajes claros («No se encontró el ejercicio», «Debes registrar al menos 1 serie»).
- **Vista en edición:** no llama a `setFechaSeleccionada` ni a `eliminarSesionActivaDraft`; limpia `registroEditando` en éxito, al descartar y en `manejarDescartarLiveMode`.
- **Preferencia:** se exporta `leerPreferencias` de `sonidos.js` y `preferenciaDescanso.js` la reutiliza. El modal empieza con duración `null` (no arranca cuenta hasta cargar). Elegir opción: aplicar en el estado al momento, guardar y avisar si falla; si es 0 con cuenta activa, `saltar()`.
- **RF-6:** `TOKENS.escalaTexto.compacta` existe (1.2). Si algún snapshot cambia, se justifica.
