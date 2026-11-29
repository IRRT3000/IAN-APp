# Tareas — Spec 105 (arreglos del re-test con 7 perfiles)

Estado: plan escrito el 2026-11-29, revisión del plan: CAMBIOS_REQUERIDOS, incorporados en «Ajustes tras la revisión» de `plan.md` (manda sobre el resto). Pendientes las decisiones D1–D6 de ian (`plan.md`, al final). Sin implementar.

Orden obligatorio: 105a → 105b → 105c → 105d → 105e → 105f → 105g. `npm run gate` al cerrar cada bloque.

## 105a — Series sin bloqueos y sin datos imposibles
- [ ] 1. `src/utils/validacionSeries.js` (puro): `filaVacia`, `erroresSerie`, `textoErroresSerie`, `prepararSeriesParaGuardar`, `motivoValorRaro`.
- [ ] 2. `LiveModeModal.jsx`: `corporal`; `actualizarCampoSerie` sin tirar separadores ni signos (l. 349-351); `seriesInvalidas` por campo con `aria-invalid`; `terminarSesion` con `prepararSeriesParaGuardar` y diálogo de valores raros (l. 539-624, extraer `guardarConfirmado`); prop `pesoMaximoPrevio`; placeholder «PC» (l. 436-447). `motivoSerieInvalida` conserva su contrato.
- [ ] 3. `EntrenamientosView.jsx:363-379` y `:859`: `pesoMaximoPrevio` con `recordsEjercicio(historialEjercicio(...))`.
- [ ] 4. `TarjetaUltimaSesion.jsx:18-28`: «PC × N».
- [ ] 5. Tests: `validacionSeries.test.js`, `liveModeArreglos.test.js`; ajustar `rutinaLiveMode.test.js:99`, `objetivoSerie.test.js:57-58` y los demás que esperan «falta el peso» con fila vacía o «× 9».
- [ ] 6. `motivoSerieInvalida(s, { corporal })` en el descanso (l. 360 y 365); candado antes del «¿Seguro?», «Revisar» con `persistirDraftInmediato`, `pesoMaximoPrevio` sin el registro en edición; confirmar en la web que «-5»/«1e5» se pueden escribir.

## 105b — La sesión en vivo se ve al abrir
- [ ] 1. `TarjetaUltimaSesion` debajo de la tabla; `testID="tabla-series"`.
- [ ] 2. Línea de rutina en un solo `Text`.
- [ ] 3. Pie: `minHeight` y texto que pasa de línea; «Terminar y guardar ejercicio».
- [ ] 4. `onLayout` del pie → `paddingBottom` del contenido.
- [ ] 5. Tests CA-b1 y CA-b2; capturas CA-b3 (390 × 844 rutina, 320 × 568 «Más grande»).

## 105c — Teclado, foco a la vista y objetivos táctiles
- [ ] 1. Rol `button` en `EncabezadoSeccion.jsx:17` y `PanelConfiguracionLateral.jsx:1041` y `:1093`.
- [ ] 2. `estiloScrollFocoWeb` en `barraPestanas.js` y en las cinco pestañas (Estudio: solo el `FlatList` de l. 331). Anotar aquí si hizo falta la alternativa `marginBottom`.
- [ ] 3. `base/InterruptorFila.jsx` y sustitución en `PanelConfiguracionLateral.jsx:690` y `:709`, `SeccionPantalla.jsx:53`, `SeccionRecordatorios.jsx:117`. Enter con `onKeyDown` en la web; test de que un clic no llama dos veces a `onCambiar`.
- [ ] 4. `TarjetaMotivacion.jsx:173` y `Chip.jsx:42` a 44.
- [ ] 5. Tests `tecladoYFoco.test.js` (incluye el estático contra `accessibilityRole="link"`); recorrido manual con Tab a 320 × 568.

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
- [ ] 1. `disposicionAnimo` (puro).
- [ ] 2. `TarjetaCheckin.jsx`: fila o columna por `onLayout` y escala; sin `numberOfLines`.
- [ ] 3. `EstudioView.jsx`: botones apilados con escala > 1 o ancho corto; alto medido de la barra.
- [ ] 4. `FilaMetricas.jsx`: `useEscalaEfectiva`; quitar `numberOfLines={1}` de `Metrica.jsx:32`.
- [ ] 5. Tests `letraGrande.test.js`; capturas CA-g4.

## Cierre
- [ ] `grep` de reglas sobre los archivos tocados (CA-z1).
- [ ] `npm run gate` en verde (CA-z2).
- [ ] Lista snapshot → diff → CA (abajo).
- [ ] Revisión de código con `revisor-critico`.
- [ ] MEMORY (49 líneas) y TROUBLESHOOTING (51): podar según «Ajustes tras la revisión» de `plan.md` antes de añadir.

## Snapshots que cambian
(rellenar al implementar: snapshot → qué cambia → CA)
