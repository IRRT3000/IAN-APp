# Spec 320 · Descanso al marcar y reanudación de borradores

Origen: ronda de testers del 2026-12-03.

## Por qué
- En `LiveModeModal.jsx:615-625`, «Agregar serie» inicia el descanso y apunta la última fila como ya descansada. Es el disparador original de la Spec 031, anterior a la casilla «hecha» (120 y 225).
- En `EntrenamientosView.jsx:429-473`, cualquier borrador abre el modo en vivo y cambia la fecha elegida.

## Decisiones
- **D1. «Agregar serie» nunca toca el descanso.** No lo inicia, no lo reinicia ni lo cancela. El único disparador es marcar «Serie N hecha». Tampoco lo inicia tras saltar o terminar un descanso, ni al reanudar.
- **D2. Sustituye intenciones anteriores:** el disparador «Agregar serie» de la 031 (RF-4), «Agregar serie sigue igual» de la 225 (CA-5), la última frase del CA-3 de la 194 y, para borradores de otro día, la reapertura automática y el salto de fecha (051, 098, 101 RF-12). Se conservan la 101 (rutina) y la 280 (aviso al retomar).
- **D3. Un solo borrador.** La confirmación protege el borrador antes de sustituirlo.
- **D4. Fecha del borrador.** Se usa `fecha` si es válida y no futura. La segunda opción es el día local de `iniciadoEn`, si es válido y no futuro. Si la fecha es desconocida, se ofrece retomar y se guarda con el día actual.
- **D5. Al guardar un borrador retomado** se mantiene lo actual: la vista pasa al día del registro (si está en las 52 semanas) y hay «Volver a hoy». Hasta guardar, la fecha elegida no cambia.

## UI
- Bloque sin caja en la cabecera de Entrenos, después del aviso de día pasado o «Rutina terminada» y antes de «Hoy toca»:
  - Línea: «A medias del lunes 7 dic» (fecha desconocida: «Ejercicio a medias sin fecha»).
  - Botón secundario, ancho completo, icono `play`: «Seguir con Press banca» (nombre con `nombreCanonicoEjercicio`). El nombre accesible empieza por el texto visible.
  - Se ve en cualquier día elegido mientras haya borrador pendiente.
- Diálogo (`mostrarAlerta`) antes de empezar otra sesión:
  - Título: «Tienes un ejercicio a medias».
  - Texto: «Press banca quedó a medias el lunes 7 dic. Si empiezas otro, se borra lo que anotaste ahí.» (sin fecha, se omite «el …»).
  - Botones: «Cancelar», «Seguir con Press banca», «Borrar y empezar otro» (destructivo).

## Criterios de aceptación

### Descanso
- **CA-1** · para el día de hoy, con descanso de 90 s y la fila 1 escrita y sin marcar, «Agregar serie» crea la fila 2. `iniciar` se llama 0 veces y la franja y el anuncio de descanso permanecen ausentes.
- **CA-2** · tras CA-1, marcar la serie 1 llama a `iniciar(90)` una vez y anuncia «Serie 1 hecha. Descanso de 90 segundos».
- **CA-3** · con la cuenta en 1:00, «Agregar serie» la deja en 1:00. Tras «Saltar descanso», «Agregar serie» no inicia otra.
- **CA-4** · en superserie, marcar un paso sin `descansoTras` no inicia descanso y marcar el último de la ronda sí. En rutina y superserie, «Agregar serie» no lo inicia en ningún paso.
- **CA-5** · con «Sin descanso», en un día pasado y en edición, el descanso permanece apagado. Volver a marcar la misma fila conserva el temporizador y marcar otra fila lo reinicia si está habilitado.
- **CA-6** · «Agregar serie» conserva tope de 20, copia de valores (`copiaAuto`), `segundos`, sonido, vibración, borrador y desplazamiento.

### Borradores
- **CA-7** · un borrador de hoy abre el modo en vivo al montar Entrenos, con sus series, marcas y «Ejercicio N de M».
- **CA-8** · con un borrador de ayer o de hace 9 días no se abre el modo en vivo, el día elegido sigue siendo hoy, se ve «Seguir con [ejercicio]» con su fecha y el valor guardado en `@fitness_tracker_sesion_activa_draft_v1` es idéntico byte a byte tras montar.
- **CA-9** · al pulsar «Seguir con», el modo en vivo abre con las mismas series, marcas `hecha` e índice de rutina. La cabecera dice «Registrando el …». Al guardar, el registro lleva la fecha del borrador. Si termina la sesión, se borra el borrador y se retira la acción. Si queda otro ejercicio de rutina, el borrador siguiente conserva esa fecha.
- **CA-10** · `fechaDeBorrador` devuelve una fecha válida. Para una fecha ausente, `2026-02-30`, texto o una fecha futura, usa el día del `iniciadoEn` válido. Si ambas son inválidas, devuelve `null`. En ese caso Entrenos ofrece retomar con la indicación «sin fecha» y usa hoy al guardar.
- **CA-11** · un borrador de más de 52 semanas muestra la acción. Al guardarlo se conserva su fecha y la vista se queda en el día elegido.
- **CA-12** · con un borrador pendiente, elegir un ejercicio del catálogo, «Empezar» una rutina, «Repetir ese entreno» o empezar la sesión del plan muestra el diálogo. «Cancelar» conserva el borrador intacto y el modo en vivo cerrado. «Seguir con» abre el anterior. «Borrar y empezar otro» elimina el anterior y abre el nuevo. Si falla el borrado, se muestra un aviso y se conserva la acción para retomar. Sin pendiente se puede empezar directamente.
- **CA-13** · editar un registro, registrar o editar cardio y cambiar de pestaña no modifican el borrador pendiente, y la acción sigue.
- **CA-14** · «Registrar» (+) › «Entreno» con borrador de otro día llega a hoy con la acción y sin abrir el modo en vivo.
- **CA-15** · en un borrador retomado, X › «Descartar» (o «Salir») lo borra y quita la acción. Si falla el borrado, el modo en vivo queda abierto, guarda la edición de campo que aún estaba pendiente y muestra un aviso.
- **CA-16** · `spec296SinCajasNuevas` y las verificaciones de `npm run gate` pasan con la lista existente de estilos permitidos.
- **CA-17** · mientras se lee el borrador al montar, intentar comenzar otro ejercicio o una rutina deja intacto el almacenamiento. Con un borrador pendiente, dos toques antes de responder muestran un solo diálogo. Mientras se procesa «Borrar y empezar otro», un toque sobre «Empezar ejercicio», «Catálogo» o «Rutinas» deja que se complete la apertura confirmada.
- **CA-18** · una relectura o escritura que termina después de salir de Entrenos no vuelve a abrir el modo en vivo ni oculta las pestañas. Una relectura tampoco se aplica encima de una edición o un formulario de cardio abierto mientras esperaba.
- **CA-19** · si el almacenamiento falla al comprobar si hay un borrador, ningún inicio de fuerza lo sobrescribe. Se avisa del fallo y volver a Entrenos permite reintentar la lectura.

## Fuera de alcance
- Inicio sigue marcando «En curso» y ocultando «Entreno» en «Hoy te falta» con un borrador de otro día (`MenuBienvenida.jsx:307-353` y `:632`). Es otra pestaña: se anota para Ian.
- Guardar varios borradores, respaldarlos o caducarlos.
- Descanso en días pasados (sigue apagado, Spec 051). Por eso un entreno que cruza la medianoche, si se cierra la app, ya no se reabre solo y al retomarlo no tiene descanso.
