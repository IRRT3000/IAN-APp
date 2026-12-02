# Plan Spec 202
1. `src/utils/siguienteAccion.js`: nuevo dato `d.entrenoEnCurso` (`{ ejercicio, rutina? }` o null). Regla tras «metas»: `id: 'entreno-en-curso'`, texto según CA-1 (rutina con `nombre`, `indice` entero en rango de `ejercicios`), `accion: { id: 'entreno', texto: 'Seguir', icono: 'play' }`. JSDoc del parámetro.
2. `src/components/MenuBienvenida.jsx`: estado `entrenoEnCurso` (null); efecto al montar que lee `cargarSesionActivaDraft()` y guarda `{ ejercicio, rutina }` si `ejercicio` no está vacío (con guarda de desmontaje y catch silencioso). Se pasa a `siguienteAccion`. Inicio se monta de nuevo en cada visita (App solo pinta la vista activa), así que no queda viejo.
3. Comprobar que `play` existe en Feather (sí) y que el manejador `entreno` ya es `onIrAFitnessTracker`.
4. Tests: `__tests__/siguienteAccion.test.js` (texto con y sin rutina, rutina incoherente, prioridad tras metas) y uno de MenuBienvenida con borrador en AsyncStorage (botón «Seguir» llama a `onIrAFitnessTracker`).
5. La regla va tras «metas» y antes de «regreso» (que así queda suprimida mientras haya entreno a medias). El test de prioridad cubre perfil y metas por delante.
