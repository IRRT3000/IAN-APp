# Plan Spec 204
1. Util pura `entrenaDesdeAntes(perfil, hoy)` en `src/utils/siguienteAccion.js` (exportada): true si `perfil?.onboardingCompletado === true` y `perfil.fechaInicioEntreno` es fecha local válida con 90 días o más hasta `hoy` (aritmética local, `parsearFechaLocal`). Constante `DIAS_ENTRENA_DESDE_ANTES = 90`.
2. `siguienteAccion`: nuevo dato `d.entrenaDesdeAntes`; dentro de la regla de la 176, si es true devuelve la sugerencia de CA-1 (`accion: { id: 'entreno', texto: 'Registrar entreno', icono: 'activity' }`).
3. `MenuBienvenida.jsx` (~429): `entrenaDesdeAntes: entrenaDesdeAntes(perfilUsuario, fechaHoy)`.
4. `EntrenamientosView.jsx:~1199`: el botón de planes solo si además `!entrenaDesdeAntes(perfilUsuario, fechaHoy)`. Comprobar qué prop de perfil y de hoy tiene la vista; si no tiene el perfil, se pasa desde App (una prop).
5. Tests en `__tests__/siguienteAccion.test.js` y uno de Entrenos vacío.
