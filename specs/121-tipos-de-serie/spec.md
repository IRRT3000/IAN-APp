# Spec 121: tipos de serie, RPE opcional, peso corporal «PC ± kg» y superseries

Esta spec cubre la idea 8 de `ideas-nuevas.md`. Esto pidieron los testers:
- **Gym avanzado:** «El calentamiento me infla el volumen y el 1RM, y las dominadas con lastre o asistidas no se pueden anotar bien. Los supersets también los necesito».
- **Principiante:** que las flexiones no pidan peso.
- **Adulto mayor:** «si añaden más botones en cada serie, me estorban».

ian lo aprobó en el grill-me del 2026-11-29 a las 18:43 UTC, con dos condiciones: un campo opcional sin tocar lo ya guardado, y el RPE oculto hasta activarlo en Configuración.

## Lo que ya existe
- En los ejercicios de peso corporal, el peso ya es opcional y el campo vacío dice «PC» (Spec 105a).
- El número de cada serie es la casilla «hecha» desde la Spec 120.

## Requisitos
- **RF-1. Modelo de datos.** Cada serie guardada puede llevar tres campos opcionales:
  - `tipo`: `'calentamiento' | 'dropset' | 'fallo'`. Si falta, la serie es normal.
  - `rpe`: de 6 a 10, en pasos de 0,5.
  - `asistida: true`: solo en peso corporal, y quiere decir que el peso es la ayuda que se resta.
  Lo guardado antes no se reescribe: una serie sin esos campos es una serie normal. Un valor que no sea válido se quita al cargar o al restaurar (no invalida el registro), y el respaldo sigue siendo compatible en los dos sentidos.
- **RF-2. Un solo botón por fila.** El icono de papelera de cada serie pasa a ser «Más opciones de la serie 2» (icono ⋯), así que no se añade ningún botón. Abre una hoja (`ModalAccesible`) con:
  - **Tipo de serie** (un grupo de radios): Normal, Calentamiento («no cuenta para tus récords»), Dropset («bajas el peso sin descansar») y Al fallo («hasta no poder más»).
  - **Esfuerzo (RPE)**, solo si está activado en Configuración: chips de 6 a 10 en pasos de 0,5 y «Sin RPE».
  - **Ayuda de máquina (asistida)**, solo en ejercicios de peso corporal: un interruptor con la nota «El peso que escribas se resta de tu cuerpo».
  - **Eliminar serie**, si hay más de una.
- **RF-3. Cómo se ve.**
  - El círculo de la serie muestra «C», «D» o «F» en lugar del número según el tipo, y ✓ cuando está hecha. Su etiqueta accesible es «Serie 2 hecha, calentamiento», y el estado lo da `aria-checked`. En edición, el círculo es texto: «Serie 2, calentamiento».
  - En peso corporal, el peso se muestra como «PC» (vacío o 0), «PC + 10 kg» (lastre) o «PC − 20 kg» (asistida). Con la asistida, el campo de peso lleva delante un «−» visible.
  - El RPE se ve como «@ 8» tras las reps, en el historial y en «La última vez».
  - Esto se aplica en la sesión en vivo, en las fichas de series del historial, en «La última vez», en la imagen de compartir y en el CSV de la 119 (en la columna `detalle`, por ejemplo «Dominadas serie 1 (asistida)»).
- **RF-4. Cálculos.**
  - Las series de calentamiento no cuentan en el volumen, el peso máximo, el 1RM, los récords, el «¿Seguro?» de valores raros, el objetivo de hoy ni el estancamiento. Sí cuentan en el número de series del día.
  - Una serie asistida cuenta 0 kg en el volumen y en el peso máximo.
  - Los agregados guardados (`pesoMaximo`, `volumenTotal`) siguen esta regla al guardar o editar. Los registros antiguos no cambian, porque no tienen calentamientos marcados.
- **RF-5. RPE oculto.** En Configuración, en la sección de entrenos, hay un interruptor «Anotar esfuerzo (RPE)», apagado por defecto, con «¿Qué significa?», que abre el glosario. Apagarlo no borra los RPE guardados, que se siguen viendo en el historial.
- **RF-6. Superseries en rutinas.** En el editor de rutinas, entre dos ejercicios seguidos, hay un interruptor «Hacer como superserie con el siguiente» (un grupo tiene como mucho 3 ejercicios; se guarda como `superserie: true`). En la lista, el grupo se ve con una barra lateral y la etiqueta «Superserie». Al empezar la rutina, el grupo se convierte en rondas: A (3 series) + B (4 series) da A, B, A, B, A, B, B. Cada paso es una serie, y «Guardar y seguir» pasa al siguiente. El descanso solo arranca tras el último ejercicio de cada ronda. La cabecera dice «Superserie · ronda 2 de 4: Press de banca → Remo con barra». Cada paso se guarda como un registro más del día.
- **RF-7. Glosario.** El glosario de la 114 suma Calentamiento, Dropset, Al fallo, RPE, PC (peso corporal) y Superserie, en palabras sencillas.

## Criterios de aceptación
- **CA-1. Datos.**
  - Al guardar, se conservan `tipo`, `rpe` y `asistida` válidos y se quitan los no válidos (`tipo: 'x'`, `rpe: 11`, `rpe: 7.3`, `asistida: 'sí'`).
  - Un registro antiguo cargado y guardado de nuevo no gana claves nuevas.
  - Un respaldo antiguo se restaura igual, y uno con series tipadas se valida bien con `entrenoEnRango`.
- **CA-2. Agregados.** Para 40×10 de calentamiento y 80×5 y 80×5 normales, se obtiene `pesoMaximo` 80, `volumenTotal` 800, `repeticiones` 10, 1RM 93,5 y 3 series. Editar ese registro y guardarlo conserva las 3 series con su tipo. Con 40×10 asistida en dominadas, se obtiene peso máximo 0 y volumen 0. `motivoValorRaro` ignora el calentamiento.
- **CA-3. Hoja de opciones.**
  - «Más opciones de la serie 2» abre la hoja. Elegir «Calentamiento» pone «C» en el círculo y la etiqueta de la casilla «Serie 2 hecha, calentamiento».
  - «Eliminar serie» la quita, con el mismo efecto que la papelera de antes.
  - Con el RPE apagado no hay chips de RPE. Con el RPE encendido, elegir 8 muestra «@ 8».
  - La asistida solo aparece en peso corporal.
- **CA-4. Textos.** `textoPesoSerie` devuelve «PC» con 0, «PC + 10 kg» con 10 y «PC − 20 kg» con 20 asistida, y «60 kg» fuera del peso corporal. Las fichas del historial y «La última vez» los usan.
- **CA-5. Superseries.** Las definen los «Ajustes» del plan (B3/B4): `expandirSuperseries` da la secuencia del ejemplo, el descanso solo va tras el último de cada ronda, 7 pasos guardan 7 registros, una rutina sin `superserie` no cambia, y `sanearRutinaEnCurso` acepta 240 pasos y rechaza 241. En el editor, un 4.º ejercicio no se puede unir (interruptor desactivado con la nota «Máximo 3 por superserie»).
- **CA-6.** Gate en verde. Los tests de la 101, la 105a, la 105b, la 108 y la 120 siguen pasando, y los que buscaban la papelera se actualizan al nuevo botón, explicado en el diff. En Chromium a 390 px, la hoja se abre, recibe el foco y se cierra con Escape. El video dura 30 s o menos.
- **CA-7.** El glosario tiene las 6 entradas nuevas.
- **CA-8.** «Anotar esfuerzo (RPE)» empieza apagado, al cambiarlo se guarda, y un valor no booleano se quita al restaurar.
