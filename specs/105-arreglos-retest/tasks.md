# Tareas — Spec 105 (arreglos del re-test con 7 perfiles)

Estado: plan escrito el 2026-11-29, revisión del plan: CAMBIOS_REQUERIDOS, incorporados en «Ajustes tras la revisión» de `plan.md` (manda sobre el resto). Pendientes las decisiones D1–D6 de ian (`plan.md`, al final). 105a, 105b, 105c y 105g implementados el 2026-11-29 con D3 y D5 por defecto (105d, 105e y 105f van en paralelo en otro árbol); sin revisión de código.

Orden obligatorio: 105a → 105b → 105c → 105d → 105e → 105f → 105g. `npm run gate` al cerrar cada bloque.

## 105a — Series sin bloqueos y sin datos imposibles
- [x] 1. `src/utils/validacionSeries.js` (puro): `filaVacia`, `erroresSerie`, `textoErroresSerie`, `prepararSeriesParaGuardar`, `motivoValorRaro` y `primerMotivoSerie` (el contrato de `motivoSerieInvalida`). El tope de 20 series cuenta solo las filas útiles.
- [x] 2. `LiveModeModal.jsx`: `corporal`; `actualizarCampoSerie` sin tirar separadores ni signos; `seriesInvalidas` por campo con `aria-invalid`; `terminarSesion` con `prepararSeriesParaGuardar` y diálogo de valores raros (`guardarConfirmado` extraído); prop `pesoMaximoPrevio`; placeholder «PC». `motivoSerieInvalida` conserva su contrato (un caso cambia: peso inválido con reps vacías da ahora «el peso no es válido.», antes «faltan las repeticiones.»; ningún test dependía de eso).
- [x] 3. `EntrenamientosView.jsx`: `pesoMaximoPrevio` con `recordsEjercicio(historialEjercicio(...))`.
- [x] 4. `TarjetaUltimaSesion.jsx`: «PC × N».
- [x] 5. Tests nuevos `validacionSeries.test.js` (25) y `liveModeArreglos.test.js` (bloques 105a y 105b). Ajustados: `objetivoSerie.test.js:57-58` («× 9 · × 8» → «PC × 9 · PC × 8»; «× 9 · 20 × 8 kg» → «PC × 9 · 20 × 8 kg»). `rutinaLiveMode.test.js` no esperaba «falta el peso» con fila vacía; su cambio es de la 105b (abajo). `datosSeguros.test.js` sigue igual (un solo error por serie).
- [x] 6. `motivoSerieInvalida(s, { corporal })` en el descanso; candado antes del «¿Seguro?» («Revisar» lo suelta y guarda el borrador; Escape en la web ejecuta «Revisar»); `pesoMaximoPrevio` sin el registro en edición. Web (Chromium, export estático): en el campo de peso se pueden teclear «-5» y «1e5» (el campo los conserva) y «12,5» en reps queda «12,5».

## 105b — La sesión en vivo se ve al abrir
- [x] 1. `TarjetaUltimaSesion` debajo de la tabla; `testID="tabla-series"`.
- [x] 2. Línea de rutina en un solo `Text` (se borra `textoSiguienteRutina`).
- [x] 3. Pie: `minHeight` (48 y `ctaHeight`) con `paddingVertical`, texto con `flexShrink` y centrado; «Terminar y guardar ejercicio».
- [x] 4. `onLayout` del pie (`testID="pie-live-mode"`) → `paddingBottom` = `max(altoPie + md, 160 / 230)`; con teclado, 80 como antes.
- [x] 5. Tests CA-b1 y CA-b2 en `liveModeArreglos.test.js`. Ajustado `rutinaLiveMode.test.js`: «Empuje · Ejercicio 1 de 5» y «Después: …» en un solo texto (l. 98-99) y las otras 8 búsquedas de «X · Ejercicio N de M» pasan a regex de prefijo. Snapshots: ninguno cambia.
- [ ] CA-b3 (manual, Playwright sobre el export web): **390 × 844, rutina Empuje: cumple** (borde inferior del primer peso en y = 507, pie desde y = 691; texto «Guardar y seguir» dentro del botón 350 × 52). **320 × 568 con «Más grande»: no cumple** (primer peso en y = 593, pie desde y = 415). La tarjeta del ejercicio ya ocupa casi todo el hueco entre la cabecera (98) y el pie (153 de alto): nombre en 2 líneas, línea de rutina en 3, «Añadir nota» y «Saltar ejercicio». Aun quitando la nota y «Saltar» de encima de la tabla, la primera fila acaba en y ≈ 433. Hace falta una decisión de diseño (p. ej. nota y «Saltar» debajo de la tabla y el pie con los dos botones en fila, o nombre más pequeño). Capturas: `/tmp/claude-0/impl105a/pw/live-390.png` y `live-320-grande.png`.

## 105c — Teclado, foco a la vista y objetivos táctiles
- [x] 1. Rol `button` en `EncabezadoSeccion` y en los dos enlaces de Configuración (nombre con «, se abre en el navegador»).
- [x] 2. `estiloScrollFocoWeb` en `barraPestanas.js` y en las cinco pestañas (Estudio: solo el `FlatList`). **No hizo falta la alternativa `marginBottom`**: RNW deja pasar `scroll-padding-bottom` (160 px en Inicio, 76 px en Entrenos, Nutrición y Físico, alto medido en Estudio) y Chromium lo respeta al mover el foco con Tab. Las listas de Entrenos, Nutrición y Físico llevan `testID` (`lista-entrenos`, `lista-nutricion`, `lista-fisico`); esas tres vistas no tienen barra fija propia, solo la de pestañas.
- [x] 3. `base/InterruptorFila.jsx` en Sonidos, Vibraciones, Quitar animaciones y Recordatorio diario. El Switch va dentro de un `View pointerEvents="none"` en las dos plataformas (el toque siempre lo recibe la fila: `onCambiar` una sola vez). En la web la fila lleva `tabIndex={-1}`: `focusable={false}` no basta, porque el `Pressable` de RNW pone `tabIndex` 0 si no se le da otro (comprobado en Chromium). Enter con `onKeyDown` propio en el control.
- [x] 4. «Cambiar meta» con `minHeight`/`minWidth` 44 (y `ALTO_TARJETA_RESERVADA` cuenta 44 en la cabecera); `Chip` con `minHeight` 44 y sin `hitSlop` vertical.
- [x] 5. Tests `tecladoYFoco.test.js` (16). Ajustados: `componentesBase.test.js:138` e `inicioV2.test.js:110` (`link` → `button`), `compartirEntrenoUI.test.js` (4 búsquedas `link` → `button`), y los interruptores en `recordatoriosUI.test.js`, `configuracionPantalla.test.js` y `configuracionV2.test.js` (`fireEvent(…, 'valueChange')` → `fireEvent.press` sobre la fila; `props.value` → `{ checked }`).
- [x] Manual (Chromium sobre el export web): a 320 × 568, Inicio con Tab: 52 paradas, ninguna con el centro bajo «Registrar» o las pestañas; Entrenos 17, Nutrición 19, Físico 9 y Estudio 18 paradas, sin ninguna tapada salvo, en Estudio, la propia lista desplazable (Chromium hace enfocables los contenedores con scroll; su centro queda bajo la barra porque ocupa toda la pantalla). «Ver año» se abre con Enter y con Espacio. Configuración: una parada por interruptor (Tab va de un control al siguiente); Espacio, Enter, clic en el control y clic en el título cambian el valor una vez cada uno.

## 105d — Datos fiables
- [ ] 1. `PESO_MIN_KG`/`PESO_MAX_KG` a `entradaNumerica.js`; `src/utils/topesRespaldo.js`.
- [ ] 2. `respaldo.js`: filtro solo en `validarRespaldo` (valores crudos, sin `seriesDeRegistro`); `construirRespaldo` no filtra; `resumen.omitidos`.
- [ ] 3. `SeccionRespaldo.jsx:120-123`: frase de omitidos.
- [ ] 4. `tendenciaPeso.js`: tope `1,5 × min(g, 7)` kg; `GraficaPeso.jsx`: fecha de meta desde 14 días y frase «aún queda lejos». Anotar los valores de tests de la 081 que cambien (`entrenosV2.test.js:173`, `graficaPesoMeta.test.js:96`).
- [ ] 5. `useAccionesCambioFisico.js:46-54`: mismo objetivo no hace nada; `ofrecerDeshacer`. `renderCabeceraLista.js:21`: sin perfil real, ningún chip.
- [ ] 6. Tests: `topesRespaldo.test.js`, `respaldo.test.js`, `seccionRespaldo.test.js`, `tendenciaPeso.test.js`, `objetivoDeshacer.test.js`.

## 105e — El alta respeta lo que respondes
- [ ] 0. Reproducir el `nivelActividad: null` del informe de estudiante y anotar aquí la causa. Si no es la preselección de `useEstadoOnboarding.js:285-286`, parar y documentarlo.
- [ ] 1. `diasElegidos` y `guardarMetaSemanal` en `guardarMetas` (0 → 1).
- [ ] 2. Primer alta: actividad y días en `null` y obligatorios en `validarPasoActual`.
- [ ] 3. `limpiarAvisoPaso()` en `cambiarCampo` y `ajustar*`.
- [ ] 4. `formatearFechaLegible` con rango; `edadCalculada` null fuera de rango.
- [ ] 5. Tests `altaRespeta.test.js`; snapshot `caracterizacionOnboarding` si cambia.

## 105f — Estudio y búsqueda
- [ ] 1. `SesionEstudioModal.jsx`: crear la materia pendiente al guardar y con Enter.
- [ ] 2. `validacionEstudio.js:97`: «Elige una materia o crea una nueva.».
- [ ] 3. `cardio.js`: `actividadCardioDeBusqueda`.
- [ ] 4. Catálogo: botón «Registrar «X» como cardio» dentro del `renderListHeader` existente (l. 364) y `onRegistrarCardio`; Entrenos abre `ModalCardio` con `actividadInicial`.
- [ ] 5. `ModalCardio.jsx:180`: «Ej. 30».
- [ ] 6. Tests `estudioMateriaPendiente.test.js`, `cardio.test.js`, `catalogoCardio.test.js`.

## 105g — Letra grande sin cortes
- [x] 1. `disposicionAnimo` en `utils/escalaTexto.js` (puro). Descuenta los 4 huecos de 4 px entre botones: con escala 1, fila desde 340 de ancho (a 320 px de pantalla la tarjeta mide ≈ 256 y el ánimo va en columna también con letra normal).
- [x] 2. `TarjetaCheckin.jsx`: fila o columna por `onLayout` (`testID="animos"`) y `useEscalaEfectiva`; sin `numberOfLines`; en columna, número y nombre en fila con `minHeight` 44.
- [x] 3. `EstudioView.jsx`: apila con escala > 1 o barra medida de menos de 300 (la barra mide 280 a 320 px de pantalla, así que ahí se apila siempre); alto medido de la barra en el `paddingBottom` y en el `scrollPaddingBottom` (ALTO_BARRA_ACCION_FIJA hasta el primer `layout`).
- [x] 4. `FilaMetricas.jsx` con `useEscalaEfectiva` (también la regla de `columnas={2}`); sin `numberOfLines` en la etiqueta de `Metrica`.
- [x] 5. Tests `letraGrande.test.js` (9). Manual a 320 × 568 con «Más grande» (CA-g4): «Muy mal», «Muy bien» (ánimo en columna), «Nueva sesión», «Cronómetro», «PROTEÍNA», «EJERCICIOS» y «VOLUMEN» enteros (`scrollWidth` = `clientWidth`). Capturas: `/tmp/claude-0/impl105a/pw/g4-inicio.png`, `g4-Estudio.png`, `g4-Entrenos.png`, `g4-Nutrición.png`.

## Ajustes tras la revisión de código (105a, 105b, 105c y 105g: CODIGO_RECHAZADO, 1 bloqueante)
- **Bloqueante, RF-g1:** el umbral de `disposicionAnimo` pasa de 64 a **48 × escala** por botón (`ANCHO_MIN_BOTON_ANIMO`, `utils/escalaTexto.js`): con 64 el ánimo iba en columna con letra normal a 390 y 360 (contenedor real 316 y 286). Los nombres ya parten por palabras. Test con los anchos reales: 316 y 286 con escala 1 → fila; 288 con 1,4 → columna. Medido en Chromium: 390 → fila (316), 360 → fila (286; «Muy bien» en dos líneas, entero), 320 → columna (contenedor 246, (246 − 16) / 5 = 46 < 48); 320 con «Más grande» → columna.
- `FilaMetricas`: `compacta = escala > 1,2 || ancho < 360` (a 320 «EJERCICIOS» se partía a mitad de palabra). Medido a 320 con letra normal: «EJERCICIOS», «VOLUMEN» y «SERIES» en una línea y enteros.
- Barra de Estudio: `ANCHO_MIN_BARRA_EN_FILA` 312. Por debajo, con letra normal, «Cronómetro» es un botón de solo icono de 52 × 52 (nombre «Iniciar cronómetro de estudio») en la misma fila; con escala > 1 se apilan. `Boton` sin `texto` y con `icono` pinta un cuadrado de solo icono. Medido a 320 normal: barra de 85 (antes 145), en fila, «Nueva sesión» entera.
- CA-b3: con escala > 1,2, «Añadir nota» y «Saltar ejercicio» van debajo de la tabla; red de seguridad: con las medidas de la tabla (`onLayout`), la primera fila, el scroll y el pie, si la primera fila queda bajo el pie se hace un `scrollTo` sin animación, una sola vez por apertura (y otra al pasar al siguiente ejercicio). **Medido a 320 × 568 con «Más grande», rutina Empuje: cumple** (primer peso hasta y = 394, pie desde y = 415; scroll automático de 91; «Saltar» debajo de la tabla). Captura: `/tmp/claude-0/impl105a/pw/rev-live-320-grande.png`.
- Peso corporal: si la última vez tuvo peso 0, el ejemplo del campo es «PC». `maxLength` 6 en peso y 3 en reps.
- Test nuevo `__tests__/pesoMaximoEdicion.test.js`: en edición, `pesoMaximoPrevio` no cuenta el registro editado (200 kg editado, 100 kg el otro → 100). Tests nuevos en `liveModeArreglos.test.js` («PC» con 0, `maxLength`, nota y «Saltar» según la escala, red de seguridad con y sin desplazamiento) y en `letraGrande.test.js` (anchos reales, «Cronómetro» de solo icono, `FilaMetricas` a 340). Snapshots: ninguno cambia.

## Cierre
- [ ] `grep` de reglas sobre los archivos tocados (CA-z1).
- [ ] `npm run gate` en verde (CA-z2).
- [ ] Lista snapshot → diff → CA (abajo).
- [ ] Revisión de código con `revisor-critico`.
- [ ] MEMORY (49 líneas) y TROUBLESHOOTING (51): podar según «Ajustes tras la revisión» de `plan.md` antes de añadir.

## Snapshots que cambian
- `caracterizacionCambioFisico.test.js.snap` (4 casos), 105c: `Chip` de objetivo con `minHeight` 44 en lugar de 36 y sin `hitSlop` vertical (CA-c4); la `FlatList` lleva `testID="lista-fisico"` y `style={null}` (el `scrollPaddingBottom` solo existe en la web, CA-c2).
- El mismo snapshot, 105g: la etiqueta de `Metrica` pierde `numberOfLines={1}` (CA-g3).
- Ningún otro snapshot cambia (105a y 105b no tocan ninguno).
