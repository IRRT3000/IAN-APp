# Plan — Spec 057

## Archivos
- **`src/components/PanelConfiguracionLateral.jsx`**: el archivo tiene más de 500 líneas, así que se trabaja por rangos.
  - JSX (unas 852–863 líneas): el texto «CIFRADA» y el icono `shield` en `textSecondary`.
  - Estilos `filaEncabezadoSeguridad`: unas 1382 líneas. Se añaden `flexWrap: 'wrap'`, `rowGap` y `columnGap: TOKENS.spacing.xs`.
  - Estilos `badgeHardware` y `textoBadgeHardware`: unas 1394–1407 líneas. Pasan a los colores neutros y a `radii.xs`.
- **Tests**: ampliar `__tests__/configuracionV2.test.js` con CA-1 y CA-2. Ese test ya monta el panel con `gesture-handler` simulado.

## Cambios tras la revisión del plan (PLAN_APROBADO, Sonnet, sin BLOQUEANTE)
- **CA-2.** La fila recibe `testID="fila-seguridad"`. El test comprueba `StyleSheet.flatten(...).flexWrap === 'wrap'`.
- **`borderRadius: 3`.** Pasa a `TOKENS.radii.xs` en el mismo cambio.
- **`tituloSeguridad`.** Recibe `flexShrink: 1`, para que un título largo se parta en lugar de empujar el badge.

## Decisiones
- «CIFRADA» es corta y dice lo importante sin jerga.
- Se usa un color neutro porque el verde está reservado para metas cumplidas.

## Riesgos
- `escala4pt.test.js` vigila este archivo: los valores nuevos deben ser tokens o múltiplos de 4.
