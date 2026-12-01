# Plan — Spec 148

1. `TarjetaCompartirEntreno.jsx`: prop `variante` ('entreno' | 'analisis'); la variante nueva en un subcomponente si pasa de ~150 líneas.
2. `ModalCompartirEntreno.jsx`: acepta `variante` y `analisis`; reutiliza captura y envío tal cual.
3. `TarjetaAnalisisSesion.jsx`: botón «Compartir» junto a «Volver a analizar»; abre el modal con el análisis guardado y `esRecord` de la sesión.
4. Fecha con `fechaLegibleIA` (Spec 146).
5. Tests nuevos `__tests__/spec148CompartirAnalisis.test.js`.
6. `npm test` completo, `MEMORY.md` y valorar `TROUBLESHOOTING.md`.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS)
- La captura y la vista previa dependen de la variante: `OPCIONES_CAPTURA` (hoy fija 1080×1350, `ModalCompartirEntreno.jsx:20`) y `ANCHO/ALTO_TARJETA` (320×400) pasan a un mapa por variante: «entreno» sigue en 4:5 (1080×1350, sin cambios) y «análisis» va en 9:16 (1080×1920, vista previa 270×480).
- El modal recibe además `variante`, `analisis` y `datosSesion` (`{ ejercicios: string[], records: [{ ejercicio, peso }] }`); con `variante` ausente se comporta como hoy.
- `esRecord` no está guardado en el análisis: `TarjetaAnalisisSesion` lo calcula con `registroEsRecord` (`utils/progresoEjercicio.js`) sobre los registros de fuerza del día y el historial que ya recibe EntrenamientosView. La insignia muestra el récord de mayor peso («Récord · Sentadilla 70 kg»).
- Título de la tarjeta: con un solo ejercicio, su nombre; con varios, «Sesión de hoy · N ejercicios». La fecha va con `fechaLegibleIA`.
