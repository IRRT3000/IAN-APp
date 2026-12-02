- [x] 1. `TarjetaConstancia`: sin `Boton` en el vacío, sin prop `onRegistrar` ni estilo `boton`; quitado `onRegistrar` del JSX en `MenuBienvenida`.
- [x] 2. Físico «Completar perfil»: ya era `secundario` (CA-2 cumplido, sin cambio).
- [x] 3. CA-3: `TarjetaSiguienteAccion` → `secundario`. Además, Entrenos tenía dos primarios a la vez: «Empezar ejercicio» y los de `TarjetaPlanActivo` («Empezar sesión», «Ver plantillas») → ambos a `secundario`.
- [x] 4. Tests: `spec150Constancia` reescrito («sin botón en el vacío»); nuevo `spec164UnaAccion.test.js` (conteo estático).

Conteo de primarios por pestaña (vistas sin modales ni hojas):
- Inicio: 1 («Registrar» fijo, `BotonRegistrar`).
- Entrenos: 1 («Empezar ejercicio»/«Añadir ejercicio»). Excluidos `EditorRutina` y `TarjetaPlanCero` (viven en `ModalRutinas`).
- Nutrición: 1 (acción principal de `NutricionView`). Excluido `EscanerCodigo` (cámara a pantalla completa).
- Físico: 1 («Cámara»); «Galería» es primaria solo cuando no hay cámara (ramas excluyentes, excepción justificada).
- Estudio: 1 («Nueva sesión»).
- Revisión visual a 390 px en el build web: pendiente (sin navegador en esta sesión).
