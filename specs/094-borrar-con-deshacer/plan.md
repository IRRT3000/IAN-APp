# Plan — Spec 094 (v2, tras revisión)

1. **Storage** (`services/storage.js`, por rangos: `eliminarEntrenamiento` ~760, `eliminarComida` ~1241, `eliminarCambioFisico` ~1463)
   - Cada `eliminar*` acepta un segundo argumento opcional `opciones = {}` con:
     - `alBorrar({ item, indice })`: se llama con el registro tal como estaba guardado y con su índice en la lista guardada, ambos leídos antes del `filter` y después de escribir.
     - `conservarFotos` (solo comidas y cambios físicos): si está activo, no se llama a `eliminarFotos`.
   - El valor de retorno no cambia, así que los llamadores y los tests actuales siguen igual.
   - `restaurarEntrenamiento(item, indice)`, `restaurarComida(item, indice)` y `restaurarCambioFisico(item, indice)`:
     - Leen la lista. Si el `id` no está, insertan el registro en la posición `min(indice, length)` con spread; si ya está, no lo duplican.
     - Escriben y devuelven la lista igual que su `eliminar*`. Física usa `clonarCambioFisico`.
   - **Estudio** (`services/estudioStorage.js:321`):
     - `eliminarSesionEstudio(id, fecha)` devuelve `{ id, sesion, indice }`. El índice es el de la lista del mes. Mantener `id` en el objeto permite revisar a quien usaba el valor devuelto.
     - `restaurarSesionEstudio(sesion, indice)` usa `encolar` y `claveSesionesDeMes(sesion.fecha)`. No llama a `validarSesionEstudio`, no duplica por `id` e inserta en `min(indice, length)`.

2. **Emisor** `utils/deshacer.js` (mismo patrón que `confirmacionGuardado.js`):
   - `ofrecerDeshacer({ texto, onDeshacer, onConfirmar })`. Si ya había uno pendiente, primero confirma ese.
   - `suscribirDeshacer(fn)`.
   - `confirmarPendiente()`. La llaman solo el desmontaje de `AvisoDeshacer`, la restauración de un respaldo (`services/respaldo.js`, antes de empezar) y en el futuro «borrar todo». Las vistas no la llaman: el aviso vive en App y sigue visible al cambiar de pestaña.

3. **Componente** `components/base/AvisoDeshacer.jsx`, en App junto a `<ConfirmacionGuardado/>` y con la misma condición `!enLiveMode`.
   - Cápsula: fondo `surfaceElevated`, texto `callout`, «Deshacer» como `Pulsable` con `accessibilityRole="button"` y `minHeight: TOKENS.touchTarget.minSize`. Espaciado en la escala de 4 pt.
   - Sin `pointerEvents="none"`, sin `importantForAccessibility="no-hide-descendants"` y sin `accessibilityLiveRegion`. El anuncio lo hace `anunciar` una sola vez.
   - Temporizador:
     - Arranca en 5 s.
     - `isScreenReaderEnabled()` es asíncrono: si al resolver da `true`, el plazo pasa a 15 s desde la aparición. También escucha `screenReaderChanged`.
     - Se pausa con `onFocus`, `onHoverIn` y `onPressIn`, y se reanuda con `onBlur`, `onHoverOut` y `onPressOut`.
     - Queda documentado que el foco de TalkBack no llega como `onFocus`; por eso existen los 15 s.
   - Foco: no se mueve. El mínimo aceptado es el anuncio más los 15 s con lector. Queda documentado en el JSDoc.
   - Al expirar llama a `onConfirmar`. Al deshacer llama a `onDeshacer`, oculta el aviso y anuncia «Recuperado». Si `onDeshacer` falla, muestra `mostrarAlerta`.
   - Con `ConfirmacionGuardado` visible a la vez, el aviso de deshacer se dibuja encima con un `zIndex` mayor.

4. **Vistas** (archivos grandes, por rangos). En todas, App recalcula el mapa por el camino de siempre (`manejarEntrenamientosActualizados`, `manejarCambioComidas`, `manejarCambioFisico` y `manejarSesionesEstudioActualizadas`, App.js ~396-435), así que no hace falta `avisarCambioHabitos`. Se mantienen `vibrarConfirmacionBorrado` y el sonido `borrado`; solo se quita `vibrarInicioPresionBorrado` de estas vistas.
   - **Entrenos** (`EntrenamientosView.jsx`, ~240-275 y 564-604):
     - El botón «1s», `mostrarAvisoToqueCorto`, `solicitarConfirmacionBorrado` y `bannerAvisoBorrado` se cambian por el botón «Borrar».
     - Al tocarlo: `eliminarEntrenamiento(id, { alBorrar })`, luego `onEntrenamientosActualizados(lista)` y luego `ofrecerDeshacer`.
     - `onDeshacer` hace `restaurarEntrenamiento(item, indice)` y llama a `onEntrenamientosActualizados`.
   - **Nutrición** (`NutricionView.jsx`, ~320-363 y ~980-1000, la cápsula y `capsulaBorradoFill`):
     - Igual que Entrenos, con `conservarFotos: true`.
     - `onConfirmar` borra las fotos con `eliminarFotos([uriFoto, fotoUri])`.
   - **Físico** (`useAccionesCambioFisico.js` ~432-476 y `renderizarTarjetaCambio.js:50 y 252`):
     - Igual, con `conservarFotos: true`.
     - `onConfirmar` borra `urisFotos`.
     - Se quita `anunciar('Registro borrado')` (~l. 446) para no duplicar el anuncio.
     - Se mantienen `setRegistrosInternos` y `onCambioFisicoActualizado`, también al deshacer.
   - **Estudio**:
     - `DetalleSesionEstudioModal.jsx:40-107`: la cápsula de mantener pulsado se cambia por el botón «Borrar». `handleEjecutarBorrado` (~138) cierra el modal y llama a `onBorrar`.
     - El enganche es `utils/useEstudio.js:177` (`borrarSesion`): hace `eliminarSesionEstudio`, actualiza el estado, ofrece deshacer y lleva el `catch` con `mostrarAlerta`.
     - Al deshacer, `restaurarSesionEstudio` vuelve a cargar la lista con `cargarSesionesEstudio()` para conservar el orden por fecha y `creadaEn`.
   - Se borran `DURACION_PULSACION_BORRADO_MS`, `capsulaBorradoFill`, los textos de `cambioFisico/base.js` y el `accessibilityHint` «Mantén pulsado…» que ya no se usen.

5. **Tests**
   - `__tests__/borrarDeshacer.test.js` cubre CA-1 a CA-5 en las cuatro vistas, con temporizadores falsos y `AccessibilityInfo.isScreenReaderEnabled` mockeado.
   - Unitarios de los `restaurar*` y de `alBorrar`, comprobando el índice.
   - CA-6: un test que lee `src/` con `fs` y no encuentra `/Mantén (pulsado|presionado)/`, `DURACION_PULSACION_BORRADO_MS` ni `capsulaBorradoFill`.
   - Se ajustan los tests existentes, entre ellos `__tests__/pesoRapido.test.js:122` y los del borrado con pulsación larga.

6. **Cierre**: `npm run gate`, `tasks.md`, revisión de código, MEMORY y TROUBLESHOOTING (fotos huérfanas si la app se cierra durante el aviso).
