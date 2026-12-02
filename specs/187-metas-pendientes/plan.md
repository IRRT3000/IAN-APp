# Plan Spec 187

1. `src/services/storage.js`:
   - `PERFIL_USUARIO_BASE`: `metasPendientes: false` (con comentario Spec 187).
   - `cargarPerfilUsuario`: `metasPendientes: parsed.metasPendientes === true`.
   - `guardarPerfilCompletoUsuario`: `metasPendientes: datosPerfil.metasPendientes !== undefined ? datosPerfil.metasPendientes === true : perfilActual.metasPendientes === true`.
2. `src/components/onboarding/useAccionesOnboarding.js`, `guardarPerfilBase`: dentro del bloque `altaNueva`, `metasPendientes: true`.
3. `src/components/onboarding/useAccionesMetas.js`, `guardarMetas`: `metasPendientes: false`.
4. `src/utils/siguienteAccion.js`: dato nuevo `d.metasPendientes` (JSDoc). Tras la regla `perfil`: si `d.perfilCompleto && d.metasPendientes`, devuelve `{ id: 'metas', texto: 'Te faltan unas preguntas para afinar tu meta.', accion: { id: 'metas', texto: 'Terminar mis metas', icono: 'sliders' } }`.
5. `src/components/MenuBienvenida.jsx`: prop nueva `onRecalcularMetas`; pasa `metasPendientes: perfilUsuario?.metasPendientes === true` a `siguienteAccion`; en `manejadores`, `metas: onRecalcularMetas`.
6. `App.js`: `<MenuBienvenida … onRecalcularMetas={abrirRecalculoMetas} />`.
7. Tests `__tests__/spec187MetasPendientes.test.js`: storage (guardar con true/false, conservar si no viene, perfil antiguo → false); siguienteAccion (con marca → 'metas'; sin marca → igual que antes; sin perfil completo → 'perfil'); MenuBienvenida pulsa «Terminar mis metas» → llama `onRecalcularMetas`.
