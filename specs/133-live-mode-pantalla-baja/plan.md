# Plan — Spec 133

1. **`LiveModeModal.jsx`.** `const { width: anchoVentana, height: altoVentana } = useWindowDimensions()` y
   `const pantallaBaja = altoVentana < 700`. Se aplican estilos extra solo si `pantallaBaja`:
   - `cabeceraLiveBaja` (`paddingVertical: 6`);
   - `stickyFooterBajo` (`paddingTop: TOKENS.spacing.sm`, `gap: TOKENS.spacing.xs`, y `paddingBottom` con
     `insets.bottom + 8` en lugar de `+ 12`);
   - `botonPrimarioTerminarBajo` (`minHeight: 48`);
   - `textoBotonPrimarioBajo` (`TOKENS.typography.callout` con `fontWeight: '700'`).
   Se pasa `compacta={pantallaBaja}` a `FranjaDescanso`.
2. **`FranjaDescanso.jsx`.** Con la prop `compacta`, `paddingHorizontal: TOKENS.spacing.sm` en la franja, botones
   con `paddingHorizontal: TOKENS.spacing.sm` y el icono con `marginRight: 6`. Sin la prop, igual que hoy.
3. **Verificación:** script Playwright a 320×568, 320×640 y 390×844 que mide la caja del pie, la primera fila de
   serie y el número de líneas (altura del texto). Capturas antes y después.
4. **Pruebas:** test de `FranjaDescanso` con `compacta` (los estilos se aplican) y uno de Live Mode con
   `useWindowDimensions` simulado a 568 de alto, para comprobar que el pie usa el estilo bajo.
