# Plan — Spec 105

**Orden y dependencias:** 105a → 105b → 105c → 105d → 105e → 105f → 105g. 105a y 105b tocan los dos `LiveModeModal.jsx`: van seguidos y la 105b se aplica sobre el resultado de la 105a. 105c y 105g tocan `EstudioView.jsx` (scroll y barra): la 105g mide la barra y sustituye el alto fijo que pone la 105c. El resto no comparte archivos. `npm run gate` al terminar cada bloque.

**Archivos grandes:** `LiveModeModal.jsx` (1277 líneas), `SesionEstudioModal.jsx` (967), `CatalogoEjerciciosModal.jsx` (836), `PanelConfiguracionLateral.jsx`, `EntrenamientosView.jsx`, `NutricionView.jsx`, `storage.js`, `OnboardingBienvenidaModal` y `CambioFisicoView`: localizar por nombre con `grep -n` y leer solo el rango. Las líneas citadas son de hoy (commit `addaa88`, Spec 104).

**Reglas en todo el plan:** fechas con `obtenerFechaLocal`/`sumarDias` (nunca `toISOString` ni `new Date('AAAA-MM-DD')`); actualizaciones con spread; estados con `aria-*` (nunca `accessibilityState`); diálogos con `mostrarAlerta` (puente a `DialogoApp`); errores con `anunciarError` sin región viva; tests RNTL 14 (`await render`, `await fireEvent…`) con `test-utils/setupComponentes`.

---

## 105a — Series sin bloqueos y sin datos imposibles

**Causas comprobadas**
- `LiveModeModal.jsx:174-182`: con rutina se crean `itemRutina.series` filas `{ peso: '', repeticiones: '' }`; `terminarSesion` (l. 558-575) valida **todas** las filas con `motivoSerieInvalida` (l. 71-82), que devuelve «falta el peso.» para una fila vacía. El texto gris de cada fila es solo `placeholder` (`anterior`, l. 436-447).
- Peso corporal: `motivoSerieInvalida` no mira el implemento (llega en `ejercicioActivo.implemento`; las rutinas lo copian, `utils/rutinas.js:95` y `constants/plantillasRutina.js:99`).
- Reps: `actualizarCampoSerie` (l. 349-351) hace `limpiarDecimal(valor).split('.')[0]` en cada pulsación. Al teclear «12,» el campo queda en «12» (el separador se tira) y la siguiente cifra se pega: «125». Comprobado con la misma función tecla a tecla: «12,5» → «125», «-5» → «5», «1e5» → «15».
- Un solo motivo: `motivoSerieInvalida` corta en el primer fallo y `terminarSesion` guarda solo `primerMotivo` (l. 560-566). El borde rojo del campo depende de `!item.peso || Number(item.peso) < 0` (l. 801-803 y 818-820), no del motivo real.
- 999 × 200: entra por debajo de los topes (`entradaNumerica.js:4-6`) y `registroEsRecord` (`progresoEjercicio.js:126-138`) lo cuenta como récord.

**Pasos**
1. **`src/utils/validacionSeries.js` (nuevo, puro; importa de `entradaNumerica` y nada de `storage`)**
   - `filaVacia(s)`: peso y reps vacíos tras `trim`.
   - `erroresSerie(s, { corporal })` → `{ peso?: string, repeticiones?: string }`:
     - peso: vacío → «falta el peso» salvo `corporal` con reps escritas (entonces vale 0); `numeroEstricto` NaN o < 0 → «el peso no es válido»; > `PESO_SERIE_MAX` → «el peso máximo es 1000 kg».
     - reps: vacío → «faltan las repeticiones»; texto con separador o no entero (`!/^\d+$/`) → «las repeticiones son números enteros»; ≤ 0 → «las repeticiones deben ser al menos 1»; > `REPS_MAX` → «el máximo es 200 repeticiones».
   - `textoErroresSerie(numero, errores)` → «Serie 2: el peso máximo es 1000 kg y el máximo es 200 repeticiones.» (un solo error: sin «y»).
   - `prepararSeriesParaGuardar(series, { corporal })` → `{ ok: true, series: [{ serie, peso, repeticiones }] }` (sin filas vacías, renumeradas 1…n, peso con `numeroEstricto` y 1 decimal, 0 en corporal) o `{ ok: false, mensaje, invalidas: { [indice]: errores } }`. Sin filas útiles: «Escribe el peso y las repeticiones de al menos una serie.» (corporal: «Escribe las repeticiones de al menos una serie.»).
   - `motivoValorRaro(series, { pesoMaximoPrevio, nombre })` → `null` o `{ titulo: '¿Seguro que es correcto?', mensaje }`. Reglas (D3): peso > 500; reps > 100; `pesoMaximoPrevio >= 20` y peso > 2 × `pesoMaximoPrevio`. Mensaje con `formatearKg`: «999 kg es mucho más que tu máximo en Press de banca (85 kg).»; sin historial: «999 kg en una serie es mucho.»; reps: «150 repeticiones en una serie es mucho.».
   - Se mantiene `motivoSerieInvalida` exportada (la usan el descanso, l. 360 y 365, y tests): pasa a devolver el primer error de `erroresSerie` con punto final, para no cambiar su contrato.
2. **`LiveModeModal.jsx`**
   - `corporal = ejercicioActivo?.implemento === 'Corporal'`.
   - `actualizarCampoSerie` (l. 349-351): peso → si el texto tecleado tiene algo distinto de cifras, coma o punto, se guarda el texto tal cual (sin limpiar); si no, `limpiarDecimal(valor, { decimales: 1 })` como hoy. Reps → se guarda el texto recortado tal cual (sin `split`). El autoguardado del borrador guarda el texto (ya guarda strings).
   - `seriesInvalidas` pasa de lista de índices a objeto `{ [indice]: { peso?, repeticiones? } }` (inmutable; al editar un campo se quita solo ese campo del índice). Cada `TextInput` lleva `aria-invalid={Boolean(errores?.peso)}` / `…repeticiones` y `inputSerieInvalido` solo si su campo falla. El círculo de la serie sigue en rojo si la fila tiene algún error.
   - `terminarSesion` (l. 539-581): sustituye el bucle por `prepararSeriesParaGuardar`. Con error: `setErrorValidacion(mensaje)` (líneas unidas con `\n`), `anunciarError(mensaje)` una vez, `vibrarConfirmacionBorrado`. Con éxito, antes de `onTerminarEjercicio`: `const raro = motivoValorRaro(series, { pesoMaximoPrevio, nombre })`; si hay, `mostrarAlerta(raro.titulo, raro.mensaje, [{ text: 'Revisar', style: 'cancel' }, { text: 'Guardar igual', onPress: () => guardarConfirmado(seriesLimpias) }])` y `return`. Extraer el bloque de guardado actual (l. 583-624) a `guardarConfirmado` para no duplicarlo; `guardandoRef` sigue igual (el candado se toma dentro de `guardarConfirmado`).
   - Prop nueva `pesoMaximoPrevio = null`.
   - `anterior` (l. 436-447): sin valor anterior y `corporal`, el peso devuelve 'PC'.
   - `ESPERA_DESCANSO_FILA_MS` y el arranque del descanso (l. 352-370) no cambian: siguen usando `motivoSerieInvalida(...) === ''`.
3. **`EntrenamientosView.jsx:363-379`**: junto a `ultimaSesion`, `pesoMaximoPrevio = useMemo(() => recordsEjercicio(historialEjercicio(fuenteLiveMode, nombreActivo))?.pesoMaximo?.valor ?? null, …)` (de `progresoEjercicio.js:103-123`), y se pasa a `LiveModeModal` (l. 859).
4. **`TarjetaUltimaSesion.jsx:18-28` (`resumenSeriesCorto`)**: `× ${reps}` pasa a `PC × ${reps}`. Revisar el comentario de la Spec 083 (l. 15-16). Buscar con `grep -rn "× \${" src __tests__` otros textos que usen esta función o esperen «× 9» (`tarjetaCompartir.js:17` no usa esta función y no cambia).
5. **Tests**
   - `__tests__/validacionSeries.test.js` (puro): CA-a1 a CA-a6 sobre las funciones del paso 1 (incluye «12.5», «12,5», «8,», «-5», «1e5», corporal, renumeración y los umbrales de `motivoValorRaro`).
   - `__tests__/liveModeArreglos.test.js`: CA-a1 (rutina con 3 filas; `onTerminarEjercicio` recibe 2 series), CA-a2 (corporal y `placeholder` «PC»), CA-a3 (tecleo carácter a carácter con `fireEvent.changeText` acumulando el `value` que devuelve el campo), CA-a4, CA-a5 (`aria-invalid` por campo; `jest.spyOn(accesibilidad, 'anunciarError')` una vez) y CA-a6 (espía de `mostrarAlerta`: se pulsa el `onPress` de «Guardar igual» y `onTerminarEjercicio` se llama una vez).
   - Ajustar los tests que esperan «Serie 1: falta el peso.» con una sola fila vacía, el «× 9» de la Spec 083 o `seriesInvalidas` como lista (buscar con grep en `__tests__`).

---

## 105b — La sesión en vivo se ve al abrir

**Causas comprobadas**
- Orden del scroll (`LiveModeModal.jsx:699-760`): tarjeta del ejercicio (insignias, nombre, línea de rutina en dos `Text`, `NotaEjercicio`, «Saltar ejercicio») → `TarjetaUltimaSesion` → error → tabla. A 320 px con «Más grande» el primer campo queda en y = 406, bajo el pie.
- Pie absoluto (l. 905-960): `botonSecundarioAgregar` con `height: 48` y `botonPrimarioTerminar` con `height: ctaHeight` (l. 1250-1272): con letra grande el texto «Terminar y Guardar Ejercicio» se sale del botón. El `paddingBottom` del scroll es fijo (160 / 230, l. 692-694).

**Pasos**
1. Mover el bloque `mostrarUltima ? <TarjetaUltimaSesion …/>` (l. 741-749) a después de la tabla de series y antes de `bloqueDescanso`. El banner de error sigue justo encima de la tabla. `testID="tabla-series"` en la `View` de la tabla (l. 763).
2. Línea de rutina (l. 713-721): un solo `Text` con `${nombre} · Ejercicio ${i} de ${n}` y, si hay siguiente, ` · Después: ${siguiente}`. Se quita `textoSiguienteRutina`.
3. Pie: `height` → `minHeight` en los dos botones, más `paddingVertical: TOKENS.spacing.sm`; el `Text` de cada botón con `flexShrink: 1` y `textAlign: 'center'` (sin `numberOfLines`). Texto visible «Terminar y guardar ejercicio» (minúsculas, como su nombre accesible).
4. `onLayout` del pie (`stickyFooterThumbZone`) guarda su alto en estado (solo si cambia, con ref, como `AnillosDelDia` en la Spec 104); `paddingBottom` del contenido = `tecladoVisible ? 80 : Math.max(altoPie + TOKENS.spacing.md, 160)` (la franja de descanso ya está dentro del pie, así que el alto medido la incluye).
5. **Tests** en `liveModeArreglos.test.js`: CA-b1 (índice de `tabla-series` antes que el de «La última vez» en `screen.toJSON()` o por orden de `getAllByTestId`/textos) y CA-b2 (`StyleSheet.flatten`; `fireEvent(pie, 'layout', …)`). Snapshot de `humoComponentes` si cambia, justificado.
6. **Manual (CA-b3):** web en `localhost:8082`, Playwright a 390 × 844 (rutina Empuje) y 320 × 568 con «Más grande»: `getBoundingClientRect` del primer campo frente al pie; capturas en `tasks.md`.

---

## 105c — Teclado, foco a la vista y objetivos táctiles

**Causas comprobadas**
- `EncabezadoSeccion.jsx:16-24`: `Pressable` con `accessibilityRole="link"`. En react-native-web 0.21, `PressResponder.js:209-221` no llama a `onPress` por teclado si el rol es `link` (lo trata como elemento nativo que haría clic solo, y sin `href` no hace nada). Lo mismo en `PanelConfiguracionLateral.jsx:1041` y `:1093` (`TouchableOpacity` con rol `link`).
- Foco tapado: las listas de las pestañas pasan por debajo de la barra de pestañas (absoluta) y de la barra fija (`BotonRegistrar.jsx:19`, `position: 'absolute'`); el hueco es solo `paddingBottom` del contenido (`MenuBienvenida.jsx:120` y `:276`), que no evita que el navegador deje el elemento enfocado detrás.
- Interruptores: el `Switch` de RNW pinta un `View` raíz con las props recibidas (`accessibilityRole="switch"`, enfocable) y dentro un `input role="switch"` (`node_modules/react-native-web/dist/exports/Switch/index.js:127-145`): dos paradas, la primera sin respuesta. Mide 40 × 20 (alto 20 por defecto). Usos: `PanelConfiguracionLateral.jsx:690` y `:709`, `configuracion/SeccionPantalla.jsx:53`, `configuracion/SeccionRecordatorios.jsx:117`.
- «Cambiar meta»: `TarjetaMotivacion.jsx:173` (`minHeight: callout.lineHeight` ≈ 20). `Chip.jsx:42`: `minHeight: 36`.

**Pasos**
1. `EncabezadoSeccion.jsx:17`: `accessibilityRole="button"`. `PanelConfiguracionLateral.jsx:1041` y `:1093`: `accessibilityRole="button"` y el nombre accesible termina en «, se abre en el navegador».
2. **`src/utils/barraPestanas.js`**: `estiloScrollFocoWeb(altoFijoAbajo)` → `Platform.OS === 'web' ? { scrollPaddingBottom: altoFijoAbajo } : null` (RNW deja pasar propiedades CSS como esta; su `ScrollView` ya usa `scrollSnapType`). Se aplica en el `style` (no en `contentContainerStyle`) de:
   - Inicio, `MenuBienvenida.jsx:276`: `altoBarraPestanas(insets.bottom) + (puedeRegistrar ? ALTO_BARRA_REGISTRAR : 0)`;
   - Entrenos `EntrenamientosView.jsx:690`, Nutrición `NutricionView.jsx:967`, Físico `CambioFisicoView.jsx:83`: `altoBarraPestanas(insets.bottom)` más el alto de su botón fijo si lo tienen (comprobar con grep si el botón de esa vista es absoluto; si va dentro de la lista, solo la barra de pestañas);
   - Estudio, `EstudioView.jsx:296` y `:331`: `altoBarraPestanas(insets.bottom) + ALTO_BARRA_ACCION_FIJA` (la 105g lo cambia por el alto medido).
   - Si al probar en Chromium el foco por Tab no respeta `scroll-padding`, alternativa: `marginBottom` del contenedor de scroll igual a ese alto (las barras son opacas) y quitar el hueco equivalente del `paddingBottom`. Anotar en `tasks.md` cuál quedó.
3. **`src/components/base/InterruptorFila.jsx` (nuevo)** con props `{ icono, titulo, descripcion, valor, onCambiar, style }`:
   - Web: `Pulsable` de fila (`minHeight: TOKENS.touchTarget.minSize`, `focusable={false}`, sin rol) que llama a `onCambiar(!valor)`, con dentro icono, textos y un `Switch` **sin** `accessibilityRole` ni `aria-checked` (solo `accessibilityLabel={titulo}`, `value`, `onValueChange`): así la única parada es el `input role=switch` nativo, que cambia con Espacio y con Enter (Enter: añadir `onKeyDown` en el `Switch`/fila solo si el navegador no lo hace; comprobar y anotar).
   - Nativo: la fila es `Pulsable` accesible con `accessibilityRole="switch"`, `aria-checked={valor}`, `accessibilityLabel={titulo}` y `accessibilityHint={descripcion}`; el `Switch` interior con `accessible={false}` e `importantForAccessibility="no-hide-descendants"`.
   - Colores del `Switch` como hoy (`trackColor` / `thumbColor`); en la web, `style={{ height: 24, width: 48 }}` para que el control visible crezca algo.
   - Sustituye las cuatro filas actuales; se borran los estilos que queden sin uso (`filaSonidos`, `textosSonidos`, … y los de `SeccionPantalla`). La nota `textoSistemaReduce()` de `SeccionPantalla.jsx:65` sigue debajo.
4. `TarjetaMotivacion.jsx:173`: `minHeight` y `minWidth` = `TOKENS.touchTarget.minSize`, `justifyContent: 'center'`, `alignItems: 'flex-end'`. `Chip.jsx:42`: `minHeight: TOKENS.touchTarget.minSize` (se quita el `hitSlop` vertical, que ya no hace falta).
5. **Tests**
   - `__tests__/tecladoYFoco.test.js`: CA-c1 (rol `button` en `EncabezadoSeccion`; y un test estático que recorre `src/components` y falla si encuentra `accessibilityRole="link"`), CA-c2 (con `Platform.OS` mockeado a 'web' y a 'android': `StyleSheet.flatten(scroll.props.style).scrollPaddingBottom`), CA-c3 (`InterruptorFila` en web y nativo: un solo elemento con rol `switch`, `aria-checked`, pulsar la fila llama a `onCambiar`), CA-c4.
   - Ajustar tests que busquen `role link` de «Ver año» o los `Switch` por rol en `PanelConfiguracionLateral`/`SeccionPantalla` (grep `getByRole('switch'`). Snapshots por el `Chip` de 44 y los interruptores, justificados.
6. **Manual:** a 320 × 568, Tab por Inicio entero y por Configuración (CA-c1, CA-c2 y CA-c3) con `elementFromPoint`; capturas.

---

## 105d — Datos fiables: respaldo, tendencia y objetivo

**Causas comprobadas**
- Respaldo: `respaldo.js:66-80` valida entrenos, comidas, físicos y sesiones de estudio solo con `esLista`; `validarRespaldo` (l. 264-337) no mira los valores. Solo agua, ánimo/sueño, notas y rutinas se sanean (l. 84-94).
- Tendencia: `serieTendencia` (`tendenciaPeso.js:38-56`) mete el peso entero en la media (α 0,1); `ritmoSemanal` (l. 61-80) puede salir de puntos a 7 días; `GraficaPeso.jsx:134-147` estima la fecha con cualquier historial y `textoFechaMeta` (l. 86) dice «más de 2 años» cuando `estimarFechaMeta` da `lejos` (> 104 semanas, l. 111).
- Objetivo: `useAccionesCambioFisico.js:46-54` guarda el objetivo al primer toque, sin deshacer. `renderCabeceraLista.js:21` cae en `PERFIL_USUARIO_BASE.objetivo` («Mantenimiento») sin perfil.

**Pasos**
1. **Topes compartidos**
   - Mover `PESO_MIN_KG` y `PESO_MAX_KG` de `cambioFisico/ModalAnotarPeso.jsx:14-15` a `utils/entradaNumerica.js` y reexportarlos desde el modal (no cambian sus usos).
   - **`src/utils/topesRespaldo.js` (nuevo, puro; sin `storage`)**: `entrenoEnRango(r)` (cardio con `esCardio`: `minutos` entero 1–`MINUTOS_CARDIO_MAX` y `distanciaKm` nula/0 o en 0,1–200; fuerza: `seriesDeRegistro(r)` de `progresoEjercicio.js:40` con ≤ `MAX_SERIES` series y cada serie con peso y reps finitos, ≥ 0, peso ≤ 1000 y reps ≤ 200), `comidaEnRango(c)` (kcal 0–`KCAL_COMIDA_MAX`, macros 0–`GRAMOS_MACRO_MAX`, de `validacionComida.js:52-53`; un campo ausente vale 0), `cambioFisicoEnRango(r)` (`pesoKg` en 20–300), `sesionEstudioEnRango(s)` (`minutos` entero 1–`MINUTOS_MAX`, `validacionEstudio.js:6`) y `filtrarEnRango(clave, lista)` → `{ lista, omitidos }`. Si un tipo de registro no tiene el campo (datos viejos), se comprueba solo lo que existe; un registro sin forma de objeto se omite.
2. **`respaldo.js`**
   - En `validarRespaldo` (l. 291-296), tras `forma(parseado)`: para `STORAGE_KEY`, `STORAGE_KEY_COMIDAS`, `STORAGE_KEY_CAMBIOS_FISICOS` y las claves de `PREFIJO_SESIONES_ESTUDIO`, aplicar `filtrarEnRango`; si `omitidos > 0`, `guardado = JSON.stringify(lista)` y se suma a `omitidosTotal`. Si no hay omitidos, el valor viaja sin re-serializar (CA-d1: idéntico). `resumen` se calcula ya con los datos filtrados y lleva `omitidos: omitidosTotal`.
   - En `construirRespaldo` (l. 186-212): mismo filtro antes de `datos[clave] = valor` (y re-serializar solo si omitió algo).
3. **`SeccionRespaldo.jsx:120-123`**: si `validado.resumen.omitidos > 0`, el mensaje añade « ${plural(n, 'registro fuera de rango no se restaurará', 'registros fuera de rango no se restaurarán')}.» antes de «Reemplazará…».
4. **Tendencia (`tendenciaPeso.js`)**
   - `SALTO_MAX_TENDENCIA_KG = 1.5`; en `serieTendencia`, el peso que entra en la media es `previa + clamp(pesoKg − previa, −1,5, +1,5)`; el punto conserva `pesoKg` real. Comentario con el porqué (Marta: un día hinchada no cambia la fecha).
   - `DIAS_MINIMOS_FECHA_META = 14` (igual que `DIAS_OBJETIVO_RITMO`); `GraficaPeso.jsx:135-147`: `estimacion` es null si `diasEntre(tendencia[0].fecha, ultimoTendencia.fecha) < 14`. El ritmo semanal se sigue mostrando como hoy.
   - `GraficaPeso.jsx:86`: «A este ritmo, tu meta de ${meta} aún queda lejos».
   - Comprobar con grep que nada más depende de `serieTendencia` (hoy solo `GraficaPeso.jsx:127`) y ajustar los tests de la Spec 081 que fijan valores con saltos grandes (anotar en `tasks.md` cada valor que cambia y por qué).
5. **Objetivo con deshacer (`useAccionesCambioFisico.js:46-54`)**
   - Si `nuevoObjetivo === perfilActivo?.objetivo`, `return`.
   - `const anterior = perfilActivo?.objetivo ?? null`; guarda como hoy; después `ofrecerDeshacer({ texto: `Objetivo: ${nuevoObjetivo}. Tus metas se recalculan`, textoDeshecho: `Objetivo: ${anterior}`, onDeshacer: async () => { const p = await actualizarObjetivoPerfil(anterior); setPerfilInterno(p); onPerfilActualizado?.(p); } })` (`utils/deshacer.js:27`). Sin `anterior` válido (perfil sin objetivo), no se ofrece deshacer.
   - `renderCabeceraLista.js:21`: `objetivoActivo = perfilReal ? (perfilActivo?.objetivo || PERFIL_USUARIO_BASE.objetivo) : null` (`perfilReal` ya está en `ctx`, l. 19).
6. **Tests**
   - `__tests__/topesRespaldo.test.js` y ampliar `__tests__/respaldo*.test.js`: CA-d1 (incluye «sin omitidos, mismo string», el texto del diálogo y `construirRespaldo`).
   - `__tests__/tendenciaPeso.test.js`: CA-d2 (salto acotado y `pesoKg` real); `GraficaPeso`: sin frase de meta con 7 días y con ella a 14.
   - `__tests__/objetivoDeshacer.test.js` (Físico montado con `setupComponentes`): CA-d3 con `deshacerPendiente` del módulo real y CA-d4.

---

## 105e — El alta respeta lo que respondes

**Causas comprobadas**
- Meta semanal: el alta guarda `diasEntrenoSemana` en el perfil (`useAccionesMetas.js:154-163`) pero nunca llama a `guardarMetaSemanal` (`preferenciaMetaSemanal.js:29-43`); Inicio y Entrenos leen `metaSemanalEntrenos` de las preferencias, que sin valor cae en 3 (`motivacionEntrenos.js:8-10`, `preferenciaMetaSemanal.js:18-23`).
- Preguntas que se pasan sin elegir: `useEstadoOnboarding.js:84-87` y `:285-288` ponen `nivelActividad` en 'ligera' y `diasEntrenoSemana` en 3 (o la meta semanal, l. 309-316) también en el primer alta, y `validarPasoActual` (`useAccionesOnboarding.js:245-291`) no valida esos pasos. El probador vio `nivelActividad: null` guardado: reproducirlo antes de cambiar nada y anotar en `tasks.md` qué camino lo produce (p. ej. `sanearCamposMeta`, `storage.js:80-98`).
- Aviso que no se va: `cambiarCampo` (`useAccionesOnboarding.js:72-77`) solo limpia `erroresCampos[clave]`; `errorValidacion` (el texto rojo) se queda hasta «Continuar». Los `ajustar*` tampoco lo limpian.
- Fecha inventada: `formatearFechaLegible` (`onboarding/base.js:182-186`) acepta cualquier fecha con forma válida y luego usa `parsearFechaLocalYYYYMMDD`, que con un año fuera de rango cae en 2010-11-26 (MEMORY, Spec 095). `edadCalculada` (`useDerivadosOnboarding.js:31-34`) calcula una edad para 2030 (0 años).

**Pasos**
1. **Meta semanal**
   - En `useEstadoOnboarding`: `const [diasElegidos, setDiasElegidos] = useState(false)` (se pone a `false` al abrir). `seleccionarDias` (`useAccionesMetas.js:101-104`) hace también `setDiasElegidos(true)`; `restablecerPregunta(PASO_DIAS)` lo pone a `false`.
   - En `guardarMetas` (`useAccionesMetas.js:143-174`), después de guardar la meta nutricional: si `diasElegidos`, `await guardarMetaSemanal(diasEntrenoSemana >= 1 ? diasEntrenoSemana : 1)` (D2). Un fallo aquí no deshace lo anterior: se captura y se anuncia «No se pudo guardar la meta semanal.» con `anunciarError` (la meta queda en sesión, como ya hace `guardarMetaSemanal`).
2. **Actividad y días obligatorios en el primer alta**
   - `useEstadoOnboarding.js:285-286`: si el modo es el primer alta sin perfil completo (`!modoEdicion && modo !== 'metas'` y `!perfilCompleto(base)`), `setNivelActividad(base.nivelActividad || null)` y `setDiasEntrenoSemana(Number.isInteger(base.diasEntrenoSemana) ? base.diasEntrenoSemana : null)`; y el `cargarMetaSemanal()` de l. 309-316 no rellena `diasEntrenoSemana` en ese caso (sí `diasPorDefecto`). En los otros modos, como hoy.
   - `validarPasoActual`: `PASO_ACTIVIDAD` sin `nivelActividad` y `PASO_DIAS` sin entero en `diasEntrenoSemana` → `fallar('Elige una opción para seguir.')`.
   - `perfilBorrador` (`useAccionesMetas.js:50-64`) ya tolera `null` (la fórmula usa el valor por defecto): comprobar con un test que el resumen no lanza con `null`.
3. **Aviso**: `cambiarCampo` y cada `ajustar*` del paso actual llaman también a `setErrorValidacion('')` (una función `limpiarAvisoPaso()` para no repetirlo).
4. **Vista previa**: `formatearFechaLegible(fecha, { anioMin, anioMax, hoyISO })` en `onboarding/base.js`: si `validarFechaAlta(partes, …)` da mensaje, «--/--/----»; si no, `dd/mm/aaaa` desde `partesFechaISO` (sin `parsearFechaLocalYYYYMMDD`). `renderPasoNacimiento.js:65` le pasa `minAnioPermitido`, `maxAnioPermitido` y `obtenerFechaLocal()` (añadirlos al `ctx`). `edadCalculada` es null si la fecha no pasa `validarFechaAlta` con esos límites. Buscar con grep otros usos de `formatearFechaLegible` de `onboarding/base` (el de `dateUtilsLocal.js:128` es otro y no cambia).
5. **Tests** con `test-utils/altaOnboarding.js`: `__tests__/altaRespeta.test.js` con CA-e1 (espía o lectura real de `cargarMetaSemanal`), CA-e2, CA-e3 y CA-e4. Snapshot de `caracterizacionOnboarding` si cambia (pasos sin opción marcada), justificado.

---

## 105f — Estudio y búsqueda que no pierden lo escrito

**Causas comprobadas**
- Materia: `handleGuardar` (`SesionEstudioModal.jsx:190-212`) valida con `materiaId` y no mira `mostrandoNuevaMateria` / `nombreNuevaMateria`; la materia solo se crea con el check (`handleGuardarNuevaMateriaRapida`, l. 166-188). El `TextInput` del nombre (l. 343-349) no tiene `onSubmitEditing`. Texto: `validacionEstudio.js:97`.
- Cardio: el estado vacío del catálogo (`CatalogoEjerciciosModal.jsx:410-435`) solo ofrece «Crear "caminar" como nuevo ejercicio» (de fuerza). `ModalCardio.jsx:38-44` arranca siempre con la actividad por defecto. Placeholder «30» en `ModalCardio.jsx:180`.

**Pasos**
1. `SesionEstudioModal.jsx`: `handleGuardarNuevaMateriaRapida` devuelve la materia creada (o lanza tras poner su error). En `handleGuardar`, antes de validar: si `mostrandoNuevaMateria && nombreNuevaMateria.trim() && !materiaId`, `const creada = await crearMateriaPendiente()`; si falla, `return`; si no, se valida y guarda con `materiaId: creada.id` (variable local, no se espera al estado). `onSubmitEditing={handleGuardarNuevaMateriaRapida}` y `returnKeyType="done"` en el campo del nombre. El candado `guardandoRef` se toma antes de crear la materia.
2. `validacionEstudio.js:97`: «Elige una materia o crea una nueva.». Buscar el texto viejo en `__tests__`.
3. `utils/cardio.js`: `actividadCardioDeBusqueda(texto)` con `normalizarNombre` (sin acentos, `progresoEjercicio.js:30`) y una tabla de palabras por actividad (RF-f3); coincide si la búsqueda normalizada es una de las palabras o empieza por ella.
4. `CatalogoEjerciciosModal.jsx`: prop `onRegistrarCardio`. Si `actividadCardioDeBusqueda(busqueda)` no es null y hay `onRegistrarCardio`, un `Boton` secundario «Registrar «${etiquetaActividad(id)}» como cardio» encima de la lista (como `ListHeaderComponent`, visible haya o no resultados). Pulsarlo llama a `onRegistrarCardio(id)`.
5. `EntrenamientosView.jsx:826-835`: `onRegistrarCardio={(id) => { setCatalogoModalVisible(false); setAbrirConBusqueda(false); abrirCardio(null, id); }}`; `abrirCardio` (l. 391-395) guarda `actividadInicial` en estado y la pasa a `ModalCardio` (l. 878-885). `ModalCardio`: prop `actividadInicial`; `formularioCardioInicial(registroEditando, actividadInicial)` la usa solo sin edición.
6. `ModalCardio.jsx:180`: `placeholder="Ej. 30"`.
7. **Tests**: `__tests__/estudioMateriaPendiente.test.js` (CA-f1, CA-f2), `__tests__/cardio.test.js` ampliado (CA-f3 puro) y `__tests__/catalogoCardio.test.js` (CA-f3 UI y CA-f4).

---

## 105g — Letra grande sin cortes

**Causas comprobadas**
- Ánimo: cinco celdas `flex: 1` en fila (`TarjetaCheckin.jsx:68-89`, estilos l. 128-140) con la etiqueta en `numberOfLines={1}` (l. 84): a 320 px con «Más grande» cada celda mide unos 48 px y «Muy mal» sale «Mu…».
- Estudio: `filaBarra` con «Nueva sesión» (`flex: 1`, l. 536) y «Cronómetro» en fila (`EstudioView.jsx:414-439`); `Boton` pinta su texto en una línea (`base/Boton.jsx:64`), así que «Nueva sesión» se corta. El alto de la barra es fijo (`ALTO_BARRA_ACCION_FIJA`, l. 388).
- Métricas: `FilaMetricas.jsx:12-27` decide con `fontScale` del sistema; el tamaño de texto de la app (Spec 103) no cuenta, así que con «Más grande» y `fontScale` 1 sigue en tres columnas y `Metrica` corta la etiqueta (`numberOfLines={1}`, `Metrica.jsx:32`).

**Pasos**
1. `utils/escalaTexto.js` (o `anillosInicio.js`): `disposicionAnimo({ ancho, escala })` → `'fila'` si `ancho <= 0` o `ancho / 5 >= 64 × escala acotada`; si no, `'columna'`.
2. `TarjetaCheckin.jsx`: `onLayout` en `animos` (solo si cambia el ancho); `escala = useEscalaEfectiva()`. En `'columna'`: contenedor `flexDirection: 'column'`, cada `Pulsable` a todo lo ancho, en fila (número y nombre con `gap`), `minHeight` 44, `justifyContent: 'flex-start'`. Se quita `numberOfLines` de la etiqueta (l. 84) y se añade `textAlign: 'center'` en modo fila. El rol `radiogroup` / `radio` y los nombres no cambian.
3. `EstudioView.jsx`: `const apilar = escalaEfectiva > 1 || anchoBarra < 2 × 150` (ancho de la barra por `onLayout`). Con `apilar`, `filaBarra` en columna con `gap: TOKENS.spacing.sm` y los dos botones `anchoCompleto`. `onLayout` de la barra guarda su alto; el `paddingBottom` de la lista (l. 388) y el `scrollPaddingBottom` de la 105c usan `altoBarraPestanas(insets.bottom) + altoBarraMedido` (con `ALTO_BARRA_ACCION_FIJA` hasta el primer `layout`).
4. `FilaMetricas.jsx:13`: `const escala = useEscalaEfectiva()`; `compacta = escala > 1.2`; `unaColumna = escala > 1.3 && width < 340`. Comentario de cabecera actualizado.
5. **Tests**: `__tests__/letraGrande.test.js` con CA-g1 (puro y UI con `fireEvent(…, 'layout', …)`; mock de `Dimensions` con `fontScale: 1`, INC-030), CA-g2 (factor de app con `estadoPantalla`; ver cómo lo fijan los tests de la Spec 103) y CA-g3. Snapshots justificados.
6. **Manual (CA-g4)**: 320 × 568 con «Más grande» en Inicio, Estudio, Entrenos y Nutrición; capturas.

---

## Cierre
- `grep -n "accessibilityState\|toISOString\|console.warn\|new Date('"` sobre los archivos tocados: vacío (CA-z1).
- `npm run gate` en verde (CA-z2) y `tasks.md` con: lo hecho por bloque, la lista snapshot → diff → CA, qué opción de foco quedó en la 105c, qué produjo `nivelActividad: null` en la 105e y las capturas manuales.
- Revisión de código (`revisor-critico`, completa) por bloque o al final.
- Comprobar en la web (Metro en `localhost:8082`) a 390 y 320 px, con «Más grande» y con teclado; en el emulador, TalkBack en los interruptores y el ánimo en columna (INC-017: lo visual se confirma en pantalla).
- MEMORY: «Spec 105: filas vacías no cuentan y peso corporal sin peso (`utils/validacionSeries.js`); «¿Seguro?» por valores raros; respaldo filtra fuera de rango (`utils/topesRespaldo.js`); tendencia con salto acotado a 1,5 kg y fecha de meta desde 14 días; objetivo con Deshacer; la meta semanal sale del alta; `InterruptorFila`; `scrollPaddingBottom` en las pestañas (web); `EncabezadoSeccion` con rol `button`».
- TROUBLESHOOTING: una entrada nueva «RNW: un `link` sin `href` y un `Switch` con rol propio» (causa y solución de la 105c), y la de `scroll-padding` si hace falta la alternativa.

## Decisiones para ian
- **D1** Cambiar el objetivo en Físico: «Deshacer» de 5 s (recomendado, como borrar) o un diálogo de confirmación antes.
- **D2** Si en el alta responde 0 días: meta semanal 1 (recomendado; no añade pantallas) o quitar la tarjeta semanal y el «te faltan» para esa persona.
- **D3** Umbrales del «¿Seguro?» de una serie: más de 500 kg, más de 100 reps o más del doble de su máximo en ese ejercicio (si es de 20 kg o más).
- **D4** Tendencia: acotar cada peso a ±1,5 kg en la media y no dar fecha de meta con menos de 14 días de pesos.
- **D5** Sesión en vivo: poner «La última vez / Objetivo» debajo de la tabla de series para que las filas se vean al abrir.

---

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS: 2 bloqueantes y menores) — esta sección manda sobre el resto

**Bloqueantes**
1. **Tope de la tendencia según los días (105d.4, `tendenciaPeso.js:38-56`).** El tope fijo de ±1,5 kg castiga a quien se pesa cada 2–3 semanas (su ritmo real quedaría a la mitad). El tope pasa a ser `SALTO_MAX_TENDENCIA_KG × min(g, 7)` kg, con `g = max(1, diasEntre(fechaPrevia, fecha))` (el mismo `g` que ya usa el α). Con pesos diarios sigue siendo 1,5 kg; con 7 días o más, 10,5 kg. CA-d2 añade: pesos de 90 kg y 87 kg separados 14 días dan un `tendenciaExacta` final igual al de la media sin tope (90 + (1 − 0,9^14) × (−3) ≈ 87,69); y el caso diario (siete de 91 y un 94,5) sigue igual que un 92,5.
2. **`entrenoEnRango` con los valores crudos (105d.1).** No se usa `seriesDeRegistro`: su `aNumero` convierte NaN y negativos en 0 y dejaría pasar datos malos. Se valida directamente: cada elemento de `seriesDetalle` (si existe y es lista) y, en registros antiguos sin `seriesDetalle`, los campos `peso`, `repeticiones` y `series`. Cada valor debe ser un número finito (o un texto que `numeroEstricto` convierta a número finito), ≥ 0, peso ≤ 1000, reps ≤ 200 y como mucho 20 series. CA-d1 añade: un entreno con una serie de peso −50 y otro con reps «abc» se omiten (2 omitidos).

**Menores**
- **Filtro solo al restaurar.** `filtrarEnRango` se aplica solo en `validarRespaldo`. `construirRespaldo` exporta todo tal cual (el respaldo es la red de seguridad). Se quitan del plan el filtro de `construirRespaldo` (105d.2), la frase de la RF-d1 «Un respaldo que la app exporta nunca lleva esos registros» y la parte de CA-d1 sobre `construirRespaldo`. CA-d1 añade: `construirRespaldo` con un registro fuera de rango lo exporta igual.
- **105c.2 en Estudio:** solo el `FlatList` de `EstudioView.jsx:331`. El `ScrollView` de `:296` es horizontal y no lleva `scrollPaddingBottom`.
- **Tests que cambian (anotar en `tasks.md` el antes y el después):** `__tests__/rutinaLiveMode.test.js:99` (fila vacía de rutina), `__tests__/objetivoSerie.test.js:57-58` («× 9» pasa a «PC × 9»), `__tests__/entrenosV2.test.js:173` y `__tests__/graficaPesoMeta.test.js:96` (frase de meta y regla de 14 días). Buscar con grep el resto antes de dar el bloque por cerrado.
- **Descanso con peso corporal:** las llamadas a `motivoSerieInvalida` del arranque del descanso (`LiveModeModal.jsx:360` y `:365`) reciben `{ corporal }`, para que una fila corporal solo con reps arranque el descanso. La firma pasa a `motivoSerieInvalida(s, { corporal = false } = {})`.
- **«¿Seguro?» (RF-a6):** `guardandoRef.current = true` antes de `mostrarAlerta` (un doble toque no abre dos diálogos ni guarda dos veces). «Revisar» suelta el candado y llama a `persistirDraftInmediato(series)`. «Guardar igual» guarda con el candado ya tomado (`guardarConfirmado` no vuelve a comprobarlo; lo suelta en su `finally`). `pesoMaximoPrevio` se calcula sin el registro en edición: en `EntrenamientosView` se filtra `registroEditando?.id` de `fuenteLiveMode` antes de `historialEjercicio`.
- **«-5» y «1e5» en el campo:** los `TextInput` de serie (`LiveModeModal.jsx:797-828`) no tienen `maxLength`. `keyboardType` `decimal-pad` / `number-pad` limita el teclado del móvil, pero en la web y con teclado físico se pueden escribir. El implementador lo confirma en la web y lo anota; CA-a4 se prueba con `fireEvent.changeText`, que no depende del teclado.
- **`InterruptorFila`:** en la web, Enter cambia el valor con un `onKeyDown` propio (Enter → `onCambiar(!valor)` con `preventDefault`), porque un checkbox nativo no reacciona a Enter; Espacio lo hace el `input`. Test nuevo en CA-c3: un clic sobre el control no llama dos veces a `onCambiar` (la fila y el `Switch` no deben disparar los dos; en la web, `onValueChange` del `Switch` es la única vía y la fila llama solo si el toque no viene del control).
- **105e.2:** si al reproducir el `nivelActividad: null` (tarea 0) sale una causa distinta de la preselección de `useEstadoOnboarding.js:285-286`, se para el bloque y se documenta en `tasks.md` antes de seguir.
- **105f.4:** el botón de cardio va dentro del `ListHeaderComponent={renderListHeader}` que ya existe (`CatalogoEjerciciosModal.jsx:364`), no en un segundo encabezado.
- **105g.4:** se quita `numberOfLines={1}` de la etiqueta de `Metrica.jsx:32` (la etiqueta pasa de línea por palabras). CA-g3 añade que la etiqueta no tiene `numberOfLines`. Revisar los snapshots que la muestren.
- **Cierre, memoria:** MEMORY.md tiene 49 líneas y TROUBLESHOOTING.md 51, así que hay que podar para añadir.
  - **MEMORY:** unir en una sola línea «020 Seguridad», «021 Gemini» y «Claves»; unir «Rediseño v2» y «UI v3»; recortar «Dónde nos quedamos» a la rama y las specs pendientes. Así cabe la línea de la Spec 105.
  - **TROUBLESHOOTING:** unir INC-021 (Open Food Facts, sin verificar) e INC-026 (prevención) en una línea cada una, o quitar INC-021 si sigue sin verificar. Así cabe la entrada nueva de RNW («`link` sin `href` y `Switch` con rol propio»).

**Decisiones:** RF-a6 (confirmar valores raros), RF-d3 (Deshacer del objetivo) y RF-f3 (buscar cardio lleva a cardio) se mantienen como arreglos de fricciones que señalaron los probadores. RF-f3 pasa también a la lista para ian:
- **D6** Buscar «caminar», «correr», «bici» o «nadar» en «Empezar ejercicio» muestra «Registrar «X» como cardio», que abre cardio con esa actividad (recomendado), o se deja como está.

- Nota de la re-revisión: en `entrenoEnRango`, un valor crudo `''` o `undefined` cuenta como ausente (no omite el registro), igual que un campo que falta.
