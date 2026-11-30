# Spec 143 — Caminar fácil y avisos en la web

Origen: ideas 8, 9 y 16 de Ramón y 6 de Carla (testers del 30/11/2026).

## Problema
- Quien eligió «No entreno: solo cuidar mi salud» no tiene en Inicio nada que le invite a moverse.
- Para anotar una caminata hay que ir a Entrenos → «Registrar cardio».
- En la web no hay ningún aviso: ni los recordatorios por hábito (como «Entrenar o caminar») ni el de fin de descanso.
  En el teléfono ya existen (Specs 087, 118 y 120).

## Qué cambia
1. **Tarjeta «¿Empezamos a caminar?».** Si el perfil dice que no entrenas (`diasEntrenoSemana === 0`; un perfil
   sin ese dato no cuenta) y hoy aún no hay ninguna caminata (no depende de «Qué cuenta en tu día»: el alta
   «No entreno» deja Entreno desmarcado), la «Siguiente acción» de Inicio dice
   «¿Empezamos a caminar 10 minutos? Cuando vuelvas, anótalo aquí.» con el botón «Caminé 10 min». Va justo después
   de las reglas de perfil incompleto y de regreso. Al pulsar se guarda una caminata de 10 minutos de hoy, se marca Entreno en
   «Qué cuenta en tu día» si no lo estaba (como hace el plan, Spec 134, con el aviso «Tus caminatas y ejercicios ya
   cuentan en tu día»), se anuncia «Caminata de 10 minutos anotada» y la tarjeta pasa a la siguiente sugerencia.
   Hasta la primera caminata del día, esta tarjeta va por delante de las de comida, agua y proteína (a propósito).
2. **«Caminé» en «Registrar».** La hoja «Registrar» de Inicio tiene una fila «Caminé» (debajo de «Entreno», con
   el mismo estilo que la fila de Agua) con los botones «10 min», «20 min» y «30 min» y «Otra cantidad» (campo de 1 a
   720 minutos). Cada uno guarda una caminata de hoy y muestra «Caminata de N minutos anotada» en la hoja. Sale si Entreno está
   entre las áreas marcadas o si el perfil dice que no entrenas. Guardar también marca Entreno, como arriba.
3. **Avisos en la web (mientras la app está abierta en una pestaña).**
   - Los recordatorios (el general y los de cada hábito) funcionan en la web con los avisos del navegador. El
     permiso se pide al activar un recordatorio en Configuración, nunca a mitad de algo. La pantalla dice:
     «En la web solo avisa mientras IXN esté abierta en una pestaña del navegador.»
   - El aviso de fin de descanso también: si la pestaña está oculta al terminar el descanso, sale el aviso
     «Descanso terminado». La sección de recordatorios (general y descanso) de Configuración se muestra también en la web.
   - Si el navegador no tiene avisos (o se niegan), se queda como hoy: la nota explica que funcionan en el teléfono.

## Fuera de alcance
- Avisos con la web cerrada (necesitaría un servidor).
- Cambiar los avisos del teléfono.

## Criterios de aceptación
- **CA-1.** Perfil con 0 días de entreno, áreas de salud del alta (sin Entreno) y sin caminata hoy: Inicio muestra
  la tarjeta de caminar; con perfil de 3 días o sin el dato, no. Tras pulsar, Entreno queda marcado.
- **CA-2.** «Caminé 10 min» guarda un registro `tipo: 'cardio'`, actividad caminar, 10 minutos, fecha de hoy; la
  tarjeta cambia y Entrenos lo muestra.
- **CA-3.** Perfil con 3 días y Entreno desmarcado: ni la tarjeta ni la fila «Caminé» salen.
- **CA-4.** En «Registrar», «20 min» guarda una caminata de 20 minutos y anuncia el texto. «Otra cantidad» valida 1–720.
- **CA-5.** Un doble toque rápido no guarda dos caminatas.
- **CA-6.** En la web con permiso concedido, un recordatorio de hábito activo para dentro de 1 minuto lanza un aviso
  del navegador con el texto del hábito; al apagarlo antes, no sale.
- **CA-7.** En la web, con la pestaña oculta, el fin del descanso lanza «Descanso terminado»; con la pestaña visible,
  no sale aviso (ya lo ve). Saltar el descanso lo cancela.
- **CA-8.** Sin `Notification` en el navegador, Configuración muestra la nota de hoy y nada falla.
- **CA-9.** Las pruebas existentes siguen pasando.
