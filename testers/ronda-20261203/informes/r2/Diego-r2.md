# Diego (21, calistenia y running) - Ronda 2, commit 285202e

Nota general: 7/10. Nota de diseño: 7/10.
Vivido: 7 dic (mañana y noche), 8 dic, 9 dic, 10 dic y cambio 31 dic -> 1 ene. Móvil 390x844, oscuro, perfil nuevo.
IA real: la clave funcionó. Gasté unas 7-8 llamadas, contando las automáticas del consejo del día (ver hallazgo 9).
Sin informe previo mío (no hay Diego-r1), así que no comparo con quejas anteriores.

## Hallazgos (más importantes primero)
1. Vista "Tu año" casi vacía y diminuta (visual, molesto). Inicio > Ver año. El mapa solo pinta dic, en una cajita de ~150 px dentro de una tarjeta de 330 px, y debajo queda media pantalla vacía. Esperaba 12 meses estilo Strava. Captura: 71-ver-anio.png
2. Gráfica semanal de Estudio (visual, molesto). Estudio > Estadísticas. Una sola barra, la etiqueta se corta ("1 h 1…") y la barra se sale del eje 07/12. Semanas vacías son solo guiones. Capturas: 78-estudio-stats.png, 79-estudio-stats2.png
3. Selector "Otro día" al anotar peso (visual, molesto). Físico > Anotar peso > Otro día. Las fechas largas van en una fila horizontal y la segunda se corta ("Martes, 8 de diciembr"). Esperaba una lista o fechas cortas. Captura: 86-peso-otro-dia.png
4. Entreno en vivo, series sin estado claro (ux, molesto). Entrenos > Empezar ejercicio > Dominadas. Los botones -2,5 kg/+2,5 kg/-1 rep/+1 rep se insertan entre la serie 1 y la 2, y el texto "Toca el número al terminar la serie" no dice qué número. El círculo de la serie no cambia al hacerla. Los placeholders "Mi peso" y "reps" parecen valores reales. Los dos iconos de la cabecera (X y flechas) no tienen texto. Capturas: 30-tras-elegir.png, 32-serie2.png
5. Los datos "Series" y "Kilos movidos" desaparecen (ux, menor). Entrenos tras guardar dominadas con 0 kg: solo quedan "Ejercicios 1". Para calistenia esperaba series y repeticiones totales. Captura: 35-tras-terminar.png
6. Iconos incoherentes (visual, menor). El rayo es "Calorías" en Inicio, "Bajar de peso" en el alta, "Calcular con IA" en la comida y "Entrenar o caminar" en recordatorios, mientras la IA es la estrella en el resto de la app. Un chip/cpu sale en "Guardar perfil/metas". En el alta, Hombre = escudo y Mujer = medalla. Capturas: 05-onb-p2.png, 66-ia-comida.png, 39-gemini-guardada.png
7. Ajustes: controles distintos para lo mismo (visual, menor). "Pestañas visibles" usa interruptores y "Qué cuenta en tu día" casillas. El interruptor apagado es una bola clara sobre pista gris y casi no se distingue del encendido. Captura: 37-ajustes-3.png, 37-ajustes-1.png
8. Hoja Registrar (visual, menor). Hay un hueco vacío de ~50 px entre Agua y Estudio (es el sitio de "Sumaste 250 ml / Deshacer"). "Otra cantidad" de Caminé baja a otra línea y parece texto, no botón. Dos toques rápidos en +250 suman 500 ml y el aviso solo dice "Sumaste 250 ml". Capturas: 18-registrar.png, 19-agua-doble.png
9. El consejo del día se genera solo con IA (ux, menor, confianza media). Se regeneró al abrir Inicio varias veces ("Consejo listo") sin pedirlo, gastando cuota gratuita. Para el tope de llamadas de un usuario de nivel gratuito es un riesgo. Los textos son correctos pero genéricos. Captura: 46b-inicio-mid.png
10. Calidad de la IA (idea). "Analizar mi sesión" solo repite mis reps ("Hiciste 8 repeticiones...") y dice "intenta igualar las 8". No habla de la carrera ni sugiere progresión (lastre, negativas, variantes). El resumen del día dice "Queda descansar y enfocar la energía" y lista lo que no hice. Se lee y se ve bien (jerarquía clara), pero no me dice qué mejorar. En cambio la comida con IA es muy buena: desglosa ingredientes con gramos ajustables (750 kcal, suma bien). Capturas: 60-ia-sesion-2.png, 70-resumen-ia.png, 67-ia-comida-ingred.png
11. Alta: avanzar sin elegir y fecha inválida no avisan (ux, molesto). Paso 2: Continuar sin elegir sexo no hace nada y no dice por qué. Paso 3: 45/13/1850 no da error, el botón no responde. Captura: 07-fecha-rara.png. Además "Terminar mis metas" pregunta otra vez "¿Desde cuándo entrenas?" que ya contesté. Captura: 72-terminar-metas.png
12. Primer dígito perdido al teclear rápido (no-concluyente). Anotar peso: click y escribir "5000" de golpe dejó "000". Con fill o con pausa entre teclas va bien. Puede ser artefacto de Playwright, pero un usuario impaciente lo notaría. Captura: 53-peso-5000.png

Otros menores: el orden de comidas es Desayuno, Comida, Snack, Cena. Los campos de macros usan subrayado y el nombre usa caja. El campo "-5" de Proteínas se sale del borde del modal. Cabecera de Estudio unos 4 px más baja que las demás. "Cardio guardado" sale duplicado en el texto accesible. "Anotar ánimo" arriba salta ~1000 px hasta la tarjeta. Plan casero: no hay calistenia propia. Catálogo y Empezar ejercicio abren lo mismo. Fotos de progreso no abrieron nada en web (probable entorno).

## Lo mejor
- Validación clara y roja (80/80, "Máximo 10 000 kcal", "No puede ser negativo", "El peso debe estar entre 20 y 300 kg").
- Deshacer tras sumar agua, "Seguir donde lo dejé" en el alta, sesión de entreno y cronómetro que sobreviven a recargar.
- Doble toque en Guardar (ejercicio, estudio) no duplica registros. Cambio de mes y de año a medianoche correcto.
- Comida con IA desglosada por ingredientes; tarjetas de consejo con botón de acción (+250 ml, Registrar estudio).
- Objetivos táctiles >= 40 px casi siempre y texto >= 12 px. Estética oscura con salvia sobria.

## Frustraciones
- Tengo que adivinar cómo marcar una serie como hecha.
- La IA de entreno me devuelve mis propios números en vez de un plan.
- Gráficas y mapa anual poco profesionales frente a Strava/Hevy.
- Botón Continuar que no hace nada sin decir por qué.
