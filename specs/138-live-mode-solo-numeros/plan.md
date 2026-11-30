# Plan — Spec 138

1. **`utils/entradaNumerica.js`.** Nueva función pura
   `soloCaracteresNumericos(texto) = String(texto ?? '').replace(/[^0-9.,-]/g, '')`.
2. **`LiveModeModal.jsx`, `actualizarCampoSerie`.** `const crudo = soloCaracteresNumericos(String(valor ?? '').trim())`
   antes de lo que ya hay, y se actualiza el comentario de la 105a: «solo se quitan letras y símbolos; coma, punto y
   menos se dejan para que la validación avise».
   Esto vale para peso, repeticiones y segundos. Los ± (`ajustarCampo`) ya producen números.
3. **Pruebas:** la función pura y un render de Live Mode tecleando en los dos campos y comprobando el valor y el
   error al guardar.
