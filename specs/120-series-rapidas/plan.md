# Plan de la Spec 120

`LiveModeModal.jsx` tiene 1368 líneas: se localiza con `grep` y se lee por rangos. Se toca solo lo necesario y la lógica nueva va a archivos aparte.

## Pasos
1. **Lógica pura** (`src/utils/seriesRapidas.js`, nuevo):
   - `rellenarSerie(fila, { anterior, repsRutina })` devuelve la fila con los campos vacíos rellenados. `anterior` es `{ peso, repeticiones }` de la última vez. El peso se formatea con `pesoATexto`, que se exporta si hoy es local de LiveModeModal (si no, se mueve a `formatoNumero.js`).
   - `ajustarValor(textoActual, { campo, delta, base })` devuelve el texto nuevo. Parsea con coma o punto, acota a 0…`PESO_SERIE_MAX` en el peso y a 1…`REPS_MAX` en las reps, y formatea el peso con coma y sin ceros sobrantes.
   - `marcarHecha(series, indice, contexto)` devuelve `{ series, marcada: boolean, errores }`. Usa `erroresSerie` de `validacionSeries.js`.
2. **Peso corporal** (`src/utils/saltoPeso.js`, nuevo):
   - `UMBRAL_SALTO_PESO_KG = 5`.
   - `saltoPesoCorporal(kg, registros, fecha)` toma el registro con la mayor fecha que sea menor o igual a `fecha` (y, con la misma fecha, el de mayor `creadoEn`) y devuelve `{ titulo, mensaje }` o `null`. Una diferencia de más de 5 kg pregunta y una de 5,0 exactos no. Se usa `formatearDecimal` y «más» o «menos» según el signo.
   - En `CambioFisicoView.jsx`, `guardarPesoDesdeModal` lo consulta con `listaRegistros` antes de llamar a `guardarPesoRapido`. Con salto, se usa `mostrarAlerta(titulo, mensaje, [{ text: 'Revisar', style: 'cancel' }, { text: 'Guardar igual', onPress: () => guardar() }])`.
3. **Casilla en LiveModeModal:**
   - El `View` del círculo (cerca de la línea 860) pasa a `Pulsable` (de `./base`) con `accessibilityRole="checkbox"`, `aria-checked`, `accessibilityLabel={\`Serie ${n} hecha\`}` y `hitSlop` hasta 48 px. Solo se usa si `!esEdicion`; en edición queda el círculo de hoy.
   - `alternarHecha(idx)` funciona así:
     - Si está marcada, la desmarca (`hecha: false`).
     - Si no, llama a `marcarHecha` con `anterior: ultimaSesion?.series?.[idx]` y `repsRutina: itemRutina?.repeticiones`. Con éxito, actualiza `series` y persiste el borrador con `persistirDraftInmediato`. Añade el índice a `filasCompletadasRef` (así la regla 101 de «fila completa» no vuelve a arrancar el descanso) y, si `!sinDescanso && duracionDescanso > 0 && !descansoActivoRef.current`, llama a `iniciarDescanso(duracionDescanso)` con su anuncio. Si falla, pone `seriesInvalidas` y `errorValidacion` como hace hoy el guardado (105a/108), con `vibrarError`.
   - `eliminarSerie`, `repetirUltimaSesion` y `usarObjetivo` conservan o limpian `hecha` así: al renumerar, la marca sigue a su fila; «Repetir» y «Usar objetivo» la quitan.
   - Se comprueba que `prepararSeriesParaGuardar` devuelva solo `{ serie, peso, repeticiones }`. Hoy ya lo hace (`validacionSeries.js:62`), así que el campo `hecha` no llega a guardarse. Hay un test.
   - Estilos nuevos: `circuloSerieHecha` (fondo `TOKENS.colors.accent` o su equivalente en Grafito y salvia, ✓ con `Feather check`) y `filaSerieHecha` (fondo suave). No se usa color como única señal: el ✓ lo deja claro.
4. **Botones ±:**
   - Hay un estado `campoActivo = { idx, campo } | null`, que se fija en el `onFocus` de cada `TextInput`. En el `onBlur` no se borra: el último campo sigue siendo el objetivo.
   - En nativo, dentro de `barraAccesoriaTeclado` (cerca de la línea 970), a la izquierda de «Listo / Ocultar teclado», se pintan dos `Boton` compactos según el campo. Si la barra no cabe a 320 px, «Listo / Ocultar teclado» se queda solo con el icono, con su etiqueta accesible intacta.
   - En la web (`Platform.OS === 'web'`), la misma fila se pinta bajo la tabla cuando `campoActivo` no es nulo.
   - `ajustarCampo(delta)` usa `ajustarValor`, con base en el placeholder real (`ultimaSesion?.series?.[idx]?.[campo]`), y pasa por `actualizarCampoSerie`, así que hereda la limpieza, el autoguardado y la regla del descanso de la 101.
   - Cada `TextInput` lleva `accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}` y un `onAccessibilityAction` que llama a `ajustarCampo` con ±2,5 o ±1.
5. **Aviso de descanso** (`src/services/avisoDescanso.js`, nuevo; solo nativo, con `require` perezoso de `expo-notifications`):
   - `ID_AVISO_DESCANSO = 'ixn-descanso'`.
   - `programarAvisoDescanso(segundos)`: no hace nada en la web, si la preferencia está apagada, si `getPermissionsAsync()` no da `granted` o si `segundos < 5`. Si sigue, cancela el anterior y programa `{ identifier: ID, content: { title: 'Descanso terminado', body: 'Toca para seguir con tu serie.' }, trigger: { type: 'timeInterval', seconds, channelId: CANAL_RECORDATORIOS } }`. Nunca lanza.
   - `cancelarAvisoDescanso()` llama a `cancelScheduledNotificationAsync(ID)` y a `dismissNotificationAsync(ID)`, cada una en su `try/catch`.
   - En `useTemporizadorDescanso.js`: `iniciar(s)` llama a programar; `sumar` reprograma con el restante nuevo; `saltar`, la terminación y la limpieza del efecto al desmontar llaman a cancelar.
   - No hay `setNotificationHandler` en la app, así que con la app abierta la notificación no se muestra (comportamiento por defecto). Al terminar en primer plano se cancela igual, por si acaso.
   - Preferencia: `avisoDescansoFondo` en `CLAVE_PREFERENCIAS` (`sonidos.js`), que por defecto es `true`. Tiene un lector y un escritor pequeños, con el patrón de `preferenciaHapticos.js`.
   - `sanearPreferencias` (`respaldo.js:114`) quita `avisoDescansoFondo` si no es booleano.
   - `cancelarTodosLosRecordatorios` (Spec 118) también llama a `cancelarAvisoDescanso`.
   - Configuración: una fila nueva en `SeccionRecordatorios` (o justo debajo, en `PanelConfiguracionLateral`) con `InterruptorFila`, la nota y, si no hay permiso, el botón «Permitir notificaciones», que llama a `pedirPermisoNotificaciones` de la 118. En la web no se pinta.
   - **Dependencia:** la 118 se implementa antes. Si no, este paso crea `pedirPermisoNotificaciones` con lo que se define en el plan de la 118.
6. **Tabla a la vista (RF-5):** se mide en Playwright a 390×844 con una rutina. Si la primera fila queda fuera, en modo rutina `extrasArriba` pasa a `false` (los extras van bajo la tabla), igual que con la letra grande.
7. **Tests:**
   - `__tests__/spec120SeriesRapidas.test.js`: utilidades puras y RNTL sobre LiveModeModal (casilla, ± y acciones).
   - `__tests__/spec120SaltoPeso.test.js`.
   - `__tests__/spec120AvisoDescanso.test.js`: el servicio y el hook con temporizadores falsos.
   - Se actualizan los snapshots afectados, explicándolos en el diff.
8. **Playwright** a 390×844: abrir un ejercicio de rutina, comprobar la primera fila (CA-5), marcar «hecha», enfocar el peso y pulsar «+2,5 kg». Video.

## Riesgos
- Tocar LiveModeModal puede romper las reglas de descanso de la 101. Por eso todo pasa por `actualizarCampoSerie` y `filasCompletadasRef`, y se corren los tests de la 101, la 105a y la 108.
- Cuando no hay espacio en la barra de teclado a 320 px, se pasa a solo iconos con etiqueta accesible.
- Las notificaciones en Expo Go en Android funcionan para las locales. Las remotas no hacen falta.

## Ajustes tras la revisión (mandan sobre lo anterior)
Revisión del 2026-11-29: CAMBIOS_REQUERIDOS, con 2 bloqueantes. Los dos quedan resueltos y los menores se aplican.

**B1. Mock de `expo-notifications`.** La tarea 5 amplía `test-utils/setupComponentes.js:53-62` con `dismissNotificationAsync: jest.fn()` y `SchedulableTriggerInputTypes: { DATE: 'date', TIME_INTERVAL: 'timeInterval' }`. El servicio usa `N.SchedulableTriggerInputTypes.TIME_INTERVAL` en lugar del literal, igual que `recordatorios.js:130` hace con `DATE`.

**B2. Carreras entre programar y cancelar.**
- `avisoDescanso.js` lleva un contador `versionAviso`. Cada `programar` o `cancelar` lo sube.
- `programar` guarda su versión y, después de cada `await` (preferencia, permiso, cancelación anterior), sigue solo si la versión no cambió. Si cambió antes de `schedule`, no programa. Si cambió justo después, cancela lo que acaba de programar.
- Las llamadas van además en serie con una cola de promesas, con el mismo patrón que `enCola` en `recordatorios.js:25`.
- Hay un test: `iniciar(90)` seguido de `saltar()` en el mismo tick deja 0 avisos vivos (o `schedule` no se llama, o va seguido de `cancel`). Otro test: `sumar` dos veces seguidas deja un solo aviso, con el restante final.

**Menores**
- **M3. Casilla y borrador.** `hecha` no se guarda en el borrador, porque `guardarSesionActivaDraft` normaliza las series (`storage.js:1048-1070`) y no se toca. Al reanudar una sesión, las casillas salen desmarcadas y los valores se conservan. Se documenta en el spec. Así `filasCompletadasRef` no necesita sembrarse.
- **M4. Lector de pantalla.** Los `TextInput` llevan `accessibilityActions` con nombre propio y etiqueta: `{ name: 'sumar', label: 'Sumar 2,5 kg' }` y `{ name: 'restar', label: 'Restar 2,5 kg' }`, o `1 rep` en las reps. También llevan `increment` y `decrement`. `onAccessibilityAction` atiende los cuatro. CA-2 prueba `sumar` y `restar`.
- **M5. `ajustarCampo`.**
  - Lee la fila de `seriesRef.current`, no de `series`.
  - La base sale de una función nueva, `valorAnterior(idx, campo)`, que tiene la misma lógica que `anterior()` (`LiveModeModal.jsx:509-524`, incluidas las reps de la rutina) pero devuelve un número o `null`. `anterior()` se reescribe usándola para los placeholders.
  - Con peso corporal, sin valor anterior, la base es 0 y nunca el texto «PC».
- **M6. Notificación.**
  - El contenido lleva `sound: true`.
  - `CANAL_RECORDATORIOS` y `prepararCanal` pasan a un módulo nuevo, `src/services/canalNotificaciones.js`, exportados. `recordatorios.js` y `avisoDescanso.js` los importan de ahí, sin ciclo.
  - `programarAvisoDescanso` llama a `prepararCanal` antes de programar (es idempotente).
  - En «Borrar todo», `borrarTodo.js` llama directamente a `cancelarAvisoDescanso()`, junto a `cancelarTodosLosRecordatorios()`. Así `recordatorios.js` no importa `avisoDescanso.js`. Esto sustituye la línea del paso 5 sobre `cancelarTodosLosRecordatorios`.
  - Límite conocido: con el ahorro de batería de Android (Doze), el aviso puede llegar unos segundos tarde.
- **M7. `alternarHecha`.**
  - Al marcar, también hace `reproducirSonido('serie')`.
  - Si la validación falla, los campos que se rellenaron se conservan, porque el usuario solo tiene que completar lo que falta.
  - La guarda de `LiveModeModal.jsx:427` basta frente a `esperaFilaRef`, así que no se cancela aparte.
  - Con peso corporal, el peso solo se rellena si la última vez tuvo un peso mayor que 0. Si no, queda vacío, que es válido con reps.
- **M8. Área táctil.** El círculo visual sigue midiendo 28 px. El `Pulsable` que lo envuelve ocupa toda la columna de la serie, con `minWidth: 44` y `minHeight: 44`, sin `hitSlop`, para que no se pisen las filas. Playwright comprueba que los rectángulos de dos casillas contiguas no se solapan. Los tests usan `getByRole('checkbox', { name: 'Serie 1 hecha' })` y `aria-checked`.
- **M9. CA-5 exacto.** En Chromium a 390×844, con una rutina de 3 series, el `getBoundingClientRect().bottom` de la primera fila de series es como mucho el `top` del pie fijo de la sesión en vivo, o 844 si no hay pie. Si hace falta cambiar `extrasArriba` (`LiveModeModal.jsx:715`) en modo rutina, se actualizan los tests y snapshots de la 105b afectados, que se nombran en el diff (CA-6).
- **M10. Configuración.** La fila nueva va dentro de `SeccionRecordatorios.jsx` y reutiliza su `permisoConcedido` y el refresco al volver a la app (`AppState` `active`, línea 38). Se oculta en la web con `Platform.OS`. Hay tests de la nota, del interruptor y del botón «Permitir notificaciones».
- **M11.** La tarea 5 incluye el test de `sanearPreferencias` con un `avisoDescansoFondo` no booleano.
- **Imports.** `CambioFisicoView.jsx` importa `mostrarAlerta`.
- **Tests a correr además:** `rutinaLiveMode.test.js`, `liveModeArreglos.test.js`, `spec108*.test.js` y los de la 105a y la 105b.
- **Re-revisión (PLAN_APROBADO), menores:**
  - En `valorAnterior`, con `esEdicion` devuelve `null`.
  - En `borrarTodo.js`, la llamada a `cancelarAvisoDescanso()` va con `.catch(() => {})` para no romper el borrado, y hay un test que comprueba que se llama.
