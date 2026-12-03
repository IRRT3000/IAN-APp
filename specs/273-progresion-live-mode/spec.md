# Spec 273: «Usar en mi próxima sesión» y la sugerencia en Live Mode

Tercera de tres specs de «Mi próxima sesión» (`propuesta-progresion-ia.md`). Parte de la 271 (regla y tarjeta) y de la 272 (porqué con IA); no depende de la IA para funcionar.

## Por qué
La sugerencia sirve si llega al gimnasio. La propuesta pide un botón «Usar en mi próxima sesión» que haga que Live Mode cargue esos pesos y repeticiones, como sugerencia que se puede cambiar. Si no se toca el botón, nada cambia.

El riesgo es repetir el fallo de la v1: que Live Mode pise «lo de la última vez» sin avisar y parezca un error (como los récords falsos). Por eso la sugerencia siempre sale marcada, editable y con un toque para volver a lo de la última vez. Y nunca se guarda como hecha sin que la persona la confirme.

## Qué cambia
- La tarjeta «Mi próxima sesión» (271) tiene, cuando hay decisión (no «pocos datos»), el botón secundario «Usar en mi próxima sesión». Al tocarlo se guarda la sugerencia del ejercicio y la tarjeta pasa a «Lista para tu próxima sesión» con el enlace «Quitar».
- Al abrir Live Mode de ese ejercicio (hoy, sin editar y sin borrador), si la sugerencia sigue vigente (se calculó con la misma última sesión que ve Live Mode), las filas se cargan con la sugerencia y arriba de la tabla sale el aviso «Sugerencia de tu próxima sesión: 82,5 kg × 8, 8, 8. Puedes cambiar cualquier dato.» con el botón «Usar lo de la última vez».
- «Usar lo de la última vez» carga las series de la última vez (como «Repetir la última vez») y quita el aviso.
- Las filas cargadas son de la app (como las de una rutina): si se guardan sin tocarlas ni marcarlas, Live Mode pregunta antes («¿Hiciste la sugerencia tal cual?» o la pregunta de copias sin tocar que ya existe).
- Cuando se guarda una sesión nueva del ejercicio, la sugerencia deja de valer sola (la última sesión ya es otra).

## Criterios de aceptación
- CA-1: servicio nuevo `src/services/progresionPendiente.js` con la clave `@fitness_tracker_progresion_pendiente_v1` (un objeto por `nombreParaClave` → `{ basadaEn, tipo, modo, series, creadoEn }`), cola propia de escrituras, como mucho 20 ejercicios (quita los de `creadoEn` más antiguo), y las funciones `cargarProgresionesPendientes()` (nunca lanza; `{}` si falta o está dañada, y descarta las entradas mal formadas), `guardarProgresionPendiente(nombre, decision)` (rechaza `pocosDatos`, más de 20 series, pesos fuera de 0–1000 o repeticiones fuera de 1–200, y segundos fuera de 1–3600) y `quitarProgresionPendiente(nombre)`. Tras «Borrar todo», una escritura en curso no escribe (`esGeneracionActual`). La clave no entra en el respaldo.
- CA-2: función pura `sugerenciaVigente(pendientes, nombre, ultimaSesion)` (en `src/utils/progresionSugerida.js`): devuelve la entrada solo si existe para ese nombre, su `basadaEn` es igual a `ultimaSesion.fecha` y sus series son válidas; si no, null.
- CA-3: en la tarjeta, «Usar en mi próxima sesión» (`Boton` secundario) guarda y cambia a «Lista para tu próxima sesión» con «Quitar»; «Quitar» la borra y vuelve el botón. Al reabrir el progreso, el estado sale de lo guardado (con `sugerenciaVigente`). Sin decisión («pocos datos») no hay botón. Un fallo al guardar muestra el aviso de error de siempre (`mostrarAlerta`) y no cambia el estado.
- CA-4: `LiveModeModal` acepta la prop opcional `sugerencia` (por defecto null). Con null, todo sigue exactamente como hoy.
- CA-5: con `sugerencia` y sin edición, sin borrador con series, sin paso de superserie y fuera del plan «Empiezo de cero», al abrir el ejercicio las filas son las de la sugerencia: tantas filas como series, peso con coma (vacío en peso corporal y tiempo), repeticiones o segundos, `segundos: true` en tiempo y `copiaAuto: true` en cada fila. En una rutina normal, la sugerencia manda sobre las filas de la última vez y sobre el número de series del ítem.
- CA-6: con la sugerencia cargada se ve, encima de la tabla, el aviso (`testID="aviso-sugerencia"`) con el texto «Sugerencia de tu próxima sesión: <series>. Puedes cambiar cualquier dato.» y el botón «Usar lo de la última vez». Mientras se ve, no sale «Subir a X kg» (Spec 139) para no dar dos propuestas. Editar una fila no quita el aviso.
- CA-7: «Usar lo de la última vez» deja las filas igual que «Repetir la última vez» (`repetirUltimaSesion`), guarda el borrador, quita el aviso y anuncia «Series de la última vez cargadas». No borra la sugerencia guardada.
- CA-8: ninguna fila de la sugerencia se guarda en silencio. Si al guardar quedan filas de la sugerencia sin tocar ni marcar como hechas al final y hay alguna otra, sale la pregunta de copias de la Spec 134 (`avisoCopiasAlGuardar`), como hoy. Si TODAS las filas son de la sugerencia sin tocar ni marcar (caso en que hoy esa pregunta no sale, `copiaSerie.js:48`), sale una pregunta nueva «¿Hiciste la sugerencia tal cual?» con «Sí, guardar» (guarda) y «Cancelar» (vuelve a la sesión sin guardar). Esta pregunta nueva solo existe con la sugerencia cargada: sin ella, el guardado no cambia.
- CA-9: `EntrenamientosView` pasa `sugerencia` solo si Live Mode abre un ejercicio sin `registroEditando`, el día es hoy, no es un paso de superserie y `sugerenciaVigente(pendientes, nombreActivo, ultimaSesion)` no es null. Lee las pendientes al montar y al cerrar el modal de progreso; nunca mientras Live Mode está abierto.
- CA-10: un borrador guardado (Spec 171) gana: reanudar una sesión nunca vuelve a cargar la sugerencia encima.
- CA-11: los tests existentes siguen en verde sin cambios (en especial `rutinaLiveMode`, `spec261`, `spec139Rutinas`, `spec134ArreglosEntrenos`, `objetivoSerie`, `spec120SeriesRapidas`, `entrenosV2`, `spec171GuardadoFiable`, `spec271`, `spec272`).
- CA-12 (añadido tras la revisión del plan): si se reanuda un borrador cuyas filas del ejercicio son todas `esCopiaSinTocar` e iguales a `filasDeSugerencia(sugerencia)`, el aviso de sugerencia vuelve a verse y al terminar sale la pregunta «¿Hiciste la sugerencia tal cual?». El esquema del borrador no cambia.
- CA-13 (añadido tras la revisión del plan): la tarjeta solo ofrece «Usar en mi próxima sesión» si `decision.basadaEn` es igual a `ultimaSesionEjercicio(entrenamientos, nombre).fecha` (la misma fuente que usa Live Mode). Si no coinciden (por ejemplo, la última sesión se descartó por atípica), la tarjeta muestra la sugerencia como texto, sin el botón, y la línea «Tu última sesión tiene datos raros: revísala para poder usar la sugerencia». `sugerenciaVigente` y la tarjeta usan la misma comparación.

## Etapas
La spec se implementa en dos etapas, cada una con su commit y su revisión de código.
- **273a** (sin tocar `LiveModeModal`): CA-1, CA-2, CA-3, CA-9 y CA-13. La prop `sugerencia` que calcula `EntrenamientosView` (CA-9) ya viaja, pero Live Mode aún no la usa, así que nada cambia en la sesión.
- **273b** (Live Mode): CA-4, CA-5, CA-6, CA-7, CA-8, CA-10 y CA-12.
- CA-11 se comprueba al cerrar cada etapa.

## Fuera de alcance
- Cambiar la rutina guardada (pesos u objetivos) a partir de la sugerencia.
- Un aviso en la lista de Entrenos o en Inicio (la propuesta pide no salir sola fuera del progreso).
- Sugerencias en días pasados, en edición o en superseries.
- Unificar «Usar objetivo» y «Subir a X kg» (Specs 083 y 139) con la regla nueva.
- Llevar las sugerencias pendientes en el respaldo.
