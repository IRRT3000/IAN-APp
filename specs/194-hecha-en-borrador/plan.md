# Plan Spec 194

1. `src/services/storage.js`, `guardarSesionActivaDraft`: en cada serie añadir `...(s.hecha === true ? { hecha: true } : {})` y actualizar el comentario de la Spec 121 (CA-1).
2. `src/services/storage.js`, `cargarSesionActivaDraft`: sacar `hecha` igual que `copiaAuto` y devolverla solo si es `true` (CA-1).
3. `src/components/LiveModeModal.jsx`, efecto de carga: tras `filasCompletadasRef.current = new Set()`, si no es edición y se cargó el borrador, rehacer el conjunto con los índices de las filas con `hecha === true` (CA-2, CA-3). No se toca `descansoActivoRef` ni se arranca descanso.
4. `src/components/LiveModeModal.jsx`, rama de desmarcar (`if (fila.hecha)`): cancelar el autoguardado pendiente y llamar a `persistirDraftInmediato(nuevas)`, como hace marcar (CA-4).
5. Comentarios que decían que el borrador descarta `hecha`: `src/utils/seriesRapidas.js` (cabecera) y el comentario de storage. Solo texto.
6. Tests: actualizar `__tests__/spec121Storage.test.js` (el borrador ahora conserva `hecha: true` y quita `hecha: 'si'`). Nuevo bloque «Spec 194» en `__tests__/rutinaLiveMode.test.js`: reanudar con un borrador con la fila 1 hecha muestra la casilla marcada y no arranca descanso; desmarcar persiste un borrador sin `hecha`; guardar no lleva `hecha` (CA-5); editar el peso de la fila restaurada no arranca descanso (CA-3); «Saltar ejercicio» pregunta (CA-6).

Nota (revisión): marcar solo consulta `descansoActivoRef`, no el conjunto; no se cambia (opción b), para no tocar la Spec 120.
