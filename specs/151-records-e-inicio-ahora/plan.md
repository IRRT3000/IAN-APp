# Plan — Spec 151

1. Util `utils/inicioAhora.js` con primer registro, mejor actual y diferencia (reutilizar `resumirSeries`/récords existentes).
2. Celebración en el punto donde ya se calcula `esRecord` al guardar (grep `esRecord`), con `haptics.js` y `usePreferenciaMovimiento`.
3. Tarjeta en `ModalProgresoEjercicio.jsx`; variante «progreso» en la tarjeta de compartir (depende de la Spec 148).
4. Tests `__tests__/spec151Records.test.js`.
5. `npm test` completo, `MEMORY.md` y valorar `TROUBLESHOOTING.md`.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS)
- **Criterio de récord:** se mantiene el actual de `registroEsRecord` (`utils/progresoEjercicio.js:176-187`): supera el peso máximo **o** el 1RM estimado previo, y nunca es récord sin historial previo. CA-1 y CA-4 se leen con ese criterio; no cambia la Spec 059 ni sus tests.
- **Celebración:** ya existe `comprobarRecord` → `setRecordReciente` (`EntrenamientosView.jsx` ~633-655). Se reutiliza: se añade a ese aviso el texto «¡Nuevo récord! {ejercicio} {peso} kg» y `haptics` de éxito, respetando `usePreferenciaMovimiento`. No se crea otra banda.
- **Depende de la Spec 148** (variante «progreso» del modal de compartir y dimensiones por variante). Se implementa después de la 148.
