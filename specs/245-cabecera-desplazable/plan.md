# Plan 245
1. Nuevo `src/utils/pantallaBaja.js` con `ALTO_PANTALLA_BAJA = 700`, `ESCALA_PIE_COMPACTO = 1.3`, `esPantallaBaja(alto, escala)` y `usePantallaBaja()` (useWindowDimensions + useEscalaEfectiva). `LiveModeModal` importa y reexporta las constantes en lugar de definirlas.
2. `NutricionView` y `EntrenamientosView`: `const cabecera = (<>Encabezado + Selector</>)`. Fuera de la lista solo si `!baja`. En `ListHeaderComponent`, `<>{baja ? cabecera : null}{lo de antes}</>`.
3. Test: CA-1 puro y montaje de Nutrición con alto 640 (la cabecera dentro de la lista).
