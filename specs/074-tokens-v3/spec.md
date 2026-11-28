# Spec 074: Tokens de color v3 «Grafito y salvia»

> Borrador redactado por Claude Code el 2026-11-28. El dueño eligió la paleta «Grafito y salvia» (`specs/072-ui-premium/decision-paleta.md`). Del grill-me ya están cerradas Q2 (la salvia es a la vez el acento de marca y «meta cumplida»: un solo acento, sin segundo verde), Q3 (movimiento sobrio y premium, Spec 075) y los tonos neutros para Entreno, Físico y Estudio. El grill-me quedó cerrado a las 13:00 UTC; Q4–Q7 no cambian los tokens.

## 1. Problema
La paleta v2 es negro con grises fríos (`#121212`, `#AEAEB2`), un blanco puro para la acción principal y un único verde brillante (`#4ADE80`) para «meta cumplida». El dueño la ve correcta pero poco premium y sin relación entre las áreas. Eligió una paleta sobria y armónica: grises cálidos, un acento salvia apagado y tonos tierra para los datos de nutrición.

## 2. Requerimientos Funcionales
- **RF-1. Base cálida.** Se cambian los valores de los tokens base, con los mismos nombres para no romper el código:
  - `surface` `#121211`, `surfaceElevated` `#1C1B19`, `surfaceInteractive` y `accentDisabled` `#21201D` (`textMuted` encima: 4,54:1);
  - bordes `borderSubtle`, `borderDefault` y `borderStrong` en grafito cálido (el valor central es `#2B2A27`);
  - `textPrimary` `#EDEBE6`, `textSecondary` `#A9A6A0`, `textMuted` `#8A8780`;
  - `trackProgress` `#2B2A27`.

  El fondo sigue siendo `#000000`.
- **RF-2. Un solo acento salvia (Q2).** `accent` pasa de `#4ADE80` a `#9DB89A` (9,76:1 sobre negro) y `onAccent` es `#0E120E` (texto sobre el acento, 8,78:1). `accentSubtle` pasa a su tinte oscuro. Es a la vez:
  - el color de marca: botón principal, pestaña activa y barra de calorías;
  - «meta cumplida»: check, barra o anillo completo.

  Para que los dos usos no se confundan, «meta cumplida» siempre lleva además su check y el texto «Meta cumplida» (como ya hace `Metrica cumplida`). No hay un segundo verde: la salvia clara `#B3D1A8` de la vista previa se descarta.
- **RF-3. Botón principal.** La variante `primario` de `Boton` (hoy blanca) usa `accent` de fondo y `onAccent` de texto. `secundario` y `fantasma` siguen en grafito y en texto.
- **RF-4. Tonos de dato.** Bloque nuevo `TOKENS.colors.dato`:
  - `proteina` `#C2B391`, `carbohidratos` `#93A7AA`, `grasa` `#BE9C8E`, `agua` `#8FADBD`, `calorias` = `accent`.
  - Se usan en las barras de macros y de agua de Nutrición y de «Hoy» en Inicio, y en sus leyendas.
  - Entreno, Físico y Estudio van en neutro (`textPrimary`), por decisión del dueño.
- **RF-4b. Selección en blanco cálido.** `accentWhite`, `badgeBg` y `borderFocus` pasan a `#EDEBE6` (texto negro encima: 17,63:1). Así los chips y tarjetas seleccionados siguen en blanco, pero cálido, y la salvia queda solo para la acción principal y lo cumplido. `BarraProgreso` acepta `color` (por defecto, el blanco cálido) y pasa a `accent` al cumplir.
- **RF-5. Estados.** `danger` se desatura para encajar (propuesta `#E07B6F`, AA sobre las dos superficies) y `dangerBg` va a su tinte cálido. El mapa de calor y la escala de comprensión pasan a grises cálidos con el mismo contraste.
- **RF-5b. Grupos musculares.** Los colores de las miniaturas de ejercicios (`COLORES_GRUPOS`, antes saturados: rojo, azul, verde neón…) pasan a tonos apagados de la paleta, que se distinguen por su icono y su nombre.
- **RF-6. Sin hex sueltos.** Ningún componente escribe colores a mano. Lo vigila el test de la Spec 038, que se mantiene.

## 3. Fuera de alcance
Movimiento (Spec 075), estructura de Inicio (Spec 076) y botón «+» (Spec 077).

## 4. Criterios de Aceptación
- **CA-1:** `tokensV2.test.js` se actualiza a los valores v3 y sigue exigiendo los nombres v1.
- **CA-2:** `contrasteTokens.test.js` amplía su comprobación:
  - cada texto ≥ 4,5:1 sobre `canvas`, `surface` y `surfaceElevated`;
  - cada tono de dato y el acento ≥ 3:1 sobre `surface`;
  - `onAccent` ≥ 4,5:1 sobre `accent`.
- **CA-3:** Las barras de proteína, carbohidratos, grasa y agua (Nutrición e Inicio) usan sus tonos de dato, y la barra de calorías usa la salvia. Los macros llevan su etiqueta (no dependen solo del color). El botón principal es salvia con texto `onAccent`, y «meta cumplida» sigue mostrando su check y su texto.
- **CA-4:** Capturas en el emulador al 100 % y al 130 % de Inicio, Nutrición, Entrenos, Físico, Estudio y Configuración, comparadas con la vista previa de la paleta 1.
- **CA-5:** `npm run gate` en verde. Los snapshots cambian solo en los colores y cada cambio se justifica.
