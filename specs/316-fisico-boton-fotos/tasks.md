# Tareas Spec 316
- [x] Botón «Añadir tu primera foto» sin fotos (CA-1)
- [x] Casilla «Nuevas» sin borde discontinuo y con cámara (CA-2)
- [x] cajasPermitidas.json al día (CA-5)
- [x] Test spec316 y snapshots actualizados (CA-6)
- [x] Tests tocados anotados (paso 5)
- [x] `npm run gate` al final (paso 6)

## Tests tocados
- `__tests__/spec316FisicoBotonFotos.test.js`: nuevo, cubre CA-1 a CA-5.
- `__tests__/__snapshots__/caracterizacionCambioFisico.test.js.snap`: regenerado a propósito (CA-6). Sin registros, el botón «Añadir tu primera foto» sustituye a la tira; la casilla «Nuevas» pasa de borde discontinuo a fondo `surfaceInteractive` y de `plus` a `camera`.
- `__tests__/fixtures/cajasPermitidas.json`: `estilosParte3.js:casillaNuevas` sale de «discontinuos» y entra en «cajas» como «control: casilla para añadir fotos» (CA-5).
- `spec290FisicoSinCajas` y el resto de tests que buscan «Nuevas fotos de progreso» siguen sin cambios: el botón lleva esa etiqueta accesible.

## Notas
- `casillaNuevasDeshabilitada` se quitó: solo cambiaba el color del borde, que ya no existe. El icono y el texto siguen en `textMuted` al llegar al límite.
