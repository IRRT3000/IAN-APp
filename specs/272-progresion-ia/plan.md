# Plan Spec 272

Parte de la 271 ya implementada. `gemini.js` (1675 líneas) solo con grep y rangos: se añaden una función nueva al final y dos entradas en listas existentes.

## 1. Contexto, prompt, esquema y validación (CA-1 a CA-4)
Archivo nuevo `src/utils/progresionIA.js`, puro, con el mismo patrón que `utils/explicacionProgreso.js`:
- `PREFIJO_PROGRESION_IA = '@fitness_tracker_progresion_ia_v1:'`, `MAX_PROGRESIONES_IA = 30`, `LARGO_PORQUE = 160`.
- `claveProgresionIA(nombre, fecha)`: `nombreParaClave(nombre)` (importado de `./explicacionProgreso`, `explicacionProgreso.js:41`) y fecha `YYYY-MM-DD`; null si falta algo.
- `firmaDecision(decision)`: reutiliza `firmaPuntos` (`explicacionProgreso.js:59`) sobre `[{ fecha: tipo, valor: … }]`, o un FNV propio sobre `JSON.stringify({ tipo, modo, series })`. Se elige lo segundo para no forzar el formato de puntos; se copia el bucle FNV de 6 líneas (nota en `tasks.md` como duplicado consciente; no se toca `firmaPuntos`).
- `construirContextoProgresion({ nombre, decision, sesiones, perfil })`: CA-1. `sesiones` son las válidas de `limpiarSesiones` (271); se toman las 3 últimas. Objetivo con `etiquetaObjetivo(perfil?.objetivo)` (`utils/textosObjetivo.js:13`) y `diasEntrenoSemana` entero 0–7 o null.
- `construirPromptProgresion(c)`: CA-2. Series en texto como `textoSerieProgreso` de la 268 («80 kg × 8», «peso corporal × 10», «40 s»), fechas con `fechaLegibleIA`. Importa `REGLA_NUMEROS_CON_CIFRAS`, `EJEMPLO_NUMEROS_CON_CIFRAS` y `REGLA_ORTOGRAFIA` de `./textoIA` (`textoIA.js:7`, `:10`).
- `ESQUEMA_PROGRESION_IA`: CA-3, congelado como `ESQUEMA_EXPLICACION_PROGRESO` (`explicacionProgreso.js:91`).
- `validarProgresionIA(json, contexto)`: CA-4, con `recortarTextoIA` (`textoIA.js:108`) y `humanizarFechasISO`. Pesos permitidos = los de las series sugeridas y de las sesiones del contexto; las cifras con «kg» se leen con una regex sobre «82,5 kg» o «82.5 kg».
- `esProgresionIAValida(valor)`: forma de lo guardado (`porque` texto 1–160, `firma` `/^[0-9a-z]{1,16}$/`, `creadoEn` número > 0).

## 2. Llamada a Gemini (CA-5)
`src/services/gemini.js`:
- `NIVEL_RAZONAMIENTO` (línea 607): añadir `progresion: 'low'`.
- `mensajeParaUsuario` (línea 838): añadir `'progresion'` a la lista de contextos de resumen.
- Al final, después de `explicarProgresoConGemini` (líneas 1651-1675), `redactarProgresionConGemini(contexto, opciones = {})` copiando su forma: valida el contexto, `obtenerApiKeyActiva()`, `ejecutarConFailover({ contexto: 'progresion', construirPeticion: () => ({ promptTexto, temperature: 0.3, nivelRazonamiento: NIVEL_RAZONAMIENTO.progresion, esquemaRespuesta: ESQUEMA_PROGRESION_IA }), interpretar: (json, modelo) => { const v = validarProgresionIA(json, contexto); if (!v) throw respuestaIncompleta('explicación de la sugerencia'); return { progresion: v, modeloUsado: modelo }; }, timeoutMs: opciones.timeoutMs ?? TIMEOUT_CONSEJO_MS })`.
- Import nuevo de `../utils/progresionIA` junto a los de la línea 33.

## 3. Caché y llamada única (CA-6, CA-7, CA-10)
Archivo nuevo `src/services/progresionIA.js`, copia reducida de `services/explicacionProgreso.js` (líneas 24-150):
- `leerProgresionIA(nombre, fecha, firma)`: nunca lanza; null si no valida o si la firma no coincide.
- `redactarProgresion({ nombre, decision, sesiones, perfil, pedir = redactarProgresionConGemini })`: mapa `enCurso` por clave + firma, `obtenerGeneracionDatos`/`esGeneracionActual` (`utils/generacionDatos`), cola propia para escribir y podar a 30 por `creadoEn`. Devuelve la entrada o null si se borraron los datos.
- `olvidarProgresionIAEnCurso()`.

`src/services/borrarTodo.js:67-73`: llamar a `olvidarProgresionIAEnCurso()` junto a `olvidarExplicacionProgresoEnCurso()`. El borrado del prefijo `@fitness_tracker_` (`borrarTodo.js:88`) ya quita la clave.

Respaldo: no se toca `services/respaldo.js`. Solo viajan las claves listadas en `CLAVES_EXACTAS` y `CLAVES_POR_PREFIJO` (`respaldo.js:192-206`), así que la clave nueva queda fuera sin hacer nada (CA-10).

## 4. Botón en la tarjeta (CA-8, CA-9, CA-11)
`src/components/entrenamientos/TarjetaProximaSesion.jsx` (de la 271):
- Prop nueva opcional `onIrAConfiguracion` (para el `BotonIA` sin clave); `ModalProgresoEjercicio` le pasa la suya (`onIrAConfiguracion`, ya llega al modal).
- Al cambiar la clave + firma, `leerProgresionIA` en un efecto con guarda `vigente`; estado `{ clave, entrada, fallo }`.
- `BotonIA` (`base/BotonIA`) con `texto="Explicar con IA"`, `etiquetaAccesible="Explicar con IA mi próxima sesión"` (empieza por el texto visible, regla de `spec108Nombres`), `variante="secundario"`, `apartado="entrenos"`, `ocupado` mientras pide; solo si `decision.tipo !== 'pocosDatos'` y no hay entrada.
- `pedir` como `ExplicacionProgreso.jsx:54-72`, pero en el `catch` pone `fallo: true` y `vibrarError()`, sin `mostrarAlerta`. Al lograrlo, `anunciar('Explicación lista')`.
- Render: porqué = `entrada?.porque ?? textoFijo.porque`; con entrada, la marca «Redactado con IA» (`T.caption`, `textMuted`); con `fallo`, la línea del CA-9. Título, series y pie no cambian (CA-11).
- Para el contexto, la tarjeta necesita las sesiones válidas: `decidirProgresion` (271) se amplía de forma aditiva para devolver también `sesiones` (las válidas); si se prefiere no tocar la salida, la tarjeta llama a `limpiarSesiones(sesionesDeEjercicio(…))`, ya exportadas. Se elige lo segundo: no cambia la salida de la 271 ni sus tests.

## 5. Tests
`__tests__/spec272.test.js`:
- CA-1: contexto con un perfil completo (nombre, fecha de nacimiento, peso): solo salen los campos permitidos (`Object.keys` exacto) y nada de «1RM», edad ni peso corporal; `pocosDatos` → null.
- CA-2: el prompt contiene «sugerencia», las prohibiciones, las cifras y «JSON»; no contiene «AAAA-MM-DD» del contexto sin humanizar.
- CA-3 y CA-5: `redactarProgresionConGemini` con `fetch` simulado (como `spec124IA`/`spec256`) envía `response_schema` y el contexto `progresion`.
- CA-4: rechaza «dolor», «Lesión», «1RM», «90 kg» si 90 no está; acepta «82,5 kg» si está; recorta a 160 por frase.
- CA-6 y CA-7: `redactarProgresion` con `pedir` falso: guarda, segunda lectura sin llamar, dos toques seguidos = una llamada, poda a 30, firma distinta → null, JSON dañado → null.
- CA-8 y CA-9: render de la tarjeta con clave falsa (`cargarApiKeyGemini` espiado, INC-040): sin entrada, botón; con `pedir` que lanza, la línea de fallo, ninguna llamada a `mostrarAlerta` y nada en AsyncStorage; con entrada guardada, la frase y «Redactado con IA» sin botón; abrir el modal no llama a `fetch`.
- CA-10: `avanzarGeneracionDatos` durante la llamada → no se guarda; `borrarTodosLosDatos` llama a `olvidarProgresionIAEnCurso`; `esClavePermitida('@fitness_tracker_progresion_ia_v1:press banca:2026-12-07')` es false.
- Al final, `npm run gate` una vez.

## Impacto en el resto de la app
| Qué se toca | Quién más lo usa (grep) | Qué podría romperse | Cómo se protege |
|---|---|---|---|
| `utils/progresionIA.js`, `services/progresionIA.js` (nuevos) | Nadie | — | Archivos nuevos. |
| `NIVEL_RAZONAMIENTO` (`gemini.js:607`) | `gemini.js` y `__tests__/spec256.test.js` | Un test que compare el objeto entero | Entrada nueva, aditiva. Antes de tocar, correr `spec256` y buscar con grep `toEqual(NIVEL_RAZONAMIENTO` o comparaciones del objeto; si existe, se actualiza solo esa línea. |
| `mensajeParaUsuario` (`gemini.js:838`) | `gemini.js` y `geminiFailover.test.js` | El texto de seguridad de los demás contextos | Solo se añade un contexto a la lista; los demás dan lo mismo. Correr `geminiFailover` antes y después. |
| `ejecutarConFailover` y `humanizarFechasEnRespuesta` | Todas las llamadas de IA | Nada: solo se llaman | Sin edición. |
| `explicacionProgreso.js`: `nombreParaClave` (`:41`) y `textoSerieProgreso` | Caché de «Explicar mi progreso», su validación en el respaldo y `construirPromptExplicacionProgreso` | Nada: `nombreParaClave` solo se importa | Export aditivo: `export` delante de `const textoSerieProgreso`, sin cambiar su cuerpo; su comportamiento, el de `construirPromptExplicacionProgreso`, la caché y su prefijo no cambian. Sus tests (`spec124IA`, `spec260`, `spec268`) siguen en verde sin tocarlos. |
| `borrarTodo.js:67-73` | `SeccionBorrarDatos` y 9 suites (`borrarTodo`, `borrarTodoEnCurso`, `spec114Configuracion`, `spec115Logica`, `spec118RecordatoriosHabito`, `spec120AvisoDescanso`, `spec123Areas`, `spec125Estado`, `spec145Pestanas`) | Que algún test cuente las funciones «olvidar» llamadas | Una línea aditiva. Correr `borrarTodo` y `borrarTodoEnCurso` antes y después. |
| `TarjetaProximaSesion.jsx` (de la 271) | `ModalProgresoEjercicio` y `spec271` | Que el texto fijo de la 271 deje de verse | El porqué fijo sigue siendo el valor por defecto; `spec271` no cambia y se corre antes y después. Sin clave, el `BotonIA` apagado no llama a nada. |
| `ModalProgresoEjercicio.jsx` | Las 10 suites listadas en el plan de la 271 | Un botón de IA más en el modal: consultas por rol «button» o por «Explicar» | El texto «Explicar con IA» y su nombre accesible «Explicar con IA mi próxima sesión» no empiezan como «Explicar mi progreso». Correr esas suites antes y después. |
| Guardas estáticas sobre `gemini.js` | `geminiFailover.test.js:67-69` (un solo bucle de modelos y una sola llamada a `ejecutarLlamadaGemini`), `spec256.test.js:83` (busca `export const NIVEL_RAZONAMIENTO`) | Una función que llame directo a `ejecutarLlamadaGemini` o que mueva `NIVEL_RAZONAMIENTO` | La función nueva pasa por `ejecutarConFailover` y `NIVEL_RAZONAMIENTO` solo gana una línea en su sitio. |
| Guardas estáticas de textos | `mensajesHonestos`, `sinRachas`, `spec108Nombres`, `accesibilidadEstatica` | Textos con «(s)», «racha», nombres accesibles que no empiezan por el texto visible o `accessibilityState` | Textos revisados contra esas reglas; correr esas suites al final dentro del `gate`. |
| Respaldo | — | — | Sin claves nuevas en el respaldo. |

## Riesgos
- **La IA contradice la tarjeta.** Mitigado: el prompt no deja cambiar la decisión, el validador rechaza pesos que no están en los datos y el título siempre es el de la regla.
- **Cuota futura.** Ya hay caché por ejercicio y última sesión y una sola llamada por toque, como pide la propuesta.
- **Respuestas que siempre fallan el validador** (por ejemplo, la IA escribe «72 kg» redondeando): se ve el texto fijo. Mirar en una prueba real con clave si pasa a menudo; no hay clave en este entorno, así que se prueba con Jest.
- **Faltas de acentos** (queja de Andrés): pasa por la misma red `conTildes` de `ejecutarConFailover` (Spec 264).

## Correcciones tras la revisión

- **BLOQUEANTE (textoSerieProgreso):** se exporta con un cambio aditivo de una línea en `src/utils/explicacionProgreso.js` (`export` delante del `const textoSerieProgreso`), sin cambiar su cuerpo. Se añade a la tabla de impacto: `explicacionProgreso.js` pasa de «sin edición» a «export aditivo de un helper; su comportamiento y el de `construirPromptExplicacionProgreso` no cambian». Los tests existentes de explicacionProgreso deben seguir en verde sin tocarlos.
- `diasEntrenoSemana` sale de `perfil.diasEntrenoSemana` (null si falta).
- La `firma` de la caché incluye, además de tipo, modo y series sugeridas, las series (peso, reps o segundos) de las 3 sesiones del contexto, para que editar una sesión anterior invalide la frase.
- El prompt exige escribir los pesos como «N kg» (con espacio), y el validador normaliza «Nkg», «N kilos» y rechaza «lb». La prohibición de hablar de subir peso cuando la decisión no es subir peso se comprueba también en el validador (rechaza «sube»/«subir» junto a «kg» si el tipo no es `subirPeso`); si resulta ambiguo, se anota como riesgo en tasks.md.
- El test de CA-9 simula el módulo `../services/gemini` (jest.mock) para que `redactarProgresionConGemini` lance, en vez de pasar `pedir` a la tarjeta.
- La tarjeta usa `limpiarSesiones(...).validas`.
- tasks.md: añadir «actualizar MEMORY.md» y «evaluar TROUBLESHOOTING.md».
