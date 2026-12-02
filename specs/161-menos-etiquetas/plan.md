# Plan — Spec 161

1. `src/theme/tokens.js`: `label` → `{ fontSize: 13, lineHeight: 18, fontWeight: '600', letterSpacing: 0 }` (CA-1).
2. Quitar `textTransform: 'uppercase'` y poner `letterSpacing: 0` en `PanelConfiguracionLateral.jsx:~1650`, `heatmap/DaySummaryModal.jsx:~412`, `CatalogoEjerciciosModal.jsx:~850`, `onboarding/estilosParte1.js:~252` y `~274` (CA-2). Si alguno de esos textos está escrito en mayúsculas en el JSX, pasarlo a forma de oración.
3. `inicio/TarjetaSiguienteAccion.jsx`: quitar `EncabezadoSeccion`; el texto de la sugerencia lleva `accessibilityRole="header"` y `aria-level={2}` (CA-3).
4. Textos (CA-4): `EntrenamientosView.jsx:~1060`, `EstudioView.jsx:~424`, `estudio/TarjetaPlanRepaso.jsx:75`, `nutricion/TarjetaRevisionSemanal.jsx:119` (borrar la línea y su estilo si queda sin uso).
5. Tests: correr Jest solo de los archivos que mencionan esos textos o «Siguiente acción»; actualizar expectativas; luego la suite completa una vez (CA-5).

Riesgos: `label` se usa en 24 lugares; algunos con `numberOfLines={1}` podrían cortar al crecer de 11 a 13 px → revisar en el build web a 320 y 390 px Inicio (anillos), Entrenos (métricas) y Configuración.

## Correcciones tras la revisión del plan (revisor-critico, 1 ronda)
- Tests a actualizar con texto viejo: `entrenosV2.test.js:82`, `estudioV2.test.js:51`, `revisionSemanalUI.test.js:110`, `pulidoVisual.test.js:21`; comprobar `spec123Inicio` y `spec158` por «Siguiente acción».
- Snapshots: regenerar con `-u` solo `caracterizacionOnboarding`, `caracterizacionCambioFisico` y `humoComponentes`, revisando que el diff sea solo mayúsculas/espaciado/tamaño.
- `TarjetaSiguienteAccion.jsx`: quitar import de `EncabezadoSeccion` y estilo `encabezado`; el `Text` de la sugerencia con `accessibilityRole="header"` y `aria-level={2}`.
- `cambioFisico/GraficaPeso.jsx:~83`: la estimación de ancho usa `label.letterSpacing` y `em` calibrado a mayúsculas; ajustar `em` a minúsculas (≈0.58) y verificar que no corte.
- Test nuevo del token: `typography.label` con `fontSize` 13, `letterSpacing` 0 y sin `textTransform`.
