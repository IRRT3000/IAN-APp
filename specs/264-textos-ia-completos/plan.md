# Plan Spec 264

Sin llamadas reales a Gemini: todo se prueba con Jest (funciones puras y `fetch` simulado donde ya se hace).

## 1. `src/utils/textoIA.js` (CA-1, CA-3)
El archivo no importa nada de la app y así sigue.
- `PALABRAS_CON_TILDE`: objeto congelado minúsculas sin tilde → con tilde, con la lista exacta de CA-1.
- `conTildes(texto)`: si no es cadena, la devuelve igual. Una sola regex con las claves en alternancia, insensible a mayúsculas y con `u`, rodeada de límites de palabra al estilo de `cifrasEnTexto` (`(^|[^\p{L}\p{N}])(clave1|clave2|…)(?![\p{L}\p{N}])`; sin lookbehind, como el resto del archivo). En el reemplazo: buscar la forma correcta con la clave en minúsculas; si la palabra original está toda en mayúsculas (y tiene más de una letra), devolver la correcta en mayúsculas; si solo la primera letra es mayúscula, poner mayúscula inicial; si no, la correcta tal cual. Envuelta en `try/catch` que devuelve el texto original.
- `recortarTextoIA(v, max)`: si no es cadena, `''`. Normaliza espacios (`/\s+/g` → un espacio, `trim`). Si `limpio.length <= max`, lo devuelve (cumple también en puntos de código). Si no:
  1. `cabe(limite)`: recorre `Array.from(limpio)` acumulando `.length` de cada punto de código mientras la suma no pase de `limite`; devuelve el prefijo. Así nunca parte un emoji ni pasa de `max` en UTF-16.
  2. Frase: en `cabe(max)` busca el último `.`, `!` o `?` seguido de espacio en el texto original (es decir, el índice `i` del prefijo tal que `limpio[i+1] === ' '`, o el final del prefijo si coincide con un fin de frase seguido de espacio). Si ese índice está en la segunda mitad (`>= max / 2`), devuelve hasta él incluido, sin «…».
  3. Palabra: en `cabe(max - 1)` busca el último espacio; si está en la segunda mitad, devuelve hasta ahí, quitando al final comas, punto y coma o dos puntos (`/[\s,;:]+$/`), más «…».
  4. Si no: `cabe(max - 1).trimEnd()` más «…» (lo de hoy).
- Actualizar el comentario de cabecera del archivo con una línea para la Spec 264.

## 2. Red general de tildes (CA-2)
- `src/utils/dateUtilsLocal.js:195`: `return conTildes(cifrasEnTexto(humanizarFechasISO(valor, hoyStr)));` y añadir `conTildes` al import de `./textoIA` (línea de import ya existente). Actualizar el comentario de la función con «Spec 264: también las tildes».
- `src/services/gemini.js` `interpretarComida` (985–1021): importar `conTildes` desde `../utils/textoIA` (añadir al import que ya exista de ese archivo o crear uno); `nombreFinal = conTildes(String(…).trim())` y `ingredientes = sanearIngredientes(…).map((i) => ({ ...i, nombre: conTildes(i.nombre) }))` (misma longitud: la tilde no cambia el número de caracteres, así que el límite de 60 de `sanearIngredientes` sigue valiendo). `gemini.js` tiene más de 500 líneas: editar solo ese rango.

## 3. Un solo recorte (CA-3)
Sustituir cada copia local por `recortarTextoIA` importado de `./textoIA`, y borrar la copia (queda sin uso):
- `src/utils/analisisSesion.js:208-213`: `export const recortarTextoSesion = recortarTextoIA;` (se mantiene el nombre porque lo importan las dos tarjetas) y quitar el alias `recortar`, usando `recortarTextoSesion` o `recortarTextoIA` en el validador.
- `src/utils/planRepaso.js:151-155`, `src/utils/explicacionProgreso.js:147-150`, `src/utils/resumenDiaIA.js:98-102`, `src/utils/explicacionSemana.js:82-85`: borrar `recortar` local y llamar a `recortarTextoIA` donde se usaba (`planRepaso.js:178`, `explicacionProgreso.js:156-157`, `resumenDiaIA.js:108-109`, `explicacionSemana.js:94-95`).
- `src/utils/consejoDiario.js:291-295`: borrar `texto` y usar `recortarTextoIA` en `validarConsejo` (300-301). Ojo: `texto` hoy devuelve `''` si no es cadena; `recortarTextoIA` hace lo mismo. Las copias de `explicacionProgreso`, `resumenDiaIA`, `explicacionSemana` y `planRepaso` ya comprueban el tipo antes de llamar.

## 4. Análisis de sesión completo (CA-4)
- `src/utils/analisisSesion.js` `validarAnalisisSesion` (221-238): el veredicto se corta con `LARGO_RESUMEN_SESION` y cada punto con `LARGO_PUNTO_SESION` (en lugar de `LARGO_VEREDICTO_SESION` y `LARGO_PUNTO_CORTO_SESION`). El prompt (196-197) no cambia. Actualizar el comentario de las líneas 23 y 27 (los límites de generación son lo que pide el prompt; la validación tolera hasta los de lectura).
- `src/components/entrenamientos/TarjetaAnalisisSesion.jsx:161` y `169`: pintar `resumen` y `p` sin `recortarTextoSesion`; quitar del import (líneas 21-23) lo que quede sin uso.
- `TarjetaCompartirAnalisis.jsx` no se toca: sigue llamando a `recortarTextoSesion(…, 90)`, que ahora corta por palabra.

## 5. Ánimo con palabras (CA-5)
- `src/utils/textosCheckin.js`: `export const FRASES_ANIMO_IA = ['te sentiste muy mal', 'te sentiste mal', 'te sentiste normal', 'te sentiste bien', 'te sentiste muy bien'];` y la constante `REGLA_ANIMO_CON_PALABRAS` con el texto de CA-5 (aquí y no en `textoIA.js`, que es solo ortografía, cifras y recorte).
- `src/utils/resumenDiaIA.js:78`: `- Ánimo: ${FRASES_ANIMO_IA[ETIQUETAS_ANIMO.indexOf(c.animo)] ?? c.animo.toLowerCase()}.`; la regla nueva entra como regla 9 (después de `REGLA_ORTOGRAFIA`) solo si el área de ánimo está activa y hay ánimo; el contexto (línea 44) no cambia.
- `src/utils/consejoDiario.js:256` y `266`: helper local `fraseAnimo = (n) => FRASES_ANIMO_IA[Math.min(5, Math.max(1, Math.round(n))) - 1]`; líneas «- Ánimo de la semana: ${media ? `en general ${fraseAnimo(media)}` : 'sin datos'} (${dias} días con dato)» y «- Ánimo de hoy: ${hoy ? fraseAnimo(hoy) : 'sin registrar'}». La regla se añade a `reglasExtra` (291 y siguientes se numeran solas) cuando `c.animo` existe.

## 6. Peso corporal y récords en la sesión (CA-6, CA-7)
En `src/utils/analisisSesion.js`:
- `construirContextoSesion` (140-142): `recordPrevio` añade `mejoresReps: records.mejoresReps?.valor ?? 0` y `mejorTiempo: records.mejorTiempo?.valor ?? 0`.
- `textoSerie` (159-169): la rama final (`peso corporal × ${s.reps}`) pasa a `${s.reps} repeticiones`.
- Nuevo `esSoloPesoCorporal(series)`: hay series y todas tienen `peso <= 0`, sin `asistida` ni `segundos`.
- `construirPromptAnalisisSesion` (173-186): el nombre lleva « (con su peso corporal)» si `esSoloPesoCorporal(e.series)`; la línea del récord previo la arma `textoRecordPrevio(r)` (partes > 0: «peso máximo X kg», «1RM estimado Y kg» solo si `pesoMaximo > 0` y es distinto del peso máximo, «mejor serie N repeticiones», «mejor tiempo N s»; sin partes, no hay línea); la de récord de hoy, `textoRecordHoy(e)`: con las series de hoy sin calentamiento calcula el peso máximo (no asistidas ni de segundos), las repeticiones máximas sin peso efectivo (asistidas incluidas, sin las de segundos; el mismo criterio que `maxReps` de la Spec 260) y los segundos máximos, y elige la primera que supere a `recordPrevio` en el orden de CA-7; si ninguna, la frase del 1RM estimado, salvo que hoy no haya peso (entonces «Hoy supera su récord previo.», porque el 1RM no aplica). Sin `recordPrevio` y con `esRecord` (no debería pasar: el primer día no es récord) se mantiene la frase de hoy «Hoy supera su récord previo.». Las cifras con `formatearPesoSerie`.
- Reglas nuevas 11 (peso corporal) y 12 (récord una vez) tras la 10, antes de «Devuelve solo…».

## 7. Cierre coherente del resumen del día (CA-8)
`src/utils/resumenDiaIA.js:61-66`: si `c.metaKcal` y `c.kcal > c.metaKcal`, la línea termina en ` (${c.kcal - c.metaKcal} kcal por encima de la meta)` antes del punto. Regla nueva con el texto de CA-8, siempre (tras la de ánimo, o como 9 si no la hay).

## 8. Tests
Nuevo `__tests__/spec264.test.js`:
- CA-1: «Hidratacion y estudio durante la sesion» → «Hidratación y estudio durante la sesión»; «SESION» → «SESIÓN»; «Tambien la proxima vez, despues de 2 dias» → todas corregidas; casos que no cambian: «mas», «esta sesion» (solo cambia «sesion»), «solo», «si», «aun», «practica», «sesiones», «repeticiones», «diario», «dial», «rapidez», «sesionar», «día», `null`, `3`.
- CA-2: `humanizarFechasEnRespuesta({ consejo: 'Tu proxima sesion', area: 'estudio', accion: 'semana', ejercicio: 'sesion', cuando: 'mañana' })` corrige solo `consejo`; `analizarComidaPorTexto` con `fetch` simulado (como en `spec253`/`spec255`) devuelve nombre e ingrediente con «proteina» → «proteína».
- CA-3: texto con dos frases que no cabe → termina en «.» sin «…»; texto sin fin de frase → termina en palabra completa + «…»; `'a'.repeat(400)` con 300 → largo 300 y «…»; emojis: `Array.from` y `.length` ≤ max; los seis validadores (`validarConsejo`, `validarResumenDia`, `validarExplicacionSemana`, `validarExplicacionProgreso`, `validarPlanRepaso`, `validarAnalisisSesion`) no cortan a media palabra un texto con espacios.
- CA-4: `validarAnalisisSesion` con un punto de 120 caracteres lo guarda entero; uno de 200 se corta a ≤ 160 por palabra; la tarjeta pinta entero un punto guardado de 120.
- CA-5: prompts del resumen («- Ánimo: te sentiste mal.», sin «Ánimo anotado») y del consejo («Ánimo de hoy: te sentiste bien», «en general te sentiste normal», sin «(1 a 5)»), con la regla.
- CA-6: «Fondos» con 16/16/15 sin peso → `"Fondos" (con su peso corporal): 16 repeticiones, 16 repeticiones, 15 repeticiones` y ninguna «peso corporal ×»; asistida sigue «peso corporal − 40 kg × 10» (ya lo cubre `spec121TipoSerie`).
- CA-7: historial con 80 × 8 y hoy 80 × 8, 82,5 × 6 → «Hoy supera su récord de peso máximo: 82,5 kg (antes 80 kg).» y la cifra 82,5 aparece una sola vez en esa línea; récord previo con peso máximo y 1RM iguales → no repite la cifra; peso corporal 15 → 16 → «récord de repeticiones: 16 (antes 15)» y la línea de récord previo sin «0 kg».
- CA-8: kcal 2308 y meta 1570 → «(738 kcal por encima de la meta)» y la regla; por debajo de la meta, sin esa coletilla.

Adaptar (CA-9), solo las aserciones que cambian:
- `__tests__/spec149AnalisisCorto.test.js:52-61`: la validación corta a 240/160 (usar textos más largos que esos límites) y sigue dejando 3 puntos; `85-99`: el análisis largo guardado se muestra entero (sin «…»).
- `__tests__/spec254.test.js:124` y `126`: las nuevas líneas de ánimo.
- Revisar con la suite si `spec117Logica`, `spec116Logica`, `spec124IA`, `consejoDiario.test.js` y `spec153NumerosCifras` siguen en verde (sus textos de prueba no tienen espacios, así que el corte debería ser igual).

## Riesgos
- Falsos positivos del corrector: por eso la lista es cerrada y deja fuera toda palabra que pueda ser correcta sin tilde («ultima» como verbo «ultimar» es muy improbable en esta app y se acepta). Los ecos que la app compara (`materia`, `tema`, `ejercicio`, `nombre`, `fecha…`) siguen fuera de la red; los enums no contienen palabras de la lista (test de CA-2).
- Hermes y `\p{L}` con `u`: ya se usa en `cifrasEnTexto`, así que funciona en el teléfono; no usar lookbehind.
- `recortarTextoIA` mide en UTF-16 y en puntos de código a la vez: un texto con emojis puede quedar algo más corto que antes en `planRepaso` y `resumenDiaIA`, pero siempre válido para sus lectores (`esTextoHasta` cuenta puntos de código ahí y `.length` en el análisis de sesión).
- Puntos de sesión de hasta 160 caracteres en la tarjeta de la app: más altos que antes, pero la tarjeta no tiene alto fijo. La imagen de compartir conserva los 90.
- Metro en web puede no ver cambios en archivos nuevos (INC-050): aquí no se crean archivos de código nuevos, solo el test.
