# Mateo (24, gym 5 dias, viene de Hevy y MyFitnessPal) - Ronda 3, commit a2843c2
Movil 412x915, modo oscuro, Chromium. 3 dias (9 a 11/12/2026, manana y noche). 6 llamadas a la IA (comida a mano, analisis de sesion, explicar progreso x2, plan de repaso, validar clave). Capturas en Mateo-capturas/.

## Nota
- General: 7/10. Diseno: 7/10.
- Anotar rapido es casi Hevy: la serie nueva copia la anterior, muestra "La ultima vez" y "Objetivo de hoy", hay descanso automatico y aviso de record. Lo rompe un fallo al teclear numeros.
- Visualmente es coherente y sobria (grafito y salvia), pero las graficas son pequenas y pobres, y hay varios detalles de espaciado.

## Hallazgos (por importancia)
1. BUG, bloqueante (confianza media). Al teclear 2 o mas cifras en un campo numerico vacio, la segunda cifra sustituye a la primera: "80" queda "0", "100" queda "00", "76,4" queda "6,4", dia "14" queda "4". Pasos: Entrenos > Empezar ejercicio > Press de banca > tocar Peso serie 1 > teclear 80. Con Ctrl+A y Borrar antes funciona, y con fill() tambien. Visto en series (23-serie1-hecha.png), peso del alta y fecha de nacimiento (06-fecha.png). Solo probado con teclado de escritorio en web; no puedo confirmar el movil.
2. UX, molesto. Grafica de peso (Fisico) diminuta (~80 px), sin valores en los puntos ni linea de objetivo, eje 74/77/80 sin sentido claro, solo dos fechas. Los pesos salen "76 kg" y "76,4 kg" con formato distinto. Es lo que Mateo mas quiere ver. 56-fisico.png.
3. VISUAL, molesto. Modal de progreso de un ejercicio: la fecha "11 de diciembre de 2026" choca con "82,5 kg x 8" sin hueco; la fecha se parte en dos lineas. 54-explicar-b.png.
4. UX, molesto. Estudio > Estadisticas: de 4 semanas solo hay una barra blanca enorme pegada al borde derecho; "Esta semana" y "Media semanal" repiten valor y hay un tercer "1 h 30 min" suelto. Las barras de macros en Nutricion son muy finas. 39-estudio-stats.png, 19-agua.png.
5. UX, molesto. Alta: "Paso N" sin total, aunque hay 5 barras. "Guardar perfil" parece activo sin elegir objetivo y el error aparece abajo solo al pulsar. El selector de fecha con +/- y cajas es pesado. Hombre/Mujer repite tres veces "Para estimar tus calorias". 04-paso2.png, 10-guardar-sin-elegir.png.
6. VISUAL, menor. Meta diaria (Nutricion): "Escribelas aqui" pegado a "Meta propia", enlaces subrayados con huecos desiguales. 61-meta-diaria.png.
7. UX, menor. Modo en vivo, 2a vez: "Usar objetivo" y "Repetir" desalineados, el bloque empuja "Descanso entre series" fuera de la vista; los placeholders 80 y 8 en gris parecen valores. 44-ej-segunda-vez.png.
8. UX, menor. IA de sesion generica ("Buen inicio...") y con contradiccion: la tarjeta dice "primera serie" y el texto de la IA "ultima serie" (55-explicar.png). La respuesta si se lee bien y tarda ~5 s.
9. VISUAL, menor. Nutricion: icono "i" suelto a la derecha sin etiqueta; botones de agua en dos filas con "Otra cantidad" solo; orden de comidas Desayuno, Comida, Snack, Cena en la lista y Desayuno, Comida, Cena, Snack en el modal. 19-agua.png, 20-nutri-scroll.png.
10. VISUAL, menor. Catalogo: miniaturas azul claro muy brillantes en oscuro; "Sentadilla con peso corporal" usa icono generico. El buscador muestra doble borde (aro blanco dentro del campo redondeado). 45-buscar.png.
11. UX, menor. "Tu ano" (Ver ano) solo enseña diciembre. En Inicio la lista "Hoy te falta" queda cortada por el boton Registrar; anillos "Anotar" en gris con poco contraste. 58-ano.png, 11-home.png.
12. UX, menor. La meta de calorias pasa de 2810 a 2800 al registrar el 2o peso, sin aviso. El toast "Peso guardado" tapa la cabecera. 41-fisico-2pesos.png.

## Lo mejor
- Live mode rapido: serie nueva copia la anterior, +/-2,5 kg, descanso, "La ultima vez" y objetivo.
- Grafica de progreso de un ejercicio (1RM, record, "Recorrer puntos"): clara y util. 47-progreso2.png.
- Calcular con IA en comida: 585 kcal con ingredientes ajustables, util en 8 s.
- Anillos de Inicio y calendario que se tinta al registrar; el borrador del alta ("Seguir donde lo deje") se conserva.
- Texto "Mas grande" reorganiza bien sin cortar nada.

## Frustraciones
- Teclear "80" y ver "0" (punto 1).
- Graficas de peso y estudio pobres frente a Hevy.
- Ajustes interminable: la clave de Gemini esta muy abajo.
- No hay forma obvia de guardar el entreno del dia como rutina; solo 2 planes de principiante.

## No concluyente
- Al matar el navegador justo tras guardar se perdieron una sentadilla y una cena; creo que es el entorno (cierre abrupto), no lo confirmo.
