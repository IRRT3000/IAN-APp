# Plan — Spec 044

## Archivos
- **`src/components/HeatmapView.jsx`**: nuevo encabezado y métricas con componentes base; prop `onVolver`.
- **`App.js`**: `onVolver={() => setVistaActiva('bienvenida')}` en `HeatmapView`.
- **Colores (RF-2)**: un script con una tabla explícita por literal y contexto (`color`, `backgroundColor`, `borderColor`, `shadowColor`, props JSX `color="#…"`) que sustituye y añade `import { TOKENS }` donde falte; al final lista los literales que no supo mapear para revisarlos a mano. Tabla:
  - `#00E676` → `accent`; `rgba(0, 230, 118, x)` → `accentSubtle` (fondo) / `accent` (borde).
  - `#FF5252` → `danger`; `rgba(255, 82, 82, x)` y `rgba(255, 69, 58, x)` → `dangerBg` (fondo) / `danger` (borde).
  - `rgba(0, 0, 0, 0.7–0.85)` → `scrim`.
  - `#FFFFFF` → `textPrimary` (texto, iconos) / `accentWhite` (fondo, borde); `#0A0A0A` y `#000000` → `textInverse` (texto) / `canvas` (fondo, borde, sombra).
  - `#8E8E93` → `textSecondary`; `#444444` → `textMuted` (día futuro del mapa) o `textInverse` (texto sobre tarjeta blanca del onboarding); `#222222` y `#2C2C2C` (texto sobre blanco del onboarding) → `textInverse`.
  - `#141414`, `#121212` → `surface`; `#1C1C1E` → `borderSubtle` (borde); `#262626` → `borderDefault` (borde) / `surfaceInteractive` (fondo); `rgba(255,255,255,0.02)` → `surface`.
- **Borrar** `src/components/HeatmapSemanal.jsx`.
- **Tests**: `__tests__/heatmapV2.test.js` (CA-1); `tokensV2.test.js` amplía el test sin hex a los archivos de RF-2, también sin `rgba(` (CA-2).

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS, Sonnet)
- **BLOQUEANTE resuelto:** `heatmap/MapaCalorAnual.jsx` tenía su propio encabezado «Mapa de Consistencia · Motor Vaso de Agua · 365 días», que duplicaba el título y mantenía la jerga. Pasa a «Constancia» con la leyenda «Más intenso, día más completo» (entra en RF-1). Ningún test dependía de esos textos.
- El anillo del onboarding (`rgba(255,255,255,0.02)`) pasa a `transparent` y no a `surface`, para no cambiar su aspecto.
- El test sin hex quita comentarios antes de buscar y cubre hex de 3 a 8 dígitos y `rgba(`.
- `onVolver` es opcional: sin él no hay acción en el encabezado.
- Los verdes de Configuración son de «seguridad/privacidad» y de estado correcto; pasan al acento por ser el único verde del sistema. Los bordes translúcidos pasan a sólidos (algo más marcados) y los velos de 0.75–0.85 a `scrim` (0.72): aceptado.
- La implementación se adelantó a la revisión; la verificación final se hace contra el diff.
- El test de CA-2 vive en `__tests__/heatmapV2.test.js` (no en `tokensV2`).
- Tras la revisión de código: el botón de volver va a la izquierda del título (`EncabezadoPantalla` gana la prop `volver`), el borde del día de hoy usa `borderFocus`, y Configuración pierde la jerga visible («AJUSTES DEL SISTEMA», «PASAPORTE BIOMÉTRICO», «Re-calibrar Pasaporte Biométrico» → «Tu perfil» y «Editar perfil»).

## Decisiones
- El verde de «clave válida» de Configuración pasa al acento: es un estado de éxito, el mismo significado amplio de «todo listo».
- Configuración como pantalla completa y onboarding por pasos se dejan para otra spec (riesgo alto, poco tiempo de la noche).

## Riesgos
- Snapshots del onboarding (colores). Se revisa el diff.
- Contraste: los textos que pasan de `#2C2C2C`/`#444444` a `#000000` sobre blanco ganan contraste.
