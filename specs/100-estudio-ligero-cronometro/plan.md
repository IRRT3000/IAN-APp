# Plan — Spec 100

**Dependencias:**
- **092:** se reutilizan `MINUTOS_MAX`, `MENSAJE_MINUTOS` y la validación por texto crudo (`minutosTexto`) sin cambios.
- **096** (plan aprobado, sin implementar) añade `hayCambios` a `SesionEstudioModal`. Lo que debe ajustar:
  - **Valores iniciales:** si entra antes, su foto inicial debe usar los valores nuevos (`comprension: null` y los minutos de `minutosIniciales`). Si entra después, el autor de la 096 hace ese ajuste.
  - **Formulario abierto desde «Terminar»:** cerrarlo sin tocar nada no pregunta. Es lo esperado, porque el cronómetro se conserva en pausa.
  - **Descartar el cronómetro:** su confirmación usa `mostrarAlerta`, que en la web pasa a `DialogoApp` con la 096.
- **098** (aprobada) toca `SesionEstudioModal.jsx:237` (fecha legible) y la `etiqueta` del botón fijo en `EstudioView.jsx:340-348`. Se recomienda integrarla antes. Al reescribir la barra (paso 6), su `etiqueta` según `esHoy` se conserva en el `Boton` «Nueva sesión». La fecha legible de la 098 es la que muestra la fecha de inicio del cronómetro.
- **099** quita la racha de `EstadisticasEstudioCard`. No comparte archivos con esta spec.
- **094** (ya en `ca65554`): `useEstudio.js` y `DetalleSesionEstudioModal.jsx` ya tienen el borrado con Deshacer; no se toca.

Las líneas son de antes de esas specs: localizarlas por nombre con grep y leer por rangos. `SesionEstudioModal.jsx` tiene 936 líneas.

1. **Validación** (`src/utils/validacionEstudio.js`)
   - Se borra `APUNTES_MIN` (l. 8).
   - Comprensión (l. 108-111): si es `null`, `undefined` o `''`, se normaliza a `null` sin error. Si no está en `NIVELES_COMPRENSION`, da error.
   - Apuntes (l. 120-125): solo se comprueba el máximo; `''` es válido.
   - Se devuelve `comprension` normalizada (l. 142).
   - `estudioStorage.js:253-263` y `:299-307` no cambian: guardan lo que devuelve la validación.

2. **Formulario** (`src/components/SesionEstudioModal.jsx`)
   - Se quita `APUNTES_MIN` del import (l. 24).
   - Prop nueva `minutosIniciales = null`, que solo se usa al crear:
     - `comprension` (l. 55-57): al crear, `null`;
     - `minutos` (l. 58-60): `minutosIniciales ?? 45`;
     - `minutosManual` (l. 61-67): `String(minutosIniciales)` si no está en `MINUTOS_RAPIDOS`.
   - `handleSeleccionarComprension` (l. 131-137): `setComprension(p => (p === nivel ? null : nivel))`.
   - Comprensión (l. 418-426): rótulo «NIVEL DE COMPRENSIÓN (OPCIONAL)», y el contenedor de l. 426 con `accessibilityRole="radiogroup"` y `accessibilityLabel="Nivel de comprensión, opcional"`.
   - Apuntes (l. 510-539): rótulo «APUNTES (OPCIONAL)» y el texto de ayuda del RF-3 en el `placeholder` (l. 524). El `accessibilityLabel` «Apuntes de la sesión» se mantiene (lo usa `datosSeguros.test.js:140`) y se añade `accessibilityHint="Opcional"`.

3. **Tarjeta, detalle e IA**
   - `TarjetaSesionEstudio.jsx:121-140`: la insignia solo se pinta si `sesion.comprension`.
   - `DetalleSesionEstudioModal.jsx`:
     - l. 44-45 y 140-158: sin comprensión, insignia neutra «SIN INDICAR»;
     - l. 181-196: la sección de apuntes solo se pinta si `sesion.apuntes?.trim()`.
   - `utils/resumenEstudio.js`:
     - l. 97 y l. 142: `comprension: s.comprension || null`;
     - nueva `hayApuntesHoy(sesiones)`: alguna con `apuntes.trim()` no vacío.
   - `services/gemini.js` (`construirPromptEstudioDelDia`):
     - l. 1244-1253: el bloque `Apuntes: """…"""` solo sale si hay apuntes. Si no, la línea es «Sin apuntes: evalúa este tema solo por el tema y el tiempo.». La comprensión, `s.comprension || 'no la indicó'`;
     - l. 1266: `Comprensión: ${s.comprension || 'no indicada'}`;
     - l. 1295: se añade «No inventes la comprensión ni el contenido de las sesiones sin apuntes.»;
     - l. 1301: se añade «Si no la declaró, pon tu estimación con uno de los cuatro valores.».
   - `ResumenEstudioCard.jsx:88-107`: una rama nueva antes del botón. Si `!hayApuntesHoy(sesionesHoy)`, muestra el bloque no interactivo con el texto del RF-5, con el mismo estilo deshabilitado.
   - `utils/useEstudio.js:255-267` (`manejarAnalizar`): después de comprobar el día, si `!hayApuntesHoy(sesionesExternas.filter(s => s.fecha === fechaHoyActual))`, sale sin llamar a Gemini.

4. **Lógica pura** `src/utils/cronometroEstudio.js` (importa `esFechaValida` y `obtenerFechaLocal` de `utils/dateUtilsLocal` y `MINUTOS_MAX` de `validacionEstudio`; nunca de `storage`)
   - Estado: `{ version: 1, fechaInicio, desdeMs: number | null, acumuladoMs }`. `desdeMs` es `null` en pausa. `TOPE_MS = MINUTOS_MAX * 60000`.
   - Funciones:
     - `iniciarCronometro(ahora)`;
     - `pausarCronometro(e, ahora)`;
     - `reanudarCronometro(e, ahora)`;
     - `transcurridoMs(e, ahora)`: `acumuladoMs + max(0, ahora - desdeMs)`, acotado a `TOPE_MS`;
     - `alcanzoTope(e, ahora)`;
     - `aplicarTope(e, ahora)`: devuelve el estado pausado con `acumuladoMs = TOPE_MS`.
   - Formato y validación:
     - `minutosDeCronometro(ms)`: `min(720, max(1, round(ms / 60000)))`;
     - `formatearCronometro(ms)`;
     - `textoCronometroLeido(ms, enPausa)`;
     - `leerEstadoCronometro(json, hoy)`: devuelve el estado o `null` (inválido, negativo o con `fechaInicio > hoy`).
   - Todo es inmutable, con spread.

5. **Persistencia y hook**
   - **`src/services/cronometroEstudioStorage.js`:**
     - `CLAVE_CRONOMETRO_ESTUDIO = '@fitness_tracker_cronometro_estudio_v1'`;
     - cola de escritura propia, como `encolar` en `estudioStorage`;
     - `cargarCronometro()`: si el estado es inválido, borra la clave y devuelve `null`;
     - `guardarCronometro(e)` y `borrarCronometro()` lanzan el error (INC-014).
     - No se añade a `respaldo.js`; CA-12 confirma que queda fuera.
   - **`src/utils/useCronometroEstudio.js`:**
     - devuelve `{ cargado, estado, transcurrido, iniciar, pausar, reanudar, descartar, terminar, limpiar }`;
     - carga al montar y no pinta nada del cronómetro hasta `cargado`;
     - tick con `setInterval` de 1000 ms solo con `desdeMs` y `AppState.currentState === 'active'`, como `useTemporizadorDescanso.js:42-64`. El tick solo recalcula `transcurridoMs(…, Date.now())`;
     - un listener de `AppState` recalcula al volver;
     - en cada tick y al volver, si `alcanzoTope`, guarda `aplicarTope`, llama a `anunciar` con el texto del RF-9 y a `vibrarAviso`. Lo hace una sola vez, porque después queda en pausa;
     - `terminar()` pausa, guarda y devuelve `{ minutos: minutosDeCronometro(ms), fecha: fechaInicio }`;
     - cada acción llama a `vibrarSeleccionBascula` y `anunciar`, y se limpia al desmontar.
     - Si falla una escritura, `mostrarAlerta('No se pudo guardar el cronómetro', …)`.

6. **UI**
   - **`src/components/estudio/BarraCronometroEstudio.jsx`** `{ transcurrido, enPausa, onPausar, onReanudar, onTerminar, onDescartar }`:
     - fila con `minHeight: TOKENS.touchTarget.ctaHeight`;
     - el tiempo como `Text` con `accessibilityRole="timer"`, el nombre de `textoCronometroLeido` y `fontVariant: ['tabular-nums']`;
     - botones `Pulsable` cuadrados de `minSize` (pausa/reanudar y descartar en pausa) y `Boton` principal «Terminar»;
     - escala de 4 pt, sin región viva, y se añade a `__tests__/escala4pt.test.js`.
   - **`EstudioView.jsx`:**
     - estado `minutosCronometro` y `fechaCronometro` (l. 150-155);
     - `const crono = useCronometroEstudio()`;
     - barra (l. 332-349):
       - con `crono.cargado && crono.estado`, `BarraCronometroEstudio`;
       - si no, una fila con «Nueva sesión» (`flex: 1`, conserva la `etiqueta` de la 098) y, si `esHoy && crono.cargado`, `Boton variante="secundario" tamano="grande" icono="play" texto="Cronómetro" etiqueta="Iniciar cronómetro de estudio"`;
       - `testID="barra-nueva-sesion"` y el fondo opaco se mantienen;
     - `onTerminar`: `const r = await crono.terminar()`, guarda `r` en el estado y abre el modal;
     - modal (l. 352-367): `fechaSeleccionada={fechaCronometro ?? fechaSeleccionada}` y `minutosIniciales={minutosCronometro}`. `onCerrar` limpia los dos estados;
     - `handleGuardarSesion` (l. 183-192): después de `crearSesion`, si venía del cronómetro, `await crono.limpiar()`;
     - descartar: `mostrarAlerta` del RF-11 y luego `crono.descartar()`;
     - l. 293: «Aún no hay sesiones hoy. Registra la primera o mide la sesión con el cronómetro.».

7. **Tests**
   - **Nuevos:**
     - `__tests__/cronometroEstudio.test.js`: CA-6, CA-11 y CA-12;
     - `__tests__/cronometroEstudioUI.test.js`: CA-7 a CA-10, con `jest.useFakeTimers()` (que también simula `Date`) y `jest.spyOn(AppState, 'addEventListener')`, que guarda el listener;
     - `__tests__/estudioLigero.test.js`: CA-2 a CA-5.
   - **Ajustes justificados:**
     - `validacionEstudio.test.js:9` y `:199-212`: se quita `APUNTES_MIN` y se prueban `''` y `'a'` como válidos;
     - en `:143-158` se añade el caso `null`;
     - `analizarEstudioGemini.test.js` y `resumenEstudio.test.js`, si alguno espera el «Bien» por defecto;
     - `estudioV2.test.js:52` y `registrarYSaltar.test.js:147`, que deben seguir verdes.

8. **Cierre**
   - `npm run gate`, `tasks.md` y revisión de código.
   - Verificar en la web: el cronómetro sobrevive a cambiar de pestaña y a recargar, se recalcula al volver a una pestaña oculta, y la barra no tapa la lista (INC-017).
   - MEMORY: «Estudio (Spec 100): obligatorios materia, minutos y tema; `comprension: null` y `apuntes: ''` válidos; la IA solo con apuntes hoy (`hayApuntesHoy`). Cronómetro con marcas de hora en `@fitness_tracker_cronometro_estudio_v1` (fuera del respaldo), tope 720 y fecha de inicio».
   - TROUBLESHOOTING: evaluar si hace falta una entrada.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS: 2 bloqueantes y menores)
**Bloqueantes**
1. **Limpiar tras guardar:** en `handleGuardarSesion`, `crono.limpiar()` va en su propio try/catch (`mostrarAlerta` + `anunciarError`, sin relanzar), para que un fallo al borrar el cronómetro no haga creer al formulario que la sesión no se guardó (y no se duplique al reintentar). Test: «limpiar falla → una sola sesión guardada y el formulario se cierra».
2. **Lecturas y escrituras en la misma cola:** `cargarCronometro` se encola en la misma cola que `guardarCronometro`/`borrarCronometro`, así un montaje justo después de Pausar o Terminar lee el estado nuevo. En el hook el estado vive también en un `ref` síncrono que leen el tick y las acciones; un tick de tope retrasado no pisa un Pausar o Terminar. Tras desmontar no hay `setState`, pero las escrituras encoladas se completan.

**Menores**
- `TarjetaSesionEstudio.jsx:51` y `DetalleSesionEstudioModal.jsx:45` dejan de caer a `ESTILOS_COMPRENSION['Bien']`; sin comprensión, estilo neutro.
- `hayApuntesHoy` usa `typeof s.apuntes === 'string' && s.apuntes.trim()`.
- Prompt: un solo texto, «no la indicó», en las dos líneas. En el esquema de respuesta de Gemini, `comprension` de `temasPorRepasar` queda como enum de los 4 valores; test de que un tema con comprensión null devuelto por Gemini no rompe y se descarta de forma explícita.
- **Tope:** en el tope «Reanudar» queda desactivado (`aria-disabled`) con la nota «Llegaste al máximo de 12 horas»; el aviso y `vibrarAviso` salen una sola vez. Si el estado cargado ya superó el tope, se aplica al montar. CA nuevo: reanudar en el tope no es posible y no repite el aviso.
- `leerEstadoCronometro`: `acumuladoMs` mayor que el tope se acota al tope; `desdeMs` en el futuro se trata como «ahora» (tramo 0); `fechaInicio` hasta 1 día en el futuro se acepta (cambio de zona horaria); más allá, se rechaza.
- **Medianoche:** si la sesión se guarda en un día distinto del que se ve, se anuncia y se muestra la confirmación «Guardada el 28 de noviembre».
- **Cronómetro olvidado:** se mantiene la decisión (la barra muestra el cronómetro mientras está activo; «Nueva sesión» sigue disponible con el «+» de Inicio y, en pausa, «Descartar»). Se apunta para confirmar con ian.
- **Barra a 320 dp y texto grande:** «En pausa» va bajo el tiempo en letra pequeña; el tiempo y «Terminar» llevan `numberOfLines={1}` y `maxFontSizeMultiplier` de `TOKENS.escalaTexto.compacta`. Test del `paddingBottom` de la lista con el cronómetro activo, como `registrarYSaltar.test.js:147-153`.
- Ajustes de tests: también `estudioV2.test.js:50` (texto del estado vacío), con su motivo.
- **Tests con tiempo:** `jest.useFakeTimers()` + `jest.setSystemTime` y `await act(async () => { await jest.advanceTimersByTimeAsync(...) })`; saltos grandes con `setSystemTime` más un tick; `haptics` y `accesibilidad` mockeados; `AppState.currentState` fijado a `'active'` con `jest.spyOn`; esperar a la cola en CA-7; el caso 23:50 → 00:20 con `new Date(a, m, d, h, min)`. CA-10 recorre `toJSON()` para comprobar que no hay `aria-live` ni `accessibilityLiveRegion`.
- **Orden:** la 096 entra antes que la 100 (queda en `tasks.md`).
- **Tras re-revisión (aprobado):** si `limpiar()` falla, el hook marca el cronómetro como «ya registrado» en memoria (se oculta la barra) y reintenta borrar la clave en el siguiente montaje; la alerta lo explica. `BarraCronometroEstudio` recibe además `reanudarDeshabilitado` y `notaTope`.
