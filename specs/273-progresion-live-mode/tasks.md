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
- [x] Caracterización ampliada de `LiveModeModal` sin `sugerencia`, en verde ANTES de tocarlo: apertura sin rutina, con rutina y con «lo de la última vez»; rutina con «Subir a X kg»; terminar con copias sin tocar (Spec 134); «Saltar ejercicio» sin tocar (CA-4)
- [x] Correr `spec139Rutinas`, `spec134ArreglosEntrenos` y `spec261*` antes y después
- [x] `utils/progresionSugerida.js`: `textoSeriesSugerencia`, `filasDeSugerencia`, `todasSugerenciaSinTocar` (CA-5, CA-6, CA-8)
- [x] `LiveModeModal.jsx`: prop, ref, rama de preparación, `AvisoSugerencia`, «Usar lo de la última vez» (con `filasPlanRef.current = null`), sin «Subir a…» con sugerencia y pregunta «¿Hiciste la sugerencia tal cual?» (CA-4 a CA-8, CA-10)
- [x] Reanudar desde borrador con las filas de la sugerencia sin tocar: aviso y pregunta (CA-12)
- [x] Tests de 273b en `__tests__/spec273LiveMode.test.js`
- [ ] Revisión visual en la web a 320 px y con pantalla baja; en el emulador, que la barra inferior no tape el aviso
- [ ] `npm run gate` una vez al final (CA-11)
- [ ] Revisión del código de 273b y commit propio

### Hecho en 273b y desviaciones
- Orden seguido: 1) `__tests__/spec273Caracterizacion.test.js` (11 tests, sin la prop `sugerencia`) escrito y en verde con `LiveModeModal` sin tocar, junto con `spec139Rutinas`, `spec134ArreglosEntrenos`, `spec261` y `spec273`; 2) cambio de `LiveModeModal`; 3) las mismas suites otra vez en verde sin cambiar ninguna expectativa.
- Desviación: la caracterización y los tests de 273b van en archivos nuevos (`spec273Caracterizacion.test.js`, `spec273LiveMode.test.js`) y no en `spec273.test.js`, porque ese archivo sustituye `LiveModeModal` por un doble para todo el módulo (CA-9). Sin snapshots (aserciones explícitas), así que no se regenera ninguno.
- Caracterización: fija que el mensaje de la pregunta de copias toma los valores de la primera copia (fila 2), no los de la última fila.
- `utils/progresionSugerida.js`: `textoSeriesSugerencia` (con pesos distintos, «80 kg × 8, 77,5 kg × 7»), `filasDeSugerencia`, `todasSugerenciaSinTocar` y, para CA-12, `filasSonSugerencia(filas, entrada)` (todas `esCopiaSinTocar` y mismo peso y repeticiones que `filasDeSugerencia`). Importa `esCopiaSinTocar` de `copiaSerie`.
- `LiveModeModal`: prop `sugerencia = null`, `sugerenciaRef` (mismo patrón que `ultimaVistaRef`, antes del efecto de preparación) y estado `sugerenciaCargada`. En el efecto, `sugerenciaUsable` (fuera del plan y de superserie); rama nueva entre la del borrador y la de `itemRutina`; la rama del borrador fija el aviso con `filasSonSugerencia` (CA-12). Un solo `setSugerenciaCargada(conSugerencia)` al final de las ramas en lugar de uno por rama. Dependencias del efecto sin cambios.
- Desviación (eslint): no se añadió `eslint-disable-next-line react-hooks/set-state-in-effect` a `setSugerenciaCargada`: eslint lo marca como directiva sin uso (la regla solo informa del primer `setState` del efecto, que ya lleva la suya). eslint limpio.
- Pregunta nueva (CA-8): título «¿Hiciste la sugerencia tal cual?», mensaje «Las series las puso la app y no marcaste ninguna como hecha.» (el spec no fijaba el mensaje), botones «Cancelar» (suelta el candado y persiste el borrador) y «Sí, guardar» (`seguirTrasCopias`). Va antes de `avisoCopiasAlGuardar` y solo con `sugerenciaCargada`.
- `usarUltimaVez`: `filasPlanRef.current = null`, `repetirUltimaSesion()` y quita el aviso. Sin última vez, el aviso sale sin el botón.
- `AvisoSugerencia.jsx` nuevo (tokens, `Boton` secundario con icono `rotate-ccw`), dentro del scroll y justo encima de la tabla.
- Limitación conocida (no cubierta por el plan): con `modo: 'corporal'` en un ejercicio cuyo implemento no es «Corporal» (todas las series a 0 kg con barra), las filas de la sugerencia van sin peso y `copiaAuto`; al guardar sin tocarlas, la regla de la Spec 139 las vacía y sale el error de «al menos 1 serie» en vez de la pregunta. Pendiente de decidir.
- Tests corridos: `spec273LiveMode` (22), `spec273Caracterizacion` (11) y 77 suites relacionadas (las que usan `LiveModeModal`, `EntrenamientosView`, `progresionSugerida` o `copiaSerie`, y guardas estáticas): 1790 tests en verde; además las 70 suites con guardas estáticas sobre el código (2167 tests) en verde. 0 snapshots cambiados. `npm run gate` y la revisión visual quedan pendientes.

## Cierre
- [ ] Evaluar TROUBLESHOOTING.md
- [ ] Actualizar MEMORY.md
