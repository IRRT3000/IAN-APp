# Plan — Spec 131

1. **`src/services/storage.js`.** `apartarCopiaDanada(clave, crudo)` guarda el texto crudo en
   `<clave>:corrupto:<Date.now()>` y recuerda el último contenido apartado por clave para no duplicarlo.
   `cargarEntrenamientos`, `cargarComidas` y `cargarCambiosFisicos` lo llaman ante un `SyntaxError` o un valor que no
   es arreglo, y filtran con `esRegistro` antes del `map`. El prefijo `:corrupto:` ya lo excluye el respaldo
   (`esClavePermitida`) y lo borra «Borrar todo», como en Estudio.
2. **`src/utils/guardaToqueFantasma.js` (nuevo).** `MARGEN_TOQUE_FANTASMA_MS = 400`, `guardasActivas()` y
   `esToqueDemasiadoPronto(desde, ahora)`. Apagadas en Jest salvo `__encenderGuardasParaTests()`.
3. **`BotonBorrar.jsx`.** `esDobleToqueBorrado(evento)` compara `nativeEvent.timestamp` (o `timeStamp` en la web) con
   el último toque de cualquier «Borrar» del módulo. Es la segunda mitad de un doble toque si llega a menos de 400 ms.
4. **`ModalAnotarPeso.jsx`.** Se apunta la hora de apertura con `Date.now()` en un efecto sobre `visible`, y
   `guardar` sale si `esToqueDemasiadoPronto(abiertaEn)`.
5. **`NutricionView.jsx`.** `cerrarHojaReciente` apunta la hora y `anadirReciente` sale si es demasiado pronto.
6. **`respaldo.js` y `TarjetaRevisionSemanal.jsx`.** `restaurarRespaldo` termina con `avisarCambioHabitos()`. La
   tarjeta se suscribe con `suscribirCambioHabitos` y relee los pesos, descartando lecturas viejas con un contador.
7. **`EstudioView.jsx` y `DetalleSesionEstudioModal.jsx`.** `formatearFechaLegible` se cambia por `fechaEncabezado`.
8. **`PanelConfiguracionLateral.jsx`.** La insignia muestra «—» si no hay `perfilReal`.
9. **`estudioStorage.js`.** `cargarSesionesEstudio` filtra con `esSesionLegible`.
10. **Pruebas** nuevas en `__tests__/spec131ArreglosTester.test.js`. Luego `npm run gate` y revisión de código.
