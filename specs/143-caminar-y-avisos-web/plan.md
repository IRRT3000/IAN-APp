# Plan — Spec 143

1. **`utils/siguienteAccion.js`.** Dato nuevo `d.sinEntreno` (bool) y `d.caminoHoy` (bool). Regla tras «regreso» (sin mirar el área):
   `if (d.sinEntreno && !d.caminoHoy)` → `{ id: 'caminar', texto: '¿Empezamos a caminar 10
   minutos? Cuando vuelvas, anótalo aquí.', accion: { id: 'caminar', texto: 'Caminé 10 min', icono: 'navigation' } }`.
2. **`services/caminata.js`** (nuevo): `anotarCaminata(minutos, fecha)` → `guardarCardio({ actividad: 'caminar',
   ejercicio: etiquetaActividad('caminar'), minutos, distanciaKm: null }, fecha)` (ver `sanearDatosCardio` para la forma
   exacta), devuelve la lista nueva y lanza si falla. `caminoHoy(entrenamientos, hoy)`: hay un cardio de caminar hoy.
   `anotarCaminata` también llama a `asegurarAreaEntreno()` y devuelve `{ lista, entrenoMarcado }`.
3. **`MenuBienvenida.jsx`.** `sinEntreno = Number.isInteger(perfilUsuario?.diasEntrenoSemana) &&
   perfilUsuario.diasEntrenoSemana === 0`, `caminoHoy` desde `entrenamientos`. Manejador `caminar` en `manejadores` que llama a
   `() => caminar(10)` (ignora el evento) → `anotarCaminata(10, fechaHoy)` con candado síncrono en un ref (CA-5), anuncia
   (con `AVISO_AREA_ENTRENO` si `entrenoMarcado`, y `mostrarConfirmacion` si existe en Inicio; si no, solo el anuncio) y llama a la nueva prop
   `onEntrenamientosActualizados(lista)`. Si falla, `mostrarAlerta` con el error. Añadir los imports de `mostrarAlerta` y `anunciar`. Pasar a `HojaRegistro` la prop
   `onCaminata` (misma función con minutos) y `mostrarCaminar = areas incluye 'entreno' || sinEntreno`.
   **`App.js`:** pasar `onEntrenamientosActualizados={manejarEntrenamientosActualizados}` a `MenuBienvenida`.
4. **`HojaRegistro.jsx`.** Fila «Caminé» tras `entreno` (si `mostrarCaminar`), con el patrón visual de la fila de
   Agua: icono `navigation`, botones «10 min», «20 min», «30 min» y «Otra cantidad» que abre un campo numérico
   (reutilizar el patrón de `CampoOtraCantidadAgua` con un componente pequeño `CampoOtrosMinutos` o parametrizarlo;
   validar 1–720 con `MINUTOS_CARDIO_MAX`). Mensaje en región viva «Caminata de N minutos anotada». Botones
   deshabilitados mientras guarda y candado síncrono en un ref. `reiniciar()` limpia también el mensaje y el campo.
   `CampoOtraCantidadAgua` no sirve tal cual (valida ml): se crea `CampoOtrosMinutos` con validación 1–720.
5. **`services/notificacionesWeb.js`** (nuevo, solo web, nunca lanza):
   - `avisosWebDisponibles()`: `typeof window !== 'undefined' && 'Notification' in window`.
   - `permisoWeb()`: `Notification.permission === 'granted'`. `pedirPermisoWeb()`: `Notification.requestPermission()`.
   - Un handle de módulo con los timers, `cancelarWeb()` y `__reiniciarNotificacionesWebParaTests()`.
   - `new Notification(...)` siempre en try/catch (Chrome Android lanza «Illegal constructor»), también dentro del
     callback; `requestPermission` con `await` en try/catch.
   - `programarWeb(plan)`: cancela todos los `setTimeout` previos y, por cada aviso con `fechaHora` dentro de las
     próximas 24 h, un `setTimeout` que lanza `new Notification(NOMBRE_APP, { body, tag: id })`. `cancelarWeb(ids?)`.
6. **`services/recordatorios.js`.** Rama web (cuando `avisosWebDisponibles()`) ANTES del `return false` de la web y
   del atajo «todo apagado y módulo sin cargar». En `activarRecordatorio`, `desactivarRecordatorio`,
   `cancelarTodosLosRecordatorios` y `guardarConfigHabito` (al apagar) también hay rama web (pedir permiso / cancelar
   timers). En la web, en vez de salir con `false`: `permisoConcedido` y
   `pedirPermisoNotificaciones` usan las funciones web; `reprogramarRecordatorios` calcula el mismo plan
   (general + hábitos + recorte) y llama a `programarWeb(plan)`; apagar todo llama a `cancelarWeb()`. Sin avisos web,
   igual que hoy. `useRecordatorios.js:~40` quita su guarda `Platform.OS === 'web'`. RNW ya emite `AppState 'change'` al volver a la
   pestaña, así que basta con eso más un `setInterval` de 1 h solo en la web, limpiado en el cleanup del efecto.
7. **`services/avisoDescanso.js`.** La rama web va antes de los `return` de la web en `programarAvisoDescanso` y
   `cancelarAvisoDescanso` (sube `versionAviso` y limpia el timer). En la web: `programarAvisoDescanso(s)` con la preferencia encendida, permiso
   concedido y `s >= MIN_SEGUNDOS_AVISO` pone un `setTimeout` que, si `document.visibilityState === 'hidden'`, lanza
   `new Notification(TITULO_AVISO_DESCANSO, { body: CUERPO_AVISO_DESCANSO, tag: ID_AVISO_DESCANSO })`.
   `cancelarAvisoDescanso` lo quita. Mismo contador de versión.
8. **Configuración.** `PanelConfiguracionLateral.jsx:~783-785` hoy no monta `SeccionRecordatorios` en la web: se
   monta también cuando `avisosWebDisponibles()` (comentario al día). `SeccionRecordatorios.jsx:187`: el interruptor del aviso de descanso también en la web cuando
   `avisosWebDisponibles()`; activarlo en la web pide permiso si no lo hay. `SeccionRecordatoriosHabito.jsx`: con
   avisos web disponibles, la misma interfaz que el teléfono más la nota «En la web solo avisa mientras IXN esté
   abierta en una pestaña del navegador.»; sin ellos, la vista de hoy (`NOTA_WEB`, `FilaWeb`). Su `useEffect` lee config y permiso también en la web con avisos.
9. **Pruebas** `__tests__/spec143Caminar.test.js`: regla de `siguienteAccion` (CA-1, CA-3), `anotarCaminata`
   (CA-2), render de Inicio y de la hoja (CA-2 a CA-5), `notificacionesWeb` y la rama web de recordatorios y descanso
   con `Platform.OS = 'web'`, `Notification` simulado y temporizadores falsos (CA-6 a CA-8). En jest no existe
   `global.Notification`, así que las pruebas que esperan que la web no avise deben seguir pasando:
   `spec118RecordatoriosHabito.test.js:372`, `spec118SeccionHabitos.test.js:147-168`, `spec120AvisoDescanso.test.js`
   (:99, :262, :314), `recordatoriosServicio.test.js`. Si alguna cambia, se ajusta solo esa. `afterEach` restaura
   `global.Notification`, `Platform.OS` y los temporizadores.
