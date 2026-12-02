# Spec 186: editar una comida por porción, con macros que cuadran

Origen: ronda 3 de testers (Camila, queja 6 / B2). Al editar una comida anotada como 2 quesadillas solo podía cambiar las kcal a mano (320) y los macros se quedaban en los de 2 porciones (P 30 · C 60 · G 32, unas 650 kcal). El total del día quedaba mal.

## Criterios
- CA-1: en «Editar comida», si la comida tiene calorías mayores que 0, hay una fila «Porción» con ½, 1, 1½ y 2 (radios). La 1 es la comida tal como se anotó y empieza elegida. Al elegir otra, las kcal y los tres macros pasan a ser los valores anotados por ese factor (kcal a entero, macros a 1 decimal).
- CA-2: en edición, si cambias las calorías a mano y no has tocado ningún macro, los tres macros se escalan en la misma proporción respecto a lo anotado (320 de 640 kcal → la mitad). Con unas kcal vacías o no válidas, los macros no cambian. La porción deja de estar elegida salvo que las kcal coincidan con alguna.
- CA-3: en cuanto editas un macro a mano, los macros ya no se ajustan solos al cambiar las kcal. Elegir una porción sí los vuelve a fijar a los cuatro.
- CA-4: bajo la fila de porción, un texto de ayuda: «Al cambiar las calorías, los macros se ajustan en proporción hasta que edites uno.»
- CA-5: al crear una comida nada de esto aparece ni cambia.
