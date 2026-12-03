# Plan Spec 273

Parte de las 271 y 272 implementadas. Archivos grandes: `LiveModeModal.jsx` (2190 líneas) y `EntrenamientosView.jsx` (1484) solo con grep y rangos. Todo lo que se pueda va en archivos nuevos; en Live Mode solo entran una prop opcional, una rama del efecto de preparación, un estado y dos condiciones, todos inactivos con `sugerencia = null`.

## 1. Guardado de la sugerencia (CA-1)
Archivo nuevo `src/services/progresionPendiente.js`:
- `STORAGE_KEY_PROGRESION_PENDIENTE = '@fitness_tracker_progresion_pendiente_v1'`, `MAX_PENDIENTES = 20`.
- Cola propia (`encolar`, el mismo patrón de `services/explicacionProgreso.js:24-31`) y `obtenerGeneracionDatos`/`esGeneracionActual` de `utils/generacionDatos` antes de escribir.
- Clave del mapa: `nombreParaClave(nombre)` (`utils/explicacionProgreso.js:41`).
- `esPendienteValida(entrada)`: forma del CA-1, con los topes de `utils/entradaNumerica.js` (`PESO_SERIE_MAX` 1000, `REPS_MAX` 200, `MAX_SERIES` 20) y 3600 s.
- `cargarProgresionesPendientes()`, `guardarProgresionPendiente(nombre, decision)` (copia `{ basadaEn, tipo, modo, series, creadoEn: Date.now() }`, objeto nuevo `{ ...actual, [clave]: entrada }`, poda a 20 por `creadoEn`) y `quitarProgresionPendiente(nombre)` (objeto nuevo sin esa clave). Lanzan si falla la escritura (regla del proyecto: los guardados lanzan).

`src/utils/progresionSugerida.js` (271): añadir `sugerenciaVigente(pendientes, nombre, ultimaSesion)` (CA-2) y `textoSeriesSugerencia(entrada)` («82,5 kg × 8, 8, 8», «11, 11, 10 repeticiones», «45, 45, 45 s»), que reutiliza el formato de `textoProgresion`. Las funciones de la 271 no cambian.

No se toca `services/respaldo.js`: la clave no está en `CLAVES_EXACTAS` ni en `CLAVES_POR_PREFIJO` (`respaldo.js:192-206`), así que no viaja. «Borrar todo» ya la quita por el prefijo `@fitness_tracker_` (`borrarTodo.js:88`).

## 2. Botón en la tarjeta (CA-3)
`src/components/entrenamientos/TarjetaProximaSesion.jsx`:
- Lee `cargarProgresionesPendientes()` al montar (efecto con guarda `vigente`) y calcula `guardada = sugerenciaVigente(pendientes, nombre, { fecha: decision.basadaEn })`.
- Con decisión ≠ `pocosDatos`: sin guardada, `Boton` `variante="secundario"` «Usar en mi próxima sesión» (icono Feather `log-in` o `play`); con guardada, la línea «Lista para tu próxima sesión» y un `Boton` `variante="fantasma"` «Quitar» (`base/Boton.jsx:28`). Candado con `useRef` ante doble toque; `mostrarAlerta` si falla.
- Prop opcional nueva `onSugerenciaCambiada` que la tarjeta llama tras guardar o quitar; `ModalProgresoEjercicio` la pasa desde una prop opcional del mismo nombre.

## 3. Qué recibe Live Mode (CA-9)
`src/components/EntrenamientosView.jsx`:
- Estado `const [pendientes, setPendientes] = useState({})` y una función `recargarPendientes` que llama a `cargarProgresionesPendientes()` con guarda de montaje. Se llama en un efecto al montar y desde `onSugerenciaCambiada` del modal de progreso (línea 1337-1353), y al cerrar el modal (`onCerrar`, línea 1343). Nunca con Live Mode abierto.
- Junto a `ultimaSesion` (líneas 526-529): `const sugerencia = useMemo(() => (!registroEditando && (!esFechaValida(fechaRegistro) || fechaRegistro === hoyDinamico) && !enPasoSuperserie ? sugerenciaVigente(pendientes, nombreActivo, ultimaSesion) : null), [...])`.
- `<LiveModeModal … sugerencia={registroEditando ? null : sugerencia} />` (líneas 1321-1334).

## 4. Live Mode (CA-4 a CA-8, CA-10)
`src/components/LiveModeModal.jsx`:
- Firma (líneas 120-134): `sugerencia = null`.
- Ref `sugerenciaRef` con el mismo patrón que `ultimaVistaRef` (líneas 319-322), declarado antes del efecto de preparación para que esté al día (comentario de la Spec 125 en la línea 317).
- Estado `const [sugerenciaCargada, setSugerenciaCargada] = useState(false)`.
- Efecto de preparación (líneas 324-428): rama nueva después de la del borrador (líneas 362-369) y antes de la de `itemRutina` (línea 370): `else if (sugerenciaRef.current && itemRutina?.plan !== true && itemRutina?.grupo === undefined)`. Crea las filas con `filasDeSugerencia(sugerencia)` (función pura nueva en `utils/progresionSugerida.js`: `{ serie, peso: modo === 'carga' ? pesoATexto(peso) : '', repeticiones: String(…), segundos?, copiaAuto: true }`), `filasPlanRef.current = filas` (así «Saltar ejercicio» no pregunta por filas que puso la app, como en la Spec 125) y `setSugerenciaCargada(true)`. En las demás ramas, `setSugerenciaCargada(false)`. Las dependencias del efecto (línea 428) no cambian: la sugerencia se lee por el ref.
- `avisoSubirPeso` (línea 718): añadir `&& !sugerenciaCargada`.
- Componente nuevo `src/components/entrenamientos/AvisoSugerencia.jsx` (props `texto`, `onUsarUltimaVez`; caja con tokens, `Boton` secundario «Usar lo de la última vez»). Se pinta justo antes de la tabla de series (comentario de la línea 1434) solo con `sugerenciaCargada && Boolean(ultimaVista?.seriesTodas?.length)`; sin última vez, solo el texto.
- `usarUltimaVez = () => { repetirUltimaSesion(); setSugerenciaCargada(false); }` (CA-7). `repetirUltimaSesion` (línea 671) no cambia.
- Guardado (`terminarSesion`, línea 1101): justo antes de `avisoCopiasAlGuardar` (línea 1158), solo si `sugerenciaCargada` y `todasSugerenciaSinTocar(seriesVisibles)` (pura nueva: todas las filas con `esCopiaSinTocar`, `utils/copiaSerie.js:22`), `mostrarAlerta('¿Hiciste la sugerencia tal cual?', …)` con «Cancelar» (suelta `guardandoRef` y persiste el borrador, igual que la rama de copias, líneas 1162-1168) y «Sí, guardar» (`seguirTrasCopias(preparadas.series)`, línea 1181). Sin `sugerenciaCargada`, el flujo es el de hoy.
- Borrador (CA-10): la rama del borrador va antes que la nueva, así que reanudar no carga la sugerencia.

## 5. Tests
`__tests__/spec273.test.js`:
- Caracterización antes de tocar Live Mode: un test que renderiza `LiveModeModal` sin `sugerencia` en tres casos (sin rutina con última vez, rutina normal con última vez, plan) y fija las filas y textos que salen hoy; se escribe y se pasa ANTES del cambio y debe seguir igual después (CA-4).
- CA-1: guardar, leer, quitar, poda a 20, entradas malas fuera, JSON dañado → `{}`, generación avanzada → no escribe, `esClavePermitida` false.
- CA-2: vigente con la misma fecha; null con otra fecha, otro nombre o series malas.
- CA-3: render de la tarjeta: botón → «Lista para tu próxima sesión» → «Quitar» → botón; doble toque = una escritura; fallo → `mostrarAlerta`.
- CA-5 y CA-6: `LiveModeModal` con `sugerencia` de press banca (82,5 × 8 × 3): tres filas «82,5»/«8», aviso con el texto exacto, sin «Subir a…»; plancha en segundos; dominadas sin peso; en rutina normal con 4 series en el ítem salen 3 filas; con `plan: true` o en superserie, las filas de hoy.
- CA-7: «Usar lo de la última vez» deja las filas de la última vez y quita el aviso.
- CA-8: guardar sin tocar → «¿Hiciste la sugerencia tal cual?»; «Cancelar» no llama a `onTerminarEjercicio`; «Sí, guardar» sí. Editar la primera fila y guardar → la pregunta de copias de siempre. Sin sugerencia, ninguna pregunta nueva.
- CA-9: render de `EntrenamientosView` (como `rutinaLiveMode.test.js`) con una pendiente vigente: Live Mode recibe las filas; con un registro de hoy del ejercicio, no.
- CA-10: con `draftInicial` con series, las filas son las del borrador.
- Al final, `npm run gate` una vez.

## Impacto en el resto de la app
| Qué se toca | Quién más lo usa (grep) | Qué podría romperse | Cómo se protege |
|---|---|---|---|
| `services/progresionPendiente.js`, `AvisoSugerencia.jsx` (nuevos) | Nadie | — | Archivos nuevos. |
| `utils/progresionSugerida.js` (271) | `TarjetaProximaSesion`, `spec271`, `spec272` | La regla de la 271 | Solo se añaden funciones; `decidirProgresion` y `textoProgresion` no cambian. `spec271` se corre antes y después. |
| `LiveModeModal.jsx` | `EntrenamientosView`, `App.js` y 43 suites (entre ellas `rutinaLiveMode`, `spec261`, `spec134ArreglosEntrenos`, `spec120SeriesRapidas`, `objetivoSerie`, `entrenosV2`, `spec171GuardadoFiable`, `spec199SerieVisible`, `spec126Arreglos`, `diasPasados`) | «Lo de la última vez» (filas de rutina, `TarjetaUltimaSesion`, «Repetir»), «Usar objetivo» y «Subir a X kg», el borrador, «Saltar ejercicio», récords al guardar | Prop opcional con valor por defecto null y todas las ramas nuevas detrás de `sugerenciaRef.current` o `sugerenciaCargada`; sin sugerencia el código que corre es el mismo. Test de caracterización escrito antes del cambio. Las dependencias del efecto de preparación no cambian. Se corren las 43 suites (con `npm run gate`). |
| `repetirUltimaSesion`, `avisoCopiasAlGuardar`, `esCopiaSinTocar`, `seguirTrasCopias` | Live Mode y `copiaSerie` (Spec 134/191) | La pregunta de copias | Solo se llaman; ninguna cambia. La pregunta nueva va antes y solo con sugerencia. |
| Récords | `FranjaMetaCumplida`, `registroEsRecord` | Un récord por filas no hechas | Las filas no se guardan sin pasar por una pregunta (CA-8); el cálculo de récords no cambia. |
| `EntrenamientosView.jsx` (estado, `useMemo` y dos props) | App y las suites de Entrenos | «Lo de la última vez» (`fuenteLiveMode`, `ultimaSesion`) | No se cambian `fuenteLiveMode` ni `ultimaSesion`; solo se leen. `pendientes` empieza en `{}`, así que hasta cargar no hay sugerencia. |
| `TarjetaProximaSesion.jsx`, `ModalProgresoEjercicio.jsx` | Las suites del modal y `spec271`/`spec272` | Botones nuevos en el modal | Props nuevas opcionales; `spec271` y `spec272` se corren antes y después. |
| Rutinas guardadas | Editor y pantalla de rutinas | Que la sugerencia cambie la rutina | No se escribe en `@fitness_tracker_rutinas_v1`. |
| Caché de «Explicar mi progreso» | `ExplicacionProgreso` | — | No se toca. |
| Guardas estáticas | `mensajesHonestos`, `sinRachas`, `spec108Nombres`, `spec164UnaAccion` (un primario por pestaña), `spec157AreasToque`, `accesibilidadEstatica` | Un botón primario nuevo o un control pequeño | Los dos botones nuevos son secundarios y de 44 px como mínimo; nombres accesibles que empiezan por el texto visible. |
| Respaldo | — | — | Sin claves nuevas en el respaldo. |
| Snapshots | `caracterizacion*`, `humoComponentes` | No incluyen Live Mode ni Entrenos (grep) | No se regeneran. |

## Riesgos
- **Live Mode es el archivo más delicado** (2190 líneas, muchos efectos y refs). Por eso el cambio es mínimo y va detrás de la prop nueva, con caracterización previa. Si el revisor lo ve grande, se puede partir en 273a (guardado y botón de la tarjeta, sin Live Mode) y 273b (Live Mode).
- **Lint del compilador de React** (INC-046/047): `sugerenciaRef` se lee solo dentro del efecto y de manejadores, nunca en el render; `usarUltimaVez` se declara después de `repetirUltimaSesion`.
- **Barra inferior absoluta** (INC-017): el aviso va dentro del scroll, encima de la tabla, no entre el scroll y la barra. Comprobar en el emulador y en la web a 320 px y con pantalla baja (<700 px).
- **Sugerencia vieja:** si se guarda una sesión nueva, deja de valer por la fecha; las entradas viejas quedan hasta la poda (20). Es inofensivo.
- **Rutina con otro número de series:** la sugerencia manda; si alguien quiere el número de la rutina, puede quitar o añadir filas.

## Correcciones tras la revisión

**Partición.** Se implementa en dos etapas con commit propio dentro de esta spec: **273a** (servicio `progresionPendiente`, utils, botón «Usar en mi próxima sesión»/«Quitar» en la tarjeta y la prop en `EntrenamientosView`, sin tocar `LiveModeModal`) y **273b** (todo lo de `LiveModeModal`). 273b empieza solo con 273a en verde y con la caracterización ampliada en verde antes de editar Live Mode.

**BLOQUEANTE 1 (reanudar desde borrador).** Nuevo CA-12: si se reanuda un borrador cuyas filas del ejercicio son todas `esCopiaSinTocar` e iguales a `filasDeSugerencia(sugerencia)`, el aviso de sugerencia vuelve a verse y al terminar sale la pregunta «¿Hiciste la sugerencia tal cual?». Implementación: en la rama del borrador (LiveModeModal.jsx:362-369), en vez de `setSugerenciaCargada(false)` fijo, calcular si `sugerenciaRef.current` existe y las filas coinciden, y fijar el estado según eso. Sin cambiar el esquema del borrador. Test: abrir con sugerencia, Cancelar (persiste borrador), reabrir → aviso visible; Terminar → sale la pregunta.

**BLOQUEANTE 2 (`basadaEn` frente a la última sesión de Live Mode).** Nuevo CA-13: la tarjeta solo ofrece «Usar en mi próxima sesión» si `decision.basadaEn === ultimaSesionEjercicio(entrenamientos, nombre).fecha` (la misma fuente que usa Live Mode). Si no coinciden (la última sesión se descartó por atípica), la tarjeta muestra la sugerencia como texto, sin el botón, y una línea «Tu última sesión tiene datos raros: revísala para poder usar la sugerencia». `sugerenciaVigente` y la tarjeta usan la misma comparación. Test con la última sesión atípica.

**Menores aplicados.**
- Caracterización (antes de 273b) con `testID` y textos exactos: apertura sin rutina, con rutina y con «lo de la última vez»; rutina con «Subir a X kg» visible (línea 718); terminar con copias sin tocar (línea 1158, pregunta de la Spec 134); «Saltar ejercicio» sin tocar. Correr además `spec139Rutinas`, `spec134ArreglosEntrenos` y `spec261*` antes y después.
- Cada `setSugerenciaCargada` dentro de un efecto lleva el mismo `eslint-disable-next-line react-hooks/set-state-in-effect` que ya usa `setSeries` (línea 353).
- `usarUltimaVez`: poner `filasPlanRef.current = null` para que «Saltar» se comporte como hoy.
- Tarea 1 de 273a: comprobar contra el código ya hecho de la 271 que `basadaEn`, `modo`, `series` y `textoProgresion` tienen la forma que usan `esPendienteValida` y `textoSeriesSugerencia`.
- Impacto: se añaden los dos riesgos de arriba (reanudar desde borrador, última sesión atípica).
