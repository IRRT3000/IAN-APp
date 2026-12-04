# Tareas de la Spec 304
- [x] CA-1 a CA-6
- [x] Test y gate
## Tests actualizados a propósito
- `__tests__/spec166Vacios.test.js`: ya no importa `filasVistaPrevia` (se borró). El test de «con vista previa dibuja N filas» y el de «0–3 filas» pasan a uno que afirma que, aunque se pase `vistaPrevia`, no hay filas fantasma. Las entradas de Nutrición y Estudio ahora afirman que no usan `vistaPrevia` (CA-1).
- `__tests__/letraGrande.test.js` (CA-g2, barra de Estudio): el hueco esperado pasa de `spacing.md` a `spacing.xl` (CA-2).
- `__tests__/registroRapido.test.js` (agua desde la hoja): el test de Spec 197 que exigía el aviso de App tras sumar desde la hoja ahora afirma que no se lanza; el de «deshacer desde el aviso de App y luego en la hoja» se sustituye por uno que comprueba una sola confirmación (la franja de la hoja) y ningún aviso (CA-3).
- `__tests__/fixtures/cajasPermitidas.json`: fuera `EstadoVacio.jsx:barraGruesa` y `barraFina`, que ya no existen (CA-1).
## Notas
- La meta de los anillos usa `numberOfLines={2}` en vez de 1 (nota del revisor del plan): con letra grande, en su propia línea, una sola línea la cortaría y perdería la unidad (CA-6).
- `mesesDesdePrimerRegistro` solo ve el `resumenAnual` del año mostrado: si hubo registros en un año anterior, el año actual empieza igualmente en su primer mes con registro.
