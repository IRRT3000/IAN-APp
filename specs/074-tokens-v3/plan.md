# Plan — Spec 074

## Archivos
- **`src/theme/tokens.js`**:
  - nuevos valores de los tokens base (RF-1, RF-3, RF-5);
  - `accent` a salvia `#9DB89A`, `onAccent` nuevo y el bloque `dato` (RF-2, RF-4);
  - comentario con el origen (`specs/072-ui-premium/decision-paleta.md`).

  Los alias v1 (`accentWhite`, `badgeBg`, etc.) se conservan; `accentWhite` pasa a blanco cálido `#EDEBE6` (selección).
- **`src/components/base/Boton.jsx`**: la variante `primario` usa `accent` / `onAccent` (Q2).
- **Barras de datos**:
  - `NutricionView` (barras de los macros) y `nutricion/TarjetaAgua` (`BarraProgreso` con color `dato.agua`);
  - `MenuBienvenida` (Calorías con `accent` y Agua con `dato.agua`);
  - `base/BarraProgreso` acepta una prop `color` (por defecto, el actual).
- **Mapa de calor y escala de comprensión** (`TOKENS.colors.heatmap`, `escalaComprension`): grises cálidos con los mismos ratios.

## Valores calculados (WCAG, ver `decision-paleta.md`)
- `surfaceInteractive` y `accentDisabled` `#21201D`; `borderSubtle` `#1F1E1C`, `borderDefault` `#2B2A27`, `borderStrong` `#3D3B37`.
- `accentSubtle` `#16201A` (salvia encima: 7,77:1); `danger` `#E07B6F` (6,46:1 sobre `surface`) y `dangerBg` `#2A1714` (5,87:1 con `danger` y 14,32:1 con el texto).
- `heatmap`: nivel 0 `#121211`/`#8A8780`; 1 `#2C2B28`/`#D6D3CC`; 2 `#4F4D48`/`#EDEBE6`; 3 `#9C9890`/`#0B0B0A`; 4 `#EDEBE6`/`#0B0B0A`.
- `escalaComprension`: Bien `#EDEBE6`/`#000`; Más o menos `#3B3A36`/`#EDEBE6`; No tanto `#23221F`/`#B5B2AB`; Nada `#181816`/`#8A8780`.

## Tests
- `tokensV2.test.js` y `contrasteTokens.test.js` (CA-1, CA-2), con la fórmula WCAG que ya usa el repo.
- Test de que las barras de macros y de agua reciben su color (CA-3).
- Snapshots: Físico, onboarding y los que dependan de colores se regeneran y se justifica cada cambio.

## Riesgos
- `surfaceInteractive` tiene un tope (no puede subir de `#222222` por el contraste de `textMuted`): hay que recalcularlo con los grises cálidos.
- El blanco puro desaparece del texto (`#EDEBE6`): hay que comprobar el texto sobre fondos blancos (`badgeBg`, chips activos), que debe seguir cumpliendo AA.
- Varios componentes v1 usan `accentWhite` como fondo de selección (chips, tarjetas de objetivo): con un solo acento, la selección pasa a blanco cálido (`textPrimary`) y la salvia se reserva para la acción principal y lo cumplido. Hay que buscar con grep los usos de `accentWhite` y de `accent`.
- `accent` cambia de verde a salvia en todos los sitios que ya lo usan para «meta cumplida»: es justo lo que se busca (Q2).

## Cambios tras la revisión del plan (PLAN_APROBADO con notas, Sonnet)
- **Pestaña activa:** el icono y la etiqueta activos de `BarraNavegacionInferior` pasan a `accent` (8,00:1 sobre `surfaceElevated`). El indicador sigue en `surfaceInteractive`.
- **Barra cumplida:** cualquier barra (calorías, macros o agua) pasa a salvia al cumplir. Es «meta cumplida» (Q2). En curso, cada una lleva su tono de dato. Hay test de los dos estados.
- **Pulsado del primario:** `accentPressed` `#87A384` (`onAccent` encima: 6,84:1).
- **CA-2:** los tonos de dato y el acento se exigen a 4,5:1 sobre `surface` y `surfaceElevated`, porque también se usan en leyendas.
- Se actualizan los comentarios de cabecera de `tokens.js` y los hex fijos de `tokensV2.test.js`.
