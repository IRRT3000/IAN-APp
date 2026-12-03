# Spec 275: una sola sugerencia por ejercicio, y Live Mode y progreso que dicen lo mismo

## Por qué
Ronda de testers del 2026-12-02, ronda 3 (`testers/ronda-20261202/hallazgos.json`). Todo cae en la sesión en vivo y en «Ver progreso» de un ejercicio.
- **R3-3 (molesto, Andrés y Diego):** con banca 70 × 8, 8, 8, «Mi próxima sesión» (regla de la Spec 271) dice «Mantén 70 kg y busca 9 en la primera serie», y el «Objetivo de hoy» de Live Mode (regla de la Spec 083, `objetivoDeHoy`) dice «70 × 9 · 70 × 9 · 70 × 9». Son dos reglas distintas para el mismo ejercicio, con botones parecidos («Usar en mi próxima sesión» y «Usar objetivo»).
- **R3-1 (molesto, pendiente de la 273b):** con un ejercicio que la regla trata como peso corporal (todas las series a 0 kg) pero cuyo implemento no es «Corporal» (por ejemplo, con barra), la sugerencia se precarga con el peso vacío. Al terminar sin tocar, la regla de la Spec 139 vacía esas filas y sale «al menos 1 serie» en vez de «¿Hiciste la sugerencia tal cual?». Decisión conservadora ya tomada: precargar 0 kg.
- **R3-4 (menor, Andrés y Nico):** con la sugerencia cargada, «Usar lo de la última vez» pisa sin preguntar lo que la persona ya cambió y no hay forma de volver a la sugerencia: desaparecen el aviso y la línea del objetivo.
- **R3-8 (menor, Andrés):** tras hacer banca en la rutina, «Empezar ejercicio» → banca el mismo día dice «La última vez · jueves 10 de diciembre» cuando fue hoy.
- **R3-20 (menor, Nico):** en la plancha, escribir «1:30» en «Seg» guarda 130 s (se quitan los dos puntos), y los botones de ajuste dicen «−1 rep / +1 rep».
- **R3-10 (menor, Andrés; verificado):** en la gráfica de progreso, la primera y la última fecha («30/11», «10/12») van pegadas a los bordes y no debajo de su punto (33 px de desvío medido a 412 px). Causa en `GraficaEjercicio.jsx:89-90` y estilos `fechaInicial`/`fechaFinal`.

## Qué cambia
1. **Una sola regla.** Cuando la regla de «Mi próxima sesión» tiene decisión (3 sesiones o más) y se basa en la misma última sesión que ve Live Mode, el «Objetivo de hoy» de Live Mode sale de esa decisión: mismas series, mismo peso, y como explicación el «porqué» de la tarjeta. «Usar objetivo» carga exactamente esas series. Con menos de 3 sesiones, todo sigue como hoy (Spec 083). Si la decisión es repetir, no hay «Objetivo de hoy» (sería igual a la última vez); en una sesión ligera, sale como objetivo sin «Subir a X kg».
2. **Peso corporal con barra.** Si la sugerencia es de peso corporal y el ejercicio tiene columna de peso, cada fila se precarga con «0».
3. **Volver a la sugerencia.** «Usar lo de la última vez» pregunta antes si la persona ya cambió alguna fila. Tras cargarla, el aviso se queda con el texto «Cargaste las series de la última vez.» y el botón «Volver a la sugerencia», que deja otra vez las filas de la sugerencia.
4. **Hoy es «hoy».** La tarjeta «La última vez» dice «La última vez · hoy» y «Repetir las 3 series de hoy» cuando la sesión es de hoy.
5. **Segundos bien escritos.** En una fila en segundos, «1:30» se entiende como 90 s; los botones de ajuste dicen «−5 s / +5 s» y suman o restan 5 segundos.
6. **Fechas bajo su punto.** Todas las fechas de la gráfica se centran bajo su punto; solo si se salieran del borde, se recortan dentro.

## Criterios de aceptación
- CA-1 (R3-3): función pura `objetivoDesdeProgresion(decision, ultimaSesion)` en `src/utils/progresionSugerida.js`. Devuelve `undefined` si no hay decisión, si es `pocosDatos` o si `decision.basadaEn !== ultimaSesion?.fecha` (el llamador usa entonces la Spec 083). Devuelve `null` con `repetir`. Con `subirPeso` devuelve `{ tipo: 'peso', series, explicacion }`; con `subirReps`, `{ tipo: 'reps', … }`; con `descarga`, `{ tipo: 'descarga', … }`. `series` son las de la decisión (`{ peso, repeticiones }`) y `explicacion` es `textoProgresion(decision).porque`.
- CA-2 (R3-3): `EntrenamientosView` calcula la decisión con `decidirProgresion({ entrenamientos: fuenteLiveMode, nombre: nombreActivo, rutinas, menor: tratarComoMenor(perfilUsuario) })` (las rutinas se leen con `cargarRutinas` al montar y cada vez que Live Mode se abre) y pasa a `LiveModeModal` la prop opcional nueva `objetivoProgresion` con `objetivoDesdeProgresion(decision, ultimaSesion)`. En edición o en días pasados no la pasa (queda `undefined`).
- CA-3 (R3-3): en `LiveModeModal`, si `objetivoProgresion !== undefined` el objetivo es ese (también `null`); si es `undefined`, `objetivoDeHoy(ultimaVista)` como hoy. Con banca 60, 65, 67,5 y 70 × 8, 8, 8 (adulto con alta completa), la tarjeta «La última vez» muestra «Objetivo de hoy: 70 × 9 · 70 × 8 · 70 × 8 kg» y la explicación «Completaste todas las series la última vez.», y «Usar objetivo» carga 70/9, 70/8, 70/8. «Subir a X kg» solo sale con `tipo: 'peso'`.
- CA-4 (R3-3): `TarjetaUltimaSesion` usa `objetivo.explicacion` si existe; si no, `explicacionObjetivo` como hoy.
- CA-5 (R3-1): `filasDeSugerencia(entrada, { conPeso = false } = {})` pone `peso: '0'` en `modo: 'corporal'` cuando `conPeso` es true (en carga, el peso con coma como hoy; en tiempo, vacío). `filasSonSugerencia` acepta la misma opción. Live Mode pasa `{ conPeso: !corporal }`. Con press de banca con barra y sugerencia corporal de 3 × 12, terminar sin tocar abre «¿Hiciste la sugerencia tal cual?», y «Sí, guardar» guarda 3 series de 0 kg × 12.
- CA-6 (R3-4): «Usar lo de la última vez», si las filas ya no son las que la app cargó (peso, repeticiones o número de filas distintos), pregunta «¿Cambiar tus series por las de la última vez?» con «Cancelar» (nada cambia) y «Cambiar» (carga como hoy). Sin filas tocadas, carga sin preguntar.
- CA-7 (R3-4): tras cargar lo de la última vez desde la sugerencia, el aviso (`testID="aviso-sugerencia"`) sigue a la vista con «Cargaste las series de la última vez.» y el botón «Volver a la sugerencia». Ese botón deja las filas de `filasDeSugerencia` (con la opción del CA-5), guarda el borrador, vuelve al aviso de la Spec 273 y anuncia «Sugerencia cargada». Si las filas se tocaron, pregunta igual que el CA-6 («¿Cambiar tus series por la sugerencia?»).
- CA-8 (R3-8): en `TarjetaUltimaSesion`, con `ultimaSesion.fecha === obtenerFechaLocal()` el título es «La última vez · hoy» y `etiquetaRepetir` da «Repetir las N series de hoy» («Repetir la serie de hoy» con una). Con otra fecha, igual que hoy.
- CA-9 (R3-20): nueva función pura `segundosDesdeMinutos(texto)` en `src/utils/entradaNumerica.js`: «1:30» → «90», «0:45» → «45», «2:00» → «120»; «1:75», «:30», «1:3» o texto sin «:» → null. En `actualizarCampoSerie`, en una fila en segundos, si el texto tiene «:» y `segundosDesdeMinutos` no da null, se guarda ese valor; si da null, el campo no cambia.
- CA-10 (R3-20): `BotonesAjusteSerie` acepta `segundos` (por defecto false); con él los textos son «−5 s»/«+5 s» y las etiquetas «−5 s: restar a la serie N»/«+5 s: sumar a la serie N». `ajustarCampo` usa un paso de 5 en filas en segundos y lo anuncia en segundos. Las acciones del lector de pantalla del campo dicen «Sumar 5 s»/«Restar 5 s». En filas de repeticiones, todo igual que hoy.
- CA-11 (R3-10): en `GraficaEjercicio`, la posición de cada fecha es `left = recortar(xDe(i) − anchoFecha / 2, 0, anchoUtil − anchoFecha)` con `textAlign: 'center'`, también en la primera y la última. Con 4 puntos a 412 px, el centro de cada fecha coincide con el de su punto (±1 px). Con muchos puntos, la primera y la última no se salen del borde.
- CA-12: los tests existentes siguen en verde; los que fijan textos que cambian a propósito se anotan en `tasks.md`.

## Etapas
- **275a** (sin tocar `LiveModeModal`): CA-1, CA-2 (la prop viaja pero Live Mode aún no la usa), CA-4, CA-8, CA-9 (solo la función pura), CA-10 (solo `BotonesAjusteSerie`) y CA-11.
- **275b** (Live Mode): CA-3, CA-5, CA-6, CA-7 y el uso de CA-9 y CA-10 en `LiveModeModal`.
- CA-12 al cerrar cada etapa.

## Fuera de alcance
- Proponer subir peso a quien ya sube cada sesión (R3-7: la regla funciona como dice la Spec 271; propuesta para Ian).
- Unificar los botones «Usar en mi próxima sesión» y «Usar objetivo» en uno.
- Validar segundos por encima de 200 (el tope de repeticiones de la Spec 105a sigue igual).
