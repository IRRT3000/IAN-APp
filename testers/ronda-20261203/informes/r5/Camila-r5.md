# Camila (16, principiante, letra "Más grande") - Ronda 5, commit ad5c59f

Nota general 6,5/10. Nota de diseño 6,5/10. Tres días vividos (19, 20 y 22/12, más 31/12 y 1/1 para el cambio de mes), 7 llamadas a la IA de 8.
Capturas en Camila-capturas/, scripts en Camila-scripts/.

## Quejas de la ronda anterior
- Sesión abandonada "En curso": ARREGLADO (con confianza media). Dejé una sentadilla a medias con -20 kg y 99999 reps el 20/12; el 22/12 el anillo marca "–" y no queda borrador (29-d22-inicio.png).
- Sueño de 14 h sin aviso: SIGUE. El "+" sube hasta 14 h y se queda; el anillo dice "14 / 7 h" sin mensaje (18-sueno-max.png).
- IA repetitiva y con cifras mezcladas: SIGUE. El "Resumen con IA" copia el resumen local; mezcla "1250 ml" con "1,25 L"; dice "te faltaron 78 g" cuando 108-29 son 79; no dice nada de las 14 h de sueño (26-resumen-ia.png).
- Glosario abre desplazado: SIGUE. Nada más abrir "¿Qué significa?" ya está al final, con "la fruta y las papas" cortado arriba (21-glosario-a.png). No es artefacto del scroll: la captura es antes de mover nada.
- Estilo mezclado en Ajustes: SIGUE a medias. "Qué cuenta en tu día", "Recordatorios", "Por hábito", "Clave de Gemini" y "Ayuda" van en gris tenue; "Pestañas visibles" en blanco y negrita; las casillas siguen con letra más grande y sin negrita (04-grande-b/c/e.png).
- Perfil desalineado con letra grande: MEDIO. El chip "Bajar de peso" ya no se parte, pero "Peso / Último registro" sigue bajando más que "Estatura / Edad" (04-grande-a.png).
- X de borrar y foco: MEDIO. La x ya queda dentro del borde, pero el foco sigue siendo un rectángulo blanco de esquinas rectas dentro del campo redondeado, con el texto pegado a su borde (30-busca-x.png, 27-comida-rara.png).
- Ver año con cajas: SIGUE. "Tu año" usa tarjetas con fondo y esquinas, y cada día es un cuadro con borde (23-ano-a.png, 23-ano-c.png).

## Hallazgos (ver también el resultado estructurado)
1. Foco cuadrado en los campos (catálogo de ejercicios, macros de comida, fecha de nacimiento): rectángulo blanco recto dentro de un campo redondeado. Visual, molesto.
2. Glosario abre en el final (ver arriba). Bug, molesto.
3. "Ver año" usa cajas. Visual.
4. Ajustes: encabezados con tres estilos distintos. Visual.
5. Sueño 14 h sin aviso, y los botones − y + de "Dormiste" no tienen nombre accesible (en el DOM son botones vacíos). Bug, molesto.
6. Texto de IA flojo: resumen del día repetido con cifras en dos formatos; análisis de sesión solo repite "12 y 10 reps"; Plan de repaso pone mi tema entero como título grande, cortado a media frase ("...los problemas del"). UX.
7. Palabras técnicas para una principiante: IMC (alta), "P 29 · C 0 · G 0" en las comidas, "Convertir" en la serie en vivo, "Tendencia", "Pesajes", "Al 100 %", "Descansos", "RPE/1RM" en glosario. El catálogo empieza por "Press de banca plano con barra".
8. Textos cortados sin avisar: nombre de plato tope 80 (contador rojo pero sin mensaje), tema de estudio tope 120 (pegué 300, quedaron 120 sin aviso), y el error "No puede ser negativo" queda cortado por la barra de Guardar/Cancelar (27-comida-rara.png).
9. Cajas discontinuas siguen: "Nueva materia", "Nuevas" fotos en Físico, "Resumen con IA" bloqueado (15-estudio-a.png, 07-fisico-a.png, 25-resumen-a.png).
10. Serie en vivo con peso -20: la serie 1 se marca como hecha y solo la 2 avisa "el peso no es válido" (12-serie2.png). Con 99999 reps sí avisa (máximo 200). Tras recargar, el borrador vuelve con los valores raros.
11. Entrenos vacío: Rutinas/Cardio/Catálogo apilados a la izquierda con mucho hueco a la derecha, y "Aún no hay ejercicios hoy" queda bajo el pliegue (07-entrenos-a.png). Con letra grande se ve vacío y torpe.
12. Idea: meta de 1710 kcal y "Bajar de peso" para una chica de 16 años con 54 kg e IMC normal, sin ningún aviso. No lo implementaría sin pensarlo: solo lo señalo.

## Otros detalles
- El toast "Comida guardada" / "Peso guardado" tapa la barra de pestañas.
- Nutrición: "1284 kcal te quedan" tiene el "kcal" sangrado respecto al número.
- Estudio: gráfica con fechas 02/11, 16/11, 30/11, 14/12 sin decir que son semanas.
- Menú "Anotar comida" (Foto / Galería / Manual): "Manual" tiene sangría distinta a las otras dos filas.
- "Añadir nota" y "Agregar serie" en la misma pantalla: dos verbos distintos.
- Datos raros que SÍ manejó bien: 31/02/2010 (avisa "Febrero tiene 28 días"), 540 kg (avisa 20-300), 99999 ml de agua (avisa 50-2000), doble toque en Guardar (una sola comida), recargar al guardar (se guardó), medianoche de fin de año (1/1/2027 bien, calendario de enero correcto), emojis y HTML en nombres (se muestran bien).

## Lo mejor
- El alta guía paso a paso, retoma donde la dejé ("Seguir donde lo dejé") y es corta.
- La paleta salvia/grafito se ve cuidada y los botones principales verdes invitan a pulsar.
- Mensajes de error claros y en rojo en peso, agua y fecha.
- Nutrición con el número grande "1284 kcal te quedan" y barras de proteína/carbos/grasa: se entiende de un vistazo.
- La IA de comida estimó calorías y macros rápido y rellenó los campos.

## Frustraciones
- Tengo que adivinar qué es "Convertir", "IMC" o "P/C/G"; el glosario está escondido al final de Inicio y abre mal.
- Dejarme guardar 14 h de sueño y que el anillo diga "14 / 7 h" como si fuera un logro.
- La IA me devuelve lo que ya me dijo la app, y no me dice nada de lo raro.
- Los textos se cortan sin avisarme.
- La pantalla de Entrenos vacía parece sin terminar.
