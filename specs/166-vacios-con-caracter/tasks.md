- [x] 1. `base/EstadoVacio.jsx`: bloque a la izquierda, borde `dashed` 1 px `borderDefault`, radio `lg`, icono 20 px sin círculo, prop `vistaPrevia` (0–3, filas fantasma estáticas en `surfaceElevated`, ocultas al lector).
- [x] 2. `vistaPrevia={2}` en Entrenos y Nutrición (solo el vacío de hoy) y `{!materiaFiltro && esHoy ? 2 : 0}` en Estudio. Físico y Rutinas sin vista previa.
- [x] 3. `base/AnilloProgreso.jsx`: pista punteada `2 6` en `borderControl` si `fraccion === 0`, `valor` no > 0 y `desde` no > 0.
- [x] 4. `__tests__/spec166Vacios.test.js`; snapshot `caracterizacionCambioFisico` regenerado (cambia el molde del vacío). `componentesBase` y `anillosYLeyenda` pasan sin cambios.
- [ ] 5. Revisión visual a 390 px: no hecha en esta sesión.

Desvío: la pista punteada va con extremos rectos (sin `strokeLinecap="round"`). Con grosor 6, los extremos redondeados suman 3 px a cada lado del trazo y cierran huecos de 6 px («2 6», «1 7» y «3 7» quedarían casi sólidos). Así se mantiene el «2 6» del CA-3.
Desvío menor: «punteado» del bloque se hizo con `borderStyle: 'dashed'` (un `dotted` de 1 px en `borderDefault` casi no se ve sobre negro).
- Desvío: la pista sigue sólida si `desde > 0` (el trazo aún se está vaciando tras borrar algo); punteada solo cuando de verdad parte de 0.
