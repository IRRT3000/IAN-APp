# Tareas Spec 273

Ordenadas por etapa (ver «Etapas» en `spec.md` y «Correcciones tras la revisión» en `plan.md`).

## Etapa 273a: guardado, utils, tarjeta y prop (sin tocar `LiveModeModal`)
- [x] Comprobar que la 271 y la 272 están implementadas y en verde (`spec271`, `spec272`)
- [x] Comprobar contra el código de la 271 la forma de `basadaEn`, `modo`, `series` y `textoProgresion` que usan `esPendienteValida` y `sugerenciaVigente`
- [x] `src/services/progresionPendiente.js`: cargar, guardar, quitar, poda a 20 y generación (CA-1)
- [x] `utils/progresionSugerida.js`: `esPendienteValida` y `sugerenciaVigente` (CA-1, CA-2, CA-13)
- [x] `TarjetaProximaSesion.jsx`: «Usar en mi próxima sesión», «Lista para tu próxima sesión» y «Quitar» (CA-3); sin botón y con la línea de datos raros si `basadaEn` no es la última sesión de Live Mode (CA-13)
- [x] `ModalProgresoEjercicio.jsx`: prop opcional `onSugerenciaCambiada`
- [x] `EntrenamientosView.jsx`: pendientes, `sugerencia` y prop a Live Mode (CA-9)
- [x] Tests de 273a en `__tests__/spec273.test.js` (CA-1, CA-2, CA-3, CA-9, CA-13 con última sesión atípica)
- [x] Tests relacionados y eslint sobre lo tocado (CA-11)
- [ ] Revisión del código de 273a y commit propio

### Hecho en 273a y desviaciones
- Forma de la 271 comprobada (test «Comprobación contra la 271»): `basadaEn` es la fecha `YYYY-MM-DD` de la última sesión válida (null sin sesiones); `modo` ∈ carga/corporal/tiempo; `series` es `[{ peso, repeticiones }]` con `segundos: true` solo en tiempo y peso 0 en corporal y tiempo; «pocos datos» trae `series: []`. `textoProgresion` necesita `motivo` (no se guarda), así que `textoSeriesSugerencia` (273b) no podrá reutilizarlo tal cual: formateará solo con `series` y `modo`.
- Desviación: `esPendienteValida` vive en `utils/progresionSugerida.js` (pura) y no en el servicio, porque `sugerenciaVigente` también comprueba las series; el servicio la importa.
- Desviación: `textoSeriesSugerencia`, `filasDeSugerencia` y `todasSugerenciaSinTocar` pasan a 273b (solo las usa Live Mode); en 273a habrían sido código sin uso.
- `guardarProgresionPendiente` lanza «No se pudo guardar la sugerencia.» con una decisión no válida y devuelve el mapa guardado (null si «Borrar todo» pasó entretanto); `quitarProgresionPendiente` igual. La tarjeta usa ese mapa para su estado.
- Tarjeta: «Usar en mi próxima sesión» (`Boton` secundario, icono `play`) y, guardada, «Lista para tu próxima sesión» con `Boton` fantasma «Quitar» (nombre accesible «Quitar la sugerencia de tu próxima sesión»). CA-13: sin coincidencia de `basadaEn` con `ultimaSesionEjercicio`, sin botón y con la línea «Tu última sesión tiene datos raros: revísala para poder usar la sugerencia».
- `EntrenamientosView` ya pasa `sugerencia` a `LiveModeModal`, que en 273a la ignora (no se tocó Live Mode). Las pendientes se recargan al montar, al cerrar «Ver progreso» y con `onSugerenciaCambiada`.
- Limitación conocida (no pedida por el plan): si cambia el objetivo de la rutina después de guardar, con la misma última sesión la tarjeta sigue en «Lista» con las series guardadas, que son las que cargará Live Mode.
- Tests corridos: `spec273` (25) y 65 suites relacionadas (las que usan `EntrenamientosView`, `ModalProgresoEjercicio` o la 271, guardas estáticas, respaldo, borrar todo y caracterización): 1524 tests en verde, 20 snapshots sin cambios. eslint limpio en lo tocado. `npm run gate` queda para el final de 273b.

## Etapa 273b: Live Mode (empieza solo con 273a en verde)
- [ ] Caracterización ampliada de `LiveModeModal` sin `sugerencia`, en verde ANTES de tocarlo: apertura sin rutina, con rutina y con «lo de la última vez»; rutina con «Subir a X kg»; terminar con copias sin tocar (Spec 134); «Saltar ejercicio» sin tocar (CA-4)
- [ ] Correr `spec139Rutinas`, `spec134ArreglosEntrenos` y `spec261*` antes y después
- [ ] `utils/progresionSugerida.js`: `textoSeriesSugerencia`, `filasDeSugerencia`, `todasSugerenciaSinTocar` (CA-5, CA-6, CA-8)
- [ ] `LiveModeModal.jsx`: prop, ref, rama de preparación, `AvisoSugerencia`, «Usar lo de la última vez» (con `filasPlanRef.current = null`), sin «Subir a…» con sugerencia y pregunta «¿Hiciste la sugerencia tal cual?» (CA-4 a CA-8, CA-10)
- [ ] Reanudar desde borrador con las filas de la sugerencia sin tocar: aviso y pregunta (CA-12)
- [ ] Tests de 273b en `__tests__/spec273.test.js`
- [ ] Revisión visual en la web a 320 px y con pantalla baja; en el emulador, que la barra inferior no tape el aviso
- [ ] `npm run gate` una vez al final (CA-11)
- [ ] Revisión del código de 273b y commit propio

## Cierre
- [ ] Evaluar TROUBLESHOOTING.md
- [ ] Actualizar MEMORY.md
