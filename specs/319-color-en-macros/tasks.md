# Tareas Spec 319
- [x] Tono de dato en las tres barras de macros (CA-1)
- [x] Check en salvia al cumplir (CA-2)
- [x] Exceso neutro y calorías/agua sin cambios (CA-3, CA-4)
- [x] spec289 actualizado y test spec319 (CA-5)
- [x] Anotar los tests tocados
- [x] Actualizar `MEMORY.md`

## Tests tocados
- `__tests__/spec289UnSoloAcento.test.js` CA-1: actualizado a propósito. Antes prohibía cualquier `color={…dato}` en las barras de Nutrición; ahora comprueba que la barra de calorías no lleva `color=`, que ninguna barra usa `dato.calorias` ni `dato.agua`, que solo la barra de macros lleva `color={color}` y que `macrosDia` toma `dato[tono]` de proteína, carbos y grasa. `TarjetaAgua.jsx` sigue sin `dato`.
- `__tests__/spec302Mezcla.test.js` (CA-6): revisado, sin cambios. Comprueba que las columnas de carbos y grasa no tienen fondo `accent`; el check solo usa `color`, así que sigue válido. No comprueba el color por defecto de la barra.
- Test nuevo `__tests__/spec319ColorEnMacros.test.js` (CA-1 a CA-4, más tema claro).
- Snapshots: ninguno cubre Nutrición; no se regeneran.
