# Tareas de la Spec 308
- [x] CA-1 a CA-7
- [x] Test y gate

## Decisiones de la implementación
- CA-1: `ConfirmacionGuardado` recibe `insetsTop` (como `AvisoDeshacer`) en lugar de usar `useSafeAreaInsets` dentro; se quitó `insetsBottom` y el import de `altoBarraPestanas`, que quedaron sin uso.
- CA-4: en la báscula se eligió la columna a menos de 400 px (no se cambió el texto «Analizar con Gemini», que usan cinco tests). `BotonesAjusteSerie` no cambia: ya tenía `estirar` (flex 1) y `Boton` ya pinta su texto en una línea.
- CA-5: el recorte del «Nombre del plato» se atribuye al `maxWidth: '100%'` de `campoNombre` (porcentaje redondeado frente al ancho del contenedor); queda solo `alignSelf: 'stretch'`. Verificar en el emulador.
- CA-7d: la celda ya no tenía opacidad; en modo compacto (sin número) el día futuro lleva borde `borderStrong` para leerse en oscuro.

## Tests actualizados a propósito
- `__tests__/movimientoPremium.test.js` (2 usos): `insetsBottom={0}` pasa a `insetsTop={0}` porque la prop cambió (CA-1).
- `__tests__/letraGrande.test.js` (CA-g2): con letra 1,3 la barra de Estudio ya no se apila; sigue en fila y «Cronómetro» va solo con icono (CA-2).
- `__tests__/spec108Nombres.test.js` («Nueva sesión y Cronómetro»): con el `fontScale` 2 del entorno de pruebas, «Cronómetro» va solo con icono; se comprueba su nombre accesible en lugar del texto visible (CA-2).
- `__tests__/spec304QueQuepa.test.js`: el hueco de Inicio usa `altoBarraRegistrar` medido (CA-2); la franja «Sumaste…» ya no reserva alto: no existe sin sumar y al sumar es `position: 'absolute'` (CA-3); el regex del `ScrollView` admite el salto de línea que añadió `contentContainerStyle`.
- `__tests__/anillosInicio.test.js`: las metas llevan espacios que no se parten (` `) tras «/» y entre cifra y unidad (CA-5).
- `__tests__/spec307AndroidPulido.test.js` (h) y (f): «Kilos movidos» pasa a `lineasEtiqueta: 2` y `campoNombre` queda sin `maxWidth: '100%'` (CA-5).
- `__tests__/spec306FormulariosYGraficas.test.js` (CA-8): el valor de la semana elegida ya no lleva `numberOfLines` (CA-7c).
- `__tests__/spec303BotonesClaros.test.js` (CA-5): el icono de «Añadir» pasa a `textMuted` con el nombre vacío (CA-7a).
- `__tests__/estudioLigero.test.js` (revisión 098): el chip de «Otro día» muestra «mié 31 dic» / «vie 27 nov» y la fecha larga con año queda como nombre accesible (CA-7b).
- `__tests__/__snapshots__/caracterizacionCambioFisico.test.js.snap`: `filaBotonesModal` y sus botones pasan a arrays de estilo con la variante apilada en `false` (ancho de prueba 750 px) (CA-4).
- `__tests__/fixtures/cajasPermitidas.json` no cambia: la clave `ConfirmacionGuardado.jsx:capsula` sigue igual.

## Código muerto ajeno (no se borra)
- `CambioFisicoView.jsx:118` sigue usando la constante `ALTO_BARRA_ACCION_FIJA` para el hueco de Físico (CA-2 no lo pide).
- `MenuBienvenida.jsx`: el hueco usa `altoBarraPestanas(insets.bottom)` sin `baja`, mientras la barra usa `baja` (anterior a esta spec).
