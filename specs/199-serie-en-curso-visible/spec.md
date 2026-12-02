# Spec 199: la serie en curso siempre a la vista en Live Mode

Origen: ronda 6 (Renata, bug B1). Con letra grande, tras marcar una serie o «Agregar serie», la siguiente fila quedaba bajo el pie fijo (descanso, «Agregar serie», «Guardar»). Incluso con letra normal, la serie 3 quedaba tapada.

## Criterios
- CA-1: al marcar una serie como hecha y al pulsar «Agregar serie», si la primera fila sin marcar queda (aunque sea en parte) bajo el pie fijo o por encima del borde superior, la lista se desplaza para que se vea entera con un margen de `spacing.md`. Si ya se ve, no se mueve. Si todas están marcadas, no se mueve. Al abrir sigue valiendo el desplazamiento único de la Spec 105b (la primera fila). Si el pie crece justo después (franja de descanso), se vuelve a comprobar durante 1,5 s, salvo que la persona arrastre la lista.
- CA-2: con la escala de texto efectiva ≥ 1,3, la cabecera y el pie usan su versión compacta (la misma de pantalla baja, Spec 133), aunque la ventana mida 700 px o más.
- CA-3: en edición no cambia nada (no hay casillas): no se desplaza por esta regla.
