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
- [x] 1. `PESO_MIN_KG`/`PESO_MAX_KG` a `entradaNumerica.js` (el modal los reexporta); `src/utils/topesRespaldo.js` (`entrenoEnRango`, `comidaEnRango`, `cambioFisicoEnRango`, `sesionEstudioEnRango`, `filtrarEnRango`). Valores crudos: número finito o texto que `numeroEstricto` lee; `null`, `undefined` y `''` cuentan como ausentes. Fuerza: con `seriesDetalle` no vacío se mira cada serie (y ≤ 20); sin él, `peso`, `repeticiones` y `series` sueltos (con `seriesDetalle`, `repeticiones` es la suma y puede pasar de 200). Cardio: distancia 0 o ausente es válida. Comidas: macros sueltos y dentro de `macros`.
- [x] 2. `respaldo.js`: filtro solo en `validarRespaldo` (entrenos, comidas, físicos y `sesiones_estudio_v1:AAAA-MM`); sin omitidos el valor viaja sin re-serializar; `resumen.omitidos`. `construirRespaldo` no filtra.
- [x] 3. `SeccionRespaldo.jsx`: `describirOmitidos(n)` añade « N registros fuera de rango no se restaurarán.» tras el resumen.
- [x] 4. `tendenciaPeso.js`: `SALTO_MAX_TENDENCIA_KG` 1,5 × min(g, 7) y `DIAS_MINIMOS_FECHA_META` 14; `GraficaPeso.jsx`: sin 14 días entre el primer y el último peso no hay `estimacion` (tampoco «Ya estás en tu meta» ni «Ahora te alejas», como dice el plan: `estimacion` null); frase «A este ritmo, tu meta de X kg aún queda lejos». Tests de la 081 que cambian: solo `graficaPesoMeta.test.js` (frase «lejos»: antes «Tu meta de 75 kg está a más de 2 años a este ritmo»). `entrenosV2.test.js:173` no depende de la tendencia (es `resumenSeriesCorto`, de la 105a) y no cambia. Ningún otro test fijaba valores con saltos grandes.
- [x] 5. `useAccionesCambioFisico.js`: con perfil real, tocar el objetivo elegido no hace nada; al cambiar, `ofrecerDeshacer` («Objetivo: X. Tus metas se recalculan», `textoDeshecho` «Objetivo: anterior») y deshacer vuelve a guardar el anterior y avisa a `onPerfilActualizado`. Sin perfil real (o sin objetivo previo) no se ofrece deshacer. `renderCabeceraLista.js`: sin perfil real, `objetivoActivo` null. Ojo (sin cambiar, para ian): sin perfil real, tocar un chip guarda el objetivo pero el chip sigue sin marcar, porque `perfilReal` sigue falso.
- [x] 6. Tests: `topesRespaldo.test.js` (nuevo, CA-d1 completo con `validarRespaldo` real y `construirRespaldo`), `respaldo.test.js` (resumen con `omitidos: 0`), `seccionRespaldo.test.js` (frase en el diálogo), `tendenciaPeso.test.js` y `graficaPesoMeta.test.js` (CA-d2), `objetivoDeshacer.test.js` (nuevo, CA-d3 y CA-d4).
- Gate: verde (164 suites, 2469 tests).

## 105e — El alta respeta lo que respondes
- [x] 0. Reproducido (test temporal, recorrido real del alta con AsyncStorage): al entrar en «¿Cuánto te mueves…?» el perfil guardado ya tiene `onboardingCompletado: true`, `nivelActividad: null` y `diasEntrenoSemana: null`. **La causa no es la preselección**: es el guardado del perfil al pasar el paso 6 (`useAccionesOnboarding.js`, `payloadPerfil` sin los campos de metas, así que `guardarPerfilCompletoUsuario` toma los de `perfilActual`, null en un alta nueva). Los valores solo se escriben en el resumen (`guardarMetas`); quien mira el almacenamiento en los pasos 7–10, o cierra el alta ahí, ve `null` (y la app usa el factor 1,55 por defecto). La preselección de «Ligera» explica otra cosa del informe (2450 frente a 2030 kcal con un valor que no se ve). **Paso 2 parado** según el plan: falta decidir si, además de hacer obligatorias las preguntas, el guardado del paso 6 debe llevar los valores (o no marcar `onboardingCompletado` hasta el resumen).
- [x] 1. `diasElegidos` en `useEstadoOnboarding` (false al abrir) → `seleccionarDias` lo pone a true y «Saltar esta pregunta» en días a false. `guardarMetas` llama a `guardarMetaSemanal(max(1, días))` (D2) después de la meta nutricional; un fallo se anuncia con `anunciarError('No se pudo guardar la meta semanal.')` sin deshacer lo anterior. Sin tocar los días, la meta semanal no cambia.
- [ ] 2. **Parado** (ver tarea 0). Sin cambios en la preselección ni en `validarPasoActual`.
- [x] 3. `limpiarAvisoPaso()` dentro de `limpiarError`, que ya llaman `cambiarCampo` y todos los `ajustar*` (y «Empecé hoy»).
- [x] 4. `formatearFechaLegible(fecha, rango)` en `onboarding/base.js` arma dd/mm/aaaa desde `partesFechaISO` (sin `parsearFechaLocalYYYYMMDD`) y con `rango` usa `fechaEnRangoAlta` (`validarFechaAlta`). `useDerivadosOnboarding` recibe `minAnioPermitido`/`maxAnioPermitido`, devuelve `fechaNacimientoLegible` y `edadCalculada` null fuera de rango; el paso de nacimiento usa `fechaNacimientoLegible` (ctx). Los otros usos de `formatearFechaLegible` de `onboarding/base` (inicio y celebración) siguen sin rango: mismo texto que antes.
- [x] 5. `altaRespeta.test.js` (nuevo): CA-e1 (2 → 2, 0 → 1, saltar conserva 4, sin tocar conserva 4, «Recalcular» 5 → 5; con `cargarMetaSemanal` real), CA-e3 (teclear y «+»), CA-e4 (1800, 2030, 31/02 y 14/03/2000 → 26 AÑOS). CA-e2 sin test (parado). «Semana 0/2» de Entrenos no se prueba montando Entrenos: sale de la misma `cargarMetaSemanal`/oyentes que ya prueba la Spec 034. Snapshot `caracterizacionOnboarding`: sin cambios.
- Gate: verde (165 suites, 2480 tests).

## 105f — Estudio y búsqueda
- [x] 1. `SesionEstudioModal.jsx`: `crearMateriaPendiente()` (devuelve `{ creada, materias }` o null con su error a la vista); `handleGuardar` con el bloque abierto, nombre escrito y sin `materiaId` toma el candado, crea la materia y valida y guarda con su id y la lista devuelta (no espera al estado). `returnKeyType="done"` y `onSubmitEditing` en el nombre. Nota: con materias, la primera viene elegida al abrir (comportamiento de antes), así que con el bloque abierto se guarda con esa; la regla de la spec es «sin otra elegida».
- [x] 2. `validacionEstudio.js`: «Elige una materia o crea una nueva.» (ningún test usaba el texto viejo).
- [x] 3. `cardio.js`: `actividadCardioDeBusqueda` (normalizador propio, igual que `normalizarNombre`, para no crear un ciclo con `progresoEjercicio`, que importa `cardio`); `formularioCardioInicial(registro, actividadInicial)`.
- [x] 4. Catálogo: `onRegistrarCardio`; `Boton` secundario «Registrar «X» como cardio» dentro del `renderListHeader` existente (con búsqueda no hay recientes, así que nunca salen juntos). Entrenos: cierra el catálogo y `abrirCardio(null, actividad)` → `ModalCardio actividadInicial` (solo al crear). «Crear "…" como nuevo ejercicio» sigue.
- [x] 5. `ModalCardio.jsx`: «Ej. 30».
- [x] 6. Tests: `estudioMateriaPendiente.test.js` (nuevo, CA-f1 y CA-f2), `cardio.test.js` (CA-f3 puro y actividad inicial), `catalogoCardio.test.js` (nuevo, catálogo, `ModalCardio` con «Nadar» y CA-f4), `cardioUI.test.js` (el doble del catálogo expone `onRegistrarCardio`: Entrenos cierra el catálogo y abre cardio con la actividad; reabrir normal vuelve a «Caminar»).
- Gate: verde (167 suites, 2492 tests, 21 snapshots).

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
- 105d, 105e y 105f: ningún snapshot cambia (los chips de objetivo de `caracterizacionCambioFisico` usan un perfil real; el onboarding no cambia de aspecto).
