# Plan — Spec 139

1. **`utils/rutinas.js`.** `sanearRutinaEnCurso` conserva dos campos opcionales: `iniciadaEn` (entero > 0, ms) y
   `hechos` (array de hasta 12 objetos, `MAX_EJERCICIOS_RUTINA`, `{ ejercicio: texto, series: entero ≥ 0,
   volumen: número ≥ 0, record: bool }`; lo inválido se descarta). Los dos solo salen en la copia si existen (sin
   `undefined`). Nueva función pura `sumarHecho(hechos, entrada)`: acumula por nombre normalizado (las superseries
   tienen un paso por ronda), suma series y volumen y hace OR de `record`. Nueva función pura `resumenRutina(rc, ahora)` →
   `{ nombre, minutos|null, ejercicios, series, volumen, records: [nombres] }`; `minutos` es null si falta
   `iniciadaEn` o pasan más de 300 minutos.
2. **`EntrenamientosView.jsx`.**
   - `empezarRutina`: `iniciadaEn: Date.now()` y `hechos: []` dentro del objeto que se pasa a
     `sanearRutinaEnCurso` (va en el borrador, así se reanuda con el tiempo bueno).
   - `manejarTerminarLiveMode` (rama sin edición): tras `comprobarRecord`, añade a `hechos` el ejercicio con sus
     series y su volumen (`seriesDeRegistro` sobre lo guardado, misma cuenta que el resumen del día). Se usa el
     retorno de `comprobarRecord` también en el último paso. En el paso intermedio `avanzarRutina(fecha, rc)` recibe
     la rutina con `hechos` ya al día como parámetro (no la lee del closure). En el último, calcula `resumenRutina`,
     y, solo si `fechaConsolidacion` es hoy, lo guarda con `guardarResumenRutina` y lo pone en estado; `anunciar` con el texto del resumen.
   - Arriba de la lista (junto a las franjas de récord) muestra `TarjetaResumenRutina` si
     `resumen.fecha === hoyDinamico && fechaSeleccionada === hoyDinamico` (así se va sola a medianoche). El `ListFooterComponent` no pinta `TarjetaAnalisisSesion` mientras se ve.
3. **`services/resumenRutina.js`** (nuevo): `leer/guardar/borrarResumenRutina` con la clave
   `@fitness_tracker_resumen_rutina_v1` (`{ fecha, ...resumen }`), sin lanzar y con escrituras esperadas (sin cola en
   segundo plano). «Borrar todo» la borra por el prefijo. **No se respalda**: es del mismo día y `respaldo.js` es
   lista cerrada. Se lee al montar Entrenos; si la fecha no es hoy, se borra.
4. **`components/entrenamientos/TarjetaResumenRutina.jsx`** (nuevo): `Tarjeta` con encabezado «Rutina terminada»,
   el nombre, una `FilaMetricas` (Tiempo, Ejercicios, Series, Volumen), la línea de récords y, dentro,
   `TarjetaAnalisisSesion` con los mismos props que el pie. Botón «Cerrar». Tokens existentes, nada nuevo de diseño.
5. **`LiveModeModal.jsx`** (efecto de filas): la rama `itemRutina?.plan === true` pasa a valer para cualquier
   `itemRutina` (se borra la rama de filas vacías). Si no es del plan, cada fila lleva `copiaAuto: true`.
   `filasPlanRef` guarda las filas en los dos casos y `saltarEjercicio` compara con ellas sin mirar si es del plan
   (comparando solo peso y reps). En las demás ramas `filasPlanRef.current = null`. `avisoSubirPeso` deja de exigir
   `plan === true`. El plan no cambia (sin `copiaAuto`). Tras reanudar un borrador, `copiaAuto` se pierde (lo descarta
   el borrador) y no habrá aviso: aceptado.
   **Filas sin peso:** en un ejercicio con peso sin historial (CA-3), al preparar el guardado una fila con
   `copiaAuto` sin tocar y sin peso cuenta como vacía (no se guarda ni da error). Así hacer 2 de 3 series guarda 2.
6. **Pruebas** `__tests__/spec139Rutinas.test.js`: funciones puras (`sanearRutinaEnCurso` con los campos nuevos,
   `resumenRutina`), render de Live Mode con una rutina (CA-1 a CA-6) y de Entrenos terminando una rutina (CA-7 a CA-10).
   Casos: superserie (ejercicios distintos, no pasos), volumen 0 en corporal y segundos, récord de un paso intermedio
   y del último, saltar el último descarta el resumen.
   Ajustar las pruebas que esperaban filas vacías o «Repetir la última vez» / «Usar objetivo» en rutina:
   `rutinaLiveMode.test.js`, `spec120SeriesRapidas.test.js`, `objetivoSerie.test.js`, y lo que salga de un grep de
   «vacías» en `spec121Superserie` y `spec134ArreglosEntrenos`.

**Notas de la revisión del plan (no bloquean):** la regla de «fila vacía» se aplica a `seriesAGuardar` antes de
`prepararSeriesParaGuardar` y `avisoCopiasAlGuardar`, y solo en ejercicios con peso (en corporal y segundos una fila
de solo reps es válida). Una fila marcada como hecha y sin peso sigue dando error (caso de prueba).

**Notas de la revisión del código:** el borrador conserva `copiaAuto: true` al guardar y al leer, así la regla de
fila vacía sigue valiendo tras reanudar (CA-13). La regla de fila vacía también descarta, fuera de rutina, una copia de
«Agregar serie» sin tocar y sin peso (copiada de una fila que solo tenía reps): no se guarda ni da error. Al terminar
la rutina hoy, el récord no se anuncia aparte (va en el anuncio del resumen) y el resumen se guarda tras el refresco
de la lista, sin bloquearlo.
