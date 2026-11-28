# Plan — Spec 064

## Archivos
- **`src/services/respaldo.js`**:
  - Importar `esEntradaAguaValida` y `esNotaEjercicioValida` desde `storage.js`.
  - Crear el mapa `SANEADORES = { [STORAGE_KEY_AGUA]: filtroAgua, [STORAGE_KEY_NOTAS_EJERCICIO]: filtroNotas }`. Cada filtro hace `Object.fromEntries(Object.entries(obj).filter(...))` y solo acepta objetos que no sean listas.
  - En `construirRespaldo`, unas 158–170 líneas: si `forma` falla y existe un saneador, guardar el mapa saneado cuando no quede vacío.
- **`src/components/EntrenamientosView.jsx`** (archivo de más de 500 líneas, editar por rangos):
  - `setRecordReciente` incluye `fecha: fechaConsolidacion`.
  - Calcular `mostrarRecord = recordReciente && recordReciente.fecha === fechaSeleccionada`.
  - Calcular `mostrarMeta = celebrando && motivacion.semana && fechaSeleccionada >= motivacion.semana.dias[0].fecha`. Las fechas son `YYYY-MM-DD` y se comparan como texto.
- **`App.js`**: `sincronizarDatos().catch((e) => console.error('Error al sincronizar datos:', e))`.
- **Tests**:
  - Ampliar `__tests__/respaldo.test.js` para CA-1.
  - Para CA-2, ampliar `__tests__/avisoRecord.test.js`, que ya celebra la meta y el récord en el mismo guardado.

## Riesgos
- Si `motivacion.semana` todavía no ha cargado, `mostrarMeta` es falso. Es correcto, porque `celebrando` solo se activa con `semana` cargada.
