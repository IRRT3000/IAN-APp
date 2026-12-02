# Spec 214: el resumen del día cuenta ejercicios, no registros
Origen: ronda 8 (Marco). Hizo 4 ejercicios (uno en superserie de 3 rondas guardadas por separado, Spec 121 CA-5) y el día decía «6 ejercicios».
## Criterios
- CA-1: `textoEntrenoDia` cuenta los nombres distintos de fuerza (normalizados con `normalizarTextoEjercicio(nombreCanonicoEjercicio(n))`). El día de Marco (4 ejercicios, uno repetido en 3 registros, más 30 min de cardio) dice «4 ejercicios y 30 min de cardio».
- CA-2: un registro de fuerza sin nombre cuenta como un ejercicio propio.
- CA-3: sin registros repetidos, el texto no cambia (los tests de Spec 097 siguen pasando).
