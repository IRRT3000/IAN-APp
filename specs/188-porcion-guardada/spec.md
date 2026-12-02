# Spec 188: la comida recuerda su porción y el editor usa coma decimal

Origen: ronda 4 (Andrés, bug B2 y B3). Una comida añadida desde «Buscar plato» con porción 2 (1200 kcal) se abría en «Editar comida» con el chip «1» marcado. Elegir 1½ daba 1800 kcal en vez de 900, y el error se acumulaba en cada edición. Además, el editor mostraba «52.5» con punto, mientras que el resto de la app usa coma.

## Criterios
- CA-1: al añadir una comida desde «Buscar plato» o Recientes con porción ½, 1½ o 2, se guarda `porcion` con ese factor. Con 1, o sin selector de porción, no se guarda el campo.
- CA-2: en «Editar comida», el chip que sale marcado es la porción guardada (1 si no hay ninguna). Elegir un chip da lo anotado ÷ porción guardada × chip: con 1200 kcal y porción 2, el chip 1½ da 900. Escribir las kcal a mano marca el chip según esa misma base por porción.
- CA-3: al guardar la edición se guarda la porción elegida, o se quita (se toma como 1) si no queda ninguna elegida, de modo que la base no se acumula.
- CA-4: las comidas viejas sin `porcion` se leen como porción 1 y no se reescriben solas.
- CA-5: los campos del editor muestran los decimales con coma («52,5»). Al guardar se sigue leyendo bien.
