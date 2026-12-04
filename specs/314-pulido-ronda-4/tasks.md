# Tareas de la Spec 314
- [x] CA-1 a CA-8 y CA-10
- [x] CA-9 tests y gate
## Tests actualizados a propósito
- `spec312PulidoRonda3.test.js` y `spec308QueNadaTape.test.js`: el aviso de guardado ya no va encima de la barra de acción fija; ahora `bottom` es el inset (mínimo 8) y su alto, el visible de la barra de pestañas (CA-1). Se quita `ALTO_BARRA_ACCION_FIJA` de sus imports, que quedó sin uso.
- `spec163Tocable.test.js`: el anillo de foco web pasa a dos tonos, `outline` oscuro y `box-shadow` claro (CA-2).
- `spec288TextoSinRelleno.test.js`: con una sola semana de datos ya no sale «Media semanal» (CA-3); se añade un caso con dos semanas que sí la lleva.
- `spec168Encabezado.test.js`: el enlace «Meta» pasa a decir «Editar meta» (CA-4).
- `spec256.test.js` y `spec313IaCoherente.test.js`: la regla 9 del análisis de sesión pasa a «Si citas el peso de una serie, cítalo tal como está en los datos; …» (CA-7). La cláusula «no digas que todas las series fueron con el mismo peso si no es así» se conserva.
- `estudioSemanasAnteriores.test.js` (CA-8 de la Spec 098): la semana mostrada es la del primer registro, así que solo cuenta una semana y ya no se pinta «Media semanal» (CA-3).
