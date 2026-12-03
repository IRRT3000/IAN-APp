# Plan Spec 271

Archivos grandes (más de 500 líneas): `LiveModeModal.jsx`, `EntrenamientosView.jsx`, `storage.js` y `gemini.js` NO se leen completos; esta spec solo toca `EntrenamientosView.jsx` en una línea. `ModalProgresoEjercicio.jsx` tiene 475 líneas: se añaden unas 6, y la tarjeta va en un componente aparte para no pasar de 500.

## 1. Regla pura (CA-1 a CA-10)
Archivo nuevo `src/utils/progresionSugerida.js`. Imports, todos ya existentes y puros:
- `seriesDeRegistro`, `normalizarNombre`, `resumirSeries` de `./progresoEjercicio` (`progresoEjercicio.js:85`, `:46`, `:104`).
- `detectarEstancamiento` de `./objetivoSerie` (`objetivoSerie.js:53`).
- `esEjercicioDeTiempo` de `./ejercicioDeTiempo` (`ejercicioDeTiempo.js:7`).
- `PESO_RARO_KG`, `REPS_RARAS`, `FACTOR_PESO_RARO`, `PESO_PREVIO_MIN_COMPARAR` de `./validacionSeries` (`validacionSeries.js:11-14`).
- `esMenorDeEdad` de `./metaNutricional` (`metaNutricional.js:121`) y `partesFechaISO` de `./validacionAlta` (`validacionAlta.js:35`).
- `esCardio` de `./cardio` y `esFechaValida` de `./dateUtilsLocal`.

Constantes exportadas: `SESIONES_MINIMAS = 3`, `SESIONES_PARA_SUBIR = 2`, `TOPE_SUBIDA = 0.05`, `FACTOR_DESCARGA = 0.9`, `PASO_SEGUNDOS = 5`, `TOPE_REPS_CARGA = 15`, `SEGUNDOS_MAX = 3600`, `PIE_PROGRESION = 'Si sientes dolor, para y consulta a un profesional.'`.

Funciones (todas exportadas para los tests; ninguna modifica sus entradas, todo con copias):
- `sesionesDeEjercicio(entrenamientos, nombre)`: filtra fuerza (`!esCardio`), fecha válida y `normalizarNombre` igual; agrupa por fecha en orden ascendente; cada sesión `{ fecha, implemento, series, asistida }` con `seriesDeRegistro(r)` y `asistida` si alguna serie completa del registro lo es (leer `r.seriesDetalle` con `asistida === true`). El implemento es el del último registro del día por `creadoEn`, como `ultimaSesionEjercicio` (`progresoEjercicio.js:236`).
- `limpiarSesiones(sesiones)` → `{ validas, ignoradas }`: quita las series del CA-9 y, después, las sesiones cuyo peso máximo pase de `FACTOR_PESO_RARO` × mediana de los máximos de las demás (si esa mediana ≥ `PESO_PREVIO_MIN_COMPARAR`). `ignoradas` cuenta sesiones quitadas enteras.
- `modoEjercicio(nombre, ultima)`: 'tiempo' | 'corporal' | 'carga' (regla 2 de la spec).
- `objetivoDeRutina(rutinas, nombre)`: primer ítem con el mismo `normalizarNombre` en `rutinas[i].ejercicios`; `{ series, repeticiones }` solo si `repeticiones` es entero > 0; si no, null.
- `incrementoProgresion(peso, implemento)`: regla 6. Devuelve 0 si no llega al mínimo.
- `redondearAbajo(peso, implemento)`: al múltiplo de 2,5 (1 en mancuerna) para la descarga.
- `tratarComoMenor(perfil, fechaReferencia)`: true si `perfil?.onboardingCompletado !== true`, si `partesFechaISO(perfil.fechaNacimiento)` es null o si `esMenorDeEdad(perfil, fechaReferencia)`. Se hace aquí y no con `perfilCompleto` (`utils/useMetaNutricionActiva.js:17`) para no importar un archivo de hooks desde un util puro.
- `decidirProgresion({ entrenamientos, nombre, rutinas = [], menor = true })`: regla 5. `menor` por defecto true (lo prudente si el llamador lo olvida). El estancamiento se mide con `detectarEstancamiento(validas.map((s) => ({ fecha: s.fecha, ...resumirSeries(s.series) })))`.
- `textoProgresion(decision)` (CA-11): textos fijos; números con `formatearPesoSerie` (`utils/formatoNumero`) y ` ` antes de «kg» y «s».

## 2. Tarjeta (CA-12, CA-13)
Archivo nuevo `src/components/entrenamientos/TarjetaProximaSesion.jsx`, props `{ nombre, entrenamientos, perfil }`:
- Lee las rutinas una vez al montar con `cargarRutinas()` (`services/rutinas.js:59`, nunca lanza: da `[]`), con la guarda `vigente` del efecto como `ModalProgresoEjercicio.jsx:110-118`. Mientras carga, decide con `rutinas = []` (el objetivo sin rutina); al llegar, recalcula.
- `decision = useMemo(() => decidirProgresion({ entrenamientos, nombre, rutinas, menor: tratarComoMenor(perfil) }))` y `textoProgresion(decision)`.
- Marcado: `View` con `testID="tarjeta-proxima-sesion"`, encabezado «Mi próxima sesión» (`accessibilityRole="header"`, `aria-level={3}`), etiqueta «Sugerencia», título (`T.headline` o el estilo de título de tarjeta que ya use `ExplicacionProgreso`), porqué (`T.callout`, `textSecondary`), nota de menores si `decision.motivo.limitadoPorEdad` y el pie (`T.caption`, `textMuted`). Estilo de caja igual que `ExplicacionProgreso.jsx:104-109` (`surfaceElevated`, `radii.md`, `spacing.ms`). Sin colores ni tamaños sueltos.
- Importa el texto de `../base/Texto` (regla de accesibilidad del proyecto).

`src/components/entrenamientos/ModalProgresoEjercicio.jsx`:
- Prop nueva opcional `perfil = null` en la firma (líneas 79-87).
- Tras el bloque condicional de la gráfica (cierra justo antes de `<Text style={styles.etiquetaSeccion}>Sesiones</Text>`, línea 314), `<TarjetaProximaSesion nombre={nombreEjercicio} entrenamientos={entrenamientos} perfil={perfil} />`. Va dentro de la rama con historial (líneas 220-350), así que con historial vacío no sale.

`src/components/EntrenamientosView.jsx:1337-1353`: pasar `perfil={perfilUsuario}` (la prop ya existe en la vista, línea 249).

## 3. Tests
`__tests__/spec271.test.js` (lógica pura, sin render salvo el CA-12):
- Ayudante local `reg(fecha, series, { implemento = 'Barra', ejercicio = 'Press banca', creadoEn })` que arma registros como los guarda la app (`seriesDetalle` con `peso` y `repeticiones`).
- Un caso por criterio: CA-2 (2 sesiones), CA-3 (80 → 82,5; 40 → 42; 9 kg barra → subirReps; mancuerna 20 → 21 y 8 → subirReps), CA-4 (8, 8, 6 → repetir con serie 3; solo última completada → 9/8/8; tope 15), CA-5 (estancamiento de 4 sesiones → 70; bajando 3 veces; mancuerna 20 → 18; gana a subir), CA-6 (dominadas), CA-7 (plancha en segundos y por nombre), CA-8 (16 años, 18 justos con fecha fija, sin fecha, sin alta), CA-9 (800 kg, 150 reps, sesión de 200 kg entre las de 80, calentamientos y cardio fuera), CA-10 (rutina 4 × 10).
- Inmutabilidad: `Object.freeze` profundo de las entradas y la misma salida.
- CA-11: textos exactos con `\s` en las regex (INC-041: RNTL normaliza U+00A0) y que ninguno contenga «1RM», «lesi», «medic» ni «suplement».
- CA-12 y CA-13: render de `ModalProgresoEjercicio` (con `test-utils/setupComponentes`) con 3 sesiones de press banca y un perfil adulto: sale «Mi próxima sesión», «Sugerencia», «Próxima vez: 82,5 kg × 8, 8, 8» y el pie; espiar `AsyncStorage.setItem` con `mockClear` (no `spyOn` + `mockRestore`, INC-026) y comprobar 0 escrituras; el mock de Gemini no se llama. Con historial vacío no sale la tarjeta.
- Al final, `npm run gate` una vez.

## Impacto en el resto de la app
| Qué se toca | Quién más lo usa (grep) | Qué podría romperse | Cómo se protege |
|---|---|---|---|
| `utils/progresionSugerida.js` (nuevo) | Nadie | — | Archivo nuevo; solo lo importa la tarjeta. |
| `TarjetaProximaSesion.jsx` (nuevo) | Nadie | — | Archivo nuevo. |
| `seriesDeRegistro`, `resumirSeries`, `normalizarNombre` (`progresoEjercicio.js`) | Récords, gráfica, Live Mode («lo de la última vez»), análisis de sesión, «Explicar mi progreso», informe | Nada: solo se llaman, no se cambian | Sin edición del archivo. `indexarHistoriales` y su caché por arreglo (`progresoEjercicio.js:125`) no se usan, para no compartir caché. |
| `detectarEstancamiento` (`objetivoSerie.js:53`) | Live Mode (aviso de estancamiento), Inicio (`ejercicioEstancado`) | Nada: solo se llama | Sin edición. |
| `esMenorDeEdad`, `partesFechaISO` | Metas de nutrición y alta | Nada: solo se llaman | Sin edición. |
| Constantes de `validacionSeries.js` | El «¿Seguro?» de Live Mode | Nada | Solo se importan. |
| `cargarRutinas` (`services/rutinas.js:59`) | Editor y pantalla de rutinas, Entrenos | Nada: solo lee | Sin escritura ni cambios en la clave `@fitness_tracker_rutinas_v1`. |
| `ModalProgresoEjercicio.jsx` (prop nueva y tarjeta) | `EntrenamientosView` y los tests `notaEnProgreso`, `heatmapV2`, `spec260`, `spec114PequenosPedidos`, `spec124Modal`, `spec124IA`, `spec151Records`, `spec112LenguajeClaroUI`, `spec268`, `progresoEjercicioUI` | Tests que buscan textos con `getByText` exacto o cuentan botones podrían ver la tarjeta nueva; «Explicar mi progreso» y su caché no cambian | La prop `perfil` es opcional (sin ella la regla trata a la persona como menor: nunca «subir peso»). La tarjeta va en un archivo aparte y se añade sin mover nada existente. Antes de tocar el modal, correr esos 10 tests para fijar el estado verde; si alguno choca por un texto repetido, se ajusta solo esa consulta y se anota en `tasks.md`. |
| `EntrenamientosView.jsx:1337-1353` | App | Nada | Una prop más; no cambia la lógica de la vista. |
| Snapshots | `caracterizacionCambioFisico`, `caracterizacionOnboarding`, `humoComponentes` | No incluyen Entrenos ni el modal de progreso (grep) | No se regeneran. |
| Guardas estáticas | `mensajesHonestos` (sin «(s)»), `sinRachas` (sin «racha» ni «días seguidos», también en comentarios), `spec165` (tamaños y pesos de letra de `TOKENS`), `accesibilidadEstatica` (sin `accessibilityState`), `spec108Nombres` | Textos o estilos nuevos de la tarjeta | Textos con `plural`/`conNumero` cuando haga falta, sin la palabra «seguidas» junto a «días», estilos solo de `TOKENS.typography`. Se comprueban en el `gate`. |
| Respaldo | — | — | No hay claves nuevas. |

## Riesgos
- **Dos voces en la misma pantalla.** El consejo de «Explicar mi progreso» (Spec 268) y «Subir a X kg» de Live Mode (Spec 083: 12 repeticiones) pueden no coincidir con la tarjeta. Se acepta en esta spec y se anota en `tasks.md` para que Ian decida si unificarlos más adelante.
- **Edad desconocida.** Quien saltó el alta nunca verá «subir peso». Es la opción prudente; Ian puede cambiarla.
- **Objetivo sin rutina.** Se infiere de la primera serie de la última sesión; una sesión con pirámide (8, 6, 4) cuenta como no completada y sugiere repetir. Es conservador.
- **Ejercicios en varias rutinas con objetivos distintos:** se usa la primera de la lista. Se documenta en el código.
- La tarjeta suma alto al modal; comprobar a 320 px y con «Más grande» que no se corta (INC-036).

## Correcciones tras la revisión

- **BLOQUEANTE (definición de descarga por peso bajando):** una sola definición en regla, CA-5 y test: hay descarga por bajada cuando hay **4 sesiones válidas o más** y el peso máximo de las **4 últimas baja estrictamente** de una a la siguiente (3 bajadas seguidas). Con 3 sesiones nunca hay descarga por bajada. spec.md (regla 5 y CA-5) se alinea con esto al implementar; test con 4 sesiones bajando (descarga), 3 sesiones bajando (no descarga) y 4 con un empate (no descarga).
- `asistida` se lee con `seriesCompletasDeRegistro(r).some((s) => s.asistida === true)` (progresoEjercicio.js:62).
- `objetivoDeRutina`: si `series` de la rutina no es un entero > 0, se usan las series de la última sesión. Test añadido junto al de `repeticiones` ausente (CA-10).
- Test de integración: abrir «Ver progreso» desde `EntrenamientosView` con un perfil adulto completo y comprobar que puede salir «subir peso» (la prop `perfil` llega); ampliar `progresoEjercicioUI` o `spec151Records`.
- `spec271` comprueba la convivencia con la tarjeta renderizada: siguen «Explicar mi progreso», las fichas de récord y «Sesiones».
- CA-14: «los tests existentes no cambian, salvo una query que choque por texto repetido, anotada en tasks.md».
- Corrida previa en verde que incluye además `spec126Arreglos`, `cardio` y `cardioUI`.
- El test de «18 años justos» pasa la fecha de referencia explícita.
