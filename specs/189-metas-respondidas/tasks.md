# Tareas Spec 189
- [x] storage: `metasRespondidas` (lista cerrada, saneada, se conserva si no viene) (CA-4)
- [x] Alta nueva: Continuar en actividad/días guarda dentro de `conCandado` (CA-1)
- [x] `guardarMetas` vacía la lista (CA-3)
- [x] Modo metas con `metasPendientes`: solo lo respondido sale marcado (CA-2)
- [x] Tests `spec189MetasRespondidas`; caracterizacionOnboarding pasa a 4 guardados y el snapshot añade `metasRespondidas: []`
- Con «No entreno» (sin paso de días) los días (0) cuentan como respondidos al guardar la actividad.
- Nota: cada guardado intermedio llama a `avisarCambioHabitos` (2 avisos más en el alta); sin efecto visible.
