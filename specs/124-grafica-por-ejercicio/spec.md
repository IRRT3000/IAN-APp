# Spec 124: gráfica de progreso por ejercicio

Esta spec cubre la parte de ejercicios de la idea 6 de `ideas-nuevas.md`: «una línea de 1RM estimado o de peso máximo, con ejes y valores, en la que al tocar un punto se abre esa sesión». La pidió el gym avanzado y la aprobó ian en el grill-me del 2026-11-29 a las 18:43 UTC. La parte del peso ya está hecha en las specs 081 y 110. La Spec 115 prevé que esta gráfica tenga su botón de IA.

## Lo que ya existe
`ModalProgresoEjercicio` (Spec 030) muestra los récords, un selector de 1RM, peso máximo y volumen, y barras de las últimas 12 sesiones, sin eje ni valores y sin poder tocarlas. Debajo tiene la lista de sesiones.

## Requisitos
- **RF-1. Línea con ejes.** La gráfica pasa a ser una línea (con `react-native-svg`, que ya está instalada) con puntos, y conserva el selector de métrica.
  - **Eje Y:** 3 marcas con su valor en kg («80», «90», «100»), redondeadas a un paso cómodo (2,5, 5 o 10 kg). El rango mínimo es de 10 kg, para que medio kilo no parezca un salto.
  - **Eje X:** fechas con el mismo reparto que la gráfica de peso (`cadaCuantasFechas`, Spec 110), de modo que ninguna se corta ni se pisa.
  - **Valores:** el último punto lleva su valor escrito («93,5 kg») y el récord del periodo se marca con un punto relleno distinto y la etiqueta «Récord».
- **RF-2. Rango.** Hay un selector de 4 rangos: «12 sesiones» (por defecto), «3 meses», «1 año» y «Todo». Con más de 60 sesiones, la gráfica muestra como mucho 60 puntos. Primero agrupa por semana; si aún son más de 60, agrupa por mes. En cada grupo toma la mejor sesión y siempre incluye el récord. Debajo de la gráfica se indica: «Mejor sesión de cada semana» o «Mejor sesión de cada mes».
- **RF-3. Tocar un punto.** Cada punto tiene un área táctil en una capa transparente sobre el SVG. El área ocupa todo el alto de la gráfica (160 px) y, a lo ancho, exactamente su porción del ancho de los puntos, así que las áreas nunca se solapan; la primera y la última cubren además el margen del lado. Con pocos puntos en un teléfono ancho el área supera los 44 px, pero con muchos puntos, o en pantallas estrechas, puede quedar por debajo de 24 px. Eso se acepta por la excepción «Equivalente» del criterio WCAG 2.5.8: la misma acción tiene controles que sí cumplen en la misma pantalla, «Recorrer puntos» (con «Abrir sesión») y las filas de la lista de sesiones. Al tocarlo se abre la sesión de ese día en una hoja con la fecha, las series (`peso × reps`, el tipo de serie de la 121 si está implementada), el 1RM y el volumen. La fila de la lista de sesiones también abre esa hoja.
- **RF-4. Accesible.** La gráfica tiene un resumen en texto (como hoy). Además, «Recorrer puntos» muestra «Anterior» y «Siguiente», que van punto a punto. Cada paso anuncia, por ejemplo, «12 de noviembre: 1RM 93,5 kilos. Récord» y resalta el punto en la gráfica. En la web, cuando la gráfica tiene el foco, las flechas izquierda y derecha hacen lo mismo. El punto resaltado se puede abrir con «Abrir sesión».
- **RF-5. Explicar mi progreso con IA.** Bajo la gráfica hay un `BotonIA` (Spec 115) «Explicar mi progreso». Manda a Gemini los puntos visibles (fecha y valor de la métrica, como mucho 60), el nombre del ejercicio y la métrica, y pide en JSON `{ resumen ≤ 240, consejo ≤ 160 }` (por ejemplo, si hay estancamiento, qué probar). Sin clave aparece desactivado. La respuesta se guarda por ejercicio, métrica y fecha del último punto, para no volver a pedirla.

## Criterios de aceptación
- **CA-1.**
  - `escalaEje([80, 92.5, 93.5])` devuelve `{ min: 80, max: 100, marcas: [80, 90, 100] }`.
  - `escalaEje([60, 60.5])` devuelve un rango de 10 kg que contiene los dos valores.
  - Con un solo valor, centra el rango en ese valor.
  - Las marcas siempre son múltiplos del paso.
  - `escalaEje([4200, 5100], { rangoMinimo: 0 })` devuelve las marcas 4000, 5000 y 6000.
  - `escalaEje([90], { rangoMinimo: 10 })` devuelve 85, 90 y 95.
- **CA-2.**
  - `puntosGrafica(historial, { rango: 'todo' })` con 200 sesiones devuelve como mucho 60 puntos, uno por semana: el de mejor métrica, con su fecha real.
  - El récord del historial está entre ellos.
  - Con 400 sesiones en 3 años devuelve como mucho 60 puntos, agrupados por mes, con el récord.
  - Con «12 sesiones» devuelve las 12 últimas sin agrupar.
- **CA-3.**
  - Tocar el punto del 12/11 abre la hoja con las series de ese día.
  - Tocar la fila de esa fecha en la lista abre la misma hoja.
  - En RNTL se comprueba con `getByLabelText('Abrir sesión del 12 de noviembre')`.
- **CA-4.**
  - «Siguiente» pasa por los puntos en orden y cada paso llama a `anunciar` con el texto del RF-4.
  - En la web, la flecha derecha hace lo mismo.
  - El punto activo tiene un estilo distinto (comprobado por `testID`).
- **CA-5.**
  - Con una clave y Gemini simulados, «Explicar mi progreso» muestra `resumen` y `consejo`, y lo guarda con la clave `@fitness_tracker_explicacion_progreso_v1:<ejercicio>:<metrica>:<fecha>`.
  - Al reabrir no vuelve a llamar.
  - Sin clave, el botón aparece desactivado y hay 0 llamadas.
  - Una respuesta que no es válida no se guarda.
  - Las claves viajan en el respaldo, con un tope de 30 y la poda de las más antiguas.
- **CA-6.**
  - Gate en verde. Los tests de la Spec 030 se actualizan si cambian los textos, y el diff explica por qué.
  - En Chromium a 390 px, con 30 sesiones, ninguna fecha del eje se corta (se mide con `getBoundingClientRect` dentro de la tarjeta) y tocar un punto abre la sesión.
  - Video de 30 s o menos.
