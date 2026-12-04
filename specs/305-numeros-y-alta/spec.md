# Spec 305: números que cuadran y alta sin tropiezos

## Por qué
Ronda 1 de testers de la noche (2026-12-04, `testers/ronda-20261203/hallazgos.json`: R1-4, R1-16, R1-24, R1-33, R1-35, R1-38, R1-40) y la prueba en Android de la PC de Ian (A-4, A-6). Son cifras que no cuadran o que confunden, y dos tropiezos del alta. No hay funciones nuevas.

## Criterios de aceptación
- **CA-1 IMC solo con datos válidos.** En el paso de estatura y peso del alta, el IMC, su barra y su clasificación solo se muestran cuando la estatura y el peso de hoy están dentro de sus rangos válidos y sin error. Si no, se ve «—», la barra vacía y ninguna clasificación. Nunca se ve un IMC como 703,1, 28 200 o 0,9.
- **CA-2 El teclado no tapa los pesos (Android).** En ese mismo paso, con el teclado abierto en Android, el botón «Continuar» no queda encima de «Peso de hoy» ni de «Peso objetivo»: el pie se oculta mientras el teclado está abierto y vuelve al cerrarlo (o el contenido se desplaza para que el campo enfocado quede visible). iOS y web no cambian.
- **CA-3 La estatura fuera de rango no se disfraza.** La estatura válida se sigue guardando y mostrando redondeada a entero (Spec 283: «161,5» → «162 cm»). Si la estatura o un peso están fuera de rango (por ejemplo 80,5 cm), el resumen muestra «—» en vez de una cifra redondeada («81 cm») y el aviso de rango aparece junto al campo al salir de él, no solo al pulsar «Continuar».
- **CA-4 Las metas de macros cuadran.** Los gramos de proteína, carbohidratos y grasa de la meta son los mismos en el medidor de Nutrición, en «Tus metas» y en el diálogo de la meta (hoy 115/249 contra 116/248). El diálogo abre con los mismos gramos que muestran las otras dos pantallas y solo los recalcula si el usuario cambia las calorías; el redondeo se hace en un solo sitio.
- **CA-5 Decimales con coma.** La calculadora de peso muestra y acepta decimales con coma («0,0», «0,4536»), como el resto de la app.
- **CA-6 Sueño sin anotar.** En la fila del sueño de «¿Cómo estás hoy?» de Inicio, el sueño que falta se lee «Sin anotar», no «Falta», y el lector de pantalla dice lo mismo.
- **CA-7 El medio entreno se explica.** Cuando la cuenta semanal de Entrenos lleva media unidad (por ejemplo «1,5 de 3 entrenos»), debajo se lee una línea corta que lo explica, por ejemplo «Caminar cuenta como medio entreno». Sin media unidad no aparece.
- **CA-8 El nombre largo de un plato no se corta en silencio.** Al anotar una comida a mano, cuando el nombre se acerca al límite de letras aparece un contador («38/40») y al llegar al límite ya no se puede escribir más, sin recorte al guardar. En la lista de comidas el nombre puede ocupar dos líneas antes de cortarse con puntos suspensivos.
- **CA-9** Solo tokens; `spec296` en verde; test `__tests__/spec305NumerosYAlta.test.js` con CA-1, CA-3 a CA-8 (CA-2 se comprueba con el estado del pie según el teclado simulado); tests y snapshots actualizados a propósito anotados en `tasks.md`; `npm run gate` en verde.
