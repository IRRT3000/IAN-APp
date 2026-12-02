# Plan 246
1. `src/utils/rutinas.js`:
   - `fichaDeRondaAnterior(lista, { ejercicio, implemento, fecha, desde })` devuelve la ficha más reciente (mayor `creadoEn`) que no sea cardio, con la misma fecha, `normalizarNombre` igual, el mismo implemento y `creadoEn >= desde`. Si no hay o `desde` no es un número, devuelve null.
   - `unirSeriesRonda(previas, nuevas)` devuelve `[...previas, ...nuevas con serie = previas.length + i + 1]`, todo en copias.
2. `EntrenamientosView.manejarTerminarLiveMode` (solo alta, no edición): `paso = rutinaEnCurso?.ejercicios?.[indice]`. Si `paso.grupo !== undefined && paso.ronda > 1`, se busca la ficha en `antes` con `desde: rutinaEnCurso.iniciadaEn`. Con ficha, `actualizarEntrenamiento(ficha.id, unirSeriesRonda(...))`; sin ficha, `guardarEntrenamiento` como hoy. `comprobarRecord` no cambia.
3. `rutinaConHecho`: con ficha unida, se pasa `null` como lista para que `hechos` sume solo las series nuevas (el `datosEjercicio`).
4. Tests de CA-1 a CA-4 (funciones puras y un montaje si es viable) y revisar los tests de la 121 (CA-5) que cuenten registros.

Cambios tras la revisión del plan (BLOQUEANTE: la 238 adelanta `iniciadaEn`):
- `empezarRutina` guarda además `empezadaEn: Date.now()`, que la 238 no toca. `sanearRutinaEnCurso` lo conserva igual que `iniciadaEn`. La búsqueda usa `desde: rutinaEnCurso.empezadaEn`; las rutinas en curso de antes del cambio no lo tienen y crean ficha nueva (CA-4).
- La ficha se busca en la lista recién leída (`cargarEntrenamientos`), no en el estado.
- Si `actualizarEntrenamiento` falla, se usa `guardarEntrenamiento`.
- Se actualiza el test de la 121 (CA-5): 2 fichas, Remo con 3 series y Curl con 4. Se añade un test con una pausa de más de 15 min.
