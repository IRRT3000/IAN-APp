# Spec 260: progreso y récords con peso corporal y por tiempo

## Por qué
Ronda de testers del 2026-12-02 (Andrés, Mariana):
- Dominadas y fondos (peso corporal, 0 kg) no tienen gráfica: «Sin datos de peso para esta métrica».
- Con ejercicios de peso corporal nunca hay récord: Mariana hizo 16 sentadillas (antes 15) y la tarjeta dijo «Sin récords hoy» mientras la IA decía que mejoró.
- La plancha se anota en «Peso (kg)» y «Reps», no en segundos.

## Qué cambia
- Las planchas isométricas del catálogo (y cualquier ejercicio cuyo nombre empiece por «Plancha» o diga «isométric») se anotan en segundos: sus filas nuevas nacen en segundos, como las del plan «Empiezo de cero».
- En «Ver progreso», un ejercicio con peso corporal tiene la métrica «Repeticiones» (mejor serie del día) y uno por tiempo la métrica «Tiempo» (serie más larga), con su gráfica y su ficha de récord.
- Un día con más repeticiones (peso corporal) o más segundos que cualquier día anterior es récord.

## Criterios de aceptación
- CA-1: el catálogo marca `medida: 'segundos'` en «Plancha isométrica abdominal» y «Plancha lateral isométrica»; `esEjercicioDeTiempo(nombre)` es true para ellos y para nombres que empiezan por «plancha» o contienen «isometric» (sin tildes ni mayúsculas).
- CA-2: en Live Mode, sin edición, sin borrador y sin rutina, la primera fila de un ejercicio de tiempo lleva `segundos: true`, y «Añadir serie» copia ese flag. En rutina, un ítem de un ejercicio de tiempo se prepara en segundos aunque el ítem no traiga `segundos`.
- CA-3: `resumirSeries` devuelve `maxReps` (máximo de repeticiones entre las series de repeticiones sin peso efectivo); `recordsEjercicio` añade `mejoresReps` y `mejorTiempo`.
- CA-4: `registroEsRecord` es true si el registro (sin peso) supera el `maxReps` o el `maxSegundos` de todos los días anteriores; los récords de peso no cambian.
- CA-5: `ModalProgresoEjercicio` ofrece «Repeticiones» y «Tiempo» cuando tienen datos (unidades «reps» y «s», no «kg»), y elige por defecto la primera con datos. «Explicar mi progreso» acepta esas métricas con su unidad.
- CA-6: los tests existentes siguen en verde.
