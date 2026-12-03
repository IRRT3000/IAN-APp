# Spec 281: el consejo del día no desaparece y los textos de la IA de Inicio cuadran con tus datos

## Por qué
Ronda de testers del 2026-12-02, ronda 4 (`testers/ronda-20261202/hallazgos.json`), con IA real. Todo cae en el consejo del día (Specs 079, 254 y 263) y en el «Resumen con IA» del día (Spec 117).
- **R4-5 (molesto, Valeria y Mateo):** por la mañana, el consejo se renueva al anotar el desayuno. Al anotar otra comida, la tarjeta desaparece toda la mañana. Con una firma de hitos distinta y `renovaciones: 1`, `resolver` devuelve `null` en lugar del consejo guardado (`services/consejoDiario.js:105`).
- **R4-7 (menor, Sofía, Mateo, Raúl y Valeria):** tres fallos.
  - Faltan tildes: «asi que tomate…», «mejorar tus habitos».
  - Un consejo de descanso («Prioriza tu descanso») lleva el botón «Ver tu año». Solo se quita el botón cuando la acción es «entreno» (`TarjetaConsejoDelDia.jsx:72-73`).
  - El consejo pide anotar más comida a quien ya va 290 kcal por encima de su meta.
- **R4-17 (molesto, Valeria):** con el objetivo «Bajar de peso», 1165 de 1600 kcal y 73 de 131 g de proteína, a las 21:30 el resumen dice «Faltó llegar a la meta de calorías… Come algo nutritivo» y no nombra la proteína. El contexto no lleva el objetivo, ni la proteína, ni la hora (`resumenDiaIA.js:33-50`).

## Qué cambia
1. **El consejo se queda.** Si ya se usó la renovación de la franja, se sigue mostrando el consejo guardado en vez de nada. No se hace otra llamada.
2. **Botón que cuadra.** Un consejo de descanso nunca lleva botón.
3. **Tildes de palabras frecuentes.** Antes de mostrar el consejo, la app corrige una lista corta de palabras que la IA escribe sin tilde y que no se confunden con otras: «asi», «habitos», «tambien», «despues», «dias», «proteina»… «tomate» pasa a «tómate» solo delante de «un», «una», «el», «la», «tu», «unos», «unas», «algo» o «tiempo».
4. **Sin pedir más comida a quien ya llegó.** Si las kcal de hoy llegan a la meta, el prompt del consejo prohíbe pedir comer o registrar más comida.
5. **Resumen del día según tu objetivo.** El contexto del resumen lleva la proteína de hoy y su meta, el objetivo y la hora local. El prompt añade tres reglas:
   - Con un objetivo de déficit («Bajar de peso» o «Perder grasa y ganar músculo»), quedarse por debajo de la meta de kcal no es un fallo.
   - Si falta proteína, se nombra eso primero.
   - Desde las 21:00, no se propone comer ni hacer nada más hoy.

## Criterios de aceptación
- CA-1 (R4-5): en `resolver` (`services/consejoDiario.js:103-107`), con consejo guardado de la misma fecha y franja, firma distinta y `renovaciones >= 1`, se devuelve `consejoGuardado`, sin llamar a `pedir` y sin escribir. Con el test de la Spec 263 («un tercer cambio, ninguna»), el tercer `obtenerConsejoDelDia` da el consejo guardado y `pedir` sigue en 2 llamadas.
- CA-2 (R4-7): en `TarjetaConsejoDelDia`, con `consejo.area === 'descanso'`, `accion` es `null` para cualquier acción (hoy solo con «entreno»). Con `{ area: 'descanso', accion: 'semana' }` no hay botón «Ver tu año». Con otras áreas, igual que hoy.
- CA-3 (R4-7): función pura `corregirTildesComunes(texto)` en `src/utils/consejoDiario.js`. Solo cambia palabras completas, sin importar mayúsculas, y respeta la mayúscula inicial. Lista: asi→así, habitos→hábitos, habito→hábito, tambien→también, ademas→además, despues→después, dia→día, dias→días, energia→energía, proteina→proteína, proteinas→proteínas, sesion→sesión, hidratacion→hidratación, musculo→músculo, musculos→músculos, rapido→rápido, facil→fácil. Además, «tomate» seguido de espacio y «un», «una», «el», «la», «tu», «unos», «unas», «algo» o «tiempo» pasa a «tómate». «Asi que tomate un descanso y mejora tus habitos» queda «Así que tómate un descanso y mejora tus hábitos». «Añade tomate a la ensalada» no cambia. `validarConsejo` la aplica a `titulo` y `consejo` antes de recortar.
- CA-4 (R4-7): en `construirPromptConsejo`, si `c.metas.kcal > 0` y `c.hoy.kcal >= c.metas.kcal`, hay una regla extra: «Hoy ya llegó a su meta de calorías: no le pidas comer más ni registrar más comida.». Si no, esa regla no está.
- CA-5 (R4-17): `datosResumenDia` acepta `proteinas = 0`, `metaProteinas = 0` y `objetivo = null`. Con Comida activa devuelve `proteinas` (entero ≥ 0), `metaProteinas` (entero o null) y `objetivo`. Si no, 0, null y null. `textoResumenDia` y `hayDatos` no cambian. `MenuBienvenida` le pasa `proteinasHoy`, `metaProteinas` y `perfilUsuario?.objetivo`.
- CA-6 (R4-17): `construirContextoResumenDia(datos, fecha, hora = null)` añade `proteinas`, `metaProteinas`, `objetivo` y `hora` (entero de 0 a 23, o null). `resumirDia` (`services/resumenDia.js:34`) le pasa `new Date().getHours()`.
- CA-7 (R4-17): en `construirPromptResumenDia`, con Comida activa y `metaProteinas`, tras la línea de calorías va «- Proteína: 73 g de una meta de 131 g.». Con `objetivo`, va «- Objetivo: Bajar de peso.» (con `etiquetaObjetivo`). Reglas extra:
  - Con objetivo `Definición` o `Recomposición`, `metaKcal` y `kcal < metaKcal`: «Con su objetivo, quedar por debajo de la meta de calorías no es un fallo: no digas que le faltó llegar ni le pidas comer más para llegar.».
  - Con `metaProteinas` y `proteinas < metaProteinas`: «Si nombras algo que faltó, empieza por la proteína: le faltan N g.».
  - Con `hora >= 21`: «Ya es de noche: no le propongas comer ni hacer nada más hoy; si propones un paso, que sea para mañana.».
  Con el caso de R4-17, el prompt tiene las tres reglas y la línea de proteína.
- CA-8: los tests existentes siguen en verde. El de la Spec 263 que esperaba `null` en el tercer cambio se actualiza a propósito y se anota en `tasks.md`.

## Fuera de alcance
- Dónde se ve el consejo en Inicio y su relación con la tarjeta de ánimo y sueño (R4-6). Cambia el orden de la Spec 158: queda para la ronda siguiente, junto con R3-36.
- «Preparando tu consejo» en otras pestañas sin red (R4-32, sin verificar).
- Corregir tildes en otras respuestas de la IA.
