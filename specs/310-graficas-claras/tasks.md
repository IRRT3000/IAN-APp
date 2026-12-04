# Tareas de la Spec 310
- [x] CA-1: `ejeRedondo` en `GraficaPeso.jsx` envuelve `escalaConRangoMinimo` (que sigue exportada) y redondea su salida; eje vertical con 3 marcas; fecha intermedia (omitida con 2 muestras); un punto por pesaje (`punto-pesaje`, r = `spacing.xs`); línea de pesajes `widthFocus` en `textPrimary`, tendencia `width` en `textSecondary` con `strokeDasharray` desde `spacing.xs`; `gap: spacing.sm` en `styles.selector`.
- [x] CA-2: `tokens.js` heatmap oscuro level1 `#34332F`, level2 `#5E5B55`, level3 `#A29E96`; claro level1 `#DAD7D1`, level2 `#B3AEA5`. Saltos ≥ 1,4:1 en ambos temas; niveles 0 y 4 sin cambios. La leyenda ya lee los tokens.
- [x] CA-3: `MapaCalorAnual.jsx` pasa `anchoCompleto` y `tamanoGrande` a `MonthBlock` con 3 meses o menos. `contenedorMes` y su entrada «pendiente» de `cajasPermitidas.json` no cambian; spec296 sigue en verde.
- [x] CA-4: `TarjetaPlanRepaso.jsx` con `etiquetaCuandoDeOtroDia` («Del 3 dic», «Semana del 3 dic»; `sumarDias` de `utils/tendenciaPeso.js`) y la línea «Es de otro día: pide uno nuevo para hoy».
- [x] CA-5: `OLVIDO_MS`, `pareceOlvidado` y los textos en `utils/cronometroEstudio.js` (corriendo y `!estaEnPausa`); «¿Sigues estudiando?» en `FranjaCronometro` y `BarraCronometroEstudio`; `EstudioView` pasa `avisoMinutos` y `SesionEstudioModal` lo pinta con `TextoErrorCampo` sobre los minutos (sin caja nueva).
- [x] Test `__tests__/spec310GraficasClaras.test.js` y `npm run gate`.

## Tests actualizados a propósito
- `__tests__/contraste.test.js:43`: `H.level1.bg` pasa de `#2C2B28` a `#34332F` (CA-2, nivel 1 oscuro más claro).
- `__tests__/spec269.test.js:233`: un plan del 3 de diciembre ya no dice «Hoy · 20 min», sino «Del 3 dic · 20 min» (CA-4).
- `__tests__/spec306FormulariosYGraficas.test.js:240`: el eje de peso tiene 3 marcas; el mínimo es la tercera, no la segunda (CA-1).
- Sin cambios: `graficaPesoUI` (incluida la prueba de `escalaConRangoMinimo`, que sigue igual porque `ejeRedondo` la envuelve), `graficaPesoMeta`, `graficaPesoEtiquetas`, `spec290` y el snapshot de `caracterizacionCambioFisico` siguen en verde.
