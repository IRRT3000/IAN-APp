# Plan de la Spec 121

Va después de la 120, que convierte el círculo de la serie en la casilla «hecha». Archivos de más de 500 líneas: `LiveModeModal.jsx`, `storage.js` y `EntrenamientosView.jsx`. En ellos se usa `grep` y se lee por rangos.

## Pasos
1. **Modelo de serie** (`src/utils/tipoSerie.js`, nuevo):
   - `TIPOS_SERIE = ['calentamiento', 'dropset', 'fallo']`, más `ETIQUETAS_TIPO` y `LETRA_TIPO` (`C`, `D`, `F`).
   - `RPE_VALORES` va de 6 a 10 en pasos de 0,5. `esRpeValido(n)` exige un número finito, `n * 2` entero y que esté entre 6 y 10.
   - `sanearCamposSerie(s)` devuelve `{ serie, peso, repeticiones }` más los opcionales válidos. Nunca escribe `tipo: 'normal'`.
   - `cuentaParaRecords(s)` es `s.tipo !== 'calentamiento'`.
   - `pesoEfectivo(s)` devuelve `s.asistida ? 0 : s.peso`.
   - `textoPesoSerie(s, { corporal })`.
   - `etiquetaCirculoSerie(s, { hecha })` devuelve la etiqueta accesible completa.
2. **Almacenamiento** (`storage.js`):
   - `normalizarSeriesYAgregados` (línea 629) usa `sanearCamposSerie` para cada serie. Los agregados se calculan solo sobre las series con `cuentaParaRecords` y con `pesoEfectivo`. `series` cuenta todas las series. `repeticiones` suma las reps de las series que cuentan para los récords.
   - `cargarEntrenamientos` (línea 601) pasa cada serie por `sanearCamposSerie` en lugar de copiarla tal cual. Así, al cargar, se quitan los opcionales no válidos.
   - `guardarSesionActivaDraft` (líneas 1048–1070) conserva `tipo`, `rpe` y `asistida` en el borrador, pasándolos por el mismo saneo. Así, al reanudar, el tipo vuelve.
3. **Respaldo:** `serieEnRango` (`topesRespaldo.js:35`) sigue validando el peso y las reps. Los opcionales no válidos no rechazan el registro, porque se sanean al cargar (paso 2). Hay que añadir un test de un respaldo con series tipadas y otro con valores no válidos.
4. **Cálculos:**
   - `seriesDeRegistro` (`progresoEjercicio.js:42`) filtra con `cuentaParaRecords` y usa `pesoEfectivo`. Si un registro solo tiene series de calentamiento, devuelve `[]`, y quien la llame lo trata como sin datos (hay que comprobar los usos con `grep`).
   - `motivoValorRaro` ignora el calentamiento.
   - En `objetivoDeHoy` (`objetivoSerie.js:30`), la última sesión que recibe ya viene sin calentamiento si se construye con `seriesDeRegistro`. Hay que comprobar con `grep` cómo se arma `ultimaSesion` en `EntrenamientosView` y LiveModeModal:
     - Para «Repetir la última vez» se usan todas las series con su tipo.
     - Para el objetivo y el estancamiento, solo las que cuentan.
     - Si hoy comparten la fuente, `ultimaSesion` lleva `seriesTodas` (con tipo) y `series` (solo las que cuentan).
5. **Preferencia de RPE:** se crea `src/services/preferenciaRPE.js` con el patrón de `preferenciaHapticos.js`. Guarda `anotarRPE` en `CLAVE_PREFERENCIAS`, apagado por defecto. `sanearPreferencias` (`respaldo.js:114`) lo quita si no es booleano. El interruptor va en la sección de Configuración donde están la meta semanal y el descanso (localizar con `grep` «Meta semanal» en `PanelConfiguracionLateral.jsx`), con un `BotonGlosario` que lleva a la entrada «RPE».
6. **Hoja de opciones** (`src/components/entrenamientos/HojaOpcionesSerie.jsx`, nueva):
   - Usa `ModalAccesible` con el título «Serie 2».
   - El tipo de serie es un `radiogroup` de `Chip` con `aria-checked`, y cada opción lleva su nota corta debajo.
   - Los chips de RPE solo aparecen si `anotarRPE` está activo.
   - La asistida es un `InterruptorFila` y solo aparece si `corporal`.
   - «Eliminar serie» es un `Boton variante="peligro"` (o la variante que exista; hay que comprobarlo en `Boton.jsx`).
   - Cada cambio llama a un `onCambiar(campos)` que hace un merge inmutable en la serie y persiste el borrador.
7. **LiveModeModal:**
   - El `TouchableOpacity` de la papelera (cerca de la línea 920) pasa a «Más opciones de la serie N» (`Feather more-horizontal`), siempre visible, también con una sola serie. En ese caso, la hoja no ofrece «Eliminar».
   - El círculo muestra `LETRA_TIPO` o el número, y ✓ si está hecha (Spec 120). La etiqueta sale de `etiquetaCirculoSerie`.
   - Si la serie es asistida, se pinta un «−» antes del `TextInput` de peso. El placeholder sigue siendo «PC».
   - Si hay RPE, se pinta «@ 8» pequeño bajo las reps de la fila.
   - `prepararSeriesParaGuardar` (`validacionSeries.js`) pasa los opcionales: hoy devuelve solo `{ serie, peso, repeticiones }`, y se cambia para copiar `tipo`, `rpe` y `asistida` saneados. `hecha` sigue fuera.
8. **Textos en otros sitios:**
   - Fichas de series en `EntrenamientosView.jsx:197-203`.
   - `TarjetaUltimaSesion.jsx`.
   - `TarjetaCompartirEntreno.jsx`.
   - `csvMes.js` de la 119: el detalle lleva « (calentamiento)», « (dropset)», « (al fallo)» o « (asistida)», y el valor usa `textoPesoSerie`, de modo que «PC − 20 kg» va en el texto del detalle y el número sigue siendo el peso escrito.
9. **Superseries:**
   - **Datos.** `esEjercicioRutinaValido` (`rutinas.js:46`) acepta `superserie` ausente o booleano. Se añade `gruposSuperserie(ejercicios)`, que devuelve una lista de `{ inicio, fin }`, y se recorta a 3: un `superserie: true` que formaría un grupo de 4 se ignora al leer. `copiarEjercicioRutina` copia `superserie`. `sanearListaRutinas` también la sanea.
   - **Editor** (`EditorRutina.jsx`). Entre cada par de ejercicios hay un `InterruptorFila` «Hacer como superserie con el siguiente», que se desactiva con la nota si el grupo ya tiene 3. Desactivado aquí significa visible y no pulsable, sin `aria-disabled` en RNW (INC-035): se usa el patrón de `BotonIA` de la 115 o se comprueba cómo lo resuelve `InterruptorFila`. Al borrar o mover un ejercicio, se limpia la marca que quede colgando (la del último ejercicio).
   - **Lista** (`TarjetaRutina.jsx`). Barra lateral y la etiqueta «Superserie».
   - **En vivo.** Con `itemRutina` dentro de un grupo y sin ser el último, en `agregarSerie`, en la regla 101 de fila completa y en «hecha» (120), no se arranca el descanso. La condición se calcula una vez como `descansoEnSuperserie`. El botón «Ir a <siguiente>» llama al mismo camino que «Guardar y seguir» (`onTerminarEjercicio`) con el índice siguiente. En el último del grupo, «Volver a <primero>» llama a `onTerminarEjercicio` y pone la rutina en curso en el índice del primero. Hay que localizar con `grep` cómo se avanza `rutinaEnCurso.indice` en `EntrenamientosView` y añadir una acción `irAIndice(i)` con el mismo saneo (`sanearRutinaEnCurso`).
   - Si «Volver a» se pulsa sin series nuevas, no guarda nada y solo cambia de ejercicio.
10. **Glosario:** se añaden las 6 entradas a los datos de `HojaGlosario` (114).
11. **Tests:**
    - `spec121TipoSerie.test.js` (puro: saneo, agregados y textos).
    - `spec121Storage.test.js` (guardar, cargar, borrador y respaldo).
    - `spec121HojaOpciones.test.js` (RNTL).
    - `spec121Superserie.test.js` (rutinas y vivo).
    - Se actualizan los tests que buscaban «Eliminar serie N» como botón directo.
12. **Playwright y video** a 390 px: marcar una serie como calentamiento, poner una dominada asistida y recorrer una superserie de 2 ejercicios.

## Riesgos
- Cambiar los agregados puede mover récords que se ven en pantalla. Solo pasa si hay calentamientos marcados, así que los datos antiguos no cambian. Hay que añadir un test de no regresión con el historial de las pruebas existentes.
- La superserie toca el flujo de la rutina de la 101. Todo se apoya en `onTerminarEjercicio`, que ya existe, más una acción para fijar el índice.
- El adulto mayor no ve más botones: el ⋯ sustituye a la papelera.

## Ajustes tras la revisión (mandan sobre lo anterior)
Revisión del 2026-11-29: CAMBIOS_REQUERIDOS, con 6 bloqueantes y 9 menores. Todos quedan resueltos aquí.

**B1. Dos funciones de series, para no perder datos.**
- `seriesCompletasDeRegistro(registro)` (nueva, en `progresoEjercicio.js`) devuelve todas las series con sus opcionales (`tipo`, `rpe`, `asistida`). Para el legado devuelve lo mismo que hoy. La usan:
  - la edición (`LiveModeModal.jsx:213`),
  - «Repetir la última vez»,
  - los placeholders,
  - `rellenarSerie` de la 120,
  - `rutinaDesdeRegistros`,
  - los textos del historial.
- `seriesDeRegistro` filtra con `cuentaParaRecords`, usa `pesoEfectivo` y solo se usa en los cálculos: récords, 1RM, volumen, objetivo y estancamiento.
- Test: editar un registro con 1 calentamiento y 2 series normales (una con `rpe` 8) y guardarlo conserva las 3 series con sus campos.

**B2. Contrato de `ultimaSesion`.** `ultimaSesionEjercicio` devuelve `{ ...lo de hoy, seriesTodas, series }`:
- `seriesTodas` sale de `seriesCompletasDeRegistro`. De ella leen `anterior()` y `valorAnterior()` por índice, «Repetir» y `rellenarSerie`.
- `series` lleva solo las que cuentan, para `objetivoDeHoy` y el estancamiento.
- «Repetir» copia `tipo` y `asistida` (y `rpe` solo si `anotarRPE` está activo), y nunca `hecha`.
- `TarjetaUltimaSesion` pinta `seriesTodas`.

**B3 y B4. Superseries sin «Volver a» ni «Hoy llevas».** El RF-6 se rehace así (manda sobre el spec):
- Al empezar una rutina, `expandirSuperseries(ejercicios)` (pura, en `rutinas.js`) convierte cada grupo en **rondas**. Por ejemplo, un grupo A (3 series) + B (4 series) da 4 rondas: A, B, A, B, A, B, B. Cada paso es un ejercicio con `series: 1`, `ronda` (de 1 a n), `rondas` (n), `grupo` (el índice del grupo) y `descansoTras` (`true` solo en el último ejercicio de cada ronda).
- Los ejercicios fuera de grupo no cambian.
- La sesión en vivo sigue siendo lineal: «Guardar y seguir» avanza al siguiente paso con el `avanzarRutina` que ya existe (`EntrenamientosView.jsx:520`), sin «Volver a», sin un índice destino y sin «Hoy llevas». Si el grupo es el final de la rutina, al terminar el último paso se cierra como hoy.
- Cada paso se guarda como un registro más del día, algo que la app ya admite.
- `sanearRutinaEnCurso` acepta `ejercicios` de hasta `MAX_EJERCICIOS_RUTINA × MAX_SERIES` (240) pasos, y los campos `ronda`, `rondas`, `grupo` y `descansoTras` validados como enteros o booleano. `esRutinaValida` (rutinas guardadas) sigue con el tope de 12 y acepta `superserie`.
- Cabecera en vivo: «Superserie · ronda 2 de 4: Press de banca → Remo con barra».
- `descansoEnSuperserie = itemRutina?.grupo !== undefined && !itemRutina.descansoTras`. Cuando es verdadero, no arranca el descanso en ninguno de estos tres caminos:
  - en `agregarSerie`,
  - en la regla 101 de fila completa (`LiveModeModal.jsx:416`),
  - en «hecha» (120).
- En un paso de ronda `r`, `anterior(idx)` lee `seriesTodas[r - 1 + idx]`. La `ultimaSesion` de ese paso se calcula sin los registros de hoy, para que A2 no tome A1 como «la última vez».
- **CA-5 (sustituye a la anterior):**
  - `expandirSuperseries` da exactamente la secuencia del ejemplo.
  - En vivo, en A (ronda 1), añadir una serie no arranca el descanso. En B (ronda 1) sí.
  - Recorrer los 7 pasos guarda 7 registros y cierra la sesión.
  - Una rutina sin `superserie` se expande igual que hoy.
  - `sanearRutinaEnCurso` acepta 240 pasos y rechaza 241.
- La spec se actualiza para que diga lo mismo.

**B5. Etiqueta del círculo.**
- `etiquetaCirculoSerie(s)` no dice nunca «hecha», porque eso lo anuncia `aria-checked`.
- Con una serie normal devuelve exactamente lo de la 120: «Serie 2 hecha» como nombre de la casilla. La 120 ya fijó ese nombre.
- Con tipo, devuelve «Serie 2 hecha, calentamiento» (o dropset o al fallo).
- En edición, donde no hay casilla, el círculo es texto con «Serie 2, calentamiento».
- La CA-3 cambia a esos textos.

**B6. Interruptor de superserie desactivado.**
- `InterruptorFila` (componente compartido) gana la prop `deshabilitado` y la prop `nota`.
- Con `deshabilitado`, el `Switch` no cambia (`onValueChange` se ignora) y pinta el estilo atenuado. Lleva `aria-disabled` en nativo, y en la web no se pasa `disabled` a ningún `role="button"` (INC-035). La nota «Máximo 3 por superserie» se ve y va en `accessibilityHint`.
- Solo se desactiva el interruptor que crearía un grupo de 4. Uno ya activo siempre se puede apagar.
- Se regeneran los snapshots de `InterruptorFila`, justificados en el diff.

**Menores aplicados**
- **Carga sin reescribir.** En `cargarEntrenamientos`, cada serie se copia con spread y solo se borran los opcionales no válidos, con `quitarOpcionalesInvalidos(s, { corporal })`. No se tocan `peso` ni `repeticiones`. `sanearCamposSerie` queda para el guardado.
- **Borrador.** `cargarSesionActivaDraft` también quita los opcionales no válidos. `agregarSerie` no hereda `tipo`, `asistida` ni `rpe` de la fila anterior (hay un test).
- **Asistida solo en peso corporal.** `asistida` solo vale si `implemento === 'Corporal'`. Las funciones de saneo reciben `{ corporal }`, que `normalizarSeriesYAgregados` y `cargarEntrenamientos` sacan del registro.
- **`corporal` en los textos.** `textoPesoSerie` recibe `corporal` calculado con `registro.implemento === 'Corporal'`:
  - en el historial, del `item`;
  - en «La última vez», `ultimaSesionEjercicio` añade `implemento`;
  - en compartir y en el CSV, del registro.
- **Compartir.** El texto de compartir se arma en `src/utils/tarjetaCompartir.js:15-22` (`detalleMejorSerie`), no en el componente.
- **Estancamiento.** En `indexarHistoriales`, los días sin ninguna serie que cuente no se añaden. Así no hay falsos estancamientos.
- **Rutina desde registros.** `rutinaDesdeRegistros` toma las reps de la primera serie que cuente. En un día de rondas, A y B se fusionan por nombre y sin `superserie`. Es aceptable y se documenta.
- **Copiar la rutina y respaldo.** `copiarEjercicioRutina` copia `superserie` solo si es `true`, con un spread condicional. `esListaRutinasValida` (`respaldo.js:88`) no se endurece por `superserie`: un valor no booleano se quita con `sanearListaRutinas` y el respaldo no se rechaza.
- **Hoja de opciones.** Se cierra con Escape (`cerrarConEscape` de `ModalAccesible`) y el foco inicial va al título.
- **Repeticiones agregadas.** `repeticiones` solo suma las series que cuentan. En el ejemplo de la CA-2 da 10.
- **CA nuevas:**
  - **CA-7.** El glosario tiene las 6 entradas nuevas, cada una con su texto.
  - **CA-8.** El interruptor «Anotar esfuerzo (RPE)» empieza apagado, al cambiarlo se guarda, y `sanearPreferencias` quita un `anotarRPE` no booleano.
- **Snapshots.** Se regeneran solo los afectados y se justifican en el diff.
- **Re-revisión (PLAN_APROBADO), menores para la implementación:**
  1. En `empezarRutina` (`EntrenamientosView.jsx:498`), la expansión se hace antes de llamar a `sanearRutinaEnCurso`.
  2. `sanearRutinaEnCurso` copia `ronda`, `rondas`, `grupo` y `descansoTras` solo cuando existen, con un spread condicional y sin dejar claves en `undefined`.
  3. `expandirSuperseries` conserva `repeticiones` y el resto de campos en cada paso con `series: 1`.
  4. La cabecera «Ejercicio N de total» (`LiveModeModal.jsx:829`) cuenta por ejercicio original. Dentro de un grupo se sustituye por la cabecera de la superserie.
  5. `InterruptorFila` con `deshabilitado` ignora también el `onPress` de la fila (`cambiar`, línea 22).
  6. El filtro para quitar los registros de hoy en los pasos con `grupo` se aplica también a `estancado`, que usa la misma fuente: `fuenteLiveMode`, en `EntrenamientosView.jsx:391-399`.
