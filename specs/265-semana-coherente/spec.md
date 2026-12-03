# Spec 265: «Tu semana pasada» y «Explicar mi semana» dicen cosas coherentes

## Por qué
Ronda de testers v2 del 2026-12-03 (Lupita, Andrés y Mariana), sobre la tarjeta «Tu semana pasada» de Inicio y su botón «Explicar mi semana» (Specs 116, 256 y 258):
1. Con «Activo 4 de 4 días» la tarjeta sugiere «Intenta sumar un día activo más que la semana pasada» (Lupita, Mariana). Ya no se podía sumar ninguno.
2. La tarjeta dice «Anotar cada comida te ayudará a acercarte a tu meta de kcal» a quien anotó todas sus comidas (Andrés: 4 de 4 días con comidas, media de 2354 kcal frente a 3010). Hoy la regla solo mira si la media queda por debajo del 90 % de la meta (`src/utils/constancia.js:418-419`), no si faltan días por anotar.
3. La IA dice «Tu peso bajó 0,2 kg en 4 pesajes» cuando Lupita bajó de 72 a 71,2 kg. El prompt solo lleva el cambio de la tendencia (`src/utils/explicacionSemana.js:62`) y la IA lo presenta como peso real.
4. Mariana nunca anotó su peso y tiene Físico oculto, y la IA dice «No hay datos de peso suficientes». El prompt siempre lleva una línea de peso: sin datos, «- Peso: sin datos suficientes.» (`explicacionSemana.js:62`).
5. La explicación es escasa: no habla del sueño, el ánimo ni el agua de Mariana, ni de los récords de Andrés ni de las zumbas de Lupita. El contexto solo lleva días activos, días con entreno, kcal, peso y minutos de estudio (`explicacionSemana.js:30-43`).
6. Mariana tiene la meta semanal en «Estudio» y ni la tarjeta ni la explicación hablan de esa meta.

Además, la explicación se guarda por semana (`src/services/constancia.js:53-54`) y se sigue mostrando aunque el usuario cambie sus áreas activas después (pendiente menor de la Spec 256): una explicación pedida con Comida activa sigue hablando de calorías tras apagarla.

Los seis hallazgos se comprobaron en el código y son fallos reales.

## Qué cambia
- La sugerencia fija de la tarjeta no pide más días cuando ya se cubrieron todos los posibles, y solo pide anotar cada comida cuando hay días activos sin comidas completas.
- El prompt del peso lleva el primer y el último pesaje reales de la semana y la tendencia, rotulados, con una regla para nombrar la tendencia como tal. Sin pesajes en la semana o con Físico oculto, el peso no aparece en el prompt.
- El prompt suma, solo para las áreas activas y con datos: sueño medio, ánimo medio en palabras, agua media frente a la meta, récords de fuerza y minutos de cardio. Solo números agregados y etiquetas fijas; nunca texto libre del usuario.
- Con la meta semanal contando estudio, la tarjeta añade una línea de esa meta y el prompt la incluye.
- La explicación guardada lleva una firma de las áreas activas y de si Físico está visible; si no coincide con la actual, no se muestra y vuelve el botón.

## Criterios de aceptación
- CA-1 (días cubiertos): con `diasActivos >= diasPosibles`, `sugerenciaSemana` nunca devuelve «Intenta sumar un día activo más que la semana pasada» ni «prueba con 3 días»; devuelve una sugerencia de mantener («Registraste todos los días posibles. Mantén ese ritmo esta semana.») o la de «Buen ritmo» con 5 días o más. Con `diasActivos < diasPosibles` el comportamiento es el de hoy.
- CA-2 (comidas): con meta de kcal y media por debajo del 90 %, `sugerenciaSemana` solo dice «Anotar cada comida…» si `kcal.dias < diasActivos` (hubo días activos sin comidas completas). Si `kcal.dias >= diasActivos`, dice «Suma un tentempié al día para acercarte a tu meta de kcal.».
- CA-3 (peso real y tendencia): `datosSemanaPasada` devuelve en `peso` también `primerKg` y `ultimoKg` (primer y último pesaje real de la semana). Con el caso de Lupita (pesajes de 72 → 71,2 kg en la semana), el prompt contiene «primer pesaje de la semana 72 kg», «último 71,2 kg» y el cambio de la tendencia rotulado como «tendencia», y una regla que dice que el cambio de la tendencia se nombra «la tendencia de tu peso» y nunca «tu peso».
- CA-4 (sin peso): sin `peso` en los datos (menos de 2 pesajes en la semana, también si nunca anotó peso) o con la pestaña Físico oculta, el prompt no contiene «Peso:», «pesaje» ni «tendencia» (ni la línea «Peso: sin datos suficientes» ni la regla de la tendencia). Una regla nueva del prompt prohíbe hablar de datos que no aparecen en la lista, ni para decir que faltan. (La etiqueta del objetivo, p. ej. «Bajar de peso», sigue igual.)
- CA-5 (más contexto): `datosSemanaPasada` devuelve `sueno` (`{ media, dias }`, horas con 1 decimal, días con `suenoHoras > 0`), `animo` (`{ media, dias }`, media de los enteros 1–5 redondeada), `agua` (`{ mediaMl, meta, dias }`, días con `aguaMl > 0`; `meta` del parámetro nuevo `metaAgua`), `records` (registros de fuerza de la semana que son récord según `registroEsRecord` con el historial completo del parámetro nuevo `entrenamientos`) y `minutosCardio` (suma con `minutosCardio` de `utils/cardio`). Cada uno es `null` (o 0 en `records`) sin datos. El prompt añade una línea por cada uno solo si su área está activa (`sueno`, `animo`, `agua`, y `entreno` para récords y cardio) y hay dato; el ánimo va en palabras de `ETIQUETAS_ANIMO` («Bien»), nunca el número.
- CA-6 (meta de estudio): con la cuenta efectiva de la meta semanal en «estudio» (`motivacion.cuenta === 'estudio'`), `datosSemanaPasada` devuelve `metaEstudio: { meta, dias }` (días de la semana con `minutosEstudio > 0`). La tarjeta muestra como segunda línea «Estudiaste N de M días de tu meta» o, si `N >= M`, «Meta de estudio cumplida: N días con estudio» (sin línea con 0 días), dentro del tope de 3 líneas. El prompt añade «- Meta semanal: M días con estudio; la semana pasada hubo N.» si el área Estudio está activa. Con otra cuenta, nada cambia.
- CA-7 (caché): la explicación guardada lleva `firma` (áreas activas y si Físico está visible) y `sanearConstancia` la conserva. Inicio solo muestra la explicación de la semana si su `firma` coincide con la actual; si no (o si es una entrada vieja sin firma), sale otra vez «Explicar mi semana» y la nueva respuesta sustituye a la anterior. No hay llamadas a la IA sin que el usuario toque el botón.
- CA-8: nada de texto libre del usuario en el prompt (ni nombres de ejercicios, materias ni notas); el esquema JSON de la respuesta no cambia; los tests existentes siguen en verde (solo cambian los esperados que esta spec cambia a propósito).

## Fuera de alcance
- Que la línea «Activo N de M días» y la media de kcal de la tarjeta respeten las áreas apagadas (hoy `datosSemanaPasada` usa `hayActividad` con todas las áreas). No lo pidió esta ronda.
- La línea de tendencia de peso de la tarjeta con Físico oculto (ya dice «tendencia»; no hubo queja).
- Hablar de la meta semanal cuando cuenta entrenos o «cualquier área».
- Cambios en `services/gemini.js` (`explicarSemanaConGemini` no cambia) y en la UI de `TarjetaSemanaPasada.jsx`.
