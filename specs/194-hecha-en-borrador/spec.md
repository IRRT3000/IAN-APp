# Spec 194: las series marcadas como hechas siguen marcadas al volver

Origen: ronda 4 (Andrés, bug B1). Marcó series como hechas en la sesión en vivo, cerró la app y al volver las marcas ya no estaban, aunque los pesos sí. Cambia la decisión de la Spec 120 («`hecha` vive solo en la pantalla»): ahora vive en el borrador, pero sigue sin guardarse en el entreno.

## Criterios
- CA-1: el borrador guarda `hecha: true` en cada serie marcada. Al cargarlo, `hecha` solo vuelve si es exactamente `true`; cualquier otro valor se quita.
- CA-2: al reanudar, las filas que estaban hechas se ven con ✓ y su casilla está marcada.
- CA-3: al reanudar no arranca ningún descanso, ni al cargar ni al editar los valores de una fila que ya estaba hecha (cuenta como fila completada). Desmarcar y volver a marcar se comporta igual que en la Spec 120 (puede arrancar un descanso), y «Agregar serie» con la última fila hecha tras reanudar puede arrancar uno, como antes.
- CA-6: «Saltar ejercicio» con una fila hecha restaurada pregunta antes de saltar (ya pasa porque la fila tiene valores; el test lo deja fijado).
- CA-4: desmarcar una fila guarda el borrador al momento, así al volver ya no está marcada.
- CA-5: el entreno guardado sigue sin `hecha` (`prepararSeriesParaGuardar` la descarta). El trato de `copiaAuto` no cambia: una fila hecha cuenta como tocada.
