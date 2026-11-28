# Plan 079: Consejo diario con IA

## Archivos
| Archivo | Cambio |
|---|---|
| `src/utils/consejoDiario.js` (nuevo, puro) | `construirContextoConsejo`, `construirPromptConsejo`, `ESQUEMA_CONSEJO`, `validarConsejo`, `ACCIONES_CONSEJO` (texto del botón por acción). |
| `src/services/gemini.js` (más de 500 líneas: rangos) | `ejecutarLlamadaGemini` acepta `esquemaRespuesta` y lo pone en `generationConfig.response_schema`. `ejecutarConFailover` lo pasa desde `peticion`. Nueva `pedirConsejoDelDiaConGemini(contexto, opciones)` con `contexto: 'consejo'` y `NIVEL_RAZONAMIENTO.consejo = 'low'`. |
| `src/services/consejoDiario.js` (nuevo) | `obtenerConsejoDelDia({ fechaHoy, contexto })`: caché, clave, llamada única y fallo en memoria. |
| `src/utils/useConsejoDelDia.js` (nuevo) | Hook: al tener los datos cargados, pide el consejo una vez por `fechaHoy`. |
| `src/components/inicio/TarjetaConsejoDelDia.jsx` (nuevo) | La tarjeta. |
| `src/components/MenuBienvenida.jsx` | Monta la tarjeta y recibe `datosCargados`. |
| `App.js` | Pasa `datosCargados={datosEstudioCargados}` a Inicio. |
| `__tests__/consejoDiario.test.js` (nuevo) | CA-1 a CA-4. |

## Pasos
1. **Contexto puro (RF-4).** `construirContextoConsejo({ fechaHoy, resumenAnual, hoy, metas, perfil, hora })`:
   - Los 7 días previos se sacan con `obtenerFechaLocal(new Date(y, m, d - i))`, sin `toISOString`, a partir de `fechaHoy` separada con `split('-')`.
   - De cada entrada de `resumenAnual` se suman `hasWorkout`, `isRestDay`, `comidasCount`, `calorias`, `aguaMl` y `minutosEstudio`. Los días sin entrada cuentan como vacíos.
   - `hoy` llega como `{ ejercicios, kcal, proteinas, aguaMl, minutosEstudio }`.
   - `metas` llega como `{ kcal, proteinas, agua, diasSemana }`, cada una o `null`.
   - Del perfil solo se usa `objetivo`.
   - Devuelve números redondeados, sin texto del usuario.
2. **Prompt.** `construirPromptConsejo(contexto)`:
   - Pide el papel de «entrenador de hábitos sobrio».
   - Da los datos en líneas.
   - Las reglas: un solo consejo que cruce al menos dos áreas cuando los datos lo permitan; nada médico; sin emojis; en español neutro y en segunda persona; títulos de hasta 60 caracteres y consejo de hasta 240; elegir `accion` de la lista. No inventar datos. Si hay pocos datos, un consejo para empezar.
3. **Esquema (RF-5).** El objeto `ESQUEMA_CONSEJO` usa el formato OpenAPI de Gemini:
   - `type: 'OBJECT'`;
   - `properties`: `titulo` y `consejo` (`STRING`), `area` y `accion` (`STRING` con `enum`);
   - `required` las cuatro, con `propertyOrdering`.

   `validarConsejo(json)` devuelve `{ titulo, consejo, area, accion }` o `null`: recorta los textos con `slice` y exige que no estén vacíos y que los enums sean válidos.
4. **gemini.js.**
   - Añadir `esquemaRespuesta = null` a `ejecutarLlamadaGemini` y, si viene, `generationConfig.response_schema = esquemaRespuesta`.
   - En `ejecutarConFailover`, pasar `esquemaRespuesta: peticion.esquemaRespuesta ?? null`.
   - Nueva `pedirConsejoDelDiaConGemini(contexto, { entorno, timeoutMs })`: lee la clave con `obtenerApiKeyActiva`, llama con `temperature: 0.4`, el esquema y razonamiento `low`, e interpreta con `validarConsejo`. Si el JSON no es válido, lanza `respuestaIncompleta`.
   - Comprobar que `mensajeParaUsuario` tolera `contexto: 'consejo'` (si busca un texto por contexto, añadirlo).
   - Tiempo máximo de 30 s.
5. **Servicio (RF-2, RF-3).** `obtenerConsejoDelDia({ fechaHoy, contexto, pedir = pedirConsejoDelDiaConGemini })`:
   - Lee la caché y, si `fecha === fechaHoy` y el consejo valida, lo devuelve.
   - Si no hay clave (`cargarApiKeyGemini()` da `null`), devuelve `null`.
   - Si `fallidos.has(fechaHoy)`, devuelve `null`.
   - Si hay una promesa en curso para `fechaHoy`, devuelve esa misma.
   - Si no, llama dentro de un `try`: al acertar guarda `{ fecha, consejo, creadoEn }` y lo devuelve; al fallar añade la fecha a `fallidos` y devuelve `null`. No hace `console.error` con el error completo, solo un aviso corto sin detalles.
   - Exporta `__reiniciarConsejoParaTests`.
6. **Hook.** `useConsejoDelDia({ habilitado, fechaHoy, construir })`: un efecto que depende de `[habilitado, fechaHoy]`. Si está habilitado, llama a `obtenerConsejoDelDia` con `construir()` y hace `setConsejo` solo si sigue activo. Lee el contexto en un ref que se actualiza en un efecto, para no repetir la llamada cuando cambian los datos (en el render no se lee el ref).
7. **Tarjeta.** `TarjetaConsejoDelDia({ consejo, fechaHoy, onAguaSumada, manejadores })`:
   - `Tarjeta` con `EncabezadoSeccion` «Consejo del día», el título (`headline`) y el texto (`body`).
   - Un `Boton` secundario mediano con el texto de `ACCIONES_CONSEJO[accion]`.
   - El agua usa `useSumarVaso`; las demás acciones van a `manejadores`.
   - Sin consejo devuelve `null`.
8. **Inicio.**
   - El contexto se construye con `resumenAnual`, `ejercicios`, `kcal`, `proteinasHoy`, `agua.ml`, `minutos`, `metaKcal`, `metaProteinas`, `agua.meta`, `motivacion.meta` y `perfilUsuario.objetivo`.
   - Habilitado cuando `datosCargados && agua.cargado && motivacion.cargado`.
   - Va con `EntradaSuave` (`clave="inicio-consejo"`, índice 2), entre la acción y la semana. La semana y el mes pasan a los índices 3 y 4.
   - Los manejadores son `entreno: onIrAFitnessTracker`, `comida: () => onRegistrar?.('comida') ?? onIrANutricion`, `estudio: () => onRegistrar?.('estudio')` (o `onIrAEstudio`) y `semana: onIrAHeatmap`.
9. **Tests.** El `fetch` se simula con `global.fetch = jest.fn()`. El servicio se prueba con la `pedir` inyectada y también de punta a punta, con un `fetch` simulado y `cargarApiKeyGemini` espiado.
10. **Gate, emulador y capturas.**

## Riesgos
- **Algún modelo podría rechazar `response_schema`:** el error 400 sigue al failover y, en el peor caso, la tarjeta no sale. Es un fallo silencioso que se acepta.
- **Coste:** una llamada al día con razonamiento `low` y unos 1500 tokens.
- **Privacidad:** se envían agregados, sin nombre ni texto libre. La clave solo va en la cabecera `x-goog-api-key`, como en las demás llamadas.

## Cambios tras la revisión del plan (1 ronda, Sonnet)
1. **Llamada única (BLOQUEANTE).** Al entrar, `obtenerConsejoDelDia` guarda de forma síncrona la promesa de `fechaHoy` en un `Map`, antes de cualquier `await`. Caché, clave y llamada van dentro de esa promesa, que se borra del `Map` en el `finally`. Un test lanza dos llamadas sin `await` entre ellas y comprueba que hay un solo `fetch`.
2. **Orden.** Primero la clave y después la caché: sin clave da `null` aunque haya caché de hoy. Lo cubre un test.
3. **Sin datos no se pide.** No se pide consejo si `resumenAnual` no tiene ninguna entrada en los últimos 7 días ni hay nada registrado hoy. La condición sale en el contexto (`hayDatos`) y se prueba en el test del contexto. Así no se cachea un consejo hecho con ceros.
4. **Guardar aparte.** `setItem` va en su propio `try`: si falla, el consejo se devuelve igual. Una caché corrupta o un `getItem` que lanza cuentan como «sin caché». Los dos casos tienen test.
5. **Manejadores.** `if (onRegistrar) onRegistrar('comida'); else onIrANutricion?.();`, y lo mismo con estudio. CA-4 prueba cada acción.
6. **Más tests:**
   - el payload lleva `response_schema` con el esquema y no lo lleva sin él (comida);
   - el hook hace una sola llamada por fecha, no la repite cuando cambian los datos, sí al cambiar el día, y no llama si está deshabilitado;
   - con espía de `console.*`, ni la caché ni los logs contienen la clave;
   - la clave de la caché no está en la lista de claves del respaldo.

   No hay snapshots de `MenuBienvenida`: se comprobó con grep en la 078.
7. **Hook.** El estado es `{ fecha, consejo }` y se muestra solo si `fecha === fechaHoy`. No hay `setState` al inicio del efecto. El efecto que actualiza el ref se declara antes del que llama.
8. **Tiempo.** La llamada usa `timeoutMs` de 30 s por petición. El motor puede encadenar modelos hasta su presupuesto total, así que la tarjeta puede tardar en salir, y no importa porque no bloquea nada. Un 400 (esquema no admitido) se clasifica como no reintentable y pasa al siguiente modelo; se revisa en `clasificarFallo`.
9. **El momento del día.** El prompt pide no aludir a la hora («buenos días», «esta noche»), porque el consejo vale todo el día. La hora se manda solo como contexto.
10. **Fallo transitorio.** Si falla, no se reintenta hasta reabrir la app. Es una decisión asumida y se anota en la spec.
