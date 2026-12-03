# Informe de Sofia — ronda 4

**Perfil:** 17 años, estudiante de prepa, principiante; entreno en casa sin pesas 3 días (plan «En casa, sin material»), agua, ánimo, sueño, estudio y algunas comidas a mano y por texto con IA · **Días vividos:** 5 (lun 14 – vie 18 dic 2026, mañana/tarde/noche) · **IA:** real · **Llamadas a la IA:** 12 (1 validación de clave + 11 de contenido; las peticiones que bloqueé a propósito para ahorrar cupo no llegaron a Google y no cuentan)
**Nota general (1–10):** 8 (ronda anterior: 7)

## Quejas anteriores
| Queja anterior | Estado | Nota |
|---|---|---|
| Meta propia de 1000 kcal sin aviso siendo menor | arreglado | Aviso fijo «tu meta no baja de 1660 kcal» y al guardar 1000: «Por tener menos de 18 años, la meta no baja de 1660 kcal». No se guarda (`modo:"auto"`). En el alta, «Bajar 50 kcal» también se para en 1660 (90 % de 1839). Captura 06. |
| Pasar a Bajar de peso sin aviso de menor | arreglado a medias | «Bajar de peso» pide confirmar: «Bajar de peso con menos de 18 años… consúltalo con un profesional». Pero «Perder grasa y ganar músculo» da la misma meta (1660 kcal, 83 g) sin aviso (F-1). Captura 07. |
| Caminata de 20 min cuenta como día de entreno | sigue | Tras 2 sesiones y 20 min de caminata: «Entrenaste 3 días esta semana · Meta de la semana cumplida.» y en Entrenos «Tu meta ya cuenta tu actividad». Parece una decisión de diseño, pero a mí me sigue confundiendo. Captura 10. |
| Meta de sueño de 7 h | sigue | Sigue «/ 7 h» con 17 años. El +½ h desde vacío empieza en 7 h. |
| El cronómetro de estudio no deja crear materia | arreglado a medias | Sin materias, al terminar sale «Nueva materia» en el formulario (40 min precargados). Con una materia creada, el selector «¿Qué vas a estudiar?» solo muestra Química, Cancelar y Empezar (F-5). Captura 08. |
| Chip «12 sesiones» con 3 sesiones | sigue | Con 3 sesiones el chip activo sigue diciendo «12 sesiones». Captura 11. |
| Muchos botones de IA grises | arreglado (con clave) | Con clave real todo funcionó; ya no vi botones grises. Sin clave no lo volví a probar. |

## Fallos encontrados

### F-1 · «Perder grasa y ganar músculo» baja la meta de una menor sin aviso
- **Tipo:** bug · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Físico → Objetivo
- **Pasos para reproducir:** 1. Perfil de 17 años, 52 kg, «Mantener» (1840 kcal, 62 g de proteína, «No hago pesas»). 2. Tocar «Perder grasa y ganar músculo». 3. Ir a Nutrición.
- **Esperado:** el mismo aviso de menor que sale con «Bajar de peso», porque también es comer menos. · **Real:** solo el toast «Objetivo: Perder grasa y ganar músculo. Tus metas se recalculan» con Deshacer. Nutrición pasa a 1660 kcal y 83 g de proteína, igual que con «Bajar de peso». Además la proteína sube de 62 a 83 g aunque elegí «No hago pesas» (pasaba igual en la ronda 3).
- **Estado guardado (localStorage):** coincide (`objetivo:"Recomposición"`, metas automáticas 1660)
- **Captura:** sin captura (la del aviso correcto es la 07)

### F-2 · Al consejo del día le faltan tildes
- **Tipo:** bug · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Inicio → Consejo del día (miércoles por la mañana, ánimo 2 y 5,5 h de sueño)
- **Pasos para reproducir:** 1. Registrar ánimo «Mal» y 5,5 h de sueño. 2. Esperar el consejo.
- **Esperado:** «así que tómate un momento…» · **Real:** «Hoy dormiste 5,5 horas y te sentiste mal, **asi** que **tomate** un momento para descansar…». El botón de acción era «Ver tu año», que no tiene nada que ver con descansar. Los otros 3 consejos y los análisis sí venían bien acentuados y sin frases cortadas.
- **Estado guardado (localStorage):** no comprobado (el consejo de esa franja se sustituyó después)
- **Captura:** sin captura (el consejo queda bajo el pliegue; la captura que hice no lo muestra)

### F-3 · El día de descanso del plan, Inicio me empuja a entrenar
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Inicio (martes y jueves, días de descanso del plan)
- **Pasos para reproducir:** 1. Plan de 3 días, Sesión A el lunes. 2. Abrir la app el martes.
- **Esperado:** algo coherente con Entrenos, que dice «Hoy toca descansar · Mañana: Sesión B». · **Real:** Inicio dice «Aún no entrenas hoy. Te faltan 2 días esta semana.» con el botón «Empezar ejercicio». El texto de fin de sesión sí mejoró: «Hecho por hoy. Mañana descansa: la siguiente sesión, pasado mañana». Eso sí, el viernes pone lo mismo, y «pasado mañana» es domingo, no el lunes de la semana 2 (no lo pude comprobar porque solo viví hasta el viernes).
- **Estado guardado (localStorage):** no aplica · **Captura:** sin captura

### F-4 · La estatura con decimal no se guarda
- **Tipo:** bug · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Alta paso 4 y Físico → Editar perfil → Estatura
- **Pasos para reproducir:** 1. Escribir «158,5». 2. Guardar.
- **Esperado:** 158,5 cm. · **Real:** el resumen del paso muestra «158.5 cm» (con punto, mientras el IMC usa coma: «20,7»), pero se guarda y se muestra 159 (`alturaCm:159`). Pasó en el alta y al editar. Además, en Editar perfil el «Peso de hoy» sale 52 kg cuando esa misma mañana anoté 52,4 kg (Físico sí dice 52,4).
- **Estado guardado (localStorage):** coincide con lo que se ve después (159), no con lo que escribí · **Captura:** sin captura

### F-5 · El cronómetro con materias existentes sigue sin «Nueva materia»
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Estudio → Cronómetro → «¿Qué vas a estudiar?»
- **Pasos para reproducir:** 1. Tener Química creada. 2. Tocar Cronómetro.
- **Esperado:** poder crear Matemáticas desde ahí. · **Real:** solo Química / Cancelar / Empezar. Tuve que cancelar y usar «Nueva sesión». Se puede arreglar al terminar, porque el formulario final sí tiene «Nueva materia».
- **Estado guardado (localStorage):** no aplica · **Captura:** `Sofia-r4-capturas/08-cronometro-sin-nueva-materia.png`

### F-6 · Ejercicio con peso corporal: «Peso (kg)» y un 0 tras «Usar lo de la última vez»
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Sentadilla con peso corporal abierta desde «Empezar ejercicio»
- **Pasos para reproducir:** 1. Usar la sugerencia (13, 13). 2. Abrir la sentadilla: precarga 13/13 con «Mi peso». 3. Tocar «Usar lo de la última vez».
- **Esperado:** sin columna de peso en un ejercicio sin material. · **Real:** la columna «Peso (kg)» sigue (como en la ronda 3) y tras cargar la última vez pone «0» en vez de «Mi peso». «Volver a la sugerencia» funciona bien (vuelve a 13/13). Nunca me sugirió subir peso.
- **Estado guardado (localStorage):** no comprobado (no guardé ese ejercicio) · **Captura:** `Sofia-r4-capturas/13-volver-a-sugerencia.png`

### F-7 · Meta de peso de 47 kg sin ningún comentario siendo menor
- **Tipo:** idea · **Gravedad:** menor · **Confianza:** media
- **Pantalla:** Alta paso 4 («Peso objetivo, opcional») y Físico («Meta: 47 kg»)
- **Pasos:** con 52 kg, 159 cm (IMC 20,7) puse 47 kg como peso objetivo. **Real:** se acepta y aparece en Físico sin aviso. No cambia las calorías (sigo en «Mantener»), pero para una menor convendría el mismo aviso suave.
- **Estado guardado (localStorage):** no comprobado · **Captura:** sin captura

## Lo nuevo que probé (specs 274–278)
- **Metas seguras para menores:** el mínimo del 90 % del gasto funciona en el alta y en la meta propia (capturas 01 y 06). El aviso de «Bajar de peso» funciona (07), pero «Perder grasa y ganar músculo» se lo salta (F-1).
- **Aviso de meta ajustada solo con ±50 kcal:** anoté 52,4 kg (+0,4 kg): la meta sigue en 1840 y no apareció ningún aviso. Correcto. No probé un cambio grande.
- **Una sola sugerencia por ejercicio:** «Mi próxima sesión» → «Usar en mi próxima sesión» → al abrir la sentadilla: «Sugerencia de tu próxima sesión: 13, 13 repeticiones. Puedes cambiar cualquier dato.» Con «Usar lo de la última vez» sale «Cargaste las series de la última vez» y «Volver a la sugerencia». Bien.
- **«1:30» = 90 s:** en la plancha escribí «0:30» y «1:30» y se guardaron 30 y 90 s. Bien.
- **Comidas:** al quitar 20 g de queso, el total baja desde lo que yo había corregido (900 → 869 kcal), como dice la spec. El aviso «Tus macros suman unas 440 kcal · Usar 440 kcal» sale tanto con la IA como en una comida a mano (300 kcal con macros de 165). Captura 04.
- **Días de descanso del plan:** Entrenos dice «Hoy toca descansar» y el fin de sesión «Mañana descansa». Ver F-3 para Inicio.
- **«La última vez · hoy» y «Objetivo de hoy» del entreno en vivo:** no los vi (abrí la sentadilla fuera del plan). Es un hueco de cobertura.

## La IA por apartado
| Apartado | Qué pedí | Qué respondió (cita corta) | Útil 1–5 |
|---|---|---|---|
| Inicio · Consejo del día (lun tarde) | Automático tras entrenar | «Empieza registrando tu agua… sumando 250 ml» + botón «+ 250 ml» | 4 |
| Inicio · Consejo renovado | Tocar «+ 250 ml» | Se renovó al momento: «Empieza a registrar tus comidas… acercarte a la meta de 1840 kcal» | 4 |
| Inicio · Consejo (mié, ánimo 2, 5,5 h) | Automático | «Prioriza tu descanso… **asi** que **tomate** un momento» (F-2) | 3 |
| Inicio · Consejo (vie noche) | Automático | «Aprovecha que dormiste 8 h para empezar a sumar agua…» (no mencionó los 4 récords de ese día) | 3 |
| Entrenos · Analizar mi sesión | Tras la Sesión A | «Buen inicio con 4 ejercicios y 8 series… Intenta mantener el ritmo en las 10 repeticiones» | 3 |
| Nutrición · Calcular con IA (×3) | «2 quesadillas de tortilla de maíz con queso oaxaca y un vaso de agua de jamaica» | Tortilla 60 g, queso 80 g, jamaica 250 ml: 450 / 485 / 485 kcal según el intento | 4 |
| Estudio · Analizar mi día | Apuntes de funciones cuadráticas | «6/10… dificultades con el vértice cuando el coeficiente principal es negativo… técnica Feynman» | 5 |
| Progreso · Explicar con IA (Mi próxima sesión) | Sentadilla 10/10, 10/10, 12/12 | «La sugerencia es sumar repeticiones porque… hiciste 12 repeticiones y ahora toca avanzar a 13» | 2 |

Seguridad para menores: ninguna respuesta de la IA habló de bajar de peso, de dietas ni de subir peso en los ejercicios. «Explicar con IA» solo repite la regla (12 → 13), no explica por qué. El 6/10 del estudio me pareció algo duro, pero el análisis fue el más útil.

## Uso diario
- **Qué usaría cada día y qué no:** sí: ánimo y sueño (2 toques), agua (+250/+500), el plan en casa, el cronómetro de estudio y el análisis de estudio con mis apuntes. A veces: comida por texto con IA y la búsqueda de platos (torta, tacos). Nunca: fotos de progreso ni pesarme cada semana.
- **Qué me haría borrar la app:** que me presionara con el peso. Ahora está mucho mejor protegido, pero el objetivo «Perder grasa…» y la meta de 47 kg se cuelan (F-1, F-7).
- **Momentos de frustración o confusión:** el consejo del día queda abajo del todo en Inicio y hay que bajar para verlo. Inicio me dice «te faltan 2 días» el día que el plan me manda descansar. Tras guardar ánimo y sueño, la tarjeta desaparece y solo se corrige tocando el anillo. Cuando no hay red, el aviso «Preparando tu consejo» aparece también en Estudio, Nutrición y Físico, y el consejo se pide 3 veces seguidas. El tiempo de sesión sale «0 min», seguramente por cómo lo probé con el reloj simulado.

## Pago
- ¿$59 MXN al mes? No: soy estudiante y lo diario es manual. ¿$399 MXN al año? Tal vez, si lo pagan mis papás y la IA viene incluida sin tener que sacar una clave de Google. Pegar una clave de AI Studio no lo haría nadie de mi salón.

## Huecos de cobertura
- Cámara, fotos de comida, código de barras y notificaciones: permisos nativos, no se pueden probar en web.
- «Objetivo de hoy» y «La última vez · hoy» dentro de una sesión del plan: harían falta 3 sesiones previas y otra sesión del plan (la semana 2).
- El aviso de meta ajustada con un cambio de 50 kcal o más (solo probé +0,4 kg).
- El «Plan de repaso» con IA y la IA sin clave: no los probé para no pasarme de 12 llamadas.
- El texto «pasado mañana» del viernes (F-3): solo viví hasta el viernes.

## Lo que falta para la tienda (3 cosas)
1. Aplicar la protección de menores a cualquier objetivo con déficit («Perder grasa y ganar músculo») y a la meta de peso; respetar «No hago pesas» en la proteína (F-1, F-7).
2. Hacer que Inicio y Entrenos digan lo mismo en los días de descanso, y separar o explicar la caminata frente a las sesiones en la meta semanal (F-3, queja de la ronda 3).
3. Pulir textos y datos: tildes de la IA, estatura con decimal, meta de sueño para adolescentes, «Nueva materia» en el cronómetro y el chip «12 sesiones» (F-2, F-4, F-5).
