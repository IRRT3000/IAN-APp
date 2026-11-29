# Plan — Spec 098

**Dependencias:**
- **094** ya está en Físico (`eliminarCambioFisico(id, { alBorrar })` y `restaurarCambioFisico` en `useAccionesCambioFisico.js:444-486`). Hay que confirmar que en Entrenos y Estudio también está.
- **096** toca `ModalAnotarPeso.jsx` (l. 52 y 93) y `SesionEstudioModal.jsx` (l. 213 y 225). Si entra antes, su `hayCambios` debe comparar con el momento inicial nuevo del RF-4, no con `obtenerEstadoHoraInicial()`. Si entra después, el autor de la 096 hace ese mismo ajuste.
- **097** añade el botón de cardio en Entrenos. No choca: aquí solo cambian el selector y `fechaEnTira`.
- **099** quita las rachas. Aquí no se toca `rachas.js`; las funciones de fecha se importan de `tendenciaPeso.js`. Si la 099 entra antes, la cifra de racha de Estudio ya no existe.

Las líneas citadas son de antes de esas specs: localizarlas por nombre con grep y leer solo rangos en `storage.js`, `EntrenamientosView.jsx` y `App.js`.

1. **`src/utils/semanasNavegables.js`** (puro; importa `esFechaValida`, `obtenerFechaLocal` y `NOMBRES_MESES` de `utils/dateUtilsLocal`, y `diasEntre` y `sumarDias` de `utils/tendenciaPeso`; nunca de `storage`)
   - `MAX_SEMANAS_ATRAS = 52`; `semanasAtras` devuelve `Math.min(k, 52)`.
   - Funciones:
     - `semanasAtras(fecha, hoy)`;
     - `diasDeVentana(hoy, k)`, que devuelve 7 fechas en orden ascendente;
     - `fechaPermitida(fecha, hoy)`;
     - `textoRango(dias, hoy)` y `textoRangoLeido(dias, hoy)` («Del 16 al 22 de noviembre», «Del 26 de octubre al 1 de noviembre», con año en cada extremo si la ventana cruza de año o no es el año de hoy).

2. **`SelectorSemanal.jsx`**
   - `calcularDiasSemana` (l. 21-46) pasa a recibir `(hoy, k)` y usa `diasDeVentana`. Conserva `inicial`, `diaMes`, `fechaCorta` y `esHoy`.
   - En el componente (l. 113-144):
     - prop `navegable = false`;
     - `hoy = obtenerFechaLocal()` y `k = navegable ? semanasAtras(fechaSeleccionada, hoy) : 0`;
     - `useMemo` sobre `[hoy, k]`.
   - Con `navegable` se pinta una fila encima de `filaDias`:
     - `Pulsable` «Semana anterior», el texto del rango y `Pulsable` «Semana siguiente»;
     - flechas con `Feather` y `minWidth`/`minHeight` de `TOKENS.touchTarget.minSize`;
     - en el límite, `aria-disabled` y `disabled`;
     - `onSeleccionarFecha(sumarDias(hoy, -7 * (k ± 1)))`;
     - estilos en la escala de 4 pt, con `textMuted` en la flecha desactivada.

3. **Storage** (`services/storage.js:1454-1498`, `guardarCambioFisico`)
   - **Validación antes del `try`:** si llega `fecha` y no es válida o es `> obtenerFechaLocal()`, `throw new Error('La fecha no es válida.')`. Va fuera del `try` para que el mensaje genérico del `catch` no la tape.
   - **Orden:** `indice = actuales.findIndex(r => r.fecha <= fechaLocal)`. Si es −1, el registro va al final. Se inserta con spread (`[...a.slice(0, i), nuevo, ...a.slice(i)]`).
   - **Peso del perfil:** `esMasReciente = !actuales.some(r => r.fecha > fechaLocal)`. Solo entonces se escribe `pesoKgActual` y `actualizadoEn`. Si no, se escribe solo la lista.
   - **`restaurarCambioFisico(item, indice)`** (094, ~l. 1589): calcular la posición con la misma regla (`findIndex(r => r.fecha <= item.fecha)`); dentro del bloque de la misma fecha, usar `indice` como pista (acotado a ese bloque). Sin duplicar por `id`. Se extrae un helper `indiceOrdenadoPorFecha(lista, fecha, pista)` que usan los dos.
   - Reescribir el comentario de `SelectorSemanal.jsx:18` para que no contenga `toISOString` (CA-11).
   - `clonarCambioFisico` (l. 1354) ya conserva `hora12h: ''`, porque `??` solo sustituye `null` y `undefined`; no se toca.

4. **Físico**
   - **`useAccionesCambioFisico.js`:**
     - `guardarPesoRapido(pesoKg, momento, fecha)` (l. 209-228): calcula `const hoy = obtenerFechaLocal()` una sola vez, `const f = fecha || hoy`, y pone `hora12h: f === hoy ? <hora actual> : ''`;
     - en `borrarRegistro` se quita `if (!esHoy) return;` (l. 453).
   - **`CambioFisicoView.jsx`:**
     - estado nuevo `fechaPeso`, inicializado a `fechaHoy`;
     - `abrirModalPeso` (l. 35) hace `setFechaPeso(fechaSeleccionada)` y abre el modal;
     - `guardarPesoDesdeModal` (l. 36-39) le pasa `fechaPeso`;
     - `ModalAnotarPeso` (l. 100-107) recibe `fecha={fechaPeso}` y `fechaHoy={fechaHoy}`.
   - **`renderCabeceraLista.js`:**
     - `SelectorSemanal` con `navegable` (l. 49-53);
     - `BannerHistorial` con `detalle` (l. 56-60);
     - en la rama `!esHoy` de l. 120, `Boton` secundario `icono="edit-3"` «Anotar peso», con `etiqueta={`Anotar peso del ${etiquetaFecha(fechaSeleccionada, { conAnio: false })}`}`.
   - **`renderizarTarjetaCambio.js`:**
     - l. 29: `item.hora12h ? `${item.hora12h} · ${item.momentoDia}` : item.momentoDia`;
     - l. 39-44 y 218-230: `BotonBorrar` sin condición `esHoy`;
     - se quitan la insignia «Historial» y, si quedan sin uso, `badgeSoloLecturaItem` y `textoBadgeSoloLecturaItem` de `estilos`.
   - **`ModalAnotarPeso.jsx`** (si la 096 ya está, su `hayCambios` compara con `momentoInicial`, no con `obtenerEstadoHoraInicial()`):
     - props `fecha` y `fechaHoy`;
     - `momentoInicial` en `useState(() => (fecha && fecha !== fechaHoy ? 'En ayunas' : obtenerEstadoHoraInicial().momentoDia))`, que se usa como valor inicial de `momento` (l. 29);
     - línea «Día: …» bajo la ayuda (l. 60), con `etiquetaFecha`.

5. **Estudio**
   - **`EstudioView.jsx`:**
     - `SelectorSemanal navegable` (l. 217-221);
     - `BannerHistorial detalle="Puedes añadir o corregir sesiones de este día."` (l. 225-229);
     - `EstadisticasEstudioCard fechaReferencia={fechaSeleccionada}` (l. 302-306);
     - `etiqueta` del botón fijo según `esHoy` (l. 340-348).
   - **`SesionEstudioModal.jsx:237`:** `Fecha: {fechaEfectiva === fechaHoy ? 'Hoy' : etiquetaFecha(fechaEfectiva, { conAnio: false })}`.
   - **`EstadisticasEstudioCard.jsx`:**
     - prop `fechaReferencia = fechaHoy`;
     - `ancla = min(sumarDias(inicioSemana(fechaReferencia), 6), fechaHoy)`;
     - `semanas = minutosPorSemana(sesiones, ancla, SEMANAS)` (l. 46);
     - título y etiqueta de la primera `Cifra` según `inicioSemana(ancla) === inicioSemana(fechaHoy)` (l. 72-77), con el `resumen` de l. 61 en consonancia;
     - «ÚLTIMOS 30 DÍAS» y materias siguen con `fechaHoy`.
   - `minutosPorSemana` (`estadisticasEstudio.js:20-30`) no cambia: con el ancla como `hoy`, ya excluye lo posterior al ancla.

6. **Entrenos (`EntrenamientosView.jsx`)**
   - `SelectorSemanal navegable` (l. 529-533).
   - `fechaEnTira` (l. 64-70) se sustituye por `fechaPermitida` en l. 290 y l. 433, y se borra la función.
   - Se confirma que el aviso de celebración (l. 591) sigue igual.

7. **Tests** (RNTL 14, `setupComponentes`; fecha fija con `jest.useFakeTimers` y `doNotFake` en todo salvo `Date`)
   - Nuevos:
     - `__tests__/semanasNavegables.test.js`: CA-1 y CA-11;
     - `__tests__/selectorSemanalNavegable.test.js`: CA-2 y CA-9 (radios);
     - `__tests__/pesoDiaPasado.test.js`: CA-3 a CA-6;
     - `__tests__/estudioSemanasAnteriores.test.js`: CA-7, CA-8 y CA-9 (validación);
     - `__tests__/entrenosSemanasAnteriores.test.js`: CA-10.
   - Ajustes justificados:
     - `fisicoV2.test.js:56-66`: el día pasado ya tiene «Anotar peso del …»;
     - el snapshot «día pasado en modo solo lectura» de `caracterizacionCambioFisico` (fila de flechas, botón e insignia quitada) y los demás snapshots de Físico (fila de flechas).

8. **Verificación manual (web):**
   - anotar el peso de ayer y el de hace 2 semanas;
   - ver la gráfica y que la celda «Peso» no cambia;
   - en Estudio, recorrer semanas atrás y ver «SEM. DEL …»;
   - comprobar que las flechas no tapan nada a 130 % de texto.

9. **Cierre**
   - `npm run gate`, `tasks.md` y revisión de código.
   - MEMORY: «`SelectorSemanal navegable` (52 semanas, ventana derivada de `fechaSeleccionada`); `guardarCambioFisico` inserta por fecha y solo el más reciente toca `pesoKgActual`».
   - TROUBLESHOOTING: quien lea `cambiosFisicos[0]` como el «último» depende del orden por fecha, así que todo guardado nuevo debe insertar ordenado.
