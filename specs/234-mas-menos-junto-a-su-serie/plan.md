# Plan 234 (`src/components/LiveModeModal.jsx`)
1. Quitar el bloque web de ± bajo la tabla (~1586-1597).
2. En `series.map`, envolver la fila en `React.Fragment` con la misma key y, tras ella, si `Platform.OS === 'web' && !esEdicion && campoActivo?.idx === idx`, una `View` `testID="ajuste-serie-web"` (estilo `ajusteWebFila`: fila, gap sm, marginTop sm) con `BotonesAjusteSerie campo="peso"` (si `!sinColumnaPeso`) y `campo="repeticiones"`, cada uno con `onAjustar={(signo) => ajustarCampo(idx, campo, signo)}`, `estirar` y `style` flex 1. Quitar `ajusteWeb` y `ajustarCampoActivo` si quedan sin uso.
3. Actualizar `spec120SeriesRapidas` (web) y test nuevo en `__tests__/spec234a236.test.js`.
