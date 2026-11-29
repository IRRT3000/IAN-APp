# Spec 123: Inicio a la medida y modo «Solo cuidar mi salud»

Esta spec cubre la idea 3 de `ideas-nuevas.md`. La pidieron estos perfiles:
- **Adulto mayor:** «así quitan el anillo de Estudio y la pregunta de "¿desde cuándo entrenas?"».
- **Bajar peso:** «con solo comida, agua y peso, mis días dejarían de verse siempre a medias».
- **Estudiante:** «que la meta semanal sea "días con estudio", no "0 de 3 días" de gimnasio».

ian la aprobó en el grill-me del 2026-11-29 a las 18:43 UTC (pregunta 5). Al cambiar las áreas, también se recalculan los días pasados del mapa. El mapa se calcula al vuelo y no se reescribe nada guardado.

## Requisitos
- **RF-1. Qué cuenta en tu día.**
  - En Configuración hay una sección nueva, «Qué cuenta en tu día», con una casilla por cada área: Entreno o descanso, Comida, Agua, Estudio, Ánimo y Sueño. Hay que dejar al menos una marcada: al intentar desmarcar la última, la casilla no cambia y se ve la nota «Deja al menos un área».
  - Por defecto están las seis, como hoy.
  - Hay un atajo, «Solo cuidar mi salud», que deja marcadas Comida, Agua, Ánimo y Sueño.
  - Los datos de un área desmarcada no se borran: siguen en su pestaña.
- **RF-2. Inicio.**
  - Los anillos muestran solo las áreas marcadas, en el orden de siempre.
  - La «Siguiente acción» no sugiere nada de un área desmarcada: sin Entreno no dice «Aún no entrenas hoy», sin Comida no pide anotar comida y sin Agua no recuerda el agua.
  - El resumen hablado de la 117 solo nombra las áreas marcadas.
- **RF-3. Mapa de calor.**
  - El llenado de cada día es la media de las áreas marcadas que ya cuentan ese día. Se mantiene la regla de la Spec 077: un área empieza a contar desde su primer registro.
  - Se aplica a todos los días, también a los pasados, porque se recalcula al vuelo.
  - La leyenda dice «Cada día suma 4 áreas: comida, agua, ánimo y sueño.» con las áreas elegidas, y lo mismo el subtítulo de «Tu año» y el resumen del día.
  - En el resumen del día, un área desmarcada no aparece.
- **RF-4. Meta semanal.**
  - En Configuración, dentro de «Qué cuenta en tu día», hay un selector «La meta cuenta días con»: Entreno (por defecto), Estudio o Cualquier área marcada. Solo ofrece las áreas que están marcadas, más «Cualquier área».
  - Si el área elegida se desmarca, la meta pasa sola a «Cualquier área» y se avisa en la misma sección.
  - Inicio y Entrenos usan ese recuento. La animación de celebración solo sale cuando la meta cuenta entrenos. Con estudio o cualquier área, la tarjeta muestra «Meta cumplida» sin animación. Los textos cambian según el caso: «2 de 3 días con estudio», «2 de 3 días con actividad».
- **RF-5. Alta más corta sin Entreno.** En la pantalla «¿Desde cuándo entrenas?» del alta hay un enlace «No entreno: solo quiero cuidar mi salud». Al tocarlo, la fecha se pone en hoy (como «Empecé hoy»), se aplica el atajo del RF-1 y ya no se pregunta la proteína para fuerza (queda en automática). En la edición del perfil con Entreno desmarcado, tampoco se pregunta la proteína, pero la fecha sigue siendo editable.
- **RF-6. Metas según mi médico.** La hoja de metas de Nutrición (`ModalMetaNutricion`) muestra una línea arriba: «¿Tu médico te dio metas? Escríbelas aquí». Ya permite metas propias de kcal, proteína y agua, y no cambia nada más.

## Criterios de aceptación
- **CA-1.**
  - `sanearAreas` (en preferencias) devuelve las seis si falta o no es válido, quita las claves desconocidas y las repetidas, y nunca devuelve una lista vacía.
  - Restaurar un respaldo con `areasDelDia: []` deja las seis.
  - En la interfaz, desmarcar la última área no la desmarca y muestra la nota.
- **CA-2.** Con un día que tiene 3 comidas, 2 L de agua (meta de 2 L), ánimo y 7 h de sueño, sin entreno ni estudio ese día (con agua, estudio, ánimo y sueño ya registrados en días anteriores, así que todas las áreas cuentan):
  - Con las seis áreas, el score es 4/6 = 0,67 y el nivel 3.
  - Con «Solo cuidar mi salud», el score es 1 y el nivel 4.
  - Un día de hace 3 meses también cambia, porque se calcula al vuelo, y no se escribe nada en el almacenamiento: el mock de `setItem` no recibe ninguna clave de resumen.
- **CA-3.**
  - Con Entreno desmarcado, Inicio no muestra el anillo «Entreno».
  - `siguienteAccion` nunca devuelve `entreno`, aunque falten días de la meta. Sin Comida, nunca devuelve `comida-pendiente`, `kcal-alta` ni `proteina`. Sin Agua, nunca devuelve `agua`.
- **CA-4.** `textoAreasDelDia(['comida','agua','animo','sueno'])` devuelve exactamente «Cada día suma 4 áreas: comida, agua, ánimo y sueño.». Con una sola área, devuelve «Cada día suma 1 área: estudio.».
- **CA-5.** Con la meta contando Estudio y 2 de 3 días con estudio, la tarjeta dice «2 de 3 días con estudio». El tercer día muestra «Meta cumplida» sin animación. Al desmarcar Estudio aparece el aviso y la meta cuenta «cualquier área». Al volver a marcarlo, vuelve a contar estudio.
- **CA-6.** El alta con «No entreno» no pregunta la proteína, guarda la fecha de hoy y aplica el atajo. El «Paso x de n» se ajusta. La edición con Entreno desmarcado conserva la pregunta de la fecha y no pregunta la proteína.
- **CA-7.**
  - Gate en verde. Pasan los tests del mapa (077, 090, 104, 110) con las seis áreas sin cambios.
  - En Chromium a 390 px, la sección de Configuración se usa con teclado: las casillas tienen `role="checkbox"` y `aria-checked`.
  - Video de 30 s o menos.
- **CA-8.** `ModalMetaNutricion` muestra la línea del médico.
- **CA-9.** Desmarcar un área no borra sus datos.
- **CA-10 (si la 117 ya está).** El resumen hablado omite las áreas desmarcadas.
