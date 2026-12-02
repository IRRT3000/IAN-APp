# Plan Spec 203
1. `src/utils/comidasRecientes.js`: cada resultado lleva `tipo` solo si `TIPOS_COMIDA.includes(item.tipo)` (import de `momentoComida`). JSDoc.
2. `src/components/NutricionView.jsx:256`: `comidasRecientes(listaComidas, fechaHoy, { macrosExactas: true })` (CA-1).
3. `NutricionView.jsx:497` (`anadirReciente`): `momento: TIPOS_COMIDA.includes(plato.tipo) ? plato.tipo : momentoPorHora()` (CA-2).
4. Chip (~1123): `${plato.calorias} kcal` (CA-3).
5. Tests: `__tests__/comidasRecientes.test.js` (tipo válido/no válido) y uno de NutricionView: repetir un reciente con P 15,5 de Snack abre la hoja en Snack y guarda 15,5.
