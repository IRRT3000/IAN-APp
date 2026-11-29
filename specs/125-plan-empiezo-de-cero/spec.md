# Spec 125: plan «Empiezo de cero» (en casa, en gimnasio y «caminar y movilidad»)

Esta spec cubre la idea 12 de `ideas-nuevas.md`. Estos perfiles la pidieron:
- **Principiante:** «necesito una plantilla en casa, con las repeticiones ya puestas, un peso orientativo y una imagen de cómo se hace cada ejercicio. Hoy las plantillas son de gimnasio y me dejan sola».
- **Accesibilidad:** rutinas hechas para no tener que buscar en el catálogo, con imágenes que tengan texto alternativo.
- **Adulto mayor:** «caminar y movilidad».

ian la aprobó en el grill-me del 2026-11-29 a las 18:43 UTC (pregunta 6). Se usan las imágenes que ya tienen los ejercicios, más pasos escritos y el aviso de que no sustituye a un profesional. Los GIFs quedan para más adelante.

## Requisitos
- **RF-1. Tres planes guiados.** En «Rutinas» (`ModalRutinas`), por encima de «Plantillas», aparece una sección «Empiezo de cero» con tres tarjetas:
  - **En casa, sin material:** 6 semanas, 3 días por semana, dos sesiones que se alternan (A y B). Se hace con el propio cuerpo: sentadilla, flexiones (en la pared o de rodillas en las semanas 1 y 2), puente de glúteo, cuadrupedia, plancha y abdominales cortos.
  - **En gimnasio:** 6 semanas, 3 días por semana, sesiones A y B con máquinas (prensa, jalón al pecho, press en máquina, remo en máquina, press de hombros en máquina y plancha).
  - **Caminar y movilidad:** 6 semanas, 3 días por semana. Cada día tiene una caminata, que empieza en 10 minutos y sube 5 minutos cada 2 semanas hasta 20, y una serie corta de movilidad: sentarse y levantarse de una silla, elevación de talones con apoyo, círculos de hombros y cuadrupedia.
  - Cada tarjeta dice para quién es, cuánto dura y qué material necesita.
- **RF-2. Progresión ya puesta.** Las series y las repeticiones dependen de la semana:
  - Semanas 1 y 2: 2 × 10.
  - Semanas 3 y 4: 3 × 10.
  - Semanas 5 y 6: 3 × 12.
  - Las planchas cuentan las «repeticiones» como segundos: 20, 30 y 40 s, con la nota «segundos» en la fila.
  - En el gimnasio no se pone un peso inicial fijo. La guía dice «Elige un peso con el que puedas hacer todas las repeticiones con buena técnica y te sobren 2». Las filas vienen ya con las series y las repeticiones de la semana. En el gimnasio, el peso es el de la última vez. Si completaste 12 en todas las series, sale «Subir a X kg» (+2,5 kg, de la Spec 083), que solo cambia el peso. En los ejercicios del plan no se muestran «Repetir la última vez» ni «Usar objetivo». En los de segundos, la tabla dice «SEG» y no hay objetivo.
- **RF-3. Empezar y seguir.**
  - Al pulsar «Empezar plan» aparece el aviso: «Este plan es orientativo y no sustituye a un profesional. Si tienes una lesión, dolor o una enfermedad, consulta antes con tu médico. Para si sientes dolor, mareo o falta de aire.» Tiene los botones «Entendido, empezar» y «Cancelar».
  - Con un plan activo, en Entrenos sale la tarjeta «Empiezo de cero · Semana 2 de 6 · Hoy toca: Sesión B», con los botones «Empezar sesión», «Cómo va» y «Dejar el plan» (este último pide confirmación).
  - La sesión se arranca como una rutina, con el flujo de la Spec 101. En «Caminar y movilidad», «Empezar sesión» abre primero el registro de cardio con «Caminar» y los minutos de la semana ya puestos, y después la movilidad.
  - La semana se calcula a partir de la fecha de inicio.
  - La sesión que toca (A o B) alterna según las sesiones terminadas. Una sesión cuenta como terminada cuando se acaba el último ejercicio de la rutina del plan, como mucho una vez al día.
  - Al pasar la semana 6, la tarjeta dice «¡Terminaste el plan!» y ofrece las plantillas de gimnasio o repetir el plan.
- **RF-4. Cómo se hace.**
  - En la sesión en vivo de un ejercicio del plan, y en la ficha del ejercicio en la rutina, hay un botón «Cómo se hace». Abre una hoja con la imagen del ejercicio (si existe) y su texto alternativo, 3 o 4 pasos escritos en palabras sencillas y una nota de seguridad.
  - Los ejercicios nuevos que no tienen imagen muestran el icono de siempre y los pasos.
- **RF-5. Ejercicios nuevos del catálogo.** Se añaden los que faltan para el plan en casa y para la movilidad. Llevan nombres en español, sin imagen y con `implemento: 'Corporal'`:
  - Sentadilla con peso corporal
  - Puente de glúteo en el suelo
  - Flexiones en la pared
  - Flexiones con rodillas apoyadas
  - Sentarse y levantarse de una silla
  - Elevación de talones con apoyo
  - Círculos de hombros

  No se repite ninguno que ya exista (se comprueba con `nombresEjercicio.js`).
- **RF-6. Guardado.** El estado del plan (`@fitness_tracker_plan_cero_v1`: plan, fecha de inicio, sesiones terminadas y última fecha) viaja en el respaldo y se borra con «Borrar todo». Dejar el plan no borra los entrenos que ya hiciste.

## Criterios de aceptación
- **CA-1.**
  - `PLANES_CERO` tiene los 3 planes.
  - Todos los `idCatalogo` existen en el catálogo, porque los nuevos se añaden en esta spec.
  - `rutinaDelDia(plan, { semana, sesionesHechas })` devuelve exactamente:
    - Casa, semana 1: sesión A con 2 × 10.
    - Casa, semana 3, tras 6 sesiones: sesión A con 3 × 10.
    - Gimnasio, semana 5: 3 × 12.
    - Plancha, semana 5: 40 «segundos».
  - Cada rutina pasa `esRutinaValida`.
- **CA-2.**
  - `semanaDelPlan('2026-11-01', '2026-11-15')` devuelve 3, y `semanaDelPlan(inicio, inicio)` devuelve 1.
  - Del día 43 en adelante devuelve `terminado`.
  - Se calcula con fechas locales.
  - Terminar la rutina del plan dos veces el mismo día suma 1 sola sesión.
- **CA-3.**
  - «Empezar plan» muestra el aviso. «Cancelar» no guarda nada. «Entendido, empezar» guarda el estado con la fecha de hoy.
  - La tarjeta muestra la semana y la sesión que toca, y «Empezar sesión» arranca la rutina correcta (`onEmpezar`, mock).
  - «Dejar el plan» pide confirmación y borra solo el estado.
- **CA-4.** En «Caminar y movilidad», semana 3, «Empezar sesión» abre el registro de cardio con `caminar` y 15 min ya puestos. Al guardar o cerrar, arranca la rutina de movilidad.
- **CA-5.**
  - «Cómo se hace» abre la hoja con los pasos del ejercicio. Si tiene imagen, la imagen lleva `accessibilityLabel` «Imagen: <nombre>».
  - Cada ejercicio de los 3 planes tiene entre 3 y 4 pasos y una nota de seguridad (lo comprueba un test).
  - La hoja recibe el foco y se cierra con Escape.
- **CA-6.**
  - El respaldo exporta y restaura el estado del plan. Un estado que no sea válido se descarta sin invalidar el respaldo.
  - «Borrar todo» lo elimina.
  - Los 7 ejercicios nuevos aparecen en el buscador del catálogo y no rompen los tests de las specs 112 y 113 (nombres en español y sin duplicados).
- **CA-7.** Gate en verde. En Chromium a 390 px: empezar el plan en casa, abrir «Cómo se hace» y hacer la primera sesión. El video dura 30 s o menos.
