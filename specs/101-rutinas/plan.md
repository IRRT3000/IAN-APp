# Plan — Spec 101

**Requisito previo:**
- la **094** ya está (`ofrecerDeshacer` y `BotonBorrar`, commit ca65554);
- integrar antes la **096** (`useConfirmarDescarte` y `DialogoApp`) y la **097** (`soloFuerza`/`esCardio` en `utils/cardio.js` y el botón «Registrar cardio»);
- la **098** (que cambia `fechaEnTira` por `fechaPermitida`, l. 290 y 433) y la **099** (la línea «Semana» de l. 569-586) no chocan y pueden entrar en cualquier orden.

Las líneas citadas son de antes de esas specs: localizarlas por nombre con grep y leer solo rangos en `storage.js`, `EntrenamientosView.jsx`, `LiveModeModal.jsx` y `CatalogoEjerciciosModal.jsx`.

**Por qué la rutina en curso va en el borrador:** Live Mode registra un ejercicio por registro, y el borrador `@fitness_tracker_sesion_activa_draft_v1` ya reanuda tras un cierre, ya está fuera del respaldo y ya se borra al restaurar (`respaldo.js:369-373`). Una clave aparte obligaría a sincronizar dos cosas y a tocar la restauración.

1. **`src/utils/rutinas.js`** (puro; importa `normalizarNombre` de `progresoEjercicio`, `MAX_SERIES` y `REPS_MAX` de `entradaNumerica` y `soloFuerza` de `utils/cardio`; nunca `storage`)
   - Constantes: `MAX_RUTINAS = 20`, `MAX_EJERCICIOS_RUTINA = 12`, `NOMBRE_RUTINA_MAX = 40`, `NOMBRE_EJERCICIO_MAX = 120`, `SERIES_POR_DEFECTO = 3` y `MENSAJES_RUTINA` (los textos del RF-4, el RF-7 y el RF-8).
   - `esEjercicioRutinaValido(e)`: `{ ejercicio, grupoMuscular, implemento, series, repeticiones }` con los topes del RF-8 y enteros comprobados con `Number.isInteger`.
   - `esRutinaValida(r)`: `id` de texto, nombre, de 1 a 12 ejercicios y `creadoEn`/`actualizadoEn` numéricos. `esListaRutinasValida(v)`: arreglo de 20 como mucho, todas válidas y con `id` únicos.
   - `validarNombreRutina(texto, rutinas, idPropio)` → `{ valido, nombre | error }`.
   - `nombreDisponible(base, rutinas)`: recorta la base para que el sufijo « N» quepa en 40.
   - `rutinaDesdeRegistros(registros)` → `{ ejercicios, recortados }`, con `soloFuerza`, `creadoEn` ascendente, fusión por `normalizarNombre` y `seriesDeRegistro` para series y reps.
   - `sanearRutinaEnCurso(r)` → `{ id, nombre, ejercicios, indice }` o null.
   - `ejercicioActivoDeRutina(rc)` → `{ id: `${rc.id}-${rc.indice}`, nombre, grupoMuscular, implemento }`.
   - `textoEjerciciosRutina(n)` y `textoSeriesRutina(e)`.

2. **`src/constants/plantillasRutina.js`**
   - `PROGRAMAS_PLANTILLA`: `[{ id, titulo, ayuda, plantillas: [ids] }]`.
   - `PLANTILLAS_RUTINA`: las 6 del RF-3, en el formato `{ id: 'plantilla-…', nombre, items: [{ idCatalogo, series: 3, repeticiones }] }`, y resueltas al cargar el módulo contra `CATALOGO_EJERCICIOS_BASE`.
   - IDs verificados en `constants/catalogoEjercicios.js`: pecho-1 (l. 49), pecho-2 (55), pecho-10 (103), espalda-1 (154), espalda-2 (160), espalda-3 (166), espalda-4 (172), pierna-1 (259), pierna-2 (265), pierna-3 (271), pierna-5 (283), pierna-6 (289), pierna-7 (295), pierna-13 (331), hombro-1 (382), hombro-2 (388), hombro-3 (394), hombro-7 (418), brazo-1 (487), brazo-2 (493) y brazo-3 (499). Confirmar con grep a qué ejercicio corresponde cada id antes de escribir las plantillas.

3. **`src/services/rutinas.js`** (patrón de `checkin.js`)
   - `STORAGE_KEY_RUTINAS = '@fitness_tracker_rutinas_v1'`.
   - `cargarRutinas()`: filtra con `esRutinaValida`, corta en 20 y devuelve `[]` si hay error.
   - `guardarRutina({ nombre, ejercicios })`: valida y lanza; aplica el tope de 20; escribe `[nueva, ...actuales]`.
   - `actualizarRutina(id, cambios)`: `map` inmutable que conserva `id` y `creadoEn`.
   - `eliminarRutina(id, { alBorrar })` y `restaurarRutina(item, indice)`: como `eliminarEntrenamiento` y `restaurarEntrenamiento`, con un `insertarEnIndice` local, el tope de 20 y una cola de escritura (como `encolarClave` de `storage.js`, Spec 094).
   - Ningún guardado captura el error de escritura (INC-014).

4. **Borrador** (`services/storage.js`)
   - `guardarSesionActivaDraft` añade `...(rc ? { rutina: rc } : {})`, con `rc = sanearRutinaEnCurso(draft.rutina)`.
   - `cargarSesionActivaDraft` aplica el mismo saneado: si queda null, quita `rutina`.
   - Sin rutina, el objeto queda idéntico al de ahora (CA-17).

5. **Respaldo** (`services/respaldo.js`)
   - `CLAVES_EXACTAS` (l. 63-76): `[STORAGE_KEY_RUTINAS]: esListaRutinasValida`.
   - `SANEADORES` (l. 84-88): `(v) => (Array.isArray(v) ? v.filter(esRutinaValida).slice(0, MAX_RUTINAS) : [])`.

6. **UI nueva** (`components/entrenamientos/`; `ModalAccesible`, `Boton`, `BotonBorrar`, el `Text` de `base/Texto`, `Feather`, escala de 4 pt, objetivos de 44 pt o más, `aria-disabled` y nunca `accessibilityState`)
   - **`TarjetaRutina.jsx`** `{ rutina, esPlantilla, limiteAlcanzado, onEmpezar, onEditar, onBorrar, onCopiar }`: «Empezar» es secundario mediano. Solo hay un primario por pantalla («Guardar rutina» en el editor).
   - **`EditorRutina.jsx`** `{ inicial, modo, rutinas, aviso, entrenamientos, ejerciciosPersonalizados, onEjercicioPersonalizadoCreado, onGuardado(lista), onCancelar }`:
     - copia inmutable de `ejercicios` (steppers y «Subir»/«Bajar» con `map` y `slice`);
     - `CatalogoEjerciciosModal` anidado con `onSeleccionarEjercicio` que añade, cierra y anuncia;
     - `hayCambios` compara el nombre y los ejercicios con `inicial`;
     - errores con `anunciarError`; `catch` con `mostrarAlerta`.
   - **`ModalRutinas.jsx`** `{ visible, fecha, registrosDelDia, entrenamientos, ejerciciosPersonalizados, onEjercicioPersonalizadoCreado, onEmpezar, onCerrar }`:
     - carga `cargarRutinas` al abrir;
     - estado `vista: 'lista' | 'editor'` en un solo modal (nunca un modal por cada nivel; INC-015);
     - `onRequestClose` lleva del editor a `pedirCierre`, y de la lista a `onCerrar`;
     - borrar usa `BotonBorrar` + `ofrecerDeshacer`, y su `onDeshacer` refresca la lista si sigue montada (con una ref), con el refresco en su propio try/catch.

7. **`LiveModeModal.jsx`**
   - Prop `rutinaEnCurso = null` y prop `onSaltarEjercicio`. Se derivan `item = rutinaEnCurso?.ejercicios[indice]`, `total` y `siguiente`.
   - Efecto de inicio de series (l. 119-151): una rama nueva tras la del borrador, `item` → `item.series` filas vacías. Se añade la dependencia `rutinaEnCurso?.indice` y el id de la rutina (no la identidad del objeto), para que no se reinicie la tabla. EntrenamientosView la guarda en un estado estable.
   - `persistirDraftInmediato` (l. 192-211): pasa `rutina: rutinaEnCurso`.
   - `tablaSinTocar` (l. 286-289): todas las filas vacías y `series.length === (item?.series || 1)`.
   - `anterior` (l. 333-338): sin valor anterior, con campo reps e `item?.repeticiones`, devuelve ese número.
   - `confirmarDescarte` (l. 354-375): con rutina, usa los textos de «Salir de la rutina».
   - Nuevo `saltarEjercicio`: alerta si hay algo escrito, y luego `saltarDescanso()` y `onSaltarEjercicio()`.
   - `terminarSesion` (l. 465-469): con rutina, el anuncio del RF-10, usando el `siguiente` de la closure.
   - Tarjeta (l. 554-574): la línea de rutina, «Después: …» y `Boton variante="fantasma"` «Saltar ejercicio», dentro del scroll y nunca entre el scroll y la barra (INC-017).
   - `ScrollView` (l. 544): una ref y `scrollTo({ y: 0, animated: false })` al cambiar `ejercicioActivo`.
   - Botón primario (l. 770-785): el texto y la etiqueta del RF-10 si hay `siguiente`.

8. **`EntrenamientosView.jsx`**
   - Estados nuevos: `rutinasVisible` y `rutinaEnCurso`.
   - `inicializar` (l. 285-299): si `draftGuardado.rutina` es coherente (el índice existe y `normalizarNombre` coincide con `draftGuardado.ejercicio`), `setRutinaEnCurso`.
   - Nuevo `empezarRutina(r)`:
     - se cierra la pantalla de rutinas y se crea `rc = { id, nombre, ejercicios: r.ejercicios.map(e => ({ ...e })), indice: 0 }`;
     - se llama a `setFechaRegistro(fechaSeleccionada)`, `setDraftSesion(null)`, `setRutinaEnCurso(rc)` y `setEjercicioActivo(ejercicioActivoDeRutina(rc))`;
     - se guarda el borrador con `seriesDetalle: []` y `rutina: rc` (si falla, se sigue; sin console.warn);
     - se abre Live Mode.
   - Helper `avanzarRutina(fecha)`: si hay siguiente, guarda el borrador nuevo y llama a `setRutinaEnCurso` y `setEjercicioActivo`, sin cerrar Live Mode y conservando `fechaRegistro`. Si no, cierra como l. 429-433 y llama a `setRutinaEnCurso(null)`.
   - `manejarTerminarLiveMode` (l. 427-433): con `rutinaEnCurso`, después de `eliminarSesionActivaDraft` llama a `avanzarRutina(fechaConsolidacion)` en lugar de cerrar. El récord y `onEntrenamientosActualizados` no cambian.
   - `onSaltarEjercicio`: `eliminarSesionActivaDraft()` y luego `avanzarRutina(fechaRegistro)`. `manejarDescartarLiveMode` (l. 473-479) añade `setRutinaEnCurso(null)`.
   - Tras `Boton` «Empezar ejercicio» (l. 597-610), la fila del RF-1 junto al botón de la 097.
   - `ModalRutinas` junto a `CatalogoEjerciciosModal` (l. 642-653), con `registrosDelDia={soloFuerza(entrenamientosFecha)}`.
   - `LiveModeModal` (l. 655-665) recibe `rutinaEnCurso` y `onSaltarEjercicio`.

9. **Tests** (RNTL 14 y `setupComponentes`; fecha fija con `useFakeTimers` y `doNotFake` en todo salvo `Date`)
   - `__tests__/rutinas.test.js`: CA-1 a CA-5.
   - `__tests__/respaldo.test.js`: CA-6.
   - `__tests__/rutinasUI.test.js`: CA-7 a CA-12.
   - `__tests__/rutinaLiveMode.test.js`: CA-13 a CA-16 (con `EntrenamientosView` completo y AsyncStorage mock).
   - CA-17: los tests existentes sin tocarlos, más una prueba del borrador sin `rutina`.
   - CA-18: añadir los 3 componentes a `escala4pt.test.js` y una prueba con `fs`.
   - Snapshot de `entrenosV2`, justificado.

10. **Verificación manual (web)**
    - Empezar «Empuje» y guardar 2 ejercicios, saltar 1, recargar a mitad y reanudar.
    - Comprobar que la línea de rutina y «Saltar» no quedan tapados por la barra (INC-017), y que la fila de dos botones cabe a 130 % de texto.

11. **Cierre**
    - `npm run gate`, `tasks.md` y revisión de código.
    - MEMORY: «Rutinas (101): `@fitness_tracker_rutinas_v1` en el respaldo; 6 plantillas resueltas por `id` del catálogo; la rutina en curso va en `borrador.rutina` (`sanearRutinaEnCurso`)».
    - TROUBLESHOOTING: con varias filas precargadas, «La última vez» depende de `tablaSinTocar` con `item.series`. No volver a `length === 1`.

**Riesgos a vigilar en la revisión:**
- Tabla reiniciada sin querer si `rutinaEnCurso` cambia de identidad en cada render (de ahí la dependencia por id e índice).
- `manejarTerminarLiveMode` no debe cerrar Live Mode al avanzar, y tiene que escribir el borrador nuevo después de `eliminarSesionActivaDraft`.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS: 1 bloqueante y menores)
**Bloqueante**
- `avanzarRutina` hace `setDraftSesion({ ...borradorNuevo, seriesDetalle: [] })` (o `null`) antes de cambiar `ejercicioActivo`, con `iniciadoEn` nuevo. Si no, tras reanudar un borrador las series del ejercicio anterior se vuelcan en el siguiente. Test en CA-14/CA-16: reanudar con filas escritas, guardar y avanzar → el ejercicio 2 empieza con sus filas vacías.

**Menores**
- Los ids del catálogo llevan prefijo `base-` (`base-pecho-1`…); las plantillas usan el id completo. CA-3 añade una aserción con los nombres literales del RF-3.
- `item` se memoiza con `useMemo([rutinaEnCurso])` y queda `null` en edición; el efecto de series depende de `ejercicioActivo` (que ya cambia al avanzar) e `item`, sin dependencias artificiales; `exhaustive-deps` limpio.
- **Descanso:** con filas preparadas, el temporizador de descanso arranca también al completar una fila (peso y reps válidos) por primera vez, igual que tras «Agregar serie». Se documenta en el RF-9.
- `saltarEjercicio`: `clearTimeout(autoSaveTimerRef.current)` y guard con `guardandoRef` antes de saltar.
- `manejarTerminarLiveMode`: `avanzarRutina` va en su propio try/catch, fuera del `try` de `guardarEntrenamiento`, para no duplicar registros al reintentar.
- Récord en un ejercicio intermedio: se anuncia el récord y luego «Sigue <siguiente>» en un solo anuncio («Nuevo récord en X. Sigue Y»). Se acepta que la franja `recordReciente` no se vea hasta cerrar.
- `manejarSeleccionarEjercicio` e `iniciarEdicion` hacen `setRutinaEnCurso(null)`.
- `anterior()` cae a `item.repeticiones` por fila cuando la fila no tiene valor de la última vez (también si la última vez tuvo menos series).
- `sanearRutinaEnCurso` exige `indice` entero entre 0 y `ejercicios.length - 1`.
- Saneador del respaldo y `cargarRutinas` deduplican por `id` (se queda la primera).
- `id` de rutina con el patrón de ids de `storage.js` (`Date.now()` + aleatorio).
- `rutinaDesdeRegistros`: valores por defecto de grupo e implemento si faltan, `repeticiones` acotadas a 200, y desempate por posición si falta `creadoEn`.
- `nombreDisponible`: `trimEnd` tras recortar la base. Longitudes con `Array.from(texto).length`, como el catálogo.
- Nombres accesibles de plantillas: «Empezar plantilla X» y «Copiar plantilla X a mis rutinas», para no chocar con una rutina propia del mismo nombre. La tarjeta de la plantilla «Cuerpo completo» se titula igual que su programa: los tests buscan por rol y nombre accesible.
- La etiqueta del botón avanza a «Guardar y seguir: pasar a X», para contener el texto visible.
- Verificación manual: foco en web del catálogo anidado sobre `ModalRutinas` (INC-015).
- El cierre del último ejercicio reutiliza el cierre existente de `manejarTerminarLiveMode`; no se añade un tercer uso de `fechaEnTira`.
- Se implementa después de 096 y 097.
- Tras re-revisión (aprobado): el autoguardado no persiste un borrador de rutina sin ninguna serie escrita salvo el que escribe `avanzarRutina` para reanudar en el índice correcto.
