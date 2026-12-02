# Plan — Spec 166
1. `base/EstadoVacio.jsx`: nuevo molde (CA-1) con prop `vistaPrevia` (0–3). Mantener props `icono`, `frase`, `boton`, `style` con el mismo contrato.
2. Llamadas: `EntrenamientosView.jsx:~1056/1061`, `NutricionView.jsx:~1198/1203`, `EstudioView.jsx:~418` → `vistaPrevia={2}` en el vacío de «hoy» (no en los de búsqueda o filtro sin resultados).
3. `base/AnilloProgreso.jsx`: si `fraccion === 0` (y no hay `desde` > 0 animando), el `Circle` de pista con `strokeDasharray="2 6"`, `strokeLinecap="round"` y `stroke={borderControl}`.
4. Tests nuevos `__tests__/spec166Vacios.test.js`; actualizar tests que buscan el círculo del vacío por estilo; regenerar snapshots afectados.
5. Revisión visual a 390 px: Inicio en cero, Entrenos, Nutrición y Estudio vacíos.

## Correcciones tras la revisión del plan
- Estudio (`EstudioView.jsx:~418`): `vistaPrevia={!materiaFiltro && esHoy ? 2 : 0}` (o el nombre real de esas variables); Entrenos y Nutrición solo en el vacío del día, no en búsquedas.
- Anillo punteado solo si `fraccion === 0` y `valor` es 0 o no hay dato; con `meta <= 0` y valor > 0 la pista sigue sólida. Comprobar a 64 px y grosor 6 que «2 6» con `strokeLinecap="round"` se ve; si no, usar «1 7» o subir a «3 7». `aria-valuenow` y etiqueta no cambian (aserción en el test).
- Vista previa e ícono ocultos al lector: `aria-hidden`, `accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"` (los mismos atributos que hoy tiene el círculo).
- Tests a actualizar: `componentesBase.test.js`, `anillosYLeyenda.test.js`; snapshot `caracterizacionCambioFisico`.
