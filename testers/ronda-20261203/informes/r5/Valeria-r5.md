# Valeria r5 (commit ad5c59f) - Android pequeño 360x740, una mano

Nota general: 7/10. Nota de diseño: 6,5/10. IA real usada 5 veces (clave, comida, análisis de entreno, resumen de estudio, plan de repaso). Capturas en Valeria-capturas/.

## Quejas anteriores
- Resumen de estudio con 6 bloques: SIGUE. Párrafo, 2 chips, Temas por repasar, Puntos clave (repite lo anterior), Recomendaciones y "Ver análisis detallado" (53-resumen-*, 54, 55).
- Análisis de entreno repite datos y Cerrar suelto: SIGUE. Viñetas "12 reps / 9 reps" repiten lo que ya veo; "Cerrar" es texto sin forma, sangrado (39-analisis-2).
- Toast tapa contenido: ARREGLADO a medias. Ya no tapa Otra cantidad ni el historial, pero tapa las etiquetas de la barra inferior (25, 47), y el aviso "Peso borrado / Deshacer" aparece arriba y tapa el número grande de peso (48).
- Tarjeta de ánimo/sueño bajo la cabecera: ARREGLADO. Desde el anillo de Ánimo se ve "¿Cómo estás hoy?" y el 1-5 completos (42, 43).
- Listo suelto y Ver otro consejo huérfano: SIGUE. "Listo" flota centrado sin forma de botón y "Ver otro consejo" queda sin consejo encima (44, 45).
- Onboarding paso 5 y bienvenida: SIGUE. Paso 5 abre con el título "¿Cuál es tu objetivo?" cortado (10); bienvenida muestra 2 de 4 beneficios sin pista de scroll (01 vs 02).
- Iconos sin texto / borrado: ARREGLADO en ejercicios (menú "..." con Editar y Borrar con texto, 40). La papelera sola sigue en cada peso y comida, sin confirmación pero con Deshacer.
- Aviso de privacidad entre Galería y Manual: SIGUE (20).

## Hallazgos (ver también el JSON)
1. Resumen de estudio demasiado largo y repetitivo (media). Pasos: Estudio > guardar sesión con apuntes > Resumen de hoy. Esperado: 2-3 bloques. Real: 6 bloques, Puntos clave repite el párrafo. 54, 55.
2. Análisis de entreno repite mis datos; Cerrar parece texto (media). 39.
3. Onboarding paso 5: título cortado arriba (10). Paso Fecha de nacimiento: tres campos vacíos con +/- confusos (06).
4. Series: al marcar la serie 1 el layout salta y los botones -1/+1 rep se mueven bajo la fila activa; mi toque en la serie 2 cayó en "-1 rep" y bajó 10 a 9 reps (35). Es un fallo real de diseño táctil en móvil pequeño. Además la barra de descanso tapa el rótulo "Descanso entre series".
5. Ánimo y sueño: "Listo" y "Ver otro consejo" sin forma de botón (44).
6. Aviso de privacidad de IA entre Galería y Manual (20).
7. Toast sobre la barra inferior (25, 47); Deshacer arriba tapa el peso (48).
8. Barra de pestañas + botón Registrar ocupan ~145 px de 740: en Inicio "Hoy te falta" queda cortado por el botón (13); en Físico el botón tapa "Perfil" (73).
9. Crono: icono de pausa y X (descartar) sin texto ni confirmación (85, 93).
10. Bienvenida oculta 2 de 4 beneficios (01).
11. Botón "Nuevas" en Físico: caja discontinua sin explicar qué hace; en web no abrió nada visible (83).
12. "aproximado" repetido en cada fila de Buscar plato (80) y "Para estimar tus calorías" repetido tres veces en el paso del sexo (04).

## Lo mejor
- Onboarding corto y claro; los pasos guardan el avance ("Seguir donde lo dejé").
- Calcular con IA en comida: 431 kcal con ingredientes editables, útil y rápido.
- Plan de repaso con IA: 30 min, un tema, una frase. Justo lo que necesito.
- Menú "..." con Editar/Borrar con texto; modales de Añadir comida y Registrar cardio limpios.
- Gráfica de peso con Cambio/Mínimo/Máximo se entiende a la primera.
- Texto "Más grande" reorganiza los anillos a 2 columnas sin romper.

## Frustraciones
- Tocar sin querer (-1 rep) y que se mueva todo al terminar una serie.
- Resúmenes con IA largos: me rindo antes de la recomendación.
- Cosas sin forma de botón (Listo, Cerrar, Ver otro consejo).
- Poco espacio útil: cabecera, barra inferior y botón verde se comen la pantalla.
- Para estudiar tengo que crear la materia antes de poder anotar nada.
- Limitaciones: no pude probar cámara/fotos en web; sólo 5 llamadas de IA.
