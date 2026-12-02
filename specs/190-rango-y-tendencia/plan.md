# Plan Spec 190
1. `src/components/base/Metrica.jsx`: prop `textoCumplida = 'Meta cumplida'`, que se usa en el texto del check y en `leido` (`, ${textoCumplida.toLowerCase()}`).
2. `src/components/NutricionView.jsx` (la Metrica XL de calorías, en torno a la línea 882): `textoCumplida="En tu rango"`.
3. `src/utils/textosNutricion.js`, `textoExcesoKcal`: «En tu rango (+N kcal)» y el JSDoc.
4. `src/components/cambioFisico/GraficaPeso.jsx`:
   - `textoTendencia` con «Tendencia:» en el texto y en la lectura accesible.
   - Bajo la zona de barras, si `tendenciaPorFecha.size > 0`, una `View` fila con `aria-hidden` / `importantForAccessibility="no-hide-descendants"` / `accessibilityElementsHidden` que contiene: raya (alto 2, ancho `spacing.md`, color `accent`) + `Text` «Tendencia» (`typography.caption`, `textMuted`). Estilos con tokens.
5. `src/constants/glosario.js`: término «Tendencia de peso», explicación «…La tendencia suaviza esos saltos…», y el comentario de cabecera.
6. Tests: ajustar los que esperan «Peso promedio» o «Meta cumplida (+» (graficaPesoUI, graficaPesoMeta, mensajesHonestos, nutricionManualUI, tokensV3). Tests nuevos en `spec190RangoTendencia.test.js`.
