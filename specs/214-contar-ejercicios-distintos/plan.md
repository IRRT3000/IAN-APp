# Plan 214
1. `src/utils/cardio.js`: importar `normalizarTextoEjercicio` y `nombreCanonicoEjercicio` de `./nombresEjercicio` (módulo hoja, sin ciclo). En `textoEntrenoDia`, `fuerza` = tamaño de un `Set` con la clave normalizada de cada registro de `soloFuerza(lista)`; si la clave queda vacía, se usa una clave única por registro (`#índice`).
2. Test en `__tests__/spec213a216.test.js` con el caso de Marco y el de nombre vacío.
