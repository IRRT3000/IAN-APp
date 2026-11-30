# Spec 135 — Arreglos de datos del día (testers Carla y Ramón, 2026-11-30)

Ian aprobó arreglar estos fallos (2026-11-30). Fuera de esto, la app no cambia.

## Fallos
- **D1 (Carla 2).** En Estudio, con «Nueva materia» escrita y sin pulsar ✓, «Guardar sesión» crea la materia pero
  dice «Elige una materia o crea una nueva» y no guarda la sesión. Causa: `useEstudio.crearSesion` pasa una lista de
  materias vieja a `guardarSesionEstudio`, que vuelve a validar.
- **D2 (Carla 3).** Pasada la medianoche con una pestaña abierta, la pestaña sigue en el día anterior y lo nuevo se
  apunta en ese día. No hay nada que avise del cambio de día.
- **D3 (Carla 4 y Ramón 13).** La revisión semanal dice «Llevas 0 pesos» justo después de pesarse, porque excluye el
  día de hoy. Además, el peso del alta no crea ningún registro: Físico dice «Registra tu peso otro día» y la gráfica
  no tiene punto de partida.
- **D4 (Carla 8).** La hora del peso sale «5:39» y no se sabe si es de mañana. Se guarda en 24 h sin cero delante.

## Criterios de aceptación
- **CA-1 (D1).** `guardarSesionEstudio` y `actualizarSesionEstudio` validan la materia con la lista guardada leída
  dentro de la cola, no con la que reciben. Tras escribir una materia nueva sin ✓, la sesión se guarda a la primera
  y la materia queda elegida. Test con la lista externa vacía.
- **CA-2 (D2).** Nuevo `utils/useFechaHoy` con `useState(obtenerFechaLocal)`, un temporizador hasta pasada la
  medianoche y `AppState 'active'`. App, Nutrición, Entrenos, Físico y Estudio lo usan. Si la fecha elegida era el
  «hoy» de antes, pasa al día nuevo. Si se había elegido otro día a mano, se respeta. Test con temporizadores falsos.
- **CA-3 (D3).** La revisión semanal cuenta también el peso de hoy. Las kcal siguen excluyendo el día del último
  pesaje, como ya hacen. Al completar el alta nueva con un peso válido, se crea un registro de peso de hoy
  (`guardarCambioFisico` con `soloPeso`) si no hay ya uno de hoy. Al editar el perfil no se crea nada.
- **CA-4 (D4).** La hora se muestra siempre con dos cifras: «05:39», «17:39». Los datos guardados no cambian; solo
  cambia cómo se muestran (y cómo se guardan los nuevos, si comparten el formateador).
- **CA-5.** Tests nuevos. Los existentes que fijan el comportamiento viejo se ajustan solo en lo que cambia a
  propósito (por ejemplo, «pesos de hoy no cuentan» en `gastoAdaptativo.test.js` y «9:05» en
  `formatoNumeroHora.test.js`), y se dice cuáles.
