# Plan Spec 200
1. `LiveModeModal.jsx` estilos: nuevo `circuloSerieCasilla: { borderWidth: TOKENS.borders.widthFocus, borderColor: TOKENS.colors.borderControl }`, aplicado al círculo cuando `!esEdicion && !hecha && !esInvalida` (CA-1).
2. Bajo la tabla (antes del cierre de `tabla-series`, tras los ± web): `{!esEdicion && !series.some((s) => s?.hecha === true) ? <Text style={styles.pistaCasilla}>Toca el número al terminar la serie</Text> : null}` con `caption` y `textSecondary` (CA-2).
3. Tests en `__tests__/spec200CasillaSerie.test.js` (pista visible, desaparece al marcar; estilo del círculo).
