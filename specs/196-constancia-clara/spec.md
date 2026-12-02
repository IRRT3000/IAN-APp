# Spec 196: «Tu constancia» sin dos contadores que parecen contradecirse

Origen: ronda 5 (Lucía, fricción 3). «2 de 3 días activos» encima de «0 de 2 días esta semana» parecían decir cosas opuestas.

## Criterios
- CA-1: bajo la cifra grande de «Tu constancia» sale una línea pequeña con su ventana: «Últimos N días», o «Desde tu primer registro» si la ventana empieza en el primer registro. Tipografía caption y color textMuted. No sale cuando la cifra es la de 8 semanas.
- CA-2: la línea de la meta semanal en Inicio lleva verbo según lo que cuenta la meta:
  - entreno (o sin cuenta): «Entrenaste 0 de 2 días esta semana»; con la meta cumplida, «Entrenaste 3 días esta semana»;
  - estudio: «Estudiaste …»;
  - cualquiera: «Activo …».
  Con 1, «1 día».
- CA-3: la lectura accesible de esa línea es su mismo texto. La fila «Semana» de Entrenos (`textoSemana`, Spec 179) no cambia.
