# Plan — Spec 097

**Requisito previo:** las Specs 093 y 094 integradas. Las líneas citadas son de antes de la 094: hay que localizarlas por nombre con grep y leer solo rangos en `storage.js`, `EntrenamientosView.jsx`, `MenuBienvenida.jsx` y `App.js`.

**Por qué en la misma lista y no en una clave aparte**
- Todo lo que cuenta entrenos ya lee `STORAGE_KEY` por `fecha`:
  - `obtenerDiasConActividad` (`storage.js:~1507`);
  - `obtenerResumenAnualHabitos` (`hasWorkout`, de ahí salen `calcularAreasDia` y `hayActividad`);
  - `fechasEntreno` (`utils/motivacionEntrenos.js:16`);
  - `entrenamientosDeHoy`, `contadorHoy` y `totalEjerciciosHoy` en App;
  - `useRecordatorios`.
- El respaldo valida esa clave solo como lista (`respaldo.js:63`), y `cargarEntrenamientos` conserva los campos desconocidos.
- Los datos viejos sin `tipo` siguen siendo de fuerza.
- El costo es filtrar el cardio en lo que es de fuerza (paso 3). Una clave aparte obligaría a tocar 8 sitios o más, además del respaldo.

1. **`src/utils/cardio.js`** (puro; importa `numeroEstricto` y `esFechaValida` de `utils/dateUtilsLocal`, nunca `storage`)
   - Constantes:
     - `ACTIVIDADES_CARDIO`: caminar, correr, bici, nadar y otra, con sus etiquetas;
     - `MINUTOS_CARDIO_MAX = 600`;
     - `DISTANCIA_MIN_KM = 0.1` y `DISTANCIA_MAX_KM = 200`;
     - `NOMBRE_CARDIO_MAX = 40`.
   - `esCardio(r)` y `soloFuerza(lista)`. Esta última también acepta algo que no sea un arreglo.
   - `validarCardio({ actividad, nombreOtra, minutosTexto, distanciaTexto })` devuelve `{ valido, datos | errores }`.
     - Minutos: `/^\d+$/` sobre el texto recortado, y luego el rango.
     - Distancia: vacía da `null`. Si no, `numeroEstricto`, redondeo a 2 decimales y el rango.
   - `MENSAJES_CARDIO`:
     - «Escribe los minutos en números enteros, de 1 a 600.»
     - «La distancia va de 0,1 a 200 km.»
     - «Escribe el nombre de la actividad.»
   - Funciones de texto: `formatearKm` (con coma), `textoCardio`, `minutosCardio` y `textoEntrenoDia`.

2. **Storage** (`services/storage.js`, junto a `actualizarEntrenamiento`)
   - `guardarCardio(datos, fecha)`:
     - valida y lanza `Error` si algo no cuadra;
     - el registro lleva `{ id, tipo: 'cardio', actividad, ejercicio, minutos, distanciaKm, grupoMuscular: 'Cardio', implemento: 'Ninguno', series: 0, repeticiones: 0, peso: 0, pesoMaximo: 0, volumenTotal: 0, seriesDetalle: [], fecha, creadoEn: Date.now() }`, con el `id` en el mismo formato que `guardarEntrenamiento`;
     - escribe `[nuevo, ...actuales]` y no captura el error de escritura (INC-014).
   - `actualizarCardio(id, datos)`: hace un `map` inmutable y conserva `id`, `fecha` y `creadoEn`. Lanza si el registro no existe o no es cardio.
   - `actualizarEntrenamiento` lanza «Este registro es de cardio.» si se le pasa un cardio.
   - Se verifica que `restaurarEntrenamiento` (Spec 094) inserte el objeto tal cual.

3. **Excluir el cardio de la fuerza**
   - `utils/progresoEjercicio.js`:
     - `indexarHistoriales` (~81-84) se salta el cardio;
     - `registroEsRecord` (~122) devuelve false con cardio;
     - `ultimaSesionEjercicio` (~145) filtra `!esCardio`.
   - `utils/objetivoSerie.js:~66`: `!esCardio`.
   - `utils/tarjetaCompartir.js:~27`: `soloFuerza`.
   - `CatalogoEjerciciosModal.jsx:~100`: `soloFuerza(entrenamientos)`.
   - `services/gemini.js:~373-376`: con cardio, la línea es «<ejercicio>: N min[, X km] (cardio)».

4. **UI nueva**
   - `components/entrenamientos/ModalCardio.jsx` `{ visible, fecha, registroEditando, onGuardado(lista, editado), onCerrar }`:
     - `ModalAccesible`, con el mismo manejo del teclado que `SesionEstudioModal`;
     - chips `Chip` dentro de un `radiogroup`;
     - inputs `number-pad` y `decimal-pad` que guardan el texto crudo, sin `replace` (INC-022);
     - errores con `anunciarError`, sin región viva;
     - la fecha con `etiquetaFecha`;
     - escala de 4 pt;
     - un `catch` con `mostrarAlerta` que no cierra el modal.
   - `components/entrenamientos/TarjetaCardio.jsx` `{ item, onEditar, onBorrar }`: con la caja de `TarjetaEntrenamientoItem`, el icono `clock`, `textoCardio`, «Editar» y el «Borrar» de la 094, con objetivos táctiles de 44 pt o más.

5. **EntrenamientosView.jsx** (por rangos)
   - Estado: `cardioAbierto` y `cardioEditando`.
   - Botón secundario `icono="clock"` después de «Empezar ejercicio».
   - En `renderItem`, el cardio usa `TarjetaCardio`, con el borrado de la 094 («<ejercicio> borrado»).
   - En `iniciarEdicion`, un cardio abre `ModalCardio`.
   - La métrica «Ejercicios» usa `soloFuerza(...).length`.
   - El encabezado de la lista usa `textoEntrenoDia`.
   - «Compartir» solo aparece si hay fuerza.
   - `onGuardado` llama a `onEntrenamientosActualizados`, `mostrarConfirmacion` y `vibrarExito`, y luego cierra. No toca `guardadoEnRef`.

6. **Inicio y resumen**
   - `MenuBienvenida.jsx`: `useMemo` con `textoEntrenoDia` para hoy en `etiquetaAccesible` (l. ~131). Solo cambia esa línea.
   - `heatmap/DaySummaryModal.jsx:~62-72`: el detalle de `hasWorkout` usa `textoEntrenoDia`.

7. **Tests**
   - `__tests__/cardio.test.js`: CA-1, CA-2 (con `setItem` que falla), CA-3, CA-4 (lógica pura), CA-9 (`textoEntrenoDia`) y CA-11.
   - `__tests__/cardioUI.test.js`: CA-4 de UI, CA-5 a CA-8 (hoy y un día pasado) y CA-9 en Inicio y en DaySummaryModal.
   - `__tests__/respaldo.test.js`: CA-10.
   - Snapshot de `entrenosV2`, justificado.

8. **Cierre**
   - `npm run gate`, `tasks.md` y revisión de código.
   - En MEMORY: «cardio en la lista con `tipo: 'cardio'`; la fuerza pasa por `soloFuerza` y `esCardio`».
   - En TROUBLESHOOTING: todo consumidor nuevo de fuerza debe filtrar con `esCardio`.

## Ajustes tras la revisión (PLAN_APROBADO, menores)
- `seriesDeRegistro` (`progresoEjercicio.js:~46`) devuelve `[]` si `esCardio(registro)`. Es una defensa además de los filtros puntuales.
- EntrenamientosView:
  - `resumenDia` (~411-422) usa `soloFuerza(entrenamientosFecha)`;
  - `fuenteLiveMode` (~428-436) e `indexarHistoriales` (~400) quedan cubiertos por el filtro de `progresoEjercicio` y se confirman con tests;
  - el botón «Compartir» se muestra según ~710 y ~771.
- `validarCardio`: si la actividad no es «Otra», `ejercicio` es su etiqueta («Correr»).
- Anillo de Inicio: la cifra cuenta registros del día, así que un cardio solo da 1. Se acepta y queda documentado. El texto accesible sale de `textoEntrenoDia` sobre los `entrenamientos` del día, sin prop nueva.
- Antes de empezar, confirmar que la 094 ya dejó `eliminarEntrenamiento(id, { alBorrar })` y `restaurarEntrenamiento`.
- Tests extra:
  - CA-4 de `resumenDia`, con series y volumen sin cambios;
  - `historialEjercicio` con un «Otra» que se llame igual que un ejercicio de fuerza.
