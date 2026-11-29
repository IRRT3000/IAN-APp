# Spec 120: series rápidas, «¿Seguro?» del peso corporal y aviso de descanso con la pantalla bloqueada

Esta spec cubre la idea 4 de `ideas-nuevas.md`. El gym avanzado la puso como su condición para pagar: «casilla de "hecha" que acepta lo de la última vez, ±2,5 kg y ±1 rep, y la tabla a la vista». También la pidieron QA y accesibilidad, que quiere menos toques y botones grandes y bien nombrados. ian la aprobó en el grill-me del 2026-11-29 a las 18:43 UTC.

## Lo que ya existe y no se repite
- Los valores de la última vez salen en gris en cada fila (Spec 040).
- «Repetir la última vez» y «Usar objetivo» (083).
- «¿Seguro que es correcto?» al guardar series raras: más de 500 kg, más de 100 reps o más del doble del máximo (105a, `motivoValorRaro`).
- Al terminar el descanso con la app abierta ya hay una franja visible «Descanso terminado», un sonido, una vibración y un anuncio (031 y `FranjaDescanso`).

## Requisitos
- **RF-1. Casilla «hecha».**
  - En la sesión en vivo, fuera de edición, el círculo con el número de cada serie pasa a ser una casilla. Es grande (48×48 de área táctil), con rol `checkbox`, `aria-checked` y la etiqueta «Serie 2 hecha».
  - Al marcarla, cada campo vacío se rellena con lo de la última vez para esa serie. En las reps, si no hay última vez, se usan las de la rutina. Lo que el usuario ya escribió no se toca. La serie queda marcada (círculo lleno con ✓ y la fila con fondo suave) y arranca el descanso si está configurado y no hay otro en curso, con vibración `vibrarSerieAgregada`.
  - Si tras rellenar la fila sigue sin datos válidos, no se marca. El campo que falta se pinta en rojo con el mismo error de la Spec 105a («Serie 2: falta el peso»).
  - Desmarcarla no borra los valores. Cambiar un valor de una serie hecha la deja marcada.
  - Guardar no depende de la casilla: las filas con datos se guardan como hasta ahora. El campo `hecha` vive solo en la pantalla: no llega al registro guardado ni al borrador. Al reanudar una sesión, las casillas salen desmarcadas y los valores se conservan.
- **RF-2. Botones ±.**
  - Cuando un campo de serie tiene el foco, la barra de encima del teclado muestra «−2,5 kg» y «+2,5 kg» si es el peso, o «−1 rep» y «+1 rep» si son las reps. Cada botón mide al menos 44 px de alto y su nombre accesible empieza por el texto visible (Spec 108) y nombra la serie: «+2,5 kg: sumar a la serie 2» y «−2,5 kg: restar a la serie 2» (con espacio sin corte entre cifra y unidad y el signo menos U+2212).
  - En la web, donde no hay barra de teclado, esos botones salen bajo la tabla y actúan sobre el último campo que tuvo el foco.
  - Se parte del valor escrito o, si está vacío, del gris de la última vez; si tampoco hay, de 0. El peso queda entre 0 y el máximo de una serie, y las reps entre 1 y el máximo.
  - Para el lector de pantalla, cada campo tiene además las acciones «Sumar 2,5 kg» y «Restar 2,5 kg» (o «1 rep»), e `increment`/`decrement`, con el mismo efecto.
- **RF-3. «¿Seguro?» al anotar el peso corporal.** En Físico, al guardar un peso que se aleja más de 5 kg del registro anterior más cercano (por fecha, en o antes de la fecha elegida), sale «¿Seguro que es correcto?» con el texto «78,4 kg son 6,2 kg más que tu último registro (72,2 kg).» y los botones «Revisar» y «Guardar igual». Si no hay registro anterior, no se pregunta.
- **RF-4. Aviso de descanso con la pantalla bloqueada.**
  - En el teléfono, cuando arranca un descanso, se programa una notificación local para el momento en que termina: «Descanso terminado. Toca para seguir con tu serie.», con id `ixn-descanso`.
  - Se reprograma con «+15 s» y se cancela al saltar, al terminar con la app abierta, al cerrar la sesión y con «Borrar todo».
  - Solo se programa si el permiso de notificaciones ya está concedido. Nunca se pide en mitad de un entreno.
  - En Configuración, en «Recordatorios», hay un interruptor «Avisar al terminar el descanso», encendido por defecto, con la nota «Sirve con la pantalla bloqueada. Necesita permiso de notificaciones.». Si falta el permiso, debajo sale «Permitir notificaciones», que usa `pedirPermisoNotificaciones` de la Spec 118.
  - En la web no se muestra.
- **RF-5. Tabla a la vista con rutina.** Al abrir un ejercicio de una rutina, en un teléfono de 390×844, la primera fila de series se ve sin desplazar la pantalla. Si hoy no cabe, se compacta la cabecera: el nombre en una línea y la nota y los extras bajo la tabla, como ya hace la letra grande (105b).

## Criterios de aceptación
- **CA-1.**
  - Con una última vez de 60×8 en la serie 1 y la fila vacía, tocar «Serie 1 hecha» deja 60 y 8, marca `aria-checked=true`, arranca el descanso (`iniciar` del mock con la duración elegida) y vibra.
  - Con «62,5» escrito en el peso, al marcar se mantiene 62,5 y solo se rellenan las reps.
  - Sin última vez y con la fila vacía, no se marca y aparece el error de la serie.
  - Desmarcar conserva los valores. El registro guardado no tiene la clave `hecha`.
- **CA-2.**
  - Con el foco en el peso de la serie 2 (vacío, con 60 de la última vez), «+2,5 kg» deja «62,5». «−2,5 kg» sobre 1 deja 0.
  - «+1 rep» sobre 8 deja 9, y «−1 rep» sobre 1 deja 1.
  - Las acciones `sumar` y `restar` del lector (y `increment`/`decrement`) hacen lo mismo.
  - En la web, los botones están bajo la tabla tras enfocar un campo.
- **CA-3.**
  - `saltoPesoCorporal(78.4, registros, '2026-11-29')`, con un registro anterior de 72,2, devuelve el texto del RF-3. Con 4,9 kg de diferencia o sin registros, devuelve `null`.
  - Con un salto, en Físico, «Revisar» no guarda y «Guardar igual» sí.
- **CA-4.** Con los mocks de `expo-notifications`:
  - Con permiso, iniciar un descanso de 90 s llama a `scheduleNotificationAsync` con id `ixn-descanso` y un disparador de 90 s.
  - «+15 s» lo reprograma con el restante. Saltar, terminar o desmontar lo cancelan.
  - Sin permiso, o con el interruptor apagado, hay 0 llamadas a `schedule` y 0 llamadas a `requestPermissionsAsync`.
  - En la web hay 0 llamadas. Iniciar y saltar en el mismo tick deja 0 avisos vivos.
  - La preferencia `avisoDescansoFondo` viaja en el respaldo, y un valor que no sea booleano se descarta al restaurar.
- **CA-5.** En Chromium a 390×844, con una rutina de 3 series, el borde inferior de la primera fila de series queda por encima del pie fijo de la sesión en vivo al abrir el ejercicio (ver M9 del plan).
- **CA-6.** Gate en verde y sin cambios en los tests existentes de la sesión en vivo, salvo los snapshots que se actualicen a propósito, explicados en el diff. El video dura 30 s o menos.
