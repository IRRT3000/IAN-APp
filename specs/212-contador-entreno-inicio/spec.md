# Spec 212: Inicio cuenta los ejercicios de la rutina como el Live Mode
Origen: ronda 8 (Marco). Con superseries, Inicio decía «Sigue tu entreno: …, ejercicio 1 de 13» para una rutina de 5 ejercicios (contaba cada ronda), y el Live Mode decía «Ejercicio N de 5». Bug de la Spec 202.
## Criterios
- CA-1: el «ejercicio N de M» de «Sigue tu entreno» usa la misma cuenta que el Live Mode (`posicionOriginalRutina`): cada ejercicio de una superserie cuenta una vez aunque tenga varias rondas.
- CA-2: sin superseries, el resultado no cambia (N = índice + 1, M = número de ejercicios).
