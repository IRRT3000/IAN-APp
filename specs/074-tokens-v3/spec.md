# Spec 074 (BORRADOR): Tokens de color v3 «Grafito y salvia»

> Borrador redactado por Claude Code el 2026-11-28. El dueño eligió la paleta «Grafito y salvia» (`specs/072-ui-premium/decision-paleta.md`). Falta cerrar con él las respuestas de la ronda 1 del grill-me (marcadas con **[pendiente]**) antes de revisarlo y tocar el código.

## 1. Problema
La paleta v2 es negro con grises fríos (`#121212`, `#AEAEB2`), un blanco puro para la acción principal y un único verde brillante (`#4ADE80`) para «meta cumplida». El dueño la ve correcta pero poco premium y sin relación entre las áreas. Eligió una paleta sobria y armónica: grises cálidos, un acento salvia apagado y tonos tierra para los datos de nutrición.

## 2. Requerimientos Funcionales
- **RF-1. Base cálida.** Se cambian los valores de los tokens base, con los mismos nombres para no romper el código:
  - `surface` `#121211`, `surfaceElevated` `#1C1B19`, `surfaceInteractive` el tono intermedio que cumpla AA con `textMuted`;
  - bordes `borderSubtle`, `borderDefault` y `borderStrong` en grafito cálido (el valor central es `#2B2A27`);
  - `textPrimary` `#EDEBE6`, `textSecondary` `#A9A6A0`, `textMuted` `#8A8780`;
  - `trackProgress` `#2B2A27`.

  El fondo sigue siendo `#000000`.
- **RF-2. Acento salvia.** Token nuevo `accentBrand` `#9DB89A` y `onAccentBrand` `#0E120E` (texto sobre el acento, 8,78:1).
  - **[pendiente Q2/Q7]** ¿El botón principal (`Boton variante="primario"`, hoy blanco) pasa a salvia, o la salvia se queda solo en el progreso?
  - Recomendación: botón primario en salvia, porque es el 10 % de acento de la regla 60-30-10.
- **RF-3. Meta cumplida.** `accent` (hoy `#4ADE80`) pasa a `#B3D1A8` (salvia clara, 12,60:1) y `accentSubtle` a su tinte oscuro. Sigue significando solo «meta cumplida» **[pendiente Q2]**.
- **RF-4. Tonos de dato.** Bloque nuevo `TOKENS.colors.dato`:
  - `proteina` `#C2B391`, `carbohidratos` `#93A7AA`, `grasa` `#BE9C8E`, `agua` `#8FADBD`, `calorias` = `accentBrand`.
  - Se usan en las barras de macros y de agua de Nutrición y de «Hoy» en Inicio, y en sus leyendas.
  - **[pendiente Q4/Q5]** Qué tono llevan Entreno, Físico y Estudio, si llevan alguno. La recomendación de la investigación es neutro (texto 1) para no pasar de 4 tonos.
- **RF-5. Estados.** `danger` se desatura para encajar (propuesta `#E07B6F`, AA sobre las dos superficies) y `dangerBg` va a su tinte cálido. El mapa de calor y la escala de comprensión pasan a grises cálidos con el mismo contraste.
- **RF-6. Sin hex sueltos.** Ningún componente escribe colores a mano. Lo vigila el test de la Spec 038, que se mantiene.

## 3. Fuera de alcance
Movimiento (Spec 075), estructura de Inicio (Spec 076) y botón «+» (Spec 077).

## 4. Criterios de Aceptación
- **CA-1:** `tokensV2.test.js` se actualiza a los valores v3 y sigue exigiendo los nombres v1.
- **CA-2:** `contrasteTokens.test.js` amplía su comprobación:
  - cada texto ≥ 4,5:1 sobre `canvas`, `surface` y `surfaceElevated`;
  - cada tono de dato y el acento ≥ 3:1 sobre `surface`;
  - `onAccentBrand` ≥ 4,5:1 sobre `accentBrand`.
- **CA-3:** Las barras de proteína, carbohidratos, grasa y agua (Nutrición e Inicio) usan sus tonos de dato, y la barra de calorías usa la salvia. Los macros llevan su etiqueta (no dependen solo del color).
- **CA-4:** Capturas en el emulador al 100 % y al 130 % de Inicio, Nutrición, Entrenos, Físico, Estudio y Configuración, comparadas con la vista previa de la paleta 1.
- **CA-5:** `npm run gate` en verde. Los snapshots cambian solo en los colores y cada cambio se justifica.
