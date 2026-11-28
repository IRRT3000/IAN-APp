# Tareas — Spec 082
- [x] T1. `rachaDias` con `comodines` + tests (CA-1, CA-2).
- [x] T2. `textosRacha.js` y la línea del comodín en `TarjetaMotivacion` y `EstadisticasEstudioCard` (CA-3).
- [x] T3. `actividadDias.js`, regla `regreso` en `siguienteAccion` y datos desde `MenuBienvenida` (CA-4).
- [x] T4. `npm run gate` (CA-5): 1544 tests.

## Decisiones durante la implementación
- RF-3: en lugar de alargar el detalle «Mejor: N» (se cortaba en la columna de 3 cifras de Estudio, MENOR 5 de la revisión), el comodín va en una línea propia bajo las cifras: «1 comodín guardado: si un día no registras (estudias), tu racha sigue.» con icono de escudo y etiqueta accesible «Tienes 1 comodín…».
- Un hueco con la racha ya en 0 no gasta comodín.
- `regreso` solo se evalúa con `datosCargados` (sin parpadeo al cargar). Un día solo con descanso o fotos no cuenta como actividad.
