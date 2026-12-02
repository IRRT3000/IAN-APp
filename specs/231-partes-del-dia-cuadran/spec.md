# Spec 231: las partes del día suman el total
Origen: ronda 11 (Paola). «Día completo 89 %» y las partes («aporta N %») sumaban 90 % por redondear cada una por separado.
## Criterios
- CA-1: en el resumen del día (`DaySummaryModal`), los aportes de las filas que cuentan suman exactamente `Math.round` de la suma de sus aportes exactos (con todas las áreas visibles, el porcentaje del día).
- CA-2: el reparto es por restos mayores: cada aporte se redondea hacia abajo y los puntos que faltan van a los de mayor resto. Las filas que no cuentan siguen con «aún no cuenta».
