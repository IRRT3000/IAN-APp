# Plan (BORRADOR) — Spec 074

## Archivos
- **`src/theme/tokens.js`**:
  - nuevos valores de los tokens base (RF-1, RF-3, RF-5);
  - `accent` a salvia `#9DB89A`, `onAccent` nuevo y el bloque `dato` (RF-2, RF-4);
  - comentario con el origen (`specs/072-ui-premium/decision-paleta.md`).

  Los alias v1 (`accentWhite`, `badgeBg`, etc.) se conservan; `accentWhite` sigue siendo blanco para lo que no es la acción principal.
- **`src/components/base/Boton.jsx`**: la variante `primario` usa `accent` / `onAccent` (Q2).
- **Barras de datos**:
  - `NutricionView` (barras de los macros) y `nutricion/TarjetaAgua` (`BarraProgreso` con color `dato.agua`);
  - `MenuBienvenida` (Calorías con `accent` y Agua con `dato.agua`);
  - `base/BarraProgreso` acepta una prop `color` (por defecto, el actual).
- **Mapa de calor y escala de comprensión** (`TOKENS.colors.heatmap`, `escalaComprension`): grises cálidos con los mismos ratios.

## Tests
- `tokensV2.test.js` y `contrasteTokens.test.js` (CA-1, CA-2), con la fórmula WCAG que ya usa el repo.
- Test de que las barras de macros y de agua reciben su color (CA-3).
- Snapshots: Físico, onboarding y los que dependan de colores se regeneran y se justifica cada cambio.

## Riesgos
- `surfaceInteractive` tiene un tope (no puede subir de `#222222` por el contraste de `textMuted`): hay que recalcularlo con los grises cálidos.
- El blanco puro desaparece del texto (`#EDEBE6`): hay que comprobar el texto sobre fondos blancos (`badgeBg`, chips activos), que debe seguir cumpliendo AA.
- Varios componentes v1 usan `accentWhite` como fondo de selección (chips, tarjetas de objetivo): con un solo acento, la selección pasa a blanco cálido (`textPrimary`) y la salvia se reserva para la acción principal y lo cumplido. Hay que buscar con grep los usos de `accentWhite` y de `accent`.
- `accent` cambia de verde a salvia en todos los sitios que ya lo usan para «meta cumplida»: es justo lo que se busca (Q2).
