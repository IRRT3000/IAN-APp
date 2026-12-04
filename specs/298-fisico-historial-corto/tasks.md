# Tareas de la Spec 298
- [x] `BotonBorrar` con `soloIcono` (CA-2): sin texto, sin fondo en reposo, 44 × 44, `surfaceInteractive` al presionar (estilo función de `pressed`); sin la prop, el estilo sigue siendo el array de siempre.
- [x] Historial corto con «Ver todo» / «Ver menos» (CA-1): `FILAS_HISTORIAL_CORTO = 5` exportada desde `useEstadoCambioFisico.js` (la importa `renderPieLista.js`). Solo `data` del FlatList usa `itemsVisibles`; `listaRegistros`, `itemsLista` y `totalChequeos` siguen completos (gráfica, fotos, `registroAnterior` y el encabezado no cambian). La fila es un `Pulsable` con estilo de fila (`FilaLista` pinta siempre `chevron-right`, no se tocó), rol button, `aria-expanded` y `chevron-down` / `chevron-up`.
- [x] Filas de solo peso con `soloIcono` (CA-3).
- [x] Tests: `__tests__/spec298HistorialCorto.test.js` (CA-1 con 7, 3 y 5 registros; CA-2 render, presión, doble toque y sin la prop; CA-3 en Físico y estático).
  - Actualizado a propósito: snapshots de `__tests__/caracterizacionCambioFisico.test.js` (3). El pie de lista pasa a ser un fragmento (fila «Ver todo» + «Perfil») y `extraData` lleva `verTodoHistorial: false`. Sin cambio visible con 2 registros o menos.
  - No hizo falta tocar `fisicoV2`, `pesoRapido`, `borrarDeshacer`, `pesoDiaPasado` ni `spec290`: buscan por rol y nombre accesible, que no cambia, y usan 5 registros o menos.
- [x] gate: lint sin errores, 349 suites en verde tras actualizar los snapshots, `bundle:check` limpio.

## Notas
- Caso límite aceptado: si se borra hasta quedar 5 o menos con el historial desplegado, la fila desaparece y `verTodoHistorial` queda en true; al volver a pasar de 5, el historial aparece desplegado. No se guarda entre visitas.
