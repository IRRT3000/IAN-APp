# Plan — Spec 036

## Archivos
- **`src/utils/progresoEjercicio.js`**: nueva `ultimaSesionEjercicio(entrenamientos, nombre)` según RF-1. Usa `normalizarNombre`, `FECHA_VALIDA` y `seriesDeRegistro` del mismo archivo. Orden del día: `sort` estable por `Number(creadoEn) || 0`. Constante exportada `MAX_SERIES_REPETIR = 20`.
- **Nuevo `src/components/entrenamientos/TarjetaUltimaSesion.jsx`**: presentación pura. Props `{ ultimaSesion, onRepetir }`. Exporta también `resumenSeriesCorto(series)` (texto «60 × 10 · 60 × 8 kg», máximo 5 y «+N»; peso con `formatearKg`). Usa `Text` de `base/Texto`, `Feather` y `TOKENS`. El título usa `etiquetaFecha(fecha, { conAnio: false })`.
- **`src/components/LiveModeModal.jsx`** (≈1000 líneas, por rangos):
  - Nueva prop `ultimaSesion = null`.
  - `tablaSinTocar`: una sola serie con peso y repeticiones vacíos (tras `trim`).
  - `mostrarUltima = !esEdicion && Boolean(ultimaSesion?.series?.length) && tablaSinTocar`.
  - `repetirUltimaSesion()`: construye las series en texto numeradas desde 1, cancela el debounce pendiente, `setSeries(nuevas)`, `persistirDraftInmediato(nuevas)`, `vibrarSeleccionBascula()`, `anunciar('Series de la última vez cargadas')` y limpia errores de validación.
  - Render: `{mostrarUltima ? <TarjetaUltimaSesion ... /> : null}` justo después de la tarjeta del ejercicio.
- **`src/components/EntrenamientosView.jsx`**: `useMemo` que devuelve `null` en edición o sin ejercicio activo y si no `ultimaSesionEjercicio(entrenamientos, ejercicioActivo.nombre)`; se pasa como prop a `<LiveModeModal>`.
- **Tests**: `__tests__/progresoEjercicio.test.js` (CA-1, se amplía) y nuevo `__tests__/repetirUltimaSesionUI.test.js` (CA-2, CA-3, CA-4) con `test-utils/setupComponentes`, siguiendo el patrón de `editarEjercicioUI.test.js`.

## Decisiones
- **«Sin tocar» en vez de «primera vez que se abre».** Si el usuario borra lo que escribió y deja la tabla vacía, la tarjeta vuelve a salir. Es útil y no necesita estado extra.
- **Borrador con datos.** Si Live Mode se abre con un borrador que ya tiene series escritas, la tabla no está sin tocar y la tarjeta no sale: nunca se pisa trabajo en curso.
- **El mismo día cuenta.** Si el ejercicio ya se hizo hoy, «la última vez» es hoy. Sirve para hacer un segundo bloque igual.
- **Sin confirmación.** Reemplazar una tabla vacía no pierde nada, así que no hay diálogo.

## Riesgos
- La barra inferior absoluta (INC-017): la tarjeta va dentro del `ScrollView`, que ya suma padding.
- Letra al 130 %: el título puede ser largo («La última vez · miércoles 25 de noviembre»); se deja que envuelva (`flexShrink: 1`) y el botón queda a la derecha con ancho mínimo.
