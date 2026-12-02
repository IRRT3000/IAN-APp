# Plan — Spec 157

1. Lista de duraciones y su destino en `specs/157-ritmo-y-toques/auditoria.md` antes de tocar código.
2. Ajustes de `duration` y `hitSlop` en los componentes de la lista (archivos grandes solo por rangos).
3. Guarda `__tests__/spec157AreasToque.test.js`.
4. `npm run gate`, `MEMORY.md` y valorar `TROUBLESHOOTING.md`.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS)
- **Guarda de áreas de toque con lista explícita**, no por cálculo general de estilos: `__tests__/spec157AreasToque.test.js` monta (RNTL) cada componente de la lista de CA-2 (BotonInfo, MenuOpcionesRegistro, flechas de `SelectorSemanal`, −/+ de agua de Nutrición, chips pequeños listados en `auditoria.md`) y comprueba ancho/alto + `hitSlop` ≥ 44 en el estilo aplanado (`StyleSheet.flatten`). Los 23 archivos que ya usan `hitSlop` no se tocan salvo que estén en la lista.
- **Auditoría** en `auditoria.md`: además de `duration:`, buscar `withSpring`/`dampingRatio`/`withRepeat`. Excepciones conocidas: `AnilloProgreso` 600 ms (primera vista del día, ver Spec 156), onboarding `useEstadoOnboarding.js` 1600/750 ms (primer uso, celebración).
- **Live Mode (CA-3):** localizar con grep `Pulsable`/`withSpring` en `LiveModeModal` (solo el rango) el rebote de «Serie N hecha» antes de tocarlo.
- Los controles conservan su `accessibilityLabel`/`accessibilityRole` (Spec 023); `hitSlop` no los sustituye.
