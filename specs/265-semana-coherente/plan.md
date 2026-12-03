# Plan Spec 265

Archivos que se tocan: `src/utils/constancia.js`, `src/utils/explicacionSemana.js`, `src/services/constancia.js`, `src/components/MenuBienvenida.jsx` (más de 500 líneas: solo con grep y rangos) y el test nuevo `__tests__/spec265.test.js`. No se tocan `services/gemini.js`, `TarjetaSemanaPasada.jsx` ni el esquema de la respuesta.

## 1. `src/utils/constancia.js` — datos de la semana (CA-3, CA-5, CA-6)
- `datosSemanaPasada` (`constancia.js:347`): tres parámetros nuevos y opcionales, `metaAgua = null`, `entrenamientos = null` (historial completo, para los récords) y `metaDiasEstudio = null` (la meta en días cuando la meta semanal cuenta estudio). Sin ellos, todo sigue como hoy.
- Peso (`constancia.js:373-379`): el objeto `peso` añade `primerKg: enSemana[0].pesoKg` y `ultimoKg: enSemana[enSemana.length - 1].pesoKg` (los pesajes reales que ya trae `serieTendencia`, `tendenciaPeso.js:63`).
- Agregados nuevos sobre las 7 `fechas` de la semana (junto a `estudioMin`, `constancia.js:381`):
  - `sueno`: días con `Number(suenoHoras) > 0`; `{ media: redondeo a 0,1, dias }` o `null`.
  - `animo`: días con `Number.isInteger(animo)` entre 1 y 5; `{ media: Math.round(media), dias }` o `null`.
  - `agua`: días con `aguaMl > 0`; `{ mediaMl: Math.round(media), meta: metaAgua > 0 ? Math.round(metaAgua) : null, dias }` o `null`.
  - `minutosCardio`: suma de `minutosCardio(resumen[f]?.entrenamientos)` (`utils/cardio.js:171`, se añade al import de la línea 16); `null` con 0.
  - `records`: si `entrenamientos` es una lista, número de registros de fuerza de la semana (los `resumen[f].entrenamientos` de las 7 fechas) para los que `registroEsRecord(entrenamientos, r, indice)` es verdadero, con `indice = indexarHistoriales(entrenamientos)` calculado una vez (`progresoEjercicio.js:181`; se añade al import de la línea 17). Sin lista, 0.
  - `metaEstudio`: si `metaDiasEstudio > 0`, `{ meta: metaDiasEstudio, dias }` con `dias` = fechas con `minutosEstudio > 0`; si no, `null`.
- El `return` (`constancia.js:389`) añade esos campos con spread de objeto nuevo (inmutable).

## 2. `src/utils/constancia.js` — tarjeta y sugerencia (CA-1, CA-2, CA-6)
- `lineasSemanaPasada` (`constancia.js:393-411`): tras «Activo N de M días», si `datos.metaEstudio?.dias > 0`, añadir «Estudiaste N de M días de tu meta» o, con `dias >= meta`, «Meta de estudio cumplida: N días con estudio» (`conNumero`, ya importado en la línea 14). El resto sigue en su orden y el tope de 3 (`MAX_DATOS_SEMANA`) se mantiene.
- `sugerenciaSemana` (`constancia.js:414-424`), con `posibles = datos.diasPosibles ?? 7`:
  - Línea 416: la de «prueba con 3 días» solo si además `datos.diasActivos < posibles`.
  - Línea 419: «Anotar cada comida…» solo si `datos.kcal.dias < datos.diasActivos`; si no, «Suma un tentempié al día para acercarte a tu meta de kcal.».
  - Tras la de «Buen ritmo» (línea 422) y antes de la última: si `datos.diasActivos >= posibles`, «Registraste todos los días posibles. Mantén ese ritmo esta semana.».
  - Los esperados de `spec116Logica.test.js:244, 250 y 273` no cambian (4 de 7, 1 de 7 y `kcal.dias` 4 < 5 días activos).

## 3. `src/utils/constancia.js` — firma guardada (CA-7)
- `sanearConstancia` (`constancia.js:461-463`): copiar también `firma` si es texto de hasta 120 caracteres (si no, no se copia). `esExplicacionSemanaValida` no cambia: una entrada sin firma sigue siendo válida (respaldo y saneo), solo que no se muestra.

## 4. `src/utils/explicacionSemana.js` — contexto, prompt y firma (CA-3 a CA-7)
- `construirContextoSemana(datos, objetivo, areas, opciones = {})` (`explicacionSemana.js:30-43`): cuarto parámetro `{ fisicoVisible = true }`. `peso` lleva `cambioKg`, `pesos`, `primerKg` y `ultimoKg`, y es `null` si `fisicoVisible` es falso. Añade `sueno`, `animo`, `agua`, `records`, `minutosCardio` y `metaEstudio` copiados de `datos` (objetos nuevos, solo números).
- `construirPromptExplicacionSemana` (`explicacionSemana.js:48-80`):
  - Línea 62: con `c.peso`, «- Peso: primer pesaje de la semana X kg y último Y kg (N pesajes). Cambio de la tendencia (la media suavizada de los pesajes): ±Z kg.»; sin `c.peso`, ninguna línea. Si `primerKg` o `ultimoKg` no son números (contexto armado a mano, como en `spec116Logica.test.js:330`), la línea lleva solo la tendencia, así ese esperado («-0,4 kg») no cambia.
  - Líneas nuevas, cada una solo con su área activa (`activa(...)`, línea 50) y con dato: «- Sueño medio: X h en N noches.», «- Ánimo medio: <ETIQUETAS_ANIMO[media-1] en minúscula> (N días).» (import de `utils/textosCheckin`), «- Agua: media de X ml al día en N días; meta Y ml.» (sin meta: «(sin meta)»), «- Récords de fuerza: N.» y «- Cardio: N minutos.» (ambas con `entreno`), «- Meta semanal: M días con estudio; la semana pasada hubo N.» (con `estudio` y `c.metaEstudio`). Cifras con `formatearDecimal`.
  - Reglas nuevas al final (8 y 9; las 6 y 7 no cambian de número porque `spec153NumerosCifras.test.js:21` busca la regla 6): «8. No hables de datos que no aparecen en la lista, ni para decir que faltan.» y, solo con `c.peso`, «9. El cambio de la tendencia se nombra "la tendencia de tu peso", nunca "tu peso"; para el peso real usa el primer y el último pesaje.».
- Función pura nueva `firmaExplicacionSemana(areas, fisicoVisible)`: `${Array.isArray(areas) ? areas.join(',') : 'todas'}|${fisicoVisible ? 'fisico' : 'sin-fisico'}`.

## 5. `src/services/constancia.js` — pedir y guardar con firma (CA-4, CA-7)
- `explicarSemana` (`services/constancia.js:72-91`): en la línea 78 leer a la vez `cargarAreas()` y `cargarPestanasOcultas()` (`services/preferenciaPestanas.js:24`, nunca lanza); `fisicoVisible = !ocultas.includes('fisico')`; pasar `{ fisicoVisible }` a `construirContextoSemana` y guardar `{ ...explicacion, firma: firmaExplicacionSemana(areas, fisicoVisible) }` (línea 81). La entrada devuelta lleva la firma, así que `fijarExplicacion` (`useConstancia.js:40`) la refleja sin cambios.
- `explicarSemana` no cambia de firma pública; `TarjetaSemanaPasada.jsx:51` sigue igual.

## 6. `src/components/MenuBienvenida.jsx` — datos y caché (CA-5, CA-6, CA-7)
- `useMemo` de `semanaPasada` (`MenuBienvenida.jsx:496-508`): pasar `metaAgua: agua.meta`, `entrenamientos` y `metaDiasEstudio: motivacion.cuenta === 'estudio' ? motivacion.meta : null`; añadirlos a las dependencias (línea 507).
- Importar `usePestanasOcultas` (`utils/usePestanasOcultas.js:13`) y `firmaExplicacionSemana`. En la línea 682, mostrar la explicación solo si `entrada?.firma === firmaExplicacionSemana(areas, !ocultas.includes('fisico'))`; si no, `null` (vuelve el botón).

## 7. Tests — `__tests__/spec265.test.js` (Jest, sin llamadas reales a Gemini)
- CA-1: `sugerenciaSemana` con 4 de 4, 2 de 2 y 7 de 7; nunca «sumar un día» ni «3 días».
- CA-2: media 2354 frente a 3010 con `kcal.dias` = `diasActivos` → tentempié; con `kcal.dias` menor → «Anotar cada comida».
- CA-3: `datosSemanaPasada` con pesajes 72, 71,8, 71,5 y 71,2 en la semana → `primerKg` 72 y `ultimoKg` 71,2; el prompt contiene «primer pesaje de la semana 72 kg», «último 71,2 kg», «tendencia» y la regla 9.
- CA-4: sin `peso` y con `fisicoVisible: false` el prompt no contiene «Peso:», «pesaje» ni «tendencia», y sí la regla 8.
- CA-5: resumen con sueño, ánimo, agua, un cardio de 50 min y un récord (dos sesiones del mismo ejercicio, la de la semana con más peso) → campos esperados; prompt con las líneas y «bien» en palabras; con áreas `['estudio']` no salen; ningún nombre de ejercicio en el prompt.
- CA-6: `metaDiasEstudio: 3` con 4 días de estudio → línea «Meta de estudio cumplida: 4 días con estudio» en segundo lugar; con 2 → «Estudiaste 2 de 3 días de tu meta»; línea del prompt; sin el parámetro, nada.
- CA-7: `sanearConstancia` conserva `firma`; `explicarSemana` con `pedir` simulado, áreas guardadas y Físico oculto guarda la firma esperada y pasa `peso: null`; `firmaExplicacionSemana` distingue áreas y Físico.
- Al final, `npm run gate` una vez.

## Riesgos
- Las explicaciones ya guardadas no tienen firma: el botón vuelve a salir esa semana (una llamada más si el usuario lo toca). Es lo esperado del CA-7.
- Cambiar áreas o mostrar Físico tras pedir la explicación también la esconde; el usuario puede volver a pedirla.
- `registroEsRecord` sobre el historial completo en Inicio: se calcula una vez por cambio de `entrenamientos` dentro del `useMemo` y solo sobre los registros de una semana; `indexarHistoriales` ya tiene caché por lista (`progresoEjercicio.js:151`).
- Prompt más largo: siguen siendo pocas líneas y solo agregados.
