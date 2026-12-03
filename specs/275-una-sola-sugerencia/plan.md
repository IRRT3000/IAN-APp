# Plan Spec 275

Archivos grandes: `LiveModeModal.jsx` (2251 líneas) y `EntrenamientosView.jsx` (más de 1400) solo con grep y rangos. Lo que se pueda va en funciones puras; en Live Mode entran una prop opcional, un estado y cambios pequeños en funciones que ya existen. Se parte en dos etapas con commit propio (como la 273).

## Etapa 275a

### 1. Regla única (CA-1)
`src/utils/progresionSugerida.js`, tras `textoProgresion` (línea 262-313):
- `export function objetivoDesdeProgresion(decision, ultimaSesion)`: `undefined` sin decisión, con `pocosDatos` o con `decision.basadaEn !== ultimaSesion?.fecha`; `null` con `repetir`; si no, `{ tipo: decision.tipo === 'subirPeso' ? 'peso' : decision.tipo === 'descarga' ? 'descarga' : 'reps', series: decision.series.map(({ peso, repeticiones }) => ({ peso, repeticiones })), explicacion: textoProgresion(decision).porque }`. Objetos nuevos, sin mutar la decisión.

### 2. Prop desde Entrenos (CA-2)
`src/components/EntrenamientosView.jsx`:
- Importar `decidirProgresion`, `objetivoDesdeProgresion` y `tratarComoMenor` en la línea 85 (ya importa `sugerenciaVigente` de ahí) y `cargarRutinas` de `../services/rutinas`.
- Estado `const [rutinasGuardadas, setRutinasGuardadas] = useState([])` y un efecto con guarda `vigente` que llama a `cargarRutinas()` al montar y cuando `liveModeVisible` (línea 265) pasa a true. La lectura llega por props; Live Mode la usa solo en un `useMemo`, no en el efecto que prepara las filas.
- Junto a `sugerencia` (líneas 548-554): `const objetivoProgresion = useMemo(() => (fuenteLiveMode && !registroEditando && (!esFechaValida(fechaRegistro) || fechaRegistro === hoyDinamico) ? objetivoDesdeProgresion(decidirProgresion({ entrenamientos: fuenteLiveMode, nombre: nombreActivo, rutinas: rutinasGuardadas, menor: tratarComoMenor(perfilUsuario) }), ultimaSesion) : undefined), [...])`.
- `<LiveModeModal … objetivoProgresion={registroEditando ? undefined : objetivoProgresion} />` (líneas 1346-1361).

### 3. Tarjeta «La última vez» (CA-4, CA-8)
`src/components/entrenamientos/TarjetaUltimaSesion.jsx`:
- `const fechaTarjeta = (fecha) => (fecha === obtenerFechaLocal() ? 'hoy' : etiquetaFechaConAnioSiOtro(fecha, obtenerFechaLocal()))`, usada en `etiquetaRepetir` (línea 58: «de hoy» en vez de «del …»: `n === 1 ? 'Repetir la serie de hoy' : 'Repetir las ${n} series de hoy'`) y en el título (línea 72).
- Línea 86: `{objetivo.explicacion ?? explicacionObjetivo(objetivo)}`.

### 4. Segundos (CA-9, CA-10, parte pura)
- `src/utils/entradaNumerica.js`: `export function segundosDesdeMinutos(texto)` con `/^(\d{1,3}):([0-5]\d)$/` sobre el texto recortado; devuelve `String(min * 60 + seg)` si es mayor que 0, o null.
- `src/components/entrenamientos/BotonesAjusteSerie.jsx`: `textosAjuste(campo, serie, { segundos = false } = {})` con la unidad `5 s` (NBSP) cuando `campo !== 'peso' && segundos`; el componente acepta y pasa la prop `segundos`.

### 5. Gráfica (CA-11)
`src/components/entrenamientos/GraficaEjercicio.jsx`:
- Líneas 89-90: `const posicionFecha = (i) => ({ left: recortar(xDe(i) - anchoFecha / 2, 0, anchoUtil - anchoFecha) })`. `recortar` (línea 49) y `xDe` (línea 81) ya existen.
- Quitar los estilos `fechaInicial` y `fechaFinal` (líneas 345-347) y su comentario, que quedan sin uso; `styles.fecha` ya lleva `textAlign: 'center'`.

## Etapa 275b (Live Mode; empieza con 275a en verde)

### 6. Objetivo con la regla única (CA-3)
`src/components/LiveModeModal.jsx`:
- Firma: prop `objetivoProgresion` sin valor por defecto (debe distinguirse `undefined` de `null`).
- Líneas 737-740: `objetivo = useMemo(() => (esEdicion || enSegundos ? null : objetivoProgresion !== undefined ? objetivoProgresion : objetivoDeHoy(ultimaVista)), [esEdicion, enSegundos, objetivoProgresion, ultimaVista])`.
- `avisoSubirPeso` (línea 756) ya exige `objetivo?.tipo === 'peso'`, así que una descarga no lo enseña. `filasConObjetivo` (líneas 743-749) y `usarObjetivo` (líneas 777-795) no cambian: leen `objetivo.series`.

### 7. Peso 0 con barra (CA-5)
- `progresionSugerida.js` `filasDeSugerencia` (líneas 370-379): segundo parámetro `{ conPeso = false } = {}`; `peso: entrada.modo === 'carga' ? pesoATexto(s.peso) : entrada.modo === 'corporal' && conPeso ? '0' : ''`. `filasSonSugerencia` (líneas 387-397) recibe y pasa la misma opción.
- Live Mode: las dos llamadas del efecto de preparación (líneas 385 y 389) pasan `{ conPeso: !corporal }`. `corporal` (línea 149) se lee de `ejercicioActivo`, que es dependencia del efecto, así que no hace falta ref.

### 8. Volver a la sugerencia (CA-6, CA-7)
- Estado nuevo `const [ultimaVezDesdeSugerencia, setUltimaVezDesdeSugerencia] = useState(false)`, puesto a false en el efecto de preparación junto a `setSugerenciaCargada(conSugerencia)` (línea 443).
- Ref `filasCargadasRef` con las filas que puso la app en la última carga (efecto de preparación con sugerencia, `usarUltimaVez` y `volverASugerencia`); null en los demás casos.
- Función pura nueva en `progresionSugerida.js`: `filasCambiadas(filas, cargadas)` = true si `cargadas` existe y cambia el número de filas o el peso o las repeticiones (como texto) de alguna. Las filas de «lo de la última vez» no llevan `copiaAuto`, por eso no basta `esCopiaSinTocar`.
- `usarUltimaVez` (líneas 726-731): si `filasCambiadas(seriesRef.current, filasCargadasRef.current)`, `mostrarAlerta('¿Cambiar tus series por las de la última vez?', 'Se pierden los cambios que hiciste.', [Cancelar, { text: 'Cambiar', onPress: cargar }])`; si no, `cargar()`. `cargar` = lo de hoy más `setUltimaVezDesdeSugerencia(true)` y `filasCargadasRef.current` = las filas nuevas (las mismas que `repetirUltimaSesion` deja en `setSeries`; para tenerlas, `repetirUltimaSesion` pasa a devolver `nuevas`, sin otro cambio).
- `volverASugerencia`: mismo patrón de pregunta («¿Cambiar tus series por la sugerencia?»); al confirmar, `filasDeSugerencia(sugerencia, { conPeso: !corporal })`, `filasPlanRef.current = filas`, `seriesRef.current = filas`, `setSeries`, `persistirDraftInmediato`, `setSugerenciaCargada(true)`, `setUltimaVezDesdeSugerencia(false)`, `filasCargadasRef.current = filas`, `anunciar('Sugerencia cargada')`. Se declara después de `repetirUltimaSesion` (INC-046/047).
- Render (líneas 1488-1493): con `sugerenciaCargada` como hoy; con `ultimaVezDesdeSugerencia && sugerencia`, `AvisoSugerencia` con `texto="Cargaste las series de la última vez."`, y una prop opcional nueva del componente `accion={{ texto: 'Volver a la sugerencia', icono: 'corner-up-left', onPress: volverASugerencia }}`. `AvisoSugerencia.jsx`: si llega `accion`, pinta ese `Boton` en lugar de «Usar lo de la última vez»; sin ella, igual que hoy.

### 9. Segundos en Live Mode (CA-9, CA-10)
- `actualizarCampoSerie` (líneas 650-668): antes de `traeUnidad`, si `campo === 'repeticiones'`, la fila es de segundos (`filaActual?.segundos === true || itemRutina?.segundos === true`) y el texto contiene «:», `const s = segundosDesdeMinutos(texto); if (s === null) return; limpio = s;`.
- `ajustarCampo` (líneas 943-953): `const enSeg = campo === 'repeticiones' && (fila.segundos === true || itemRutina?.segundos === true)`; `delta = signo * (campo === 'peso' ? PASO_PESO_KG : enSeg ? 5 : PASO_REPS)`; anuncio con «segundos» si `enSeg`. `ajustarValor` no cambia (redondea y acota igual).
- `accionesCampo` (líneas 1026-1034) recibe el índice y usa «5 s» en filas de segundos.
- `BotonesAjusteSerie` en la web (líneas 1673-1679) y en la barra del teclado (líneas 1765-1770): `segundos={series[idx]?.segundos === true || itemRutina?.segundos === true}` (en la barra, con `campoActivo.idx`). `anchoAjuste` (línea 1352) no cambia: «+2,5 kg» sigue siendo el texto más largo.

## Tests
- `__tests__/spec275.test.js` (275a): `objetivoDesdeProgresion` en los 6 casos del CA-1; `TarjetaUltimaSesion` con fecha de hoy (título y nombre de «Repetir») y con `explicacion`; `segundosDesdeMinutos` con los ejemplos del CA-9; `textosAjuste` con y sin segundos; render de `GraficaEjercicio` con 4 puntos y ancho fijo: `left` de la primera y la última fecha = `xDe(i) − anchoFecha/2` (recortado), y con 30 puntos la última no pasa de `anchoUtil − anchoFecha`; `EntrenamientosView` (patrón de `spec273.test.js`, con `LiveModeModal` sustituido por un doble) pasa `objetivoProgresion` con 4 sesiones de banca y `undefined` con 2.
- `__tests__/spec275LiveMode.test.js` (275b), sin snapshots: con `objetivoProgresion` de banca, el texto del CA-3 y «Usar objetivo» carga 70/9, 70/8, 70/8; con `null`, sin «Objetivo de hoy»; con `undefined`, el objetivo de la Spec 083 como hoy; sugerencia corporal con implemento «Barra» → filas «0» y la pregunta «¿Hiciste la sugerencia tal cual?»; «Usar lo de la última vez» sin tocar → sin pregunta y aviso «Cargaste…»; tocando una fila → pregunta, «Cancelar» deja la fila; «Volver a la sugerencia» deja las filas de la sugerencia y el aviso de la 273; plancha: «1:30» → «90», «1:75» no cambia el campo, «+5 s» suma 5.
- Antes de tocar Live Mode, correr en verde `spec273LiveMode`, `spec273Caracterizacion`, `spec139Rutinas`, `spec134ArreglosEntrenos`, `spec120SeriesRapidas`, `objetivoSerie`, `entrenosV2`, `spec261*`, `spec260*`, `spec126Arreglos`; otra vez después.
- `npm run gate` una vez al final de la ronda.

## Impacto en el resto de la app
| Qué se toca | Quién más lo usa (grep) | Qué podría romperse | Cómo se protege |
|---|---|---|---|
| `progresionSugerida.js` (funciones nuevas, opción en `filasDeSugerencia`/`filasSonSugerencia`) | `TarjetaProximaSesion`, `EntrenamientosView`, Live Mode, `spec271`, `spec272`, `spec273*` | La regla de la 271 y la sugerencia de la 273 | `decidirProgresion` y `textoProgresion` no cambian; la opción nueva vale false por defecto (mismas filas que hoy). Se corren `spec271`, `spec272`, `spec273*`. |
| `EntrenamientosView.jsx` (lectura de rutinas, `useMemo`, una prop) | App y las suites de Entrenos | Rendimiento al abrir Live Mode; «lo de la última vez» | Una lectura de AsyncStorage al abrir; `decidirProgresion` ya corre en la tarjeta con el mismo coste. `fuenteLiveMode` y `ultimaSesion` solo se leen. |
| `LiveModeModal.jsx` | `EntrenamientosView`, `App.js` y unas 45 suites (`rutinaLiveMode`, `spec139Rutinas`, `spec134ArreglosEntrenos`, `spec120SeriesRapidas`, `objetivoSerie`, `entrenosV2`, `spec171GuardadoFiable`, `spec199SerieVisible`, `spec273*`…) | «Usar objetivo», «Subir a X kg», borrador, «Saltar», récords | Prop opcional: sin ella (`undefined`) el objetivo es el de hoy. Las suites de la lista se corren antes y después. La caracterización de la 273 sigue en verde sin cambios. |
| Textos que cambian a propósito | `entrenosV2` (`etiquetaRepetir`), `spec121TipoSerie`, `spec126Arreglos`, `spec142SinPesas`, `objetivoSerie` (`TarjetaUltimaSesion`), `spec108Nombres` (`BotonesAjusteSerie`) | Tests que fijan «La última vez · <fecha>» con la fecha de hoy, o «−1 rep» en una plancha | Se revisa cada fallo: si fija la fecha de hoy o «rep» en segundos, se actualiza y se anota en `tasks.md`; si no, es un fallo del cambio y se arregla el código. |
| `GraficaEjercicio.jsx` | `ModalProgresoEjercicio`, `spec124Modal` | Fechas recortadas a 320 px o con «Más grande» | El recorte a `[0, anchoUtil − anchoFecha]` impide que se salgan; comprobación visual en la web a 320 y 412 px. |
| `entradaNumerica.js` (función nueva) | Campos numéricos de toda la app | Nada: no cambia ninguna función existente | Solo se añade una exportación; `spec159CamposPostel` se corre. |
| Guardas estáticas | `spec108Nombres` (nombre accesible empieza por el texto visible), `spec157AreasToque`, `accesibilidadEstatica`, `mensajesHonestos`, `spec164UnaAccion` | Botón nuevo sin nombre, primario de más | «Volver a la sugerencia» es `Boton` secundario de 44 px con texto; las etiquetas «−5 s: restar…» empiezan por el texto visible. |
| Respaldo y datos guardados | — | — | Sin claves nuevas; las series en segundos se guardan igual (número entero). |

## Riesgos
- **Dos reglas en convivencia:** con menos de 3 sesiones sigue la de la 083 y desde la tercera manda la de la 271. Es lo mismo que ya muestra la tarjeta («Necesito más sesiones»), así que no hay contradicción visible.
- **Lint del compilador de React (INC-046/047):** `volverASugerencia` y `usarUltimaVez` se declaran después de `repetirUltimaSesion`; el estado nuevo se pone dentro del efecto de preparación con el mismo patrón que `setSugerenciaCargada`.
- **Barra inferior absoluta (INC-017):** el aviso sigue dentro del scroll, encima de la tabla.
- **Borradores anteriores al cambio (CA-5):** un borrador de un ejercicio con barra y sugerencia corporal guardado antes tiene peso «» y pierde el aviso al reabrir (ver C3). Aceptado.

## Correcciones tras la revisión
Sustituyen a lo dicho arriba donde choquen. La spec se actualizó en CA-2, CA-3 y CA-9.

### C1 (bloqueante): «1:30» tecleado tecla a tecla (CA-9; sustituye al §9, primer punto, y al §4, primer punto)
El campo es controlado y llega un `onChangeText` por tecla: «1», «1:», «1:3», «1:30». El texto intermedio se conserva en el campo y solo se convierte cuando está completo o al salir.
- `src/utils/entradaNumerica.js` (275a), dos exportaciones:
  - `segundosDesdeMinutos(texto, { alCerrar = false } = {})`: sobre el texto recortado, estricta con `/^(\d{1,3}):([0-5]\d)$/`; con `alCerrar`, `/^(\d{1,3}):([0-5]?\d)?$/` (cero, uno o dos dígitos; «1:» = 60, «1:3» = 63). Devuelve `String(min * 60 + seg)` si es mayor que 0; si no, null.
  - `minutosEnCurso(texto)`: `/^\d{1,3}:[0-5]?$/.test(texto.trim())`. Es el texto que aún puede acabar en un «M:SS» válido.
- `actualizarCampoSerie` (LiveModeModal.jsx:650-668), antes de `traeUnidad`: si `campo === 'repeticiones'`, la fila es de segundos y el texto contiene «:»: `const s = segundosDesdeMinutos(texto); if (s !== null) limpio = s; else if (minutosEnCurso(texto)) limpio = texto.trim(); else return;` y se salta el resto de la limpieza (que quitaría «:»). Secuencia: «1» → «1»; «1:» → «1:» (en curso); «1:3» → «1:3» (en curso); «1:30» → «90». «1:7» se rechaza y el campo sigue en «1:».
- Nueva función local `cerrarMinutos(idx)`, declarada tras `actualizarCampoSerie`: si la fila es de segundos y `minutosEnCurso(fila.repeticiones)`, `const s = segundosDesdeMinutos(fila.repeticiones, { alCerrar: true }); if (s !== null) actualizarCampoSerie(idx, 'repeticiones', s);`. Se llama en el `onBlur` del campo de reps (línea ~1638: `onBlur={() => { setFocoEnSerie(false); cerrarMinutos(idx); }}`).
- `terminarSesion` (línea ~1163, al construir `seriesEnUnidad`): cada fila en segundos con `minutosEnCurso(s.repeticiones)` pasa por `segundosDesdeMinutos(…, { alCerrar: true })` (si da null, se deja y la Spec 105a la marca como hoy: «las repeticiones son números enteros»). Así «Seg» con un intermedio al guardar nunca guarda 130 ni 13: guarda 60 o 63, o avisa. En la web el `onBlur` ya llega antes del toque; esto cubre el móvil y un borrador restaurado con «1:».
- `ajustarCampo` con un texto en curso parte del valor convertido con `alCerrar: true` (si es null, del gris como hoy).
- Nota: el teclado `number-pad` de iOS y Android no tiene «:»; el caso real es la web, pegar o dictar. Por eso se acepta el texto en curso también por pegado (un solo evento «1:» queda igual).
- Tests: en `spec275.test.js`, los ejemplos de ambas funciones del CA-9. En `spec275LiveMode.test.js`, en la plancha, cuatro `fireChangeText` seguidos («1», «1:», «1:3», «1:30») → el campo muestra «90»; «1», «1:» y `fireEvent(campo, 'blur')` → «60»; «1», «1:», «1:3» y «Terminar» → se guarda 63; «1:7» tras «1:» → el campo sigue en «1:».

### C2: `filasCargadasRef` también en la rama del borrador (§8)
En el efecto de preparación (LiveModeModal.jsx:~384-391), cuando `filasSonSugerencia(draftInicial.seriesDetalle, sugerenciaUsable, { conPeso: !corporal })` da true, `filasCargadasRef.current = draftInicial.seriesDetalle.map((s) => ({ ...s }))` (las mismas filas que se ponen en `setSeries`). Con false, null. Así, al reabrir con el aviso de vuelta, «Usar lo de la última vez» pregunta si luego se tocan las filas. Test: borrador con la sugerencia sin tocar → reabrir → tocar una fila → «Usar lo de la última vez» pregunta.

### C3: borradores antiguos de ejercicio con barra y sugerencia corporal (Riesgos, CA-5)
Se añade a Riesgos: un borrador guardado antes de este cambio, de un ejercicio con columna de peso y sugerencia corporal, tiene filas con peso «» y ya no coincide con `filasSonSugerencia(…, { conPeso: true })`, así que pierde el aviso de la sugerencia al reabrir. Caso raro (solo borradores abiertos durante la actualización) y aceptable: las filas se conservan y se pueden guardar o cambiar a mano.

### C4: rutinas sin leer en la primera apertura (§2, CA-2)
`rutinasGuardadas` empieza en `null` (no `[]`). Mientras sea `null`, `objetivoProgresion` vale `null` (sin «Objetivo de hoy»), así nunca se calcula con reps de la última sesión en vez de las de la rutina ni cambia de valor a la vista: como mucho aparece un instante después. Las relecturas al abrir Live Mode no vuelven a `null` (se conserva la lista anterior hasta que llega la nueva). El test de `EntrenamientosView` espera a la lectura (`waitFor`) antes de comprobar la prop.

### C5: descarga y estancamiento (CA-3)
Con `objetivo?.tipo === 'descarga'`, Live Mode pasa `estancado={esEdicion || objetivo?.tipo === 'descarga' ? null : estancado}` a `TarjetaUltimaSesion` (LiveModeModal.jsx:~1720). `TarjetaUltimaSesion.jsx:89` no cambia. Test en `spec275LiveMode`: con objetivo de descarga y `estancado` no nulo, no aparece `TEXTO_ESTANCAMIENTO` y sí la explicación de la descarga.

### C6: `accionesCampo` con índice (§9, tercer punto)
`accionesCampo(campo)` (línea ~1026) pasa a `accionesCampo(campo, idx)`; las dos llamadas de las líneas ~1609 (peso) y ~1639 (reps) pasan `idx`, que ya está en ámbito (es el mismo que reciben `alAccionCampo(idx, …)` en las líneas ~1610 y ~1640; `alAccionCampo` en la línea ~1035 no cambia). Unidad: `campo === 'peso' ? '2,5 kg' : enSeg ? '5 s' : '1 rep'`, con `enSeg` = `series[idx]?.segundos === true || itemRutina?.segundos === true`.

### C7: números de línea
Coinciden en general, pero las dos llamadas a la sugerencia del efecto de preparación están hoy en las líneas 391 (`filasSonSugerencia`) y 395 (`filasDeSugerencia`), no en 385 y 389. Al implementar se vuelve a localizar cada punto con `grep` antes de editar (LiveModeModal tiene 2251 líneas).
