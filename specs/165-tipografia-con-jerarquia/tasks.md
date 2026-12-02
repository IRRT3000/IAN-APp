- [x] 1. `tokens.js`: `TOKENS.fontSize` (8 pasos) y `typography` con pesos 400/600/700; `typography` toma sus tamaños de la misma escala (const `FONT_SIZE`; `metricXL` 48 queda en la const `TAMANO_METRICA_XL`, fuera de la escala de texto).
- [x] 2. Codemod (fuera del repo, `/tmp/claude-0/codemod165.js`): 426 cambios en 37 archivos de `src/components` (tamaños con decimales incluidos). Todos ya importaban `TOKENS`.
- [x] 2b. `barraPestanas.js` (`ESTILO_ETIQUETA_TAB` 11 → `xs`) y `filaMinutos.js` (13 → `sm`).
- [x] 3. CA-4: ningún `lineHeight` numérico quedó por debajo de su nuevo tamaño (comprobado con AST).
- [x] 4. Archivos >500 líneas revisados con `git diff`.
- [x] 5. `__tests__/spec165Tipografia.test.js`; snapshots `caracterizacionCambioFisico` y `caracterizacionOnboarding` regenerados (diff solo `fontSize`/`fontWeight`). `humoComponentes` no cambió.
- [x] 6. Jest de los afectados y suite completa.
- [ ] 7. Revisión visual en build web a 390 px: no hecha en esta sesión (sin navegador); queda para la revisión.

Desvío: con la etiqueta de pestaña a 12 px, a 320 px con letra normal «Nutrición» ya no cabe y la barra pasa a solo iconos. `barraPestanas.test.js` se actualizó a ese comportamiento y la prueba «en vivo» pasó a 360 px. Si se quiere conservar las etiquetas a 320 px, una opción es `letterSpacing: 0` en `ESTILO_ETIQUETA_TAB` (fuera del plan).
Anotado (fuera del plan): `GraficaEjercicio.jsx` usa `const TAM_ETIQUETA = 11` (variable, no literal): no se tocó.
- Desvío (revisión de código): `ESTILO_ETIQUETA_TAB` con `letterSpacing: 0` (antes 0.2) para que «Nutrición» a 12 px quepa a 320 px y la barra no pierda las etiquetas; tests de `barraPestanas` vuelven a 320 px.
