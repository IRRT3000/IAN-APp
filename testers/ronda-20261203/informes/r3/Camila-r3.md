# Camila (16, principiante, letra "Más grande") - ronda 3, commit a2843c2

Nota general: 6,5/10. Nota de diseño: 6,5/10.
Probado en web 375x812, tema oscuro, 9, 10, 11 de dic y paso al 1 de ene (cambio de mes). IA real: 6 llamadas (probar clave, calcular comida, plan de repaso x2, resumen del día, analizar sesión). No sale ninguna clave en capturas (borré la única donde se veían 4 caracteres).

## Hallazgos (más importantes primero)
1. Nombre largo cortado sin "..." en dos sitios. Pasos: alta con nombre de 40 caracteres con emojis. Pantalla "Perfil listo": el título "Cami 🌸✨ Camila Fernández de la Torre" se corta pegado al borde derecho. En Inicio el saludo ocupa 3 líneas, se corta ("Camila Fernández d...") y empuja los anillos hacia abajo. Capturas 07-tras-alta, 12-inicio.
2. Aviso "Comida guardada / Cardio guardado" tapa el título de la pestaña ("Nutri..", "Entren.."), y si haces scroll queda un fantasma detrás de la cabecera. Capturas 15-comida-guardada, 41-cardio-ok, 38-lista.
3. Anotar comida (manual): al pulsar "Calcular con IA" no se ve nada; la lista de ingredientes sale debajo de los macros, fuera de pantalla. Camila no sabe si funcionó. El contador "80/80" del nombre queda flotando entre campos, parece del campo siguiente. Capturas 15-ia-comida, 38-cal-99999.
4. Texto de IA flojo: "Compras y metas a medias" (no tiene sentido), mezcla "500 ml" y "2000 ml", y el plan de repaso solo repite el tema de la sesión, cortado a mitad de palabra ("examen del añ"). Capturas 34-resumen-ia, 33-plan-ia.
5. Resumen del día con IA con letra grande: la hoja se sale de pantalla y no se ve el botón "Cerrar" sin buscar. Captura 34-resumen-ia (sin confirmar si hace scroll).
6. Datos locos aceptados sin queja: 99999 repeticiones, peso de serie -20, ánimo y sueño de 13,5 h sin aviso. En cambio calorías (máx 10 000), peso corporal, minutos de cardio y año de nacimiento sí avisan bien. Capturas 23-reps-enorme, 19-sueno.
7. Comida con calorías pero sin macros enseña "P 0 · C 0 · G 0" y la barra de proteína 0/110: parece que la hamburguesa no tiene proteína. Capturas 39-nutri-c.
8. Sesión de estudio: tras "Añadir" una materia, el formulario rápido sigue abierto con el nombre y sale en rojo "Ya existe una materia con este nombre", con el botón Añadir aún verde. Confunde. Captura 30-tiempo-9999.
9. Campo de nombre en el alta: con foco se ve una caja blanca dentro de otra caja (doble contorno) y la X de borrar sobresale por fuera del borde. Captura 03-nombre-largo.
10. Jerga para una principiante: IMC, macros, Carbohidr., kcal, RPE, Dropset, "Al fallo", "Ayuda de máquina (asistida)", "Mi peso × 13", "Gasto estimado", "Clave de Gemini". Sin explicación en el momento. Capturas 05-paso4, 23-serie1 (hoja Serie 1), 48-paso7.
11. Botones que no parecen botones o sin etiqueta: el círculo con el número de serie (hay que leer la pista pequeña), el cuadrado ▷ junto a "Nueva sesión" (cronómetro) y la lupa junto a "Anotar comida", "Meta" suelto sobre las calorías, la píldora "— años", "Listo" suelto bajo el sueño. Capturas 12-tab-Estudio, 12-tab-Nutrición, 19-sueno.
12. Pantalla "Tu año": mini calendarios muy pequeños, letras L M M J V S D apretadas y desalineadas con los cuadros. Captura 50-ver-ano.
Otros menores: "Terminar mis metas" vuelve a preguntar la fecha de inicio de entreno que ya diste en el alta; la tarjeta "Te faltan unas preguntas" queda medio tapada por el botón Registrar en Inicio; la etiqueta "aproximado" repetida en cada plato de la búsqueda; "Recientes" es un chip con el "+" lejos del texto centrado; "Nuevas" (fotos) con borde discontinuo no hizo nada visible en web (sin confirmar si abre selector de archivos); el color de los anillos (ánimo blanco, agua gris, sueño salvia) no explica qué significa cada uno.
No concluyente: el plátano de la búsqueda de platos desapareció tras dos ejecuciones en las que mi script murió sin cerrar el navegador. Probablemente fue efecto del test (datos sin volcar a disco), no lo cuento como fallo.

## Lo mejor
- Reanuda bien: el alta ("Seguir donde lo dejé"), el ejercicio en curso tras recargar (con 12 reps) y el cambio de mes (la medianoche del 31 al 1 pasó a "Viernes, 1 de enero" y a "Enero 2027" sin romper nada).
- "Más grande" se aplica al instante y casi todo aguanta; los botones se ven grandes y fáciles de pulsar.
- Validaciones claras en español: "El año de nacimiento va de 1926 a 2016", "Escribe los minutos en números enteros, de 1 a 720", "Elige una materia o crea una nueva".
- Buscar plato: tarjeta con porción (½, 1, 1½, 2) y momento del día, muy sencillo. El análisis de la sesión de entreno es corto y legible.
- Cuando Camila bebe agua o come, los anillos y barras responden y animan un poco.

## Frustraciones
- Se ve serio y oscuro: negro y verde salvia, sin color ni dibujo; no "anima" tanto como esperaba una chica de 16.
- No entiendo mucho vocabulario (IMC, macros, dropset, RPE) y no hay "¿qué es?" justo ahí.
- Pulso doble en +250 ml y suma 500 ml sin aviso (se puede quitar, pero no se nota).
- El saludo con mi nombre ocupa media pantalla y me esconde lo importante.
- La IA parece mágica cuando va bien, pero cuando se equivoca ("Compras") no me fío.
