# Spec 221: el aviso de macros que no cuadran se ve y tiene salida
Origen: ronda 9 (Daniela, 360×640). «Tus macros suman unas N kcal» (Spec 208) salía al final en gris pequeño, fuera de la vista, y no ofrecía qué hacer.
## Criterios
- CA-1: el aviso va justo debajo de la rejilla de macros, con icono `alert-circle` y texto `textPrimary`.
- CA-2: un botón de texto «Usar N kcal» pone las calorías en N (el aviso desaparece). No bloquea el guardado.
