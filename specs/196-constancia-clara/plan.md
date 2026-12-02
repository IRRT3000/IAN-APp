# Plan Spec 196
1. `src/utils/constancia.js`: `textoVentanaCorta(v)`, que devuelve null sin ventana, «Desde tu primer registro» si `v.desdeInicio`, y si no «Últimos N días».
2. `src/components/inicio/TarjetaConstancia.jsx`:
   - un `useMemo` con `ventanaActividad` (que ya se calcula para `activos`), reutilizado para `activos` y para la línea nueva;
   - bajo el `ContadorAnimado`, si hay `cifraVentana`, un `<Text style={styles.ventana}>`;
   - el estilo `ventana` usa `T.caption` y `C.textMuted`.
3. `src/components/inicio/MetaSemanalConstancia.jsx`:
   - `lineaMetaSemanal` usa un verbo según `semana.cuenta` (helper local `verboSemana`) y `conNumero` para los días;
   - el `accessibilityLabel` de la línea pasa a ser `lineaMetaSemanal(semana)`;
   - se quita el import de `unidadDiasMeta` y `textoSemana` si quedan sin uso.
4. Tests: actualizar los que esperan «N de M días esta semana» en Inicio (grep) y añadir `spec196ConstanciaClara.test.js` (textos y línea de ventana).
