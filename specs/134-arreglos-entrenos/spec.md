# Spec 134 — Arreglos de Entrenos y del plan (testers Carla y Ramón, 2026-11-30)

Ian aprobó arreglar los fallos de Carla y Ramón probando hasta que funcionen (2026-11-30). Informes en
`/mnt/project-files/ixn-testers-2026-11-30/{carla,ramon}.md`. Fuera de esto, la app no cambia.

## Fallos
- **E1 (Carla 1).** Tras pulsar «Agregar Serie» después de la última serie (para que arranque el descanso), la fila
  nueva que la app rellena sola se guarda como una serie hecha. Así se infla el volumen y puede dar récords falsos.
  **Decisión de Ian (tarjeta, 2026-11-30): «Preguntar al guardar».**
- **E2 (Carla 5).** En una rutina, si solo se escribe el peso, al guardar sale «Serie N: faltan las repeticiones»
  aunque el campo muestre en gris las repeticiones objetivo.
- **E3 (Ramón 1).** Con el alta «No entreno», el área Entreno queda desmarcada en «Qué cuenta en tu día». Si luego se
  empieza el plan «Caminar y movilidad», la caminata y los ejercicios no cuentan en Inicio, el mapa, la meta ni el
  resumen.
- **E4 (Ramón 6).** «Cómo va» del plan «Caminar y movilidad» habla de «planchas», que ese plan no tiene, y
  «Ver ejercicios» no incluye la caminata.
- **E5 (Ramón 7).** Con la sesión del plan ya hecha hoy, la tarjeta sigue diciendo «Marca cada serie como hecha para
  empezar el descanso» y muestra «Empezar sesión» activo con «cuenta a partir de mañana».

## Criterios de aceptación
- **CA-1 (E1).** Al guardar (también con «Guardar y seguir»), si la última fila la creó «Agregar Serie» con los
  valores copiados y no se tocó (ni el peso, ni las reps, ni la casilla «hecha», ni las opciones), sale un
  `DialogoApp` con este texto:
  - título «¿Guardar la serie N?»;
  - mensaje «La serie N (P × R) la rellenó la app y no la cambiaste.»;
  - botones «Guardar sin ella» y «Guardar N series».

  Elegir «Guardar sin ella» guarda sin esa fila. Si era la única fila, no sale el aviso. «Cancelar» o el Escape
  vuelven a Live Mode sin guardar. En cualquier otro caso se guarda como hoy, sin aviso. Las filas que prepara una
  rutina o el plan no cuentan como copia.
- **CA-2 (E2).** Al guardar una rutina, una fila con peso y sin reps toma las reps objetivo que muestra el campo
  (`valorAnterior(i, 'repeticiones')` de la rutina). Las filas sin rutina, o sin objetivo, siguen dando el error de
  la Spec 105a.
- **CA-3 (E3).** Al empezar un plan de «Empiezo de cero» con el área Entreno desmarcada, se vuelve a marcar
  (`guardarAreas([...areas, 'entreno'])` en el orden canónico) y se avisa una vez con `mostrarConfirmacion` (o
  equivalente): «Tus caminatas y ejercicios ya cuentan en tu día». Con Entreno ya marcado, nada cambia.
- **CA-4 (E4).** `lineasProgresion` recibe el plan y solo añade el texto de planchas si el plan tiene ejercicios en
  segundos. «Ver ejercicios» muestra una fila de caminata («Caminata: N min») si el plan la tiene.
- **CA-5 (E5).** Con `hechaHoy`, la tarjeta del plan no muestra la nota de descanso. Muestra «Hecho por hoy. La
  siguiente sesión, mañana.» y el botón «Empezar sesión» queda desactivado, o se oculta si el componente ya lo
  permite.
- **CA-6.** Tests nuevos para cada punto. Los existentes que fijen el comportamiento viejo solo se ajustan en lo que
  cambia a propósito, y se dice cuáles.
