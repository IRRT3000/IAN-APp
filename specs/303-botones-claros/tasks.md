# Tareas de la Spec 303
- [x] CA-1 a CA-7
- [x] Test y gate
## Tests actualizados a propósito
- `__tests__/spec293NutricionSinCajas.test.js` (CA-3 «agua sin caja»): reescrito entero. Antes exigía «+ 250 ml» en la cabecera y botones incrustados sin fondo. Ahora (CA-2) comprueba la fila única «+ 250», «+ 500», «− 250», «Otra cantidad» con fondo `surfaceInteractive`.
- `__tests__/spec300AltaSinCajas.test.js` (CA-3): reescrito. Antes exigía la raya izquierda, textos activos claros y marca en `accent`, y que `renderPasoSexo.js` no tuviera `textInverse`. Ahora (CA-3 de esta spec) exige el chip `surfaceInteractive` / `accentWhite` con textos, icono y marca en `textInverse`; la aserción de `textInverse` se invierte.
- `__tests__/__snapshots__/caracterizacionOnboarding.test.js.snap`: 5 snapshots regenerados solo por los estilos de los chips de sexo y objetivo (fondo y radio en lugar de raya izquierda; colores activos a `textInverse`).
- `__tests__/fixtures/cajasPermitidas.json`: se añaden `estilosParte1.js:sexCard`, `estilosParte2.js:objectiveCard` y `TarjetaAgua.jsx:otraChip` (chips de control). Se quita `SesionEstudioModal.jsx:botonConfirmarNuevaMateria`: con fondo `accent` el test 296 ya no lo detecta como caja y exige borrar la entrada.
