# Spec 316: Físico, botón claro para añadir fotos

## Por qué
En la comparación a ciegas del 2026-12-04, los testers vieron el bloque «Fotos» de Físico como un recuadro discontinuo, vacío y cortado, que parece un error. Todo el equipo (arte, sistema, UX, desarrollo y marketing) lo marcó como fallo propio. Ian aprobó el arreglo el 2026-12-04.

## Criterios
- CA-1: Sin fotos de progreso guardadas, la sección «Fotos» muestra un botón secundario a todo el ancho con el icono `camera` y el texto «Añadir tu primera foto», y debajo, en texto secundario, «Compárala con la de cada mes». No se ve la tira horizontal vacía.
- CA-2: Con al menos una foto, la tira se mantiene, pero la casilla «Nuevas» deja el borde discontinuo: pasa a fondo `surfaceInteractive` sin borde, con icono `camera` y el texto «Nuevas».
- CA-3: Ninguno de los dos es primario: «Anotar peso» sigue siendo la única acción en salvia (Spec 290 CA-9, test `spec164UnaAccion`).
- CA-4: Se mantiene la accesibilidad de la Spec 290 CA-6: rol button, etiqueta «Nuevas fotos de progreso», estado desactivado al llegar al límite, área táctil de 44 pt o más y la misma acción (Cámara o Galería en nativo).
- CA-5: `__tests__/fixtures/cajasPermitidas.json` ya no lista `estilosParte3.js:casillaNuevas` como discontinuo; si el estilo nuevo lleva fondo, se apunta como «control». `spec296SinCajasNuevas` pasa.
- CA-6: Test nuevo `__tests__/spec316FisicoBotonFotos.test.js` cubre CA-1 a CA-5; el snapshot `caracterizacionCambioFisico` se regenera a propósito.
