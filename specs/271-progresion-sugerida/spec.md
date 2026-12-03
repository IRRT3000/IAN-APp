# Spec 271: «Mi próxima sesión», la sugerencia de progresión con una regla de la app

Primera de tres specs que reparten la propuesta «Mi próxima sesión» (`propuesta-progresion-ia.md`, aprobada por Ian):
- **271 (esta):** la regla local que decide y la tarjeta en «Ver progreso», con texto fijo y sin IA.
- **272:** la frase del porqué redactada con Gemini (solo al tocar un botón).
- **273:** «Usar en mi próxima sesión» y la precarga en Live Mode.

Cada una se implementa y se prueba sobre la anterior. Esta no llama a la IA ni cambia Live Mode.

## Por qué
Andrés (tester v2, 22 años, gimnasio 4–5 días): «Explicar mi progreso» le da un consejo genérico («Mantén la constancia… y cuida la técnica») y no le dice cuándo subir a 85 kg. Pide una IA que diga «la próxima vez sube a 85 kg» o «toca descarga».

Una sugerencia mala puede lesionar, así que la decisión no la toma la IA: la toma una función pura de la app, con topes y con una regla para menores. La IA, en la 272, solo redacta el porqué.

Ya existe una progresión más simple en Live Mode (Spec 083, `objetivoDeHoy` en `utils/objetivoSerie.js:31`, que sube 2,5 kg al llegar a 12 repeticiones). Esta spec no la cambia: la regla nueva vive en un archivo nuevo y solo se ve en «Ver progreso».

## Qué cambia
- En «Ver progreso» de un ejercicio de fuerza aparece la tarjeta «Mi próxima sesión», debajo del bloque de la gráfica y de «Explicar mi progreso», y encima de «Sesiones».
- La tarjeta muestra una de estas decisiones, con una frase fija del porqué:
  - **Subir peso:** «Próxima vez: 85 kg × 8, 8, 8».
  - **Subir repeticiones:** «Mantén 80 kg y busca 9 repeticiones en la primera serie» (o segundos en la plancha).
  - **Repetir:** «Repite 80 kg × 8» con «La última vez quedaste corto en la serie 3.»
  - **Descarga:** «Toca una sesión ligera: 3 series con 70 kg».
  - **Pocos datos:** «Necesito más sesiones para recomendarte» con «Llevas 2 de 3.»
- La tarjeta dice «Sugerencia» (nunca «plan») y lleva siempre el pie «Si sientes dolor, para y consulta a un profesional.»
- No cambia ningún dato guardado, no crea récords y no hace llamadas a la IA.

## La regla (función pura `decidirProgresion`)
1. **Sesiones válidas.** Por fecha, las series que cuentan para récords (sin calentamiento; la asistida a 0 kg), como ya hace `seriesDeRegistro`. Se ignoran las series fuera de rango (más de 500 kg, más de 100 repeticiones, más de 3600 segundos, o 0 repeticiones) y la sesión entera cuyo peso máximo pase del doble de la mediana de los pesos máximos de las otras sesiones, cuando esa mediana es de 20 kg o más. Una sesión sin series después de esto no cuenta.
2. **Modo.** «Tiempo» si `esEjercicioDeTiempo(nombre)` o todas las series de la última sesión son en segundos; «peso corporal» si la última sesión es de implemento «Corporal» o todas sus series van a 0 kg; si no, «carga».
3. **Objetivo.** Si el ejercicio está en alguna rutina guardada (la primera de la lista que lo tenga), sus series y repeticiones (o segundos). Si no, las series de trabajo de la última sesión y las repeticiones de su primera serie de trabajo. En carga, las series de trabajo son las que llevan el peso máximo de esa sesión; en peso corporal y tiempo, todas.
4. **Sesión completada.** Tiene al menos tantas series de trabajo como el objetivo y todas llegan a las repeticiones (o segundos) objetivo. Sin rutina, el objetivo de cada sesión son las repeticiones de su propia primera serie de trabajo.
5. **Orden de decisión:**
   - Menos de 3 sesiones válidas: **pocos datos**.
   - La última sesión tiene alguna serie asistida: **repetir**.
   - Solo en carga: estancamiento (`detectarEstancamiento` sobre las sesiones válidas) o, con 4 sesiones válidas o más, el peso máximo de las 4 últimas bajando estrictamente de una a la siguiente (3 bajadas; un empate no cuenta y con 3 sesiones nunca hay descarga por bajada): **descarga** con el 90 % del peso, redondeado hacia abajo al escalón del implemento, mismas series y repeticiones.
   - Las 2 últimas sesiones completadas (en carga, con el mismo peso): en carga, **subir peso** con el incremento de abajo; en peso corporal, **subir repeticiones** (+1 en cada serie); en tiempo, **subir repeticiones** (+5 s en cada serie).
   - Solo la última completada: **subir repeticiones** (+1 repetición, o +5 s, en la primera serie).
   - Si no: **repetir** el peso y el objetivo, nombrando la primera serie que quedó corta.
6. **Incremento de peso.** Escalón: 2,5 kg en «Barra», «Máquina», «Polea» o sin implemento; en «Mancuerna», 2 kg desde 10 kg y 1 kg por debajo. Tope: el 5 % del peso actual. El incremento es el menor de los dos, redondeado hacia abajo a 0,5 kg (en mancuerna, a 1 kg). Si queda por debajo de 0,5 kg (1 kg en mancuerna), se sugiere **subir repeticiones**.
7. **Topes de repeticiones.** En carga, nunca más de 15 repeticiones sugeridas por serie; si «subir repeticiones» pasaría de 15, se sugiere **repetir**. En peso corporal, 100; en tiempo, 3600 s.
8. **Menores y edad desconocida.** Si la persona es menor de 18 (`esMenorDeEdad`) o no se conoce su edad (sin alta completa o sin fecha de nacimiento válida), nunca **subir peso**: en su lugar, **subir repeticiones** (o **repetir** si pasa del tope). La descarga sí se permite (baja el peso).

## Criterios de aceptación
- CA-1: `decidirProgresion` (en `src/utils/progresionSugerida.js`, sin AsyncStorage, React ni `Date` salvo la fecha de referencia) devuelve `{ tipo, modo, series, basadaEn, motivo }`, con `tipo` de `'subirPeso' | 'subirReps' | 'repetir' | 'descarga' | 'pocosDatos'`, `modo` de `'carga' | 'corporal' | 'tiempo'`, `series` como lista de `{ peso, repeticiones }` (más `segundos: true` en tiempo; vacía en «pocos datos»), `basadaEn` con la fecha `YYYY-MM-DD` de la última sesión válida (null sin sesiones) y `motivo` con un código y sus cifras. No modifica sus entradas.
- CA-2: con menos de 3 sesiones válidas, `tipo` es `'pocosDatos'` y `motivo` dice cuántas hay y que hacen falta 3.
- CA-3 (sube): press banca con barra, 80 kg × 8, 8, 8 en las 2 últimas sesiones y 3 sesiones o más, adulto: `subirPeso` con 82,5 kg × 8 en 3 series. Con 40 kg el incremento es 2 kg (tope del 5 %). Con 9 kg en barra (tope 0,45 kg) es `subirReps`. Mancuerna de 20 kg: 21 kg (tope 1 kg); de 8 kg: `subirReps`. *Cambiado por la Spec 284 (CA-6): la penúltima puede tener menos peso que la última (al menos el 95 %), no solo el mismo.*
- CA-4 (repite y sube repeticiones): última sesión 80 × 8, 8, 6 con objetivo 8: `repetir` con 80 kg × 8 y `motivo` que nombra la serie 3. Solo la última completada: `subirReps` con 80 kg y 9 repeticiones en la primera serie y 8 en las demás. Si eso pasa de 15 repeticiones, `repetir`.
- CA-5 (descarga): 4 sesiones o más en carga, con las 3 últimas sin superar el mejor 1RM anterior (como `detectarEstancamiento`) o con el peso máximo de las 4 últimas sesiones bajando estrictamente de una a la siguiente (3 bajadas; con 3 sesiones o con un empate no hay descarga por bajada): `descarga` con el 90 % del peso redondeado hacia abajo al escalón (80 kg → 70 kg, porque 72 baja al escalón de 2,5; mancuerna de 20 kg → 18 kg), mismas series y repeticiones. La descarga gana a subir peso.
- CA-6 (peso corporal): dominadas a 0 kg, nunca `subirPeso` ni peso mayor que 0 en `series`; con las 2 últimas completadas, +1 repetición en cada serie. Nunca `descarga`.
- CA-7 (tiempo): plancha con series en segundos: `subirReps` suma 5 s, `series` lleva `segundos: true` y peso 0. Nunca `subirPeso` ni `descarga`.
- CA-8 (menores): con un perfil de 16 años, o sin fecha de nacimiento válida, o sin alta completa, en el caso del CA-3 sale `subirReps` y ningún peso sugerido supera el peso máximo de la última sesión. Con 18 años cumplidos el día de referencia, sale `subirPeso`.
- CA-9 (datos fuera de rango): una serie de 800 kg, otra de 150 repeticiones o una sesión con 200 kg cuando las demás rondan 80 kg no cuentan ni para decidir ni para el peso sugerido; si al quitarlas quedan menos de 3 sesiones, `pocosDatos`. `motivo` dice cuántas sesiones se ignoraron.
- CA-10 (rutina): si el ejercicio está en una rutina con 4 series de 10, el objetivo es ese (una sesión con 3 series de 10 no está completada). Un ítem sin `repeticiones` usa el objetivo sin rutina.
- CA-11: `textoProgresion(decision)` devuelve `{ titulo, porque }` fijos, con números por `formatearPesoSerie` y espacio duro antes de «kg» y «s»: por ejemplo «Próxima vez: 82,5 kg × 8, 8, 8», «Mantén 80 kg y busca 9 repeticiones en la primera serie», «Repite 80 kg × 8» con «La última vez quedaste corto en la serie 3.», «Toca una sesión ligera: 3 series con 70 kg» y «Necesito más sesiones para recomendarte» con «Llevas 2 de 3.». Ningún texto menciona el 1RM, lesiones, dolor (salvo el pie), medicamentos ni suplementos.
- CA-12: `ModalProgresoEjercicio` muestra `TarjetaProximaSesion` cuando el historial tiene al menos una sesión: encabezado «Mi próxima sesión» (`header`, nivel 3), etiqueta «Sugerencia», título, porqué y el pie «Si sientes dolor, para y consulta a un profesional.». Con el perfil de un menor o sin edad, si la regla lo limitó, una nota «Sumamos repeticiones antes que peso.». Colores, tamaños y espacios solo de `TOKENS`. A 320 px en la web no hay scroll horizontal.
- CA-13: abrir «Ver progreso» no hace ninguna llamada a Gemini ni escribe en AsyncStorage (solo lee las rutinas).
- CA-14: los tests existentes siguen en verde y no cambian, salvo una consulta que choque por un texto repetido (anotada en `tasks.md`) y los casos nuevos que se añadan (en especial `objetivoSerie`, `progresoEjercicioUI`, `spec124Modal`, `spec124IA`, `spec260`, `spec268`).

## Fuera de alcance
- La frase redactada con IA (Spec 272) y «Usar en mi próxima sesión» con Live Mode (Spec 273).
- Cambiar «Usar objetivo» o «Subir a X kg» de Live Mode (Specs 083 y 139) o el consejo de «Explicar mi progreso» (Spec 268, CA-7). Pueden decir cosas distintas a la tarjeta; se anota como riesgo.
- Cuotas, contador de análisis y cuentas (fase de cuentas).
- Usar comidas, sueño, ánimo o fotos en la decisión.
- Lastre en peso corporal, descarga en peso corporal o en tiempo, y periodización por semanas.
- Guardar la decisión: se calcula al abrir.
