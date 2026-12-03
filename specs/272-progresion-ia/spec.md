# Spec 272: «Mi próxima sesión», el porqué redactado con IA

Segunda de tres specs de «Mi próxima sesión» (`propuesta-progresion-ia.md`). Parte de la 271: la tarjeta y la regla local ya existen y deciden. Esta spec solo añade una frase del porqué escrita por Gemini, pedida al tocar un botón.

## Por qué
Andrés quiere que la app le explique su progresión con sus datos («Llevas 3 sesiones completando 8 repeticiones con 80 kg»). La frase fija de la 271 es correcta pero seca. La IA puede redactarla mejor, pero sin decidir nada: si la IA falla, no hay conexión o responde algo raro, la tarjeta sigue igual con su texto fijo.

## Qué cambia
- En la tarjeta «Mi próxima sesión», cuando hay una decisión (no «pocos datos»), un botón de IA secundario «Explicar con IA».
- Al tocarlo, Gemini redacta una frase corta del porqué con las cifras de la decisión y de las últimas sesiones. La frase sustituye al porqué fijo y lleva la marca «Redactado con IA».
- La frase se guarda por ejercicio y por fecha de la última sesión: reabrir el progreso la muestra sin volver a llamar. Con una sesión nueva del ejercicio, o si cambia la decisión, vuelve el texto fijo y el botón.
- Si falla (sin conexión, sin respuesta, respuesta que no cumple el esquema o que no pasa los filtros), la tarjeta conserva el texto fijo y añade la línea «No se pudo redactar con IA. Te dejo la explicación de la app.». Sin diálogo de error.
- Sin clave de Gemini, el botón sale apagado como todos los de IA (Spec 115) y la tarjeta funciona igual.

## Criterios de aceptación
- CA-1: `construirContextoProgresion({ nombre, decision, sesiones, perfil })` (archivo nuevo `src/utils/progresionIA.js`, puro) devuelve el nombre visible del ejercicio, el tipo y el modo de la decisión, las series sugeridas, las 3 últimas sesiones válidas (fecha y como mucho 10 series de peso y repeticiones o segundos), el objetivo de la persona con `etiquetaObjetivo` y sus días de entreno por semana (o null). Nunca envía notas, nombre de la persona, fecha de nacimiento, edad, peso corporal, 1RM ni la clave. Con `tipo: 'pocosDatos'` devuelve null.
- CA-2: el prompt pide explicar en una o dos frases por qué la app sugiere esa decisión, sin cambiarla, con las cifras del contexto; dice «sugerencia» y nunca «plan»; prohíbe hablar de dolor, lesiones, salud, medicamentos o suplementos, del 1RM y de subir peso cuando la decisión no es «subir peso»; incluye `REGLA_NUMEROS_CON_CIFRAS` y `REGLA_ORTOGRAFIA`; fechas como «el domingo 29 de noviembre»; respuesta solo JSON.
- CA-3: el esquema es `{ porque: STRING }` obligatorio, en el formato de Gemini (`type: 'OBJECT'`, `required`, `propertyOrdering`), y la petición lo manda con `esquemaRespuesta`.
- CA-4: `validarProgresionIA(json, contexto)` devuelve `{ porque }` o null. Null si falta el campo, si queda vacío tras `recortarTextoIA` a 160 caracteres, si menciona «dolor», «lesión», «médic», «medicament», «suplement» o «1RM» (sin tildes ni mayúsculas), o si nombra una cifra seguida de «kg» que no está entre los pesos del contexto. Pasa por `humanizarFechasISO`.
- CA-5: `redactarProgresionConGemini(contexto)` en `gemini.js` usa `ejecutarConFailover` con el contexto `'progresion'` (nivel de razonamiento `'low'`, `temperature` 0,3, tope `TIMEOUT_CONSEJO_MS`) y lanza si la respuesta no valida. Un fallo de seguridad da el mismo mensaje que los demás resúmenes.
- CA-6: caché en `@fitness_tracker_progresion_ia_v1:<ejercicio>:<AAAA-MM-DD>` (el nombre como `nombreParaClave` y la fecha de la última sesión), con `{ porque, firma, creadoEn }`; `firma` cambia si cambia el tipo o las series sugeridas. Leer con otra firma o con datos dañados da null y nunca lanza. Como mucho 30 entradas, quitando las de `creadoEn` más antiguo al guardar. Un segundo toque con la llamada en curso reutiliza la misma promesa.
- CA-7: abrir el progreso nunca llama a Gemini: solo lee la caché. Solo el toque en «Explicar con IA» llama, y una sola vez por toque.
- CA-8: con una frase guardada válida, la tarjeta muestra esa frase, la marca «Redactado con IA» y ningún botón de IA. Sin ella, el porqué fijo de la 271 y el botón.
- CA-9: si la llamada lanza (también por falta de red o por la validación del CA-4), se ve el porqué fijo y la línea «No se pudo redactar con IA. Te dejo la explicación de la app.», no se guarda nada y no hay `mostrarAlerta`. El botón vuelve a estar disponible.
- CA-10: «Borrar todo» olvida las llamadas en curso; una respuesta que llega después de borrar no se guarda ni se muestra (`esGeneracionActual`). La clave nueva no entra en el respaldo.
- CA-11: el título, la decisión, las series y el pie de la tarjeta nunca cambian por la IA: solo el porqué.
- CA-12: los tests existentes siguen en verde, incluidos `spec271`, `spec256`, `geminiFailover`, `borrarTodo` y `borrarTodoEnCurso`.

## Fuera de alcance
- Cuotas, contador de análisis o avisos de gasto (fase de cuentas). Por eso la caché es obligatoria desde ya.
- Que la IA cambie o matice la decisión.
- Llevar la frase en el respaldo (se puede volver a pedir).
- Usar una clave de servidor en vez de la clave propia (pedido de Andrés, otro tema).
- Live Mode (Spec 273).
