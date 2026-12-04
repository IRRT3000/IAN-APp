# Informe Rosa (r5) - UX con deuteranopia, modo claro, 412x915, commit ad5c59f

Nota general: 7,5/10. Nota de diseño: 7/10.
Recorrido: alta completa, 3 días (19-21/12) mañana y noche, todas las pestañas, Ajustes, comida a mano y por búsqueda, entreno en vivo con 2 series, cardio, estudio (manual y cronómetro), agua, ánimo, sueño, peso, texto "Más grande", teclado. IA: unas 6 llamadas (comprobación de clave, consejo x3, análisis de sesión, plan de repaso).

## Quejas de la ronda anterior
- Foco de teclado casi invisible: ARREGLADO. Ahora contorno oscuro de 2 px; se ve claro en botones, series y Guardar.
- Serie no marcable con teclado: ARREGLADO. Es un checkbox "Serie 1 hecha"; Espacio la marca y tiene foco visible.
- Pestaña Entrenos reabre la sesión: ARREGLADO (pulsada de nuevo no abre nada).
- Fila de cifras de Entrenos: SIGUE. Con cardio hay 4 columnas desiguales y "Kilos movidos" se parte en 2 líneas (19-cardio-stats.png). Con texto grande reflowa 2+1, con "Kilos movidos" solo.
- "Meta"/"Cambiar" pequeños: MEJORADO a medias. Nutrición ahora dice "Editar meta" con lápiz; "Cambiar" de Estudio sigue siendo texto de 53x20 sin caja (zona pulsable 79x36).
- Fichas huérfanas / descanso sin aspecto de botón: SIGUE ("180 s", "Noche", "Otra cantidad", "90 min" solos en 2ª fila; descanso elegido = solo subrayado).
- Avisos flotantes: SIGUE a medias. Ya no tapan filas sobre el botón principal, pero ahora cubren las etiquetas de la barra de pestañas (14-toast, 19-cardio-toast, 41-peso-toast).
- Consejo del día absurdo: ARREGLADO en lo que probé (14 h de sueño, 0 min de estudio): sin frases absurdas. Persisten imprecisiones (ver hallazgo 10).

## Hallazgos (por importancia)
1. Fichas huérfanas en 4 pantallas (visual, molesto). Entrenos > Empezar ejercicio > Press > descanso: "180 s" solo (16-detalle.png). Físico > Anotar peso: "Noche" sola (40-peso.png). Registrar (+) > Caminé: "Otra cantidad" sola (62-registrar.png). Meta de estudio: "90 min" solo (62-cambiar-meta-estudio.png). Esperado: filas equilibradas o desplazamiento horizontal.
2. Descanso elegido solo con subrayado (ux, molesto). En 16-detalle.png "90 s" solo lleva una línea fina; el resto de fichas de la app usa relleno negro. No parece un grupo de botones y el estado depende de un trazo de 2 px.
3. Toast tapa la barra de pestañas (visual, molesto). "Comida/Cardio/Peso guardado" aparece centrado sobre las etiquetas Entrenos/Nutrición/Físico durante ~2 s, justo donde pulsarías.
4. Fila de cifras de Entrenos (visual, molesto). Cardio añade 4ª columna; "Kilos movidos" en 2 líneas; columnas de ancho distinto (19-cardio-stats.png).
5. Gráfico semanal de Estudio (bug, molesto, confianza media). 64-estudio-stats.png: la etiqueta superior del eje dice "0 min" sobre una barra que es de 60 min, las fechas (09/11, 23/11...) quedan en huecos y no bajo las barras, y las barras no tienen valor. No se entiende qué mide.
6. "Cambiar" meta de estudio (ux, menor). Texto de 53x20 sin caja ni icono, a diferencia de "Editar meta" (con lápiz). Parece etiqueta.
7. Primera vista de Inicio (visual, menor). "Hoy te falta" queda cortada por "Registrar" (4ª fila "Sueño" a medias, 10-inicio-0.png) sin señal de que hay más debajo. Además "Entreno" muestra "–" donde los demás anillos muestran 0.
8. Formularios incoherentes (visual, menor). Registrar comida: nombre en caja, macros subrayados. Sesión de estudio: "Comprensión" con fichas grises y "Tiempo" con fichas blancas. Estudio usa diálogos centrados (cronómetro, meta) y el resto hojas inferiores.
9. Resultados de IA bajo el pliegue (ux, molesto). "Plan de repaso" (63-plan.png) y "Analizar mi sesión" (30-analisis.png) se pintan debajo, sin autoscroll; el plan queda medio tapado por la barra del cronómetro. Hay que adivinar que hay que bajar. El contenido es bueno.
10. Consejo IA impreciso (bug de contenido, menor). Tras 1 ejercicio y desayuno anotado dijo "entrenaste con 2 ejercicios" y "Empieza a registrar tus comidas" (28-consejo-top.png).
11. "Tu año" muestra un solo mes (ux, menor). 70-ano.png: título "Tu año" y "Días activos 2" pero solo se ve DIC; hay que paginar.
12. Clave Gemini (entorno/seguridad, menor). Tras guardarla se enseñan los 4 últimos caracteres. Y el sueño admite 14 h sin aviso (tope del botón +).

## Lo mejor
- Foco de teclado y focus-trap en modales correctos; Esc cierra; orden de tabulación lógico en Inicio.
- Nada depende solo del color: anillos con icono de check, gráfico de peso con línea continua frente a discontinua, ánimo con número y texto, interruptores con "Apagado", leyenda de constancia en grises.
- Contraste de texto >= 4,6:1 en las 5 pestañas (medido). Objetivos táctiles >= 40 px.
- Alta guiada clara, con errores en texto ("Escribe el día, el mes y el año").
- Texto "Más grande" reflowa sin cortar nada importante.

## Frustraciones
- Los chips huérfanos me hacen dudar si hay más opciones escondidas.
- El aviso verde tapa la pestaña que iba a pulsar.
- Tengo que adivinar que la IA contestó porque el resultado queda fuera de pantalla.
- Ánimo y sueño se abren dentro de Inicio y hacen saltar el scroll; no me quedó claro dónde estaba.

Capturas: Rosa-capturas/ (las citadas arriba). No se guardó captura con la clave visible.
