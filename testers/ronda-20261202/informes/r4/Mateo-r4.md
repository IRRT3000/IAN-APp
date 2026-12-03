# Informe de Mateo — ronda 4

**Perfil:** 19 años, estudiante de Ingeniería. Estudio a diario (Cálculo II, Física I, Programación), duermo 5–6 h y hago calistenia 2 días (dominadas, fondos, plancha). Quiero que la app me diga cuándo progresar. · **Días vividos:** 5 (lun 14 – vie 18 dic 2026, mañana, tarde y noche) · **IA:** real · **Llamadas a la IA:** 12 (1 de validación de la clave + 11 de generación). Desde el día 3 bloqueé la IA salvo para «Explicar con IA», porque Inicio gasta una llamada cada vez que abro la app después de registrar algo.
**Nota general (1–10):** 7 (ronda anterior: «primera vez»)

Nota de entorno: al empezar, el servidor de 8099 no respondía. Lo volví a levantar en estático con la misma compilación de `/tmp/ixn-web`, sin compilar nada. Había un perfil y capturas de un intento anterior de «Mateo» (06:47–06:57) sin informe. Moví el perfil a `/tmp/ixn-perfiles/r4-mateo.prev-*` y las capturas a `Mateo-r4-capturas/intento-anterior/`, y empecé de cero.

## Fallos encontrados

### F-1 · «Explicar con IA» se inventa lo que hice
- **Tipo:** bug · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Entrenos → Ver progreso (Dominadas pronadas) → Mi próxima sesión
- **Pasos para reproducir:** 1. Dominadas: 11/12 con 5·5·4, 15/12 con 6·5·4, 18/12 con 7·6·4. 2. Abrir «Ver progreso» → «Explicar con IA».
- **Esperado:** que explique la sugerencia con mis series reales (7·6·4). · **Real:** «La sugerencia es repetir las 7 repeticiones de las 3 series logradas el viernes 18 de diciembre…». Solo hice 7 en la primera serie. Antes de la IA, la tarjeta decía «La última vez quedaste corto en la serie 2», y eso tampoco cuadra: con el objetivo de hoy (7·6·5) me quedé corto en la 3.ª serie.
- **Estado guardado (localStorage):** coincide: `progresion_ia_v1:dominadas pronadas:2026-12-18` guarda ese mismo texto.
- **Captura:** `Mateo-r4-capturas/10-explicar-con-ia.png`, `09-mi-proxima-sesion.png`

### F-2 · Dos formas de progresar que no encajan (Objetivo de hoy y Mi próxima sesión)
- **Tipo:** ux · **Gravedad:** molesto · **Confianza:** media
- **Pantalla:** entreno en vivo y Mi próxima sesión
- **Pasos para reproducir:** 1. Con una sola sesión previa (15/12, 6·5·4), el «Objetivo de hoy» en vivo me da 7·6·5, «una repetición más». 2. En «Mi próxima sesión» del mismo ejercicio sale «Necesito más sesiones para recomendarte. Llevas 2 de 3». 3. Con 3 sesiones, la sugerencia pasa a «Repite 7 repeticiones» = 7·7·7.
- **Esperado:** un solo criterio y un mismo texto en los dos sitios. · **Real:** en vivo progresa con 1 sesión, la tarjeta pide 3. «Repite 7» suena a mantener, cuando 7·7·7 es subir (nunca hice 7 en todas). Lo bueno: tras «Usar en mi próxima sesión», el modo en vivo muestra «Sugerencia de tu próxima sesión: 7, 7, 7» con «Usar lo de la última vez». Ahí sí coincide.
- **Estado guardado (localStorage):** no comprobado (la clave de la sugerencia guardada no la busqué)
- **Captura:** `08-objetivo-hoy-dominadas.png`, `09-mi-proxima-sesion.png`

### F-3 · El plan de repaso se queda en el día que lo armé y dice «Hoy»
- **Tipo:** bug · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Estudio → Plan de repaso
- **Pasos para reproducir:** 1. Lunes 14, 23:15: armar el plan (IA). 2. Estudiar martes, miércoles, jueves y viernes; el jueves resuelvo el problema 7 de tiro parabólico («Bien»). 3. Abrir Estudio el viernes 18.
- **Esperado:** un plan al día, o al menos «Hoy/Mañana» respecto a hoy. · **Real:** el viernes sigue diciendo «Plan del 14 de diciembre · Hoy · 45 min · Física I: Tiro parabólico…» y «Mañana · Cálculo II…». Esos «Hoy» y «Mañana» son del lunes, y ese tema ya lo dominé. Además, a las 23:15, después de 96 min, me propuso 45 min más «hoy».
- **Estado guardado (localStorage):** coincide (`plan_repaso_v1:2026-12-14` y ninguno posterior)
- **Captura:** `07-plan-repaso-viejo.png`

### F-4 · Sin red, «Volver a armar el plan» solo dice «No se pudo armar el plan»
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Estudio → Plan de repaso (IA bloqueada)
- **Pasos para reproducir:** 1. Sin conexión con Gemini. 2. «Volver a armar el plan».
- **Esperado:** decir que falta conexión y conservar el plan viejo marcado como viejo. · **Real:** aviso genérico, y el plan del 14 se queda como si fuera de hoy.
- **Estado guardado (localStorage):** coincide · **Captura:** sin captura

### F-5 · La plancha (por tiempo) nunca recibe objetivo
- **Tipo:** idea · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** entreno en vivo, Plancha isométrica abdominal
- **Pasos para reproducir:** 1. Martes: 45·40·35 s. 2. Viernes: abrir la plancha.
- **Esperado:** algo como «Objetivo de hoy: 50·45·40 s». · **Real:** solo «La última vez · martes 15 de diciembre · 45 s · 40 s · 35 s» y «Repetir». Las dominadas y los fondos sí tienen objetivo. La entrada «0:45» = 45 s funciona bien.
- **Estado guardado (localStorage):** coincide (`segundos: true`) · **Captura:** sin captura

### F-6 · «Usar objetivo» pone «0» en el peso corporal
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** media
- **Pantalla:** entreno en vivo, Dominadas
- **Pasos para reproducir:** 1. Abrir dominadas con un objetivo. 2. «Usar objetivo».
- **Esperado:** el campo vacío con «Mi peso». · **Real:** el campo de peso queda en `0`; lo guardado es correcto (peso 0, corporal).
- **Estado guardado (localStorage):** coincide · **Captura:** sin captura

### F-7 · Textos de constancia que no entiendo
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Entrenos (cabecera) e Inicio
- **Pasos para reproducir:** abrir Entrenos el miércoles y luego el viernes.
- **Esperado:** algo claro. · **Real:** miércoles «Entrenaste 1 de 2 días desde tu primer registro», viernes «1 de 4 días desde tu primer registro», justo al lado de «1 de 2 días esta semana». Parece que la meta semanal es 4. En Inicio, «Entrenaste 0 de 2 días esta semana» sí usa mi meta (bien).
- **Estado guardado (localStorage):** no aplica · **Captura:** sin captura

### F-8 · La tarjeta del día: el consejo no sale por la mañana y el botón no tiene que ver
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** media
- **Pantalla:** Inicio → Resumen del día
- **Pasos para reproducir:** 1. Lunes 7:50: anotar sueño y ánimo. 2. Reabrir.
- **Esperado:** después del check-in, el consejo. · **Real:** el lunes la tarjeta desaparece y el consejo no aparece hasta la tarde. El martes sí aparece, pero «Prioriza tu descanso hoy» lleva el botón «Ver tu año», que no tiene que ver. Además, el primer toque de «Dormir media hora menos» con el sueño vacío pone 7 h, así que tuve que pulsarlo 4 veces para llegar a 5,5 h.
- **Estado guardado (localStorage):** coincide (`checkin_v1`) · **Captura:** sin captura

### F-9 · Estatura con decimal: la acepta, pero luego muestra 175
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** alta, paso 4 → «Perfil listo»
- **Pasos para reproducir:** escribir «174,5».
- **Esperado:** según la spec, se redondea a cm (ok). · **Real:** el resumen del paso pone «174.5 cm», con punto, aunque escribí con coma; después, «Estatura 175 cm» sin avisar. Funciona como dice la spec, pero sorprende.
- **Estado guardado (localStorage):** coincide (`alturaCm: 175`) · **Captura:** `01-estatura-decimal.png`

## Lo que funcionó bien (novedades de esta versión)
- Comidas: con la porción a partir de lo corregido, 1350/60 → «½» → 675/30/97,5/26 → «1» → 1350/60/195/52. Con 500 kcal y macros de 1488, al guardar sale «Las calorías no cuadran» con «Revisar / Usar 1488 kcal / Guardar igual». Perfecto (`04-aviso-kcal-no-cuadran.png`).
- El cronómetro de estudio sigue contando con la app cerrada (de 8:10 a 9:00 propone 51 min) y la sesión se guarda bien.
- Con la IA real, el consejo del día se renueva al registrar: tras +250 ml pasa de «Empieza registrando tu agua» a «Anota tu comida de hoy». Tildes bien, sin frases cortadas.
- El borrador del entreno en vivo se recupera al reabrir la app.

## La IA por apartado
| Apartado | Qué pedí | Qué respondió (cita corta) | Útil 1–5 |
|---|---|---|---|
| Inicio, consejo (tarde) | automático | «Hoy ya estudiaste 51 minutos y dormiste 5,5 horas, pero no registraste agua…» | 3 |
| Inicio, consejo tras registrar agua | automático | «…tomaste 250 ml de agua. Para avanzar hacia tu meta de ganar músculo, registra tu primera comida…» | 3 |
| Inicio, consejo (mar, mañana) | automático | «Como hoy te sentiste mal y dormiste 5,5 horas, descansa lo necesario…» (botón «Ver tu año») | 2 |
| Inicio, consejo (vie, noche) | automático | «Hoy ya completaste 3 ejercicios, pero no registraste comidas…» | 3 |
| Nutrición, Calcular con IA | torta de milanesa + refresco de 600 ml | 1450 kcal desglosadas por ingrediente (bolillo, milanesa, frijoles, aguacate, refresco), cuadra con los macros | 5 |
| Estudio, Analizar mi día | 2 sesiones con apuntes | «6/10 … resuelve paso a paso la integral de sec^3(x)…», técnica Feynman y problema 7; usa «interleaving» en inglés y es largo | 4 |
| Estudio, Plan de repaso | lunes noche | «Hoy · 45 min Física I…», «Dedica un momento mañana para mejorar tu comprensión» (genérico) | 2 |
| Entrenos, Explicar con IA | dominadas 7·6·4 | «…repetir las 7 repeticiones de las 3 series logradas…» (falso) | 1 |
Nota: el análisis del día hizo 2 llamadas seguidas (4 s de diferencia); no sé si es un reintento.

## Uso diario
- Qué usaría cada día y qué no: el cronómetro y las sesiones de estudio con apuntes, el análisis del día (lo mejor de la app para mí) y el check-in de sueño. Entrenos, 2 veces por semana. Nutrición casi no: me da flojera.
- Qué me haría borrar la app: que la IA me diga cosas falsas de mis series (F-1) y un plan de repaso que no cambia en días (F-3). Justo lo que quería: «cuándo progresar» y «qué repasar».
- Momentos de frustración o confusión: «1 de 4 días desde tu primer registro»; un «Repite 7» que en realidad es subir; la plancha sin objetivo; «Kilos movidos 0 kg» en calistenia no me sirve; los planes de 6 semanas son de 3 días y yo entreno 2, y no hay ninguno de calistenia con dominadas.

## Pago
- ¿$59 MXN al mes? Quizá, por el análisis de estudio. ¿$399 MXN al año? Todavía no: la parte de progresión (mi motivo para entrenar con la app) me dio una explicación falsa, y el plan de repaso se queda viejo. Si eso se arregla, sí pagaría el año.

## Huecos de cobertura
- Notificaciones y recordatorios (nativos): no se pueden probar en web.
- Fotos de comida y de progreso (cámara): no las probé.
- Con 2 entrenos en 5 días no llegué a una «próxima sesión» real después de la sugerencia: la vi en el mismo día. Para tener 3 sesiones, añadí una del viernes 11 desde la semana anterior.
- Desde el día 3 bloqueé la IA automática para no pasar de 12 llamadas: el consejo de esos días no lo valoré.
- Metas para menores y aviso de «Bajar de peso»: no aplican (tengo 19 años y mi objetivo es ganar músculo).

## Lo que falta para la tienda (3 cosas)
1. Que «Explicar con IA» y «Mi próxima sesión» usen mis series reales y el mismo criterio que el «Objetivo de hoy», y que se incluyan ejercicios por tiempo.
2. Un plan de repaso que se rehaga solo cada día, con «Hoy» y «Mañana» del día real, y que no proponga 45 min más a las 23:15.
3. Textos de constancia claros y una rutina de calistenia de 2 días.
