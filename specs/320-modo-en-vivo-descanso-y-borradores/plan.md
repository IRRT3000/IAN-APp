# Plan 320

## 1. Descanso (`src/components/LiveModeModal.jsx`)
- En `agregarSerie` (610-652) borrar `descansoYaCorre` y el `if` que llama a `iniciarDescanso`, anuncia y toca `filasCompletadasRef` (615-625).
- Borrar `descansoActivoRef`, que queda sin lectores: declaración (303), asignación en el efecto (493) y en `alternarHecha` (1029).
- No tocar `alternarHecha` en lo demás, `useTemporizadorDescanso` ni el aviso local.

## 2. Fecha del borrador (nuevo `src/utils/borradorSesion.js`)
Función pura `fechaDeBorrador(borrador, hoy)` según D4, con `esFechaValida` y `obtenerFechaLocal` de `utils/dateUtilsLocal.js`. Acepta `iniciadoEn` cuando es un número finito mayor que cero dentro del rango de `Date`. Calcula el día en hora local con `new Date(iniciadoEn)`.

## 3. Entrenos (`src/components/EntrenamientosView.jsx`)
- Estado `borradorPendiente` (junto a la línea 278).
- `abrirBorrador(borrador)` en `useCallback`, declarado antes del efecto (INC-046). Reúne lo que hoy hacen las líneas 439-460. Pone `fechaRegistro = fechaDeBorrador(...) ?? hoy`, borrador, ejercicio, rutina coherente o `null`, limpia `borradorPendiente` y abre el modo en vivo. Cancela un temporizador de movilidad pendiente para que no arranque otra rutina encima. La fecha elegida se mantiene hasta guardar.
- `inicializar` abre el borrador de hoy si la vista sigue disponible. Los demás borradores se muestran mediante `setBorradorPendiente`. Actualizar las dependencias del efecto.
- `sinPisarBorrador(continuar)` protege ambos puntos de inicio. La referencia que consultan los manejadores queda en `undefined` hasta completar la lectura y publica en el mismo paso el borrador, o `null` si no existe. Mientras la lectura siga pendiente o haya un reemplazo en curso, se ignora el intento. Sin borrador pendiente se ejecuta `continuar()` al instante.
- Antes de abrir el catálogo o la lista de rutinas, respetar el candado del reemplazo para que un toque durante la espera no invalide la apertura ya confirmada (CA-17).
- Antes de abrir el diálogo, activar `dialogoBorradorRef`. «Cancelar» libera el candado. «Seguir con» cierra Rutinas y pasa por la misma acción de reanudación que el botón de la cabecera. Al retomar manualmente, volver a leer el borrador para que el ajuste de tiempo de la rutina use la hora de reanudación. Mantener el candado hasta que termine. «Borrar y empezar otro» usa `await eliminarSesionActivaDraft()` y comprueba que devuelva `true` antes de limpiar el estado y ejecutar `continuar()`. Mantener el candado hasta que termine el inicio. Si falla el borrado, conservar el estado y mostrar un aviso. Liberar el candado al terminar cada acción, incluso si falla.
- Usarlo en los dos únicos puntos que crean sesión:
  - `manejarSeleccionarEjercicio` (619): cerrar el catálogo y envolver el resto.
  - `empezarRutina` (679): envolver lo que va después de `if (!rc) return;`. Cubre Rutinas, plan, movilidad tras el cardio y «Repetir ese entreno» (707).
  - `avanzarRutina` no se toca: es la misma sesión.
- Render del bloque en `ListHeaderComponent`, entre `TarjetaResumenRutina` (1182) y `TarjetaPlanActivo` (1194), con `Boton variante="secundario"`, `Text` y tokens. Sin fondo ni borde propios. Reutilizar `etiquetaFechaConAnioSiOtro` y `nombreCanonicoEjercicio`, ya importados.
- En `storage.js`, permitir que Entrenos distinga un fallo al leer AsyncStorage de una clave ausente. Conservar la conducta de los consumidores existentes y el formato persistido. Un fallo inicial deja protegidos los dos puntos de inicio, con aviso y recuperación al volver a Entrenos (CA-19).
- Comprobar que Entrenos siga montado y que no se haya abierto una edición o un formulario de cardio al resolver una relectura (CA-18). Antes de abrir el modo en vivo al completar un reemplazo asíncrono, confirmar que la vista siga montada. Si Entrenos se vuelve a montar durante un borrado o escritura, esperar su resultado antes de leer. La rutina nueva toma su hora de inicio al confirmar.
- En el descarte de `LiveModeModal`, comprobar el resultado del borrado antes de cerrar el modo en vivo. Si falla, conservar las series, guardar de inmediato cualquier edición cuyo autoguardado se haya cancelado y avisar (CA-15).

Restaurar un respaldo y «Borrar todo» ya remontan la vista (`versionDatos` en `App.js`), así que el estado no queda viejo.

## 4. Pruebas
Agregar las regresiones a las suites existentes cuando ya tengan el escenario preparado. Usar `__tests__/spec320DescansoYBorradores.test.js` para los flujos de borrador que falten, la tabla de fechas y las pruebas de CA-17 con la lectura retenida y el doble toque. Cubrir el fallo al borrar de CA-12, desmontaje y edición concurrente de CA-18 y un fallo de `getItem` de CA-19.

Actualizar solo lo que fijaba la conducta anterior:
- En `editarEjercicioUI.test.js`, marcar la serie para iniciar el descanso y comprobar el anuncio «Serie 1 hecha. Descanso de 90 segundos».
- `spec120SeriesRapidas.test.js:219-232`: el segundo «Agregar serie» ya no llama a `iniciar` (queda 1).
- `spec121Superserie.test.js:247-254`: agregar una serie en B deja el contador de anuncios en cero. Marcar una serie completada en B confirma que el descanso al final de la ronda sigue funcionando.
- `diasPasados.test.js:118-148`: el de otro día y el «sin fecha» (sin `iniciadoEn`) se retoman pulsando «Seguir con».
- `entrenosSemanasAnteriores.test.js` retoma al pulsar el botón y comprueba que aparece para un borrador de más de 52 semanas.
- `diasPasados.test.js` CA-2 (día pasado), `rutinaLiveMode.test.js` y los de superserie ya usan `fecha` de hoy: deben seguir verdes sin cambios.

## Riesgos
- El descanso automático depende de marcar la serie. La pista «Toca el número al terminar la serie» explica el gesto (Spec 200).
- El diálogo sale sobre el modal de Rutinas en web: comprobar en navegador que queda encima y con foco (INC-015).
