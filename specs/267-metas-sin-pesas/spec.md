# Spec 267: metas para quien no hace pesas, y metas semanales que no se cruzan

## Por qué
Ronda de testers v2 del 2026-12-03 (Lupita, Andrés y Mariana; informes `andres-v2.md`, `lupita-v2.md` y `mariana-v2.md`).
- Lupita (24 años, 160 cm, 72 kg, quiere bajar a 63 kg, hace zumba y camina, **no hace pesas**) recibe 128 g de proteína con «Según mi objetivo» y la pantalla le dice que las opciones son «para quien entrena fuerza». Su zumba muestra «unas 390 kcal», pero no sabe por qué no le da margen en la meta. Y la meta bajó sola de 1570 a 1560 kcal al pesarse, sin aviso.
- Mariana tiene la meta semanal en «Estudio». Al contestar «2 días de entreno» en «Terminar mis metas», su meta de estudio pasó a 2 días. En Entrenos ve «Meta cumplida · 3 días con estudio».
- Andrés ve «3 años y 3 meses y 2 días» (sobra una «y») y, en «Terminar mis metas», «Recién iniciado» antes de elegir desde cuándo entrena.
- Lupita ve «Paso 5» en la pantalla final del alta («Perfil listo»).

## Qué cambia
1. **Proteína sin pesas.** La proteína automática depende de si la persona entrena fuerza. Se considera que **no** la entrena si eligió la nueva opción «No hago pesas» en la pregunta de proteína, o si tiene 0 días de entreno (el atajo «No entreno» ya guarda 0). Entonces la proteína es de 1,2 a 1,6 g por kilo del peso de referencia (Spec 257) según el objetivo: Definición y Recomposición 1,6; Volumen 1,4; Mantenimiento 1,2. Una preferencia explícita (Normal, Alta, Muy alta) se respeta como hoy, y la proteína prudente de la Spec 144 (60 años o más y sedentario) sigue teniendo prioridad.
   - Fuentes: las cifras de quien entrena fuerza (1,6–2,2 g/kg) son las de la Spec 069 (§3, punto 6), tomadas de la postura de la ISSN (Jäger y cols., 2017: 1,4–2,0 g/kg para quien hace ejercicio). Para bajar de peso sin entrenamiento de fuerza, 1,2–1,6 g/kg protege la masa magra y la saciedad (Leidy y cols., 2015, *Am J Clin Nutr*, «The role of protein in weight loss and maintenance»); por debajo queda la ingesta mínima de 0,8 g/kg (RDA).
   - El texto de la pregunta ya no dice «para quien entrena fuerza» a todo el mundo.
2. **Cardio y meta.** Las kcal del cardio **no** se suman a la meta (la meta ya cuenta la actividad del perfil y los días de entreno; sumarlas contaría dos veces). La tarjeta del cardio lo explica con una frase corta.
3. **Aviso de meta ajustada por el peso.** Cuando un pesaje cambia la meta automática de calorías, la app lo dice una vez y de forma discreta: «Tu meta se ajustó a 1560 kcal por tu nuevo peso». Con meta propia (manual) no hay aviso, porque no cambia.
4. **Bug: los días de entreno no tocan una meta semanal de otro tipo.** Al guardar las metas, los días de entreno solo pasan a la meta semanal si esa meta cuenta entrenos.
5. **Bug: en Entrenos solo sale la meta semanal si es de entreno.** Con la meta contando estudio o cualquier área, la fila «Semana» no aparece en Entrenos (sigue en Inicio, como hoy).
6. **Experiencia bien escrita.** «3 años, 3 meses y 2 días» (comas y una sola «y» final).
7. **Sin «Recién iniciado» antes de responder.** En «Terminar mis metas», mientras la experiencia no se ha respondido, la fecha de inicio empieza vacía y la tarjeta «Tiempo entrenando» no aparece hasta que hay fecha (como hizo la Spec 262 con la celebración). Una fecha ya respondida se recuerda al volver a entrar.
8. **Sin «Paso 5» en «Perfil listo».** Comprobado en el código: la pantalla de celebración no pinta el contador de pasos (`OnboardingBienvenidaModal.jsx:142` solo pinta la cabecera en las escenas 1 a 12; la instantánea «escena 13 - celebracion» no tiene «Paso»). La causa más probable en la web es la región oculta de anuncios (`RegionAnuncios`, `aria-live`), que guarda «Paso 5» hasta 5 s y aparece en el texto de la página que leen los testers automáticos y los lectores de pantalla. Al salir de los pasos (celebración), esa región se vacía. Si la verificación en la web muestra otra causa, se para y se replantea este punto.

## Criterios de aceptación
- CA-1 (proteína sin pesas): con el perfil de Lupita (Mujer, 24 años, 160 cm, 72 kg, Definición, actividad ligera, 3 días) y preferencia `sin_pesas`, `detalleMetaNutricional` da 102 g ± 1 de proteína (1,6 × 64 kg); con `auto` y 0 días de entreno, también 102 g ± 1; con `auto` y 3 días sigue dando 128 g ± 1 (sin cambio). Con `sin_pesas`: Mantenimiento usa 1,2 g/kg y Volumen 1,4 g/kg. Con preferencia `alta` y 0 días, 2,0 g/kg (se respeta). Un perfil de 60+ sedentario con `auto` sigue en 1,2 g/kg.
- CA-2 (misma regla en la revisión semanal): `metaPropuesta` de `gastoAdaptativo.js` usa la misma proteína sin pesas que `detalleMetaNutricional` para el mismo perfil.
- CA-3 (opción y texto): la pregunta de proteína ofrece «No hago pesas» (subtítulo «Entre 1,2 y 1,6 g por kilo, según tu objetivo.»), se guarda como `preferenciaProteina: 'sin_pesas'` y sobrevive a `sanearCamposMeta` y al borrador del alta. El subtítulo de la pregunta ya no contiene «para quien entrena fuerza»; dice «Si no haces pesas, elige «No hago pesas»: necesitas menos.».
- CA-4 (cardio): la tarjeta de cardio con estimación de kcal muestra «Tu meta ya cuenta tu actividad.»; sin estimación no la muestra. El cálculo de la meta no se toca (las kcal del cardio no se suman).
- CA-5 (aviso por pesaje): `avisoMetaPorPeso(perfilAntes, perfilDespues, metaGuardada)` devuelve «Tu meta se ajustó a 1560 kcal por tu nuevo peso» cuando las kcal automáticas cambian, y `null` si no cambian, si la meta es manual o si algún perfil no está completo. Al guardar un peso en Físico que cambia la meta, se muestra una sola confirmación con ese texto y se anuncia; si no cambia, solo «Peso guardado» como hoy.
- CA-6 (bug meta semanal): con `metaSemanalCuenta: 'estudio'` y meta 3, guardar las metas con 2 días de entreno elegidos deja la meta semanal en 3. Con cuenta `entreno` (o sin cuenta guardada), pasa a 2 como hoy.
- CA-7 (bug Entrenos): con `metaSemanalCuenta: 'estudio'` (o `cualquiera`), Entrenos no muestra la fila «Semana» (ni «Meta cumplida · 1 día con estudio» ni «x de y días»); con `entreno` la muestra como hoy.
- CA-8 (experiencia): `calcularTiempoEntrenando` con 3 años, 3 meses y 2 días da «3 años, 3 meses y 2 días»; con dos partes, «11 meses y 28 días» (sin cambio); con una, «2 años».
- CA-9 (Recién iniciado): en «Terminar mis metas» con `metasPendientes: true` y sin `fechaInicioEntreno` en `metasRespondidas`, el paso de experiencia no muestra «Recién iniciado» ni la tarjeta «Tiempo entrenando»; al elegir «Empecé hoy» o una fecha, la tarjeta aparece. Tras guardar la fecha en ese paso, `metasRespondidas` incluye `fechaInicioEntreno` y al volver a entrar la fecha guardada aparece elegida.
- CA-10 («Paso 5»): al pasar a la celebración se vacía la región de anuncios (test de `RegionAnuncios` en web: tras `anunciar('Paso 5')` y `vaciarAnuncios()` no queda texto). La celebración no contiene ningún texto ni etiqueta «Paso N» (test de render). Verificado en la web a 360 px: tras «Guardar perfil», el texto de la página no contiene «Paso 5».
- CA-11: los tests existentes siguen en verde, cambiando solo lo que esta spec cambia a propósito (listado en `tasks.md`).

## Fuera de alcance
- Detectar «no hace pesas» a partir de los registros (Spec 142, `entrenaSinPesas`): la meta es una función pura del perfil y no lee entrenos; se deja para otra spec si hace falta.
- Sumar las kcal del cardio a la meta del día (decidido que no).
- Cambiar la proteína de quien entrena fuerza, el agua (Lupita también citó 2 L) o el resto de hallazgos de los informes v2, que van en otras specs.
- La pregunta de proteína sigue sin salir con «No entreno» (Spec 123); esa persona ya usa la regla de 0 días.
