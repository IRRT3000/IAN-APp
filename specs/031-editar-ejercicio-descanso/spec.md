# Spec 031: Editar un ejercicio guardado y temporizador de descanso (Fase 2, parte 2)

> Redactada por Claude Code el 2026-11-28. Es la segunda mitad de la Fase 2 del diagnóstico, aprobada por el dueño. La primera mitad, récords y progreso, es la Spec 030.

## 1. Problema
- **Errores sin arreglo.** Si el usuario guarda un ejercicio con una serie mal escrita, por ejemplo 600 kg en lugar de 60, la única salida es borrarlo y registrarlo de nuevo. Eso además rompe los récords de la Spec 030.
- **Descanso a ojo.** Entre series no hay forma de medir el descanso dentro de la app.
- **Texto partido.** Con letra al 130 %, la etiqueta «VOLUMEN» de las tarjetas se parte en dos líneas. Se detectó en la prueba de la Spec 030.

## 2. Requerimientos Funcionales
- **RF-1 (Editar un ejercicio de hoy).**
  - Cada tarjeta de hoy tiene un botón «Editar», con icono `edit-2`, etiqueta «Editar {ejercicio}» y altura mínima de 44 pt. Va en la misma fila que «Ver progreso», sin botones anidados.
  - El botón abre Live Mode en modo edición, con las series guardadas ya cargadas.
  - Las tarjetas de días pasados no tienen este botón, igual que la regla de solo lectura de Nutrición.
- **RF-2 (Live Mode en modo edición).** `LiveModeModal` acepta la prop `registroEditando` (el registro guardado). Cuando la recibe:
  - La insignia dice «EDITANDO» en lugar de «LIVE MODE».
  - El botón principal dice «Guardar cambios».
  - No escribe ni borra el borrador de sesión activa. La sesión en curso de la Spec 007 no se toca.
  - Cerrar (X o atrás) pregunta «¿Descartar los cambios?» con las opciones «Seguir editando» y «Descartar». Descartar cierra sin guardar.
  - Usa la misma validación de series que el modo normal.
  - Un registro antiguo sin `seriesDetalle` se abre como `series` filas idénticas (por ejemplo 3 × 10 × 50 kg). Al guardar queda en el formato con detalle, con `repeticiones` como total.
  - Tras guardar, el aviso es «Cambios guardados».
  - No muestra el temporizador de descanso.
- **RF-3 (Guardar la edición).** Nueva función `actualizarEntrenamiento(id, seriesDetalle)` en `storage.js`:
  - Es inmutable.
  - Conserva `id`, `fecha`, `creadoEn`, `ejercicio`, `grupoMuscular` e `implemento`.
  - Recalcula `series`, `repeticiones` (total), `peso`, `pesoMaximo` y `volumenTotal` igual que `guardarEntrenamiento`.
  - Lanza un error si el `id` no existe, si no hay series o si falla la escritura.
  - Si falla, la vista avisa con `mostrarAlerta` y Live Mode sigue abierto con los datos.
- **RF-3b (Guardado seguro en Live Mode, ambos modos).** `terminarSesion` tiene una guardia contra doble pulsación. `onTerminarEjercicio` pasa a ser asíncrono y devuelve `true` o `false`. El sonido, la vibración de éxito y el anuncio («Ejercicio guardado» o «Cambios guardados») solo salen si devuelve `true`. Si devuelve `false`, salen `vibrarError` y `anunciarError`.
- **RF-4 (Temporizador de descanso).** En Live Mode normal:
  - Al pulsar «Agregar serie» arranca una cuenta atrás con la duración preferida. La serie anterior se da por hecha.
  - Encima de la barra inferior aparece una franja con el texto «Descanso 1:30» y los botones «+15 s» y «Saltar». La franja no es una región en vivo: la cuenta que cambia cada segundo está oculta al lector (`aria-hidden`), y el contenedor tiene la etiqueta estable «Descanso en curso». Se anuncia con `anunciar` una vez al empezar («Descanso de 90 segundos») y una vez al terminar.
  - El tiempo se calcula desde una marca de fin (`Date.now()`). Si la app pasa a segundo plano y vuelve, el tiempo restante sigue siendo correcto.
  - Al llegar a 0 suena el sonido `exito` si los sonidos están activos (`reproducirSonido` ya lo comprueba), vibra con `vibrarExito`, se anuncia «Descanso terminado» y la franja dice «Descanso terminado» y se cierra sola a los 3 s. Si el fin ya pasó cuando la app vuelve del segundo plano, la franja se cierra en silencio: sin sonido, vibración ni anuncio tardíos.
  - «+15 s» sin cuenta activa no hace nada. Una cuenta nueva cancela el cierre de 3 s pendiente.
  - Al pulsar «Agregar serie» otra vez, la cuenta se reinicia. Terminar con éxito, descartar o cerrar Live Mode (incluido `visible=false`) la detiene. Elegir «Sin descanso» con una cuenta activa también la detiene.
- **RF-5 (Duración preferida).** Debajo de la tabla de series hay una fila «Descanso entre series» con las opciones 60 s, 90 s, 120 s, 180 s y «Sin descanso».
  - Las opciones son radios con `aria-checked`. El valor por defecto es 90 s.
  - La duración se guarda como `descansoSegundos` en el objeto de preferencias que ya existe (`@fitness_tracker_preferencias_v1`, el mismo de los sonidos), así que viaja en el respaldo.
  - Un valor guardado inválido, o un objeto de preferencias corrupto, se toma como 90.
  - Con «Sin descanso», «Agregar serie» no arranca la cuenta. Mientras la preferencia no ha cargado, «Agregar serie» tampoco arranca la cuenta.
  - Al elegir una opción se aplica en el momento; si falla el guardado, se avisa con `mostrarAlerta` y la opción elegida se mantiene para esta sesión.
- **RF-6 (Etiquetas de métricas).** En las tarjetas de Entrenos, las etiquetas de métricas (SERIES, REPS, PESO MÁX, VOLUMEN) usan una sola línea con la escala de letra compacta (`TOKENS.escalaTexto.compacta`), así que no se parten con letra al 130 %.
- **RF-7 (Reglas del proyecto).** Se cumplen las mismas reglas que en las Specs 028 y 030. Además, todo temporizador se limpia al desmontar, sin fugas de `setInterval`.

## 3. Fuera de alcance
- Notificación del sistema al terminar el descanso con la app cerrada.
- Editar ejercicios de días pasados.
- Cambiar el ejercicio, el grupo o el implemento al editar.
- Un temporizador distinto por ejercicio.

## 4. Criterios de Aceptación
- **CA-1.** `actualizarEntrenamiento` tiene pruebas para estos casos (además, si `setItem` falla, lanza):
  - Conserva los campos fijos.
  - Recalcula los agregados: 2 series de 60×10 y 70×8 dan 18 reps, peso máximo 70 y volumen 1160.
  - No toca otros registros.
  - Lanza error con un `id` inexistente o con series vacías.
- **CA-2.** En la vista, «Editar» aparece solo en tarjetas de hoy (una tarjeta de un día pasado no lo tiene). Al editar y guardar, `actualizarEntrenamiento` se llama 1 vez, `guardarEntrenamiento` 0 veces, `guardarSesionActivaDraft` y `eliminarSesionActivaDraft` 0 veces, y `onEntrenamientosActualizados` recibe la lista nueva. Un test de UI lo cubre.
- **CA-3.** En modo edición se ven «EDITANDO» y «Guardar cambios», y aunque se cambie un peso, se agregue y se borre una serie, `guardarSesionActivaDraft` y `eliminarSesionActivaDraft` no se llaman. Un registro legado de 3 × 10 × 50 abre 3 filas de 50 × 10. Dos pulsaciones seguidas de «Guardar cambios» llaman una sola vez a `onTerminarEjercicio`. Un test lo cubre.
- **CA-4.** Lógica del temporizador como hook puro `useTemporizadorDescanso` en `src/utils/useTemporizadorDescanso.js`, con pruebas que usan timers falsos de Jest:
  - Arranca, descuenta y termina, y llama a `onTerminar` una sola vez.
  - «+15 s» suma 15 al restante.
  - «Saltar» detiene la cuenta sin llamar a `onTerminar`.
  - Reiniciar a mitad vuelve a la duración completa.
  - El restante sale de la marca de fin: si se adelanta el reloj 40 s de golpe, quedan 50 s de 90.
  - Al llegar a 0 queda `terminado` y a los 3 s se cierra solo; `iniciar` durante esos 3 s cancela el cierre.
  - `sumar` sin cuenta activa no hace nada.
  - Si el fin ya pasó al volver de segundo plano, se cierra sin llamar a `onTerminar`.
  - Al desmontar no quedan timers vivos ni el listener de `AppState`.
- **CA-5.** Preferencia de duración:
  - `cargarDescansoSegundos` devuelve 90 por defecto y con valores inválidos.
  - `guardarDescansoSegundos` conserva `sonidos` y las demás claves del objeto de preferencias.
  - Solo acepta los valores 0, 60, 90, 120 y 180.
  - Un objeto de preferencias corrupto (texto o lista) da 90; con `sonidos: false`, guardar la duración conserva `sonidos: false`.
  - Lo cubren pruebas.
- **CA-6.** En Live Mode normal, pulsar «Agregar serie» muestra la franja «Descanso 1:30» y `anunciar` recibe «Descanso de 90 segundos» una vez. Con timers falsos, a los 90 s se ve «Descanso terminado», `anunciar` recibe «Descanso terminado» una vez, y a los 3 s más la franja desaparece. «Saltar» la quita. Con «Sin descanso» elegido, no aparece. El nodo de la cuenta no tiene `accessibilityLiveRegion`. Un test de UI lo cubre.
- **CA-7.** `npm run gate` pasa. Las pruebas estáticas de accesibilidad y de tamaño de texto pasan sin excepciones nuevas.
- **CA-8.** En el emulador Android: editar un ejercicio de hoy cambia la tarjeta y sus récords, el temporizador cuenta y suena o vibra al terminar, y «VOLUMEN» no se parte con letra al 130 %.
