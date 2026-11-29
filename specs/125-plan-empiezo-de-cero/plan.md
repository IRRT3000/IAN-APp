# Plan de la Spec 125

Va después de la 124. Se apoya en las rutinas y plantillas de la 101 y en el «Objetivo de hoy» de la 083. Si la 123 ya está, el plan «Caminar y movilidad» se ofrece primero cuando Entreno está desmarcado (es un detalle opcional).

## Pasos
1. **Catálogo.** Se añaden 7 ejercicios a `src/constants/catalogoEjercicios.js`, con ids nuevos (`base-casa-1` … `base-casa-7`), `grupoMuscular` adecuado (Pierna, Pecho, Core u Hombro) e `implemento: 'Corporal'`. No llevan imagen: se comprueba que `MiniaturaEjercicio` cae en el icono. Hay que revisar los tests de catálogo de las specs 112 y 113 (nombres en inglés, duplicados y número total de ejercicios) y actualizar el recuento si algún test lo fija.
2. **Contenido** (`src/constants/planesCero.js`, nuevo):
   - `PLANES_CERO = [{ id: 'cero-casa' | 'cero-gimnasio' | 'cero-caminar', titulo, paraQuien, duracion: '6 semanas · 3 días por semana', material, semanas: 6, sesiones: { A: [{ idCatalogo, segundos?: true }], B: [...] }, caminata?: { minutosPorSemana: [10, 10, 15, 15, 20, 20] } }]`.
   - `PROGRESION = [{ desde: 1, series: 2, reps: 10, segundos: 20 }, { desde: 3, series: 3, reps: 10, segundos: 30 }, { desde: 5, series: 3, reps: 12, segundos: 40 }]`.
   - En casa, las semanas 1 y 2 usan «Flexiones en la pared» y de la 3 en adelante «Flexiones con rodillas apoyadas»: los ejercicios de la sesión pueden variar por semana con `{ idCatalogo, desdeSemana, hastaSemana }`.
   - Contenido de las sesiones:
     - **Casa A:** sentadilla con peso corporal, flexiones, puente de glúteo y plancha.
     - **Casa B:** sentadilla con peso corporal, cuadrupedia, abdominales cortos y plancha lateral.
     - **Gimnasio A:** prensa, press en máquina, jalón al pecho y plancha.
     - **Gimnasio B:** prensa, remo en máquina, press de hombros en máquina y plancha.
     - **Caminar y movilidad:** una sola sesión, que se repite: silla, talones, círculos de hombros y cuadrupedia.
   - Los ids reales se buscan con `grep` en el catálogo.
3. **Pasos escritos** (`src/constants/pasosEjercicio.js`, nuevo). Es un mapa `idCatalogo → { pasos: [3–4 frases], seguridad }` para cada ejercicio de los planes. Se escriben en frases cortas, en tú, sin jerga. Por ejemplo, para la silla: «Siéntate en el borde de una silla firme», «Cruza los brazos sobre el pecho», «Levántate despacio empujando con los pies», «Vuelve a sentarte con control». Seguridad: «Usa una silla que no se mueva; si te mareas, para».
4. **Lógica pura** (`src/utils/planCero.js`, nuevo):
   - `semanaDelPlan(inicio, hoy)` devuelve `1 + floor(diasEntre(inicio, hoy) / 7)`, o `'terminado'` si pasa de 6. Usa `diasEntre` de `tendenciaPeso.js`, con fechas locales.
   - `sesionQueToca(plan, sesionesHechas)` devuelve `'A'` o `'B'` según si `sesionesHechas` es par o impar. En «caminar» siempre es `'A'`.
   - `rutinaDelDia(plan, { semana, sesionesHechas })` devuelve una rutina con la forma de la 101: `{ id: 'cero-casa-A-s3', nombre: 'Casa · Sesión A · Semana 3', ejercicios }`. Cada ejercicio sale del catálogo, con `series` y `repeticiones` de la progresión, y los que son de segundos llevan `repeticiones = segundos`. Pasa `esRutinaValida`.
   - `minutosCaminata(plan, semana)`.
   - `esEstadoPlanValido(e)`.
5. **Segundos en la sesión en vivo.** La plancha se anota como reps = segundos. Para que se entienda, el ejercicio de rutina lleva `segundos: true`, que `copiarEjercicioRutina` y `sanearRutinaEnCurso` copian solo si es `true` (con un spread condicional, como `superserie` en la 121). LiveModeModal muestra la cabecera «SEG» en lugar de «REPS» cuando `itemRutina?.segundos`. `esEjercicioRutinaValido` acepta `segundos` booleano o ausente.
6. **Estado** (`src/services/planCero.js`, nuevo):
   - Clave: `@fitness_tracker_plan_cero_v1`, con el valor `{ planId, inicio, sesionesHechas, ultimaFecha }`.
   - Funciones:
     - `cargarPlanCero()`, tolerante con datos dañados.
     - `empezarPlanCero(planId, hoy)`.
     - `dejarPlanCero()`.
     - `marcarSesionHecha(hoy)`: suma una sesión solo si `ultimaFecha !== hoy`.
   - Respaldo: va en `CLAVES_EXACTAS` con su `forma` (`esEstadoPlanValido`), con el patrón de `OMITIR_SI_INVALIDO` de la 114, para que un estado no válido se omita sin dañar el resto del respaldo. «Borrar todo» lo cubre por el prefijo.
7. **Interfaz:**
   - `ModalRutinas.jsx`: sección nueva «Empiezo de cero», por encima de «Plantillas» (cerca de la línea 272). Tiene 3 tarjetas `TarjetaPlanCero` (nueva) con su título, para quién es, la duración, el material y el botón «Empezar plan». El aviso usa `mostrarAlerta` con dos botones.
   - Si ya hay un plan activo, la tarjeta de ese plan dice «En curso» y las otras ofrecen «Cambiar a este plan», que también pide confirmación.
   - `EntrenamientosView.jsx`: con un plan activo, una tarjeta `TarjetaPlanActivo` arriba de la lista del día. Muestra la semana y la sesión que toca, y los botones «Empezar sesión», «Cómo va» y «Dejar el plan».
     - «Cómo va» abre una hoja pequeña con las sesiones hechas, las semanas que faltan y la progresión.
     - «Empezar sesión» llama a `empezarRutina(rutinaDelDia(...))`. En el plan de caminar, antes llama a `abrirCardio(null, 'caminar')`, con los minutos ya puestos (prop nueva `minutosIniciales` en `ModalCardio`). Al cerrar ese modal, ya sea guardando o cancelando, arranca la movilidad.
   - Marcar la sesión como hecha: en `manejarTerminarLiveMode` / `avanzarRutina` (`EntrenamientosView.jsx` en torno a las líneas 519 y 616), cuando la rutina en curso tiene un id que empieza por `cero-` y se termina el último ejercicio, se llama a `marcarSesionHecha(fecha)` y se refresca la tarjeta.
   - Plan terminado: la tarjeta muestra «¡Terminaste el plan!» con los botones «Ver plantillas» (abre `ModalRutinas`) y «Repetir el plan» (vuelve a empezar con fecha de hoy).
8. **Cómo se hace** (`src/components/entrenamientos/HojaComoSeHace.jsx`, nuevo):
   - Usa `ModalAccesible` con `cerrarConEscape`. Muestra la imagen de `obtenerImagenEjercicio` con `accessibilityLabel` «Imagen: <nombre>», o el icono si no hay imagen. Debajo, una lista numerada (`role="list"` en web) con los pasos y la nota de seguridad.
   - Se abre con un botón «Cómo se hace» en LiveModeModal, junto a la nota del ejercicio en `extrasEjercicio`, solo si el ejercicio tiene pasos. También se abre desde cada fila del detalle de la rutina en `TarjetaRutina` / `ModalRutinas`.
9. **Tests:**
   - `spec125Plan.test.js`: contenido, progresión, semanas y segundos.
   - `spec125Estado.test.js`: servicio y respaldo.
   - `spec125UI.test.js`: ModalRutinas, la tarjeta activa, el cardio antes de la movilidad y la hoja.
   - Se actualizan los tests del catálogo si fijan el número total.
10. **Playwright y video** a 390 px.

## Riesgos
- **Contenido del plan.** La progresión es prudente y lleva el aviso. ian puede revisar los ejercicios y los textos en el video.
- **Encadenar cardio y rutina en «Caminar y movilidad».** Se usa el modal de cardio que ya existe y, al cerrarlo, se arranca la rutina. Hay un test del orden y del caso en que se cancela el cardio.
- **Catálogo y Spec 113.** Los nombres nuevos deben pasar el test de palabras en inglés.

## Ajustes tras la revisión (mandan sobre lo anterior)
Revisión del 2026-11-29: CAMBIOS_REQUERIDOS, con 3 bloqueantes. Los tres quedan resueltos aquí y también se aplican los menores.

**B1. Test de imágenes.** `__tests__/imagenesEjercicios.test.js` (líneas 15, 48-52, 60, 70 y 99) compara las imágenes con todo el catálogo. Se cambia para que compare con `idsConImagen`, que son los ids del catálogo menos los `base-casa-*`. Así `TOTAL_EJERCICIOS = 100` y la regla de «100 WebP» se mantienen.
- `INDICE_NOMBRE_A_ID` (`imagenesEjercicios.js:116`) se construye solo con los ejercicios que tienen imagen, o el test pasa a esperar `catálogo.length`. Se elige lo primero, porque un nombre sin imagen no debe indexarse.
- Se añade un test: los 7 `base-casa-*` devuelven `null` y `MiniaturaEjercicio` muestra el icono.

**B2. Forma de la rutina.** `rutinaDelDia` devuelve también `creadoEn: 0` y `actualizadoEn: 0`, igual que `plantillasRutina.js`. Los nombres de ejercicio tienen como mucho 40 caracteres; hay un test.

**B3. Objetivo de hoy en los ejercicios del plan.** Regla para cuando `itemRutina` pertenece al plan activo (lleva el campo `plan: true`, que `rutinaDelDia` pone y que `copiarEjercicioRutina` y `sanearRutinaEnCurso` copian solo si es `true`):
- **Filas rellenas.** Al abrir el ejercicio, se preparan tantas filas como `series` tenga el plan esa semana. Cada fila trae las `repeticiones` (o los segundos) del plan como valor, no solo como placeholder. En el gimnasio, el peso es el de la última vez para ese ejercicio, si lo hay; si no, queda vacío, con la guía del peso del RF-2 debajo de la tabla. Así «las repeticiones ya puestas» se cumple de verdad.
- **«Repetir la última vez» y «Usar objetivo».** No se muestran en los ejercicios del plan. La única excepción es el gimnasio: si `objetivoDeHoy` devuelve `tipo: 'peso'` (completaste 12 en todas las series), sale un aviso con el botón «Subir a 62,5 kg». Ese botón cambia solo el peso de las filas y deja las series y las reps del plan.
- **Segundos** (`segundos: true`):
  - Sin objetivo ni aviso de peso.
  - La cabecera dice «SEG».
  - El placeholder dice «seg».
  - Los `accessibilityLabel` de los campos dicen «Segundos de la serie 2».
  - `textoSeriesRutina` muestra «3 × 40 s».
  - El estancamiento no aplica, porque `objetivoSerie.js:53` ya devuelve `null` sin peso.
- **Tests:**
  - Semana 3 en casa: 3 filas con 10 ya puestas, aunque la última vez fueran 2 × 10.
  - Gimnasio con 12 en todas las series la vez anterior: aparece «Subir a…», y al pulsarlo cambia solo el peso.
  - Plancha: sale «SEG» y no hay objetivo.

**Menores**
- **Respaldo del estado.** La clave va en `CLAVES_EXACTAS` con `forma: esObjeto` y `OMITIR_SI_INVALIDO[clave] = esEstadoPlanValido`, el patrón de la meta de estudio de la 114 (`respaldo.js:89-96`). La 114 es un requisito previo.
- **Validación del estado.** `esEstadoPlanValido` exige `esFechaValida(inicio)`, que `planId` esté en `PLANES_CERO`, `sesionesHechas` entero ≥ 0 y `ultimaFecha` igual a `null` o a una fecha válida.
- **Semana.** `semanaDelPlan` acota a 1 si `hoy < inicio`.
- **Contar una sesión.** `marcarSesionHecha(fecha)` usa la fecha de consolidación de la sesión (`EntrenamientosView.jsx:601`). Solo cuenta si el id de la rutina en curso coincide con el de `rutinaDelDia` del plan activo, y no hace nada si no hay plan. Saltar el último ejercicio no cuenta como sesión: se documenta.
- **Cardio antes de la movilidad.** Se usa un ref, `movilidadPendienteRef`, que se consume una sola vez dentro de `cerrarCardio` (`:434`) y se limpia. `abrirCardio(registro, actividadInicial, minutosIniciales)` y `formularioCardioInicial(registro, actividadInicial, minutosIniciales)` (`cardio.js:162`) incluyen los minutos en `inicial`, así que no salta el aviso de descartar cambios. Test del orden y del caso cancelado.
- **Refrescar la tarjeta.** `ModalRutinas` recibe `onPlanCambiado`, y EntrenamientosView vuelve a cargar el estado del plan. Tras «Entendido, empezar», el modal se cierra y la tarjeta del plan activo aparece.
- **Press del gimnasio.** El «press en máquina» es el de `:101` («sentado»). La spec dice «máquinas» y quita «mancuernas».
- **«Cómo se hace».**
  - `HojaComoSeHace` pone `role="list"` y `listitem` con la prop `role` (INC-035).
  - El botón lleva la etiqueta «Cómo se hace: <ejercicio>».
  - Todos los textos usan el `Texto` de base.
- **Tests y tareas.** `spec125Plan.test.js` comprueba que cada ejercicio de los planes tenga entre 3 y 4 pasos y su nota de seguridad. La tarea 9 incluye TROUBLESHOOTING.
- **Re-revisión (PLAN_APROBADO), menores para la implementación:**
  1. En `imagenesEjercicios.test.js`, filtrar por `idsConImagen` también el bucle de `:93-97` y la línea `:59`.
  2. «Subir a X kg» se pinta con su propia condición (`itemRutina?.plan && objetivo?.tipo === 'peso'`), fuera de `TarjetaUltimaSesion` y de `mostrarUltima`.
  3. El peso de la última vez se lee dentro del efecto que crea las filas (`LiveModeModal.jsx:226-255`) con un ref, `ultimaSesionRef`. No se añade a las dependencias, para que no se reinicien las filas.
  4. Descanso: como las filas del plan nacen completas, el descanso arranca al marcar «hecha» (Spec 120). Por eso la 125 va después de la 120. Se documenta así en la tarjeta del plan: «Marca cada serie como hecha para empezar el descanso».
  5. Las filas ya rellenas se guardan tal cual, aunque no se marquen como hechas. Va igual que la regla de la 120 («guardar no depende de la casilla»). Se documenta. Quien no haga una serie la borra con «Más opciones», de la 121.
