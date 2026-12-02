# Spec 200: el número de la serie parece una casilla

Origen: ronda 6 (Renata). El círculo con 1, 2, 3 no parecía pulsable; descubrió la casilla «hecha» leyendo la etiqueta accesible.

## Criterios
- CA-1: fuera de edición, el círculo de la serie sin marcar tiene borde `borderControl` de grosor `TOKENS.borders.widthFocus` (2). En edición y con error, sin cambios.
- CA-2: fuera de edición y mientras ninguna serie esté marcada, bajo la tabla se lee «Toca el número al terminar la serie». Al marcar la primera, desaparece.
