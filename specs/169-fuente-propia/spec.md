# Spec 169 — Fuente propia: Barlow Condensed en títulos y cifras, Inter Tight en el texto

Origen: auditoría anti «AI slop»; Ian eligió la muestra B el 2 dic 2026 (`/mnt/project-files/ixn-diseno-auditoria/muestras-fuente.png`).

## Problema
IXN usa la letra del sistema (Roboto en Android, San Francisco en iOS): igual que cualquier plantilla. Los números, que son el corazón de la app, no tienen personalidad.

## Criterios de aceptación
- **CA-1:** Dependencias con `npx expo install @expo-google-fonts/barlow-condensed @expo-google-fonts/inter-tight` (licencia OFL). Se cargan solo los pesos usados: Inter Tight 400, 600, 700; Barlow Condensed 600, 700.
- **CA-2:** `App.js` carga las fuentes con `useFonts` mientras se muestra la pantalla de carga actual; si fallan, la app sigue con la letra del sistema (sin bloquear).
- **CA-3:** `base/Texto` (Text y TextInput) elige la familia según el estilo aplanado: tamaño ≥ 20 px → Barlow Condensed; menor → Inter Tight; el peso elige la variante (400/600/700; en Barlow, 400 y 600 → 600). Si el estilo ya trae `fontFamily`, se respeta. Se quita `fontWeight` del estilo final cuando se usa una familia con peso propio (Android ignora el peso con fuentes cargadas).
- **CA-4:** Se cumple en las 5 pestañas: títulos de pantalla, cifras de anillos, métricas y récords en Barlow; etiquetas, botones y párrafos en Inter Tight. Nada se corta a 320 px ni con «Más grande».
- **CA-5:** Tests de `Texto` (≥ 20 px → Barlow, < 20 → Inter, peso, `fontFamily` propio respetado, fallo de carga); snapshots regenerados; suite en verde.
