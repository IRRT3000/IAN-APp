# Tareas de la Spec 313
- [x] CA-1 firma y renovaciones
- [x] CA-2 reglas del consejo
- [x] CA-3 tema del plan sin palabra cortada (`temaVisible` se exporta desde `TarjetaPlanRepaso.jsx` para probarlo directo; un tema de 120 caracteres sin espacio después del 60 no se corta y solo lleva «…»)
- [x] CA-4 resumen de estudio breve
- [x] CA-5 análisis de sesión sin repetir cifras
- [x] CA-6 tests y gate
## Tests actualizados a propósito
- `__tests__/spec263.test.js`, CA-1: «los hitos del día sí la cambian» usaba `comidasHoy: 2` frente a la base de 1; ahora la firma solo distingue hay o no hay comida, así que pasa a `comidasHoy: 0`.
- `__tests__/spec263.test.js`, CA-2: el test de «una vez por franja» usaba 2 y 3 comidas (misma firma que 1 comida). Se reescribe con otros hitos (entreno, estudio, agua y ánimo): 3 renovaciones piden y la cuarta devuelve el guardado. Se actualizan el título del describe y el comentario de cabecera.
- `__tests__/spec263.test.js`, CA-3: el rerender del hook usaba `comidasHoy: 2` para cambiar la firma; pasa a `comidasHoy: 0`.
- `__tests__/spec281.test.js`, CA-1: `renovaciones: 1` ya no agota la renovación; pasa a `renovaciones: 3`.
