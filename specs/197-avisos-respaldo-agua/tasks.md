# Tareas Spec 197
- [x] `exportarRespaldo` devuelve `nombre`; SeccionRespaldo muestra «Respaldo descargado: …» solo en web (CA-1)
- [x] `useSumarVaso`: `ofrecerDeshacer` con `crearDeshacer` de un solo uso que lanza si el candado está ocupado (CA-2, CA-4)
- [x] HojaRegistro: botón «Deshacer» junto a «Sumaste…» (CA-3)
- [x] Tests: `spec197AvisosRespaldoAgua` y uno nuevo en `registroRapido` (hoja + doble deshacer)
- Notas: sumar agua confirma antes un borrado pendiente de otra cosa (un solo pendiente); el anuncio del hook y el del aviso pueden ir seguidos; si se deshace desde el aviso de App con la hoja abierta, el texto de la hoja queda desfasado.
- Tras la revisión: `deshacer` devuelve true/false, cierra el aviso de App si se usa desde la hoja (`confirmarPendiente`), candado contra doble toque en la hoja, háptico y `anunciarError`; tests de las dos rutas en registroRapido.
