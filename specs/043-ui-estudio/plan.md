# Plan — Spec 043

## Archivos
- **`src/theme/tokens.js`**: `colors.escalaConcentracion = { alta: {bg:'#FFFFFF',border:'#FFFFFF',text:'#000000'}, media: {#3D3D3D/#525252/#FFFFFF}, baja: {#242424/#333333/#B8B8B8}, minima: {#181818/#262626/#7A7A7A} }`. Los nombres de nivel se ajustan a las claves que hoy usan las tres copias (se leen antes de editar). `#7A7A7A` sobre `#181818` se comprueba en el test de contraste (texto grande y corto: ≥ 3).
- **`src/components/EstudioView.jsx`** (≈560 líneas, por rangos): `EncabezadoPantalla` (`sinInsetSuperior`), `BannerHistorial`, `EstadoVacio`, `Boton` fijo y condición de `ResumenEstudioCard`; estilos de `PastillaFiltro` a tokens; se borran estilos huérfanos (script de cruce).
- **`TarjetaSesionEstudio.jsx`, `ResumenEstudioCard.jsx`, `DetalleSesionEstudioModal.jsx`**: paleta local → `TOKENS.colors.escalaConcentracion`; hex sueltos → tokens con esta tabla: `#FFFFFF`→`textPrimary`/`accentWhite` según sea texto o relleno; `#0A0A0A`→`textInverse`; `#1C1C1E`→`surfaceElevated`; `#161616`, `#181818`, `#121212`→`surface`; `#3A3A3A`→`borderStrong`; `#2E2E2E`→`borderDefault`; `#D4D4D4`, `#CCCCCC`, `#BBBBBB`, `#E0E0E0`→`textPrimary` en títulos y `textSecondary` en cuerpo; `#A0A0A0`, `#8E8E93`→`textSecondary`; dorados → neutros (RF-7).
- **Tests**: `__tests__/estudioV2.test.js` (CA-1) y el bloque de hex en `tokensV2.test.js` ampliado a los cuatro archivos (CA-2); `contrasteTokens.test.js` suma la escala de concentración (≥ 3).

## Cambios tras la revisión del plan (PLAN_APROBADO con notas, Sonnet)
- El token es `colors.escalaComprension` con las claves reales de las sesiones: `Bien`, `Más o menos`, `No tanto`, `Nada` (la búsqueda sigue siendo por la clave textual). El modal de detalle añade su `label` en mayúsculas a partir de la clave.
- El texto del nivel «Bien» queda en `#000000`, igual que `textInverse` desde la Spec 038 (el cambio de `#0A0A0A` a `#000000` es imperceptible y ya es el de toda la app).
- La condición del resumen es `sesionesDelDia.length > 0 || entradaResumen`, para conservar el resumen guardado de un día cuyas sesiones se borraron; tiene su caso en el test.
- El test de UI pasa las sesiones y materias por props (la vista no usa `useEstudio` directamente) y simula el análisis.
- `contrasteTokens.test.js` suma un `test.each` con la escala de comprensión (≥ 3).

## Decisiones
- `PastillaFiltro` se queda (rol tab con `aria-selected` es correcto para filtros que cambian la vista); solo cambian estilos.
- El dorado era un segundo acento: contradice el acento único de `diseno.md`.

## Riesgos
- Cambio visual de textos grises claros a `textSecondary` (algo más oscuro): se revisa en el emulador.
