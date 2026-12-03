# Plan Spec 280

`LiveModeModal.jsx` tiene 2349 líneas: solo grep y rangos. Los números de línea son los de hoy, antes de cualquier cambio.

## 1. Retomar con sugerencia (CA-1 a CA-3)
`src/components/LiveModeModal.jsx`:
- Estado nuevo junto a `ultimaVezDesdeSugerencia` (línea 349): `const [retomadoConSugerencia, setRetomadoConSugerencia] = useState(false);`, con comentario «Spec 280 (CA-1)».
- Efecto de las filas (líneas 368-458). Se declara `let retomado = false;` junto a `let conSugerencia = false;` (línea 375). En la rama del borrador, tras la línea 405: `if (!conSugerencia && sugerenciaUsable) { retomado = true; filasCargadasRef.current = filasDeSugerencia(sugerenciaUsable, { conPeso: ejercicioActivo?.implemento !== 'Corporal' }); }`. Junto a la línea 458: `setRetomadoConSugerencia(retomado);`.
- `volverASugerencia` (líneas 777-803): dentro de `cargar`, junto a `setUltimaVezDesdeSugerencia(false)` (línea 790), `setRetomadoConSugerencia(false);`. La pregunta ya sale porque `filasCambiadas(series, filasCargadasRef.current)` da true.
- Render (líneas 1575-1586): tercera rama antes del `: null`: `: retomadoConSugerencia && sugerencia ? (<AvisoSugerencia texto={\`Retomaste tus series. Tu sugerencia: ${textoSeriesSugerencia(sugerencia)}.\`} accion={{ texto: 'Volver a la sugerencia', icono: 'corner-up-left', onPress: volverASugerencia }} />)`.
- `usarUltimaVez` (líneas 759-775) no cambia: no se ofrece en este aviso.

## 2. Peso corporal vacío (CA-4)
`src/components/LiveModeModal.jsx`:
- `repetirUltimaSesion`, línea 739: `peso: corporal && !(Number(s.peso) > 0) ? '' : pesoATexto(s.peso),`.
- `usarObjetivo`, línea 858: la misma expresión.
- `corporal` es la constante de la línea 154 (implemento «Corporal»). `filasDeSugerencia` (Spec 275, CA-5) no se toca.

## 3. Doble toque al saltar (CA-5)
`src/components/LiveModeModal.jsx`:
- Constante de módulo junto a `MARCADOR_MI_PESO` (línea 108): `const ESPERA_TRAS_SALTAR_MS = 600;` y ref `const saltoRecienteRef = useRef(0);` junto a los demás refs del componente.
- `const saltoReciente = () => Date.now() - saltoRecienteRef.current < ESPERA_TRAS_SALTAR_MS;`
- `saltarEjercicio` (línea 1168): `if (!itemRutina || guardandoRef.current || saltoReciente()) return;`. Dentro de `saltar` (línea 1173), como primera línea: `saltoRecienteRef.current = Date.now();`.
- `onPress` de «Cómo se hace» (líneas 1415-1418): `if (saltoReciente()) return;` antes de vibrar.

## 4. Peso en cascada (CA-6)
`src/components/LiveModeModal.jsx`, `alternarHecha` (líneas 961-978):
- Separar las condiciones del ejercicio (`itemRutina?.segundos !== true && !corporal && !sinColumnaPeso && pesoHecha`, junto a `resultado.marcada`) de las de la fila (`copiaAuto === true`, `!hecha`, sin peso, con repeticiones, `segundos !== true`) en `filaRellenable = (s) => …`.
- `finales`: si las del ejercicio se cumplen, recorrer `resultado.series` desde `idx + 1` y poner `peso: pesoHecha` en cada fila mientras `filaRellenable` sea true. Al primer false, parar. Inmutable: `map` con un índice de corte calculado antes (`let fin = idx + 1; while (fin < n && filaRellenable(resultado.series[fin])) fin += 1;`, y luego `i > idx && i < fin ? { ...s, peso: pesoHecha } : s`).
- El comentario de la línea 961 pasa a «Spec 218 (CA-1) y Spec 280 (CA-6): las filas siguientes que rellenó la app…».

## 5. Tests
`__tests__/spec280.test.js`, con el montaje de `spec275LiveMode.test.js` y `spec273LiveMode.test.js` (Live Mode con borrador y sugerencia) y el de `spec139Rutinas.test.js` (plantilla de rutina):
- CA-1 a CA-3: borrador con la fila 1 cambiada y sugerencia guardada → aviso «Retomaste tus series. Tu sugerencia: …» y «Volver a la sugerencia» → pregunta → «Cambiar» → filas de la sugerencia y aviso con «Usar lo de la última vez». Con «Cancelar», el borrador queda igual. Borrador sin tocar → aviso de la 273 como hoy. Sin sugerencia → sin aviso.
- CA-4: dominadas con implemento «Corporal»: «Usar objetivo» y «Repetir» → campos de peso vacíos y reps del objetivo. Con lastre 10 kg en la última vez → «10».
- CA-5: rutina con 3 ejercicios; dos `press` sobre «Saltar ejercicio» seguidos (reloj falso de Jest, 120 ms) → solo avanza uno y no se abre «Cómo se hace». Con 700 ms, el toque en «Cómo se hace» abre la hoja.
- CA-6: rutina con un ejercicio de 3 filas `copiaAuto` sin peso → marcar S1 con 40 × 12 → S2 y S3 con «40». Con S2 escrita a mano a 35 → S2 35 y S3 vacía.
- Tests de la Spec 218 que fijan «la S3 sigue vacía», si existen (buscar con grep `copiaAuto` y `Spec 218` en `spec217a221`, `spec139Rutinas`, `spec134ArreglosEntrenos`, `liveModeArreglos`): se actualizan a propósito y se anotan en `tasks.md`.
- Correr antes y después: `spec273LiveMode`, `spec275LiveMode`, `spec217a221`, `spec139Rutinas`, `spec134ArreglosEntrenos`, `spec125UI`, `spec142SinPesas`, `liveModeArreglos`, `rutinaLiveMode`, `spec191BuscarYCopias` y `spec280`.

## Impacto en el resto de la app
| Qué se toca | Quién más lo usa (grep) | Qué podría romperse | Cómo se protege |
|---|---|---|---|
| Rama del borrador del efecto de filas | Reabrir Live Mode, cambiar de ejercicio en una rutina | Pisar el borrador sin preguntar | El estado nuevo solo pinta un aviso. Cambiar filas siempre pregunta, porque `filasCargadasRef` son las de la sugerencia. Test de «Cancelar». |
| `repetirUltimaSesion` / `usarObjetivo` con peso vacío | Guardar (`prepararSeriesParaGuardar`), «Mi peso» (Spec 142) | Una fila «sin peso» que no deje guardar | En peso corporal, una fila con reps y sin peso vale 0 kg (`validacionSeries.js:4,28`). Test de guardar. |
| Bloqueo de 600 ms tras saltar | Rutinas y planes | Un salto legítimo rápido ignorado | 600 ms es menos que el tiempo de leer el ejercicio nuevo. Solo afecta a «Saltar» y «Cómo se hace». |
| Copia del peso en cascada | Rutinas normales (filas `copiaAuto`), Spec 218 | Pisar un peso escrito a mano, o rellenar filas del plan | Solo filas `copiaAuto` sin peso. Se para en la primera que no lo sea. Las condiciones del ejercicio no cambian. |
| `AvisoSugerencia` | Solo Live Mode | — | Se usa con las props que ya tiene (`texto`, `accion`). |
