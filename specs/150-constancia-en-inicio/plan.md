# Plan — Spec 150

1. Util `utils/rachaConstancia.js` (o reutilizar el de `MapaCalorAnual` si ya calcula días activos) que devuelve las 56 celdas y la racha.
2. Componente `inicio/TarjetaConstancia.jsx` con celdas reutilizando la escala de color del mapa de calor.
3. Montarlo en la pantalla de Inicio, después de `AnillosDelDia`.
4. Tests `__tests__/spec150Constancia.test.js`.
5. `npm test` completo, `MEMORY.md` y valorar `TROUBLESHOOTING.md`.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS)
- Datos: se extiende `utils/constancia.js` (reutiliza `fechasConActividad`) con `celdasConstancia(fechas, hoy, semanas = 8)` → 56 celdas `{ fecha, activo }` de lunes a domingo, generadas con `obtenerFechaLocal`/`parsearFechaLocal` (nunca `toISOString`), y `rachaActual(fechas, hoy)` (días seguidos que terminan hoy o ayer). Color: activo con el acento de `PALETA_NIVELES_VASO` (nivel alto) e inactivo con el fondo de celda; sin niveles intermedios en esta versión.
- Navegación: `App.js` pasa a la vista de Inicio un callback `onAbrirConstancia` que abre `HeatmapView` igual que hoy desde su punto de entrada actual (localizarlo con grep `HeatmapView` en `App.js`); la tarjeta tiene `testID="tarjeta-constancia"`.
- Si cambia algún snapshot de Inicio, se regenera y se justifica en el commit.
