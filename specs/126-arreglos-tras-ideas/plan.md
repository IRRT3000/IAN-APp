# Plan — Spec 126

1. **RF-1.**
   - Localizar la casilla «Serie N hecha» en `src/components/LiveModeModal.jsx` (grep «hecha»).
   - Extraer de `SeccionAreasDia.jsx` un helper `src/utils/teclaEspacio.js`, `alPulsarEspacio(fn)`, que devuelve un `onKeyDown` web: con `' '` o `'Spacebar'`, ignora `e.repeat`, llama a `preventDefault` y ejecuta `fn`; con cualquier otra tecla no hace nada, porque Enter ya lo gestiona RNW.
   - Usarlo en la casilla de serie y en `SeccionAreasDia`.
   - Buscar más casos con `grep -rn 'accessibilityRole="checkbox"\|role="checkbox"\|accessibilityRole="radio"' src`. A los que sean `Pulsable`, aplicarles el helper. `Chip` ya es radio: comprobar en Chromium si Espacio lo selecciona y, si no, aplicarlo también.
2. **RF-2.** Localizar el chip de objetivo en Físico: grep `textosObjetivo` en `src/components/cambioFisico/` o `CambioFisicoView`. Permitir que el texto se parta (`flexShrink: 1` y sin `numberOfLines={1}`) y comprobar que el contenedor tiene `flexWrap` y `maxWidth: '100%'`.
3. **RF-3.** En `ModalProgresoEjercicio.jsx`, en las tarjetas de récord:
   - Cifra con NBSP antes de la unidad (usar `formatoNumero`).
   - Etiqueta con `numberOfLines={1}` y `adjustsFontSizeToFit` con `minimumFontScale={0.8}`.
   - Con «Más grande» y menos de 360 px de ancho, las tarjetas van en una columna (`useEscalaEfectiva`).
4. **RF-4.** En `EntrenamientosView.jsx`, cerca de la línea 316/953, en la fila Rutinas/Registrar cardio: con «Más grande» ya van una debajo de otra. Medir por qué se corta (probablemente falta ancho o le sobra `minWidth`) y corregirlo.
5. **RF-5.** Medir con Playwright usando datos de peso de dic-2025 a ene-2026. Si se recorta, pasar a `anchoFechaEje` un ancho de 52 solo para las fechas con año, en `GraficaPeso`, como en la 124, y actualizar los tests de la 110 si cambia el espaciado.
6. **RF-6.**
   - En `src/components/onboarding/` (`base.js` `pasosDelFlujo`, `useEstadoOnboarding`, `useAccionesOnboarding`): filtrar también `PASO_DIAS` cuando `sinEntreno` sea true, y al guardar fijar `diasEntrenoSemana: 0`.
   - Comprobar que los cálculos de gasto y meta aceptan 0 (grep `diasEntrenoSemana` en `src/utils`).
   - Actualizar el snapshot del alta solo si cambia.
7. **RF-7.**
   - Al guardar desde Live Mode, una serie de un paso con `segundos: true` lleva `segundos: true` en el registro: `prepararSeriesParaGuardar` y storage (`sanearCamposSerie` / `quitarOpcionalesInvalidos` de la 121 admiten el booleano y quitan valores inválidos).
   - `cuentaParaRecords` devuelve false para series en segundos.
   - Mostrarlo en: el texto de serie del historial (`textoPesoSerie` o el equivalente), `tarjetaCompartir`, `csvMes` (fila `...,<seg>,s`), `informeMes` si lista series, y `HojaSesionEjercicio`.
   - En el respaldo, `sanearCamposSerie` sigue igual para los registros viejos.
8. Tests de los CA, gate, Playwright en :8136 con capturas a 320 y 390, normal y «Más grande», y video. Actualizar MEMORY.md, TROUBLESHOOTING.md (cerrar INC-043 e INC-044 como resueltos) y tasks.md.

## Ajustes tras la revisión (mandan sobre lo anterior)
Decisión de ian (2026-11-30): tras «No entreno» se salta la pregunta de días y se guardan 0 días.

1. **RF-7: el flag va en cada serie, no en el registro.**
   - Cada serie lleva `segundos: true` opcional.
   - `tipoSerie.js` `opcionalesValidos` (:51-58) añade `...(s.segundos === true ? { segundos: true } : {})`, sin la condición `corporal`.
   - `quitarOpcionalesInvalidos` (:64-72) borra `segundos` si no es `true`.
   - Con eso lo conservan, sin más cambios, `sanearCamposSerie` (storage.js:643), el borrador (storage.js:1086) y `prepararSeriesParaGuardar` (validacionSeries.js:106).
   - `LiveModeModal.jsx:968` pasa `segundos` a cada serie que prepara. En edición (`registroEditando`), `enSegundos` se deriva también de `series.some(s => s.segundos)`, y el estado de las filas copia el flag. (La spec dice «en el registro»: léase «en cada serie».)
2. **RF-7: NO se toca `cuentaParaRecords`.**
   - `pesoEfectivo` (tipoSerie.js:96) devuelve 0 cuando `segundos === true`. Así volumen, 1RM y peso máximo quedan en 0.
   - `motivoValorRaro` (validacionSeries.js:134) no avisa en series en segundos.
3. **RF-7: helper y consumidores.**
   - Nuevo helper `textoSerie(s, { corporal })` en tipoSerie.js: devuelve `${n} s` (y «N segundos» para lectura) si la serie lleva el flag.
   - Hay que aplicarlo en estos 7 sitios:
     - `EntrenamientosView.jsx:213`
     - `HojaSesionEjercicio.jsx:50-58` (`leido` dice «40 segundos»)
     - `TarjetaUltimaSesion.jsx:29-32`
     - `tarjetaCompartir.js:19-36`
     - `csvMes.js:53-58` (fila `[fecha,'fuerza',detalle,40,'s']`)
     - `ModalProgresoEjercicio.jsx:248-258` con `progresoEjercicio.js` (que aporta el máximo de segundos por día)
     - `analisisSesion.js:152-159` (el prompt dice «40 s»)
   - `informeMes` queda fuera porque no lista series.
   - Limitación aceptada: las planchas ya guardadas sin flag siguen viéndose como «PC × 40».
   - Test de respaldo viejo sin flag (CA-5).
4. **RF-6.**
   - `pasosDelFlujo` salta `PASO_DIAS` con el mismo flag que `PASO_PROTEINA`, así que el contador y la duración del alta salen bien.
   - `diasEntrenoSemana: 0` se escribe SOLO cuando el estado `sinEntreno` (useEstadoOnboarding.js:107) es true. Con Entreno desmarcado en «Recalcular» (`OnboardingBienvenidaModal.jsx:61-63`) se salta el paso, pero se conserva el valor guardado.
   - `seleccionarNoEntreno` (useAccionesOnboarding.js:210-214) calcula el flujo con `pasosDelFlujo({…, sinEntreno: true})` y además hace `setDiasEntrenoSemana(0)` y `setDiasElegidos(false)`.
   - `deshacerSinEntreno` (:85-94) restaura `diasPorDefecto` y deja `diasElegidos` en false.
   - Actualizar `__tests__/spec123Onboarding.test.js:133-138`: 10→9, 4→3, «Son 10»→«Son 9», 11→10.
   - CA-4 con conteos exactos: alta sin entreno de Recomposición, 9 pasos; de Volumen, 10 (antes, 10 y 11).
5. **RF-4.** `filaApilada` (EntrenamientosView.jsx:317-318) usa hoy `useWindowDimensions().fontScale`. Debe usar `useEscalaEfectiva() > 1.15` y mantener los estilos `filaSecundariosApilada` y `botonFila`.
6. **RF-3.**
   - Sin `adjustsFontSizeToFit`, porque no funciona en la web.
   - Con «Más grande», `FichaRecord`/`filaFichas` (ModalProgresoEjercicio.jsx:43-57, 336-345) pasan a una ficha por fila, usando `useEscalaEfectiva`, como `GraficaPeso.columnasCifras`.
   - La cifra usa NBSP ` ` antes de «kg», y el `replace` de :50 pasa a `/[\s ]kg/`. Revisar los tests que buscan «kg».
7. **RF-1.**
   - El helper hace `preventDefault` ANTES de mirar `repeat`, para que Espacio mantenido no haga scroll. Solo se adjunta en la web.
   - Lista de casillas:
     - `LiveModeModal.jsx:1264`
     - `SeccionAreasDia`
     - `SeccionRespaldo.jsx:164` (`TouchableOpacity`)
     - `DaySummaryModal.jsx:265`
     - `SeccionRecordatoriosHabito.jsx:184` (Chip con `rol="checkbox"`). Para este, `Chip.jsx` acepta y reenvía `onKeyDown`.
   - Los radios dentro de un `radiogroup` ya los cubre `tecladoGrupos.js:161`.
8. **RF-2.** El desborde viene del envoltorio animado `contenedorStyle` (Chip.jsx:24, 30). Pasar `style={{ maxWidth: '100%' }}` desde `renderCabeceraLista.js:127-133`.
9. **RF-5.** Medir primero. Si hay recorte, subir `ANCHO_FECHA_EJE.conAnio` de 48 a 52 en ejeFechas.js (la 124 ya usa 52) y actualizar los tests de la 110 y de `cadaCuantasFechas` si cambia el paso. La medición se anota en tasks.md (CA-3).
10. **Menores de la re-revisión.**
   - `normalizarSeriesYAgregados` (storage.js:649) no suma al agregado `repeticiones` del registro las series en segundos.
   - En la ruta de plan de LiveModeModal (:298-312), las filas llevan ya el flag `segundos`.
   - `Chip` reenvía `onKeyDown` a `Pulsable`; comprobar que llega a la vista web.
