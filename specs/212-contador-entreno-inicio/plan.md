# Plan Spec 212
1. `src/utils/siguienteAccion.js`: importar `posicionOriginalRutina` de `./rutinas` (sin ciclo: rutinas no importa siguienteAccion) y, en la regla `entreno-en-curso` con rutina coherente, usar `{ numero, total } = posicionOriginalRutina(rc)` en el texto.
2. Test en `__tests__/siguienteAccion.test.js`: rutina expandida con superserie (pasos con `grupo`) da «ejercicio 2 de 3» donde antes daba el índice crudo; el caso sin superseries del test de la 202 sigue igual.
