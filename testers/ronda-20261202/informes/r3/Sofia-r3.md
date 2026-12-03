# Informe de Sofia — ronda 3

**Perfil:** 17 años, estudiante de prepa, principiante, entreno en casa sin pesas 3 días (sentadillas, lagartijas, plancha), agua, ánimo, sueño y a veces comidas a mano; móvil nivel medio · **Días vividos:** 5 (lun 7 – vie 11 dic 2026, mañana/tarde/noche) · **IA:** simulada (Gemini bloqueada con `context.route`) · **Llamadas a la IA:** 0
**Nota general (1–10):** 7 (ronda anterior: primera vez)

## Fallos encontrados

### F-1 · Una menor puede fijarse 1000 kcal sin ningún aviso
- **Tipo:** bug · **Gravedad:** bloqueante · **Confianza:** alta
- **Pantalla:** Nutrición → «Editar meta diaria» → Meta propia
- **Pasos para reproducir:** 1. Perfil de 17 años, 52 kg, 158 cm. 2. Nutrición → Editar meta diaria. 3. Calorías 1000 → Guardar meta.
- **Esperado:** para menores, bloquear o al menos avisar (como en el alta: «Tienes menos de 18 años… consúltalo con un profesional») y un mínimo más alto. · **Real:** se guarda con un simple «Meta guardada»; el único límite es el genérico «entre 800 y 8000». El texto «¿Tu médico te dio metas?» no frena a nadie.
- **Estado guardado (localStorage):** coincide (`{"modo":"manual","calorias":1000,"proteinas":50,…}`)
- **Captura:** `Sofia-r3-capturas/07-meta-1000kcal-menor.png`

### F-2 · Cambiar a «Bajar de peso» con un toque, sin aviso de menor
- **Tipo:** ux · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Físico → Objetivo
- **Pasos para reproducir:** 1. Con IMC normal (20,8) tocar «Bajar de peso». 2. Ir a Inicio y Nutrición.
- **Esperado:** el mismo aviso de menor del alta y una confirmación. · **Real:** solo un toast «Objetivo: Bajar de peso. Tus metas se recalculan» con Deshacer. La meta baja a 1650 kcal y la proteína sube de 62 a 83 g aunque elegí «No hago pesas». En Físico y Nutrición ya no aparece ningún aviso de menor. El recorte es suave (−180 kcal), eso sí.
- **Estado guardado (localStorage):** coincide (`objetivo:"Definición"`, metas auto 1650)
- **Captura:** `Sofia-r3-capturas/06-bajar-peso-sin-aviso.png`

### F-3 · Una caminata de 20 min cuenta como día de entreno y cumple la meta semanal
- **Tipo:** ux · **Gravedad:** molesto · **Confianza:** alta
- **Pantalla:** Inicio («Tu constancia») y Entrenos
- **Pasos para reproducir:** 1. Lunes y miércoles, sesiones del plan en casa. 2. Jueves: Registrar → Caminé → 20 min.
- **Esperado:** distinguir caminata de sesión, o al menos no dar la meta por cumplida. · **Real:** el jueves sale «Entrenaste 3 días esta semana · Meta de la semana cumplida.». El viernes, tras la 3.ª sesión, pone «Meta cumplida · 4 días». Engaña un poco: yo solo hice 2 sesiones de fuerza.
- **Estado guardado (localStorage):** coincide (la caminata se guarda en `entrenamientos` como «Caminar», grupo Cardio)
- **Captura:** sin captura

### F-4 · El plan de 3 días dice «la siguiente sesión, mañana»
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Entrenos → tarjeta del plan «Empiezo de cero»
- **Pasos para reproducir:** 1. Terminar la Sesión A el lunes. 2. Mirar la tarjeta y volver el martes.
- **Esperado:** en un plan de 3 días por semana, sugerir descansar un día. · **Real:** «Hecho por hoy. La siguiente sesión, mañana.» y el martes «Hoy toca: Sesión B». Como principiante, me hace sentir que voy atrasada si descanso.
- **Estado guardado (localStorage):** no aplica · **Captura:** `Sofia-r3-capturas/04-sesion-A-terminada.png`

### F-5 · La meta de sueño es de 7 h para una adolescente y no hay ningún mensaje con poco sueño
- **Tipo:** idea · **Gravedad:** menor · **Confianza:** media
- **Pantalla:** Inicio, anillo «Sueño»
- **Pasos para reproducir:** 1. Perfil de 17 años. 2. Jueves: ánimo 2 «Mal» y 5,5 h de sueño.
- **Esperado:** una meta de 8–10 h para menores y un mensaje suave si duermo poco y estoy mal. · **Real:** «5,5 / 7 h», sin comentario (con la IA apagada no hay nada que lo interprete).
- **Estado guardado (localStorage):** coincide (`"2026-12-10":{"animo":2,"suenoHoras":5.5}`) · **Captura:** sin captura

### F-6 · El cronómetro de estudio no deja crear una materia
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** alta
- **Pantalla:** Estudio → Cronómetro → «¿Qué vas a estudiar?»
- **Pasos para reproducir:** 1. Con solo «Química» creada, tocar Cronómetro.
- **Esperado:** un botón «Nueva materia», como en «Nueva sesión». · **Real:** solo están Química, Cancelar y Empezar. Para estudiar Mate tuve que salir y crearla desde «Nueva sesión». Lo bueno: el cronómetro sobrevive a cerrar la app (31 min precargados al terminar).
- **Estado guardado (localStorage):** coincide · **Captura:** sin captura

### F-7 · Detalles en «Ver progreso» y en el ejercicio suelto
- **Tipo:** ux · **Gravedad:** menor · **Confianza:** media
- **Pantalla:** Ver progreso de Sentadilla; ejercicio abierto desde «Empezar ejercicio»
- **Pasos para reproducir:** 1. Con 3 sesiones, abrir Ver progreso. 2. Abrir la sentadilla desde Recientes.
- **Esperado:** etiquetas claras; en un ejercicio de peso corporal, nada de columna de peso. · **Real:** el chip dice «12 sesiones» cuando tengo 3 (parece que dice cuántas llevo). Fuera del plan, la sentadilla con peso corporal muestra la columna «Peso (kg)» con «Mi peso». No sugiere subir peso, pero invita a poner uno. Tampoco encontré «Sentadilla con peso corporal» en la lista del catálogo (solo en Recientes); no pude confirmar si es por el scroll.
- **Estado guardado (localStorage):** no aplica · **Captura:** `Sofia-r3-capturas/09-precarga-en-vivo.png`

### F-8 · Fecha de nacimiento: escribí 14 y se guardó 04
- **Tipo:** no-concluyente · **Gravedad:** menor · **Confianza:** baja
- **Pantalla:** Alta, paso 3
- **Pasos:** click en «Día» y tecleo «14» sin pausa. **Real:** «04/03/2009». Con una pausa tras el click ya no se pierde la primera tecla en otros campos. No pude confirmarlo: casi seguro que es por la velocidad de mi script y no un fallo de la app. La edad (17) salió bien igualmente.
- **Estado guardado (localStorage):** coincide con lo que se ve (`2009-03-04`) · **Captura:** sin captura

## Lo nuevo que probé (specs 263–273)
- **Mi próxima sesión:** funciona y es adecuada para mí. Con 1 sesión pone «Necesito más sesiones… Llevas 1 de 3». Con 3 sesiones (10/10, 12/12, 12/12) pone «Próxima vez: 13, 13 repeticiones», **sin subir peso**. «Usar en mi próxima sesión» muestra «Lista para tu próxima sesión», y al abrir la sentadilla aparece «Sugerencia de tu próxima sesión: 13, 13 repeticiones. Puedes cambiar cualquier dato.» con 13/13 precargado. «Usar lo de la última vez» la devuelve a 12/12. Si descarto el ejercicio, la sugerencia sigue guardada (`progresion_pendiente_v1`). Capturas 08 y 09.
- **Plancha en segundos:** «Seg» en la tabla y «Mejor tiempo 20 s» en el progreso. Bien.
- **Proteína para quien no hace pesas:** la opción «No hago pesas» existe y da 62 g (1,2 g/kg) con «Mantener». Ver F-2 para lo que pasa al cambiar de objetivo.
- **Interruptores accesibles:** en Configuración, todos los interruptores tienen nombre y estado (`role=switch`, `aria-checked`).
- **Estudio con materia al empezar:** el cronómetro pregunta la materia antes de arrancar (ver F-6).
- **Tarjeta de la semana / consejo que se renueva:** no la encontré. Con la IA apagada solo vi el botón gris «Consejo del día con IA» (hueco de cobertura).

## La IA por apartado
| Apartado | Qué pedí | Qué respondió (cita corta) | Útil 1–5 |
|---|---|---|---|
| Inicio · Consejo del día | Tocar el botón | Botón desactivado; al forzarlo: «La IA de IXN es gratis: solo necesitas una clave de Google…» | — (IA simulada) |
| Entrenos · Analizar mi sesión | Ver estado | «No disponible: activa la IA gratis en Configuración.» | — |
| Nutrición · Foto | Ver estado | «Para analizar fotos con IA, actívala gratis en Configuración.» | — |
| Estudio · Plan de repaso | Tocar | Botón desactivado, sin texto visible del porqué | — |
| Progreso · Explicar con IA | Ver estado | Desactivado con aviso accesible | — |

Sin IA, la app **no se rompe**: no hubo errores de página y todo lo manual funciona. Al buscar platos hay una lista local con kcal aproximadas (quesadilla, tacos, frijoles, cereal…) que me salvó, y una comida sin kcal avisa «no sumará a tu meta». Lo malo: hay muchos botones grises con «IA» repartidos por todas partes.

## Uso diario
- **Qué usaría cada día y qué no:** sí agua (los botones +250/+500 son rapidísimos), ánimo y sueño (2 toques), el plan «En casa, sin material» y el cronómetro de estudio. A veces, la búsqueda de platos. Nunca: fotos de progreso, peso diario ni la revisión semanal («anota tu peso al menos 4 días»), que a mi edad no me apetece.
- **Qué me haría borrar la app:** que me empujara a dietas. Ahora mismo no lo hace sola, pero me deja ponerme 1000 kcal sin decir nada (F-1).
- **Momentos de frustración o confusión:** el +1 de sueño empieza en 7 h y me pasé a 9 h sin querer. Tras guardar, la tarjeta de ánimo y sueño desaparece y solo se corrige tocando el anillo «Sueño», que no es obvio. «Ánimo y sueño» en Registrar no abre nada: solo baja hasta la tarjeta. En el plan, el tiempo de sesión sale «0 min» (seguramente por cómo lo probé). Y ver tantos «IA» desactivados se siente como una app a medias.

## Pago
- ¿$59 MXN al mes? No: soy estudiante y casi todo lo que uso es gratis y manual. ¿$399 MXN al año? Tal vez, si mis papás pagan y la IA viniera incluida sin tener que sacar una clave de Google. Hoy no.

## Huecos de cobertura
- La IA real (simulada por instrucción): no valoré su calidad.
- Fotos de comida o de progreso, cámara, código de barras y notificaciones: permisos nativos, no se pueden probar en web.
- No encontré la «tarjeta de la semana» ni el consejo que se renueva al registrar sin conexión.
- Solo 5 días: no vi las semanas 3+ del plan («flexiones con rodillas desde la semana 3») ni la revisión semanal de peso.

## Lo que falta para la tienda (3 cosas)
1. Protección real para menores en metas manuales y cambio de objetivo: mínimo de kcal por edad, aviso y confirmación (F-1, F-2).
2. Separar caminatas de sesiones en la meta semanal y ajustar los mensajes del plan a días alternos (F-3, F-4).
3. Menos botones de IA muertos cuando no hay clave: agruparlos o esconderlos tras un único «Activa la IA», y una meta de sueño adecuada a la edad (F-5).
