# Tareas de la Spec 315
- [x] CA-1 a CA-5
- [x] CA-6 tests y gate
## Tests actualizados a propósito
- `__tests__/spec234a236.test.js` (CA-1 de la 234): los ± de la serie 1 ya no van entre la fila 1 y la 2, sino una sola vez bajo la lista (tras la serie 3); se comprueba ese orden y el rótulo nuevo «Serie 1».
- `__tests__/spec312PulidoRonda3.test.js` (CA-4 de la 312): «Listo» es ahora un `Boton` (prop `etiqueta`, no `accessibilityLabel`); la regex busca `etiqueta="Listo" onPress=… style={styles.listo}`.
- `__tests__/__snapshots__/caracterizacionCambioFisico.test.js.snap`: el día y el mes del historial llevan `alignSelf: 'stretch'` y `textAlign: 'center'` (CA-5).
- `__tests__/spec308QueNadaTape.test.js` (CA-4 de la 308): la condición del ± de peso usa `series[idxAjuste]` en lugar de `series[idx]`, porque el bloque salió del `map` (CA-1).
