# Tareas Spec 260
- [x] esEjercicioDeTiempo por nombre (`src/utils/ejercicioDeTiempo.js`; el catálogo no cambia, según las correcciones del plan)
- [x] Live Mode: filas en segundos (primera fila sin rutina, filas de rutina, `conPeso` y `seriesEnUnidad`)
- [x] maxReps y récords sin peso
- [x] Métricas Repeticiones y Tiempo en Ver progreso
- [x] Explicar progreso con las métricas nuevas (y `SUFIJO_EXPLICACION_PROGRESO`)
- [x] Tests spec260

## Notas de la implementación
- Unidad del eje y del punto: la etiqueta «12 kg» del último punto y el texto leído («kilos») viven en `GraficaEjercicio.jsx` y `utils/graficaEjercicio.js` (`textoPunto`); para cumplir CA-5 («reps» y «s», no «kg») se añadió `unidadMetrica` ahí y los nombres «Repeticiones» y «Tiempo» en `NOMBRE_METRICA_PUNTO`.
- Fichas de récord: las tres de peso salen si hay datos de peso o si no hay ni reps ni tiempo (como antes); «Más repeticiones» y «Mejor tiempo» salen cuando tienen datos.
- `registroEsRecord` sin peso exige una marca anterior mayor que 0 (como el primer día, que no es récord): así 0 kg × 30 tras días con peso sigue sin ser récord (test existente de `progresoEjercicio.test.js`, CA-6).
- Test cambiado: `progresoEjercicioUI.test.js` «sin peso elige una métrica con datos o avisa» comprobaba el fallo que arregla CA-5 (dominadas con «Sin datos de peso»); ahora comprueba que elige «Repeticiones» y que el aviso sigue al tocar «1RM estimado».
- Snapshots: ninguno afectado (19 pasan sin regenerar).
- Web (build exportada + Playwright): «Plancha isométrica abdominal» en Live Mode da «Segundos de la serie 1» y, tras «Agregar serie», «Segundos de la serie 2»; «Ver progreso» de «Dominadas pronadas» marca «Repeticiones» con la gráfica y la ficha «12 reps».
- Pendiente fuera del plan: la lista «Sesiones» de «Ver progreso» muestra «0 kg × 12» en peso corporal, y en Live Mode la plancha fuera del plan sigue mostrando la columna de peso.
- Revisión de código (bloqueante): `seriesEnUnidad` vuelve a mirar solo `itemRutina?.segundos === true` (comentario de la Spec 126 intacto); las filas nuevas ya nacen con el flag y «Agregar serie» lo copia. Al editar una plancha vieja en reps, se guarda en reps (test en `spec260.test.js`).
