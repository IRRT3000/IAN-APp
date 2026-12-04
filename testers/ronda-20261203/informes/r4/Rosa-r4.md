# Rosa (22, diseno UX, deuteranopia) - Ronda 4, commit ad73095
Movil 412x915, modo claro, Chromium. 3 dias (14, 15 y 16/12/2026, manana y noche) mas un vistazo el 17. Perfil nuevo con alta completa. IA real usada en validar clave, calcular comida (x2), analizar sesion y consejo del dia (este ultimo se genera solo). Capturas en Rosa-capturas/.

## Nota
- General: 7/10. Diseno: 6,5/10.
- Con deuteranopia casi todo se entiende sin color: estados con icono o texto ("Seleccionar" invierte a negro con tilde, error con icono, anillos de ambito en grises, grafica con linea continua vs discontinua). El contraste de texto que medi (WCAG) pasa en las 5 pestanas.
- Lo peor para mi perfil: el anillo de foco con teclado es casi invisible y hay controles que un teclado no alcanza.

## Quejas de la ronda anterior
1. Teclear en campos numericos: ARREGLADO (dia/mes/ano 27-03-2000, 168, 64,4, 25, 4,2 con espera de 150 ms: todo bien).
2. Sesion en vivo que se reabre: SIGUE a medias. Al abrir la app ya no se abre sola, pero al pulsar la pestana Entrenos con un ejercicio a medias vuelve a taparlo todo (76b).
3. Fila de cifras de Entrenos con cardio: SIGUE. Aparece la 4a columna, "Kilos movidos" se parte en dos lineas y descuadra la fila (82).
4. Consejo del dia incoherente: SIGUE en otra forma. "Dedica 0 minutos a estudiar" y "dormiste 14 horas, lo que es una gran base" (61). El texto ya no habla de entrenar para sumar agua.
5. Grafica de peso: MEJORO. Ya hay leyenda, unidad en el eje, fechas alineadas con los puntos y 30 d/90 d/1 ano/Todo. Sigue pequena (~80 px), casi plana, sin linea de meta ni valores (112, 114).
6. Anillo de foco cortado en "Cambiar meta": SIGUE. El recuadro se corta por el borde derecho (101-tab-14) y ademas es casi invisible (ver hallazgo 1).
7. Zonas pequenas: SIGUE en parte. "Meta" de Nutricion mide 32x20 y "Cambiar" meta de estudio 79x36 (el resto de botones que medi llega a 44).
8. Chips "Recientes": ARREGLADO el recorte; con texto "Mas grande" se parte en dos lineas, deja "·" colgando y el "+" se separa del texto (141-grande-Nutricion).

## Hallazgos (por importancia)
1. BUG/ACCESIBILIDAD, molesto. Foco de teclado invisible: outline 2 px rgb(237,235,230) sobre fondo #f3f1ec (contraste ~1,1:1). Al tabular por Inicio solo se ve una sombra tenue (101-tab-3, 160-foco-registrar).
2. UX, molesto. El circulo del numero de serie (marcar serie hecha) no tiene rol ni foco: no aparece entre los botones y solo funciona tocandolo. Un usuario de teclado o lector no puede completar series ni arrancar el descanso (75, 77).
3. UX, molesto. Pulsar la pestana Entrenos con una sesion en curso reabre el modo en vivo encima de todo (76b).
4. VISUAL, molesto. Entrenos: con cardio, "Kilos movidos" en dos lineas y columnas desiguales (82). Con texto grande, la fila se rompe en 2+1 y los tres botones (Rutinas/Cardio/Catalogo) se apilan a la izquierda dejando hueco (141-grande-Entrenos).
5. UX, menor. "Meta" (Nutricion, 32x20) y "Cambiar" (Estudio, 79x36) siguen como texto suelto, no como boton (130, 94).
6. VISUAL, menor. Fichas de seleccion con una fila huerfana: "Otra cantidad" (agua y caminata en Registrar), "Noche" (peso), "180 s" (descanso). El descanso seleccionado solo se marca con una linea fina verde, parece texto (23, 40, 73).
7. VISUAL, menor. Los avisos flotantes ("Peso guardado", "Comida guardada", "Cardio guardado") tapan filas de la lista justo encima del boton principal (41, 54, 82).
8. UX, menor. Sueno acepta 14 h sin avisar y el anillo queda lleno; el consejo luego habla de "10,8 horas de sueno" como buen descanso (35, 121).
9. VISUAL, menor. Estudio con texto "Mas grande": "Cronometro" se acorta a "Crono" (141-grande-Estudio). Estadisticas: una barra negra muy gruesa contra el borde y "Esta semana" = "Media semanal" (95-estudio-stats-2).
10. VISUAL, menor. Placeholders inconsistentes: en Registrar comida "Ej. 450" va en negrita gris y parece un valor ya escrito; en Cardio es gris normal. Botones desactivados (Calcular con IA, Guardar, "Resumen con IA") casi desaparecen (50, 81, 150).
11. UX, menor. "Anotar comida": la nota de Gemini queda entre "Galeria" y "Manual", como si aplicara a Manual (131). "Resumen del dia" sin datos ofrece "Leer en voz alta" (150).
12. VISUAL, menor. Calendario del mapa: cinco grises (Nada/Poco/La mitad/Casi/Completo) muy parecidos entre si; no se distinguen sin la leyenda. Cabeceras "M M" para martes y miercoles (151).

## Lo mejor
- Alta: "Seguir donde lo deje", error pegado al boton con icono, seleccion con tilde y negro, fecha con stepper y teclado OK.
- Foco atrapado dentro de las hojas modales y Escape las cierra.
- Calcular comida con IA: 455 kcal con ingredientes ajustables en ~8 s, se lee bien.
- Estados no dependen del color: toggles con posicion, anillos con cifra, grafica con trazos distintos.
- Registrar: una sola hoja con atajos (250 ml, 10 min) y "Deshacer".

## Frustraciones
- No puedo ver donde esta el foco al navegar con teclado y no puedo marcar series con el.
- El modo en vivo se me pone delante otra vez al ir a Entrenos.
- Las IA de sesion y consejo repiten lo que ya anote ("Hiciste 40 kg por 10 repeticiones") o dicen "0 minutos".
- Nota de entorno: no pude confirmar si mis valores de la serie 2 (42,5 x 8) se guardan al cerrar rapido; al volver eran 40 x 10 (no concluyente, el contexto se cerro enseguida).
