# Plan 221
1. `src/components/ModalComidaManual.jsx`: quitar el `Text` de la línea ~510 y poner tras el cierre de la rejilla (~490) una `View` `propios.avisoMacros` (fila, gap xs, marginTop sm) con `Feather alert-circle` 16 `textPrimary`, el `Text` (`TOKENS.typography.callout`, `textPrimary`, flex 1) y `Boton variante="fantasma"` texto `Usar N kcal` que llama `cambiarValor('calorias', String(kcalOtras))`.
2. Test en `spec217a221`; el de `spec208a211` sigue (mismo texto).
