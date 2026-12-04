# Tareas de la Spec 300
- [x] Bienvenida en filas (CA-1)
- [x] Nombre sin caja (CA-2)
- [x] Sexo y objetivo con raya al elegir (CA-3). Los `check` de `renderPaso4Objetivo.js` y de `TarjetaOpcion` en `renderPasosMeta.js` pasan a `accent`, igual que el `check-circle` de `renderPasoSexo.js`. `objectiveCard` gana `minHeight: TOKENS.touchTarget.minSize`; `sexCard` conserva 108.
- [x] Pasos de días con sus propios estilos (CA-4)
- [x] Medidas y paneles en vivo sin caja (CA-5)
- [x] Pasaporte con líneas arriba y abajo (CA-6). `pasaporteCardBorderStyle` solo anima `borderColor`: comprobado.
- [x] Aviso de error con raya (CA-7)
- [x] Test y gate (CA-8, CA-9): `__tests__/spec300AltaSinCajas.test.js`.
## Tests actualizados a propósito
- `__tests__/__snapshots__/caracterizacionOnboarding.test.js.snap` (12 snapshots regenerados): las tarjetas del alta pierden `backgroundColor`, `borderWidth`, `borderColor` y `borderRadius`; ganan la raya izquierda (`borderLeftWidth` 2, transparente o `accent`), `minHeight` 44 en `objectiveCard` y la línea fina inferior en pilares e `instrumentCard`; los textos elegidos dejan `textInverse`. Es el cambio pedido por CA-1 a CA-7.
