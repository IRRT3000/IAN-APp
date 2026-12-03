# Plan Spec 279

Archivos de menos de 500 líneas salvo `EntrenamientosView.jsx` (1562), que no se toca. No hay claves guardadas nuevas: `progresion_pendiente_v1` guarda las mismas formas (series con pesos distintos ya son válidas, `esPendienteValida`).

## 1. Regla: número de serie, «Repite» y series de menos peso (CA-1, CA-3, CA-4)
`src/utils/progresionSugerida.js`:
- `faltante` (líneas 197-203) pasa a devolver un objeto o null: `{ serie, hechas, meta }` para una serie corta, con `serie = sesion.series.indexOf(trabajo[corta]) + 1`. Los objetos de `trabajo` son los mismos de `sesion.series`, porque `seriesDeTrabajo` filtra sin copiar. Si faltan series, `{ faltanSeries: true, hechas: trabajo.length, objetivo: objSeries }`. Si la sesión está completa, `null`. `completada` (línea 204) pasa a `faltante(sesion) === null`.
- Línea 249: `const corta = faltante(ultima); return repetirComoLaUltima(motivoDe('serieCorta', corta));`, con `repetirComoLaUltima` definida junto a `repetir` (línea 195). Arma `trabajoUltima.map((s) => ({ peso, repeticiones: s.repeticiones, …segundos }))` con `armar`. Si la rutina pide más series (`objSeries > trabajoUltima.length`), rellena con `objReps` hasta `objSeries`. Si pide menos, recorta a `objSeries`.
- `previas` (CA-4): tras `peso` (línea 188), `const previas = modo === 'carga' && !ruta ? ultima.series.filter((s) => s.peso < peso).map(({ peso: p, repeticiones }) => ({ peso: p, repeticiones })) : [];`. Se añade `previas` a todos los retornos posteriores a esa línea, menos `descarga` (líneas 219-224), que lleva `previas: []`. Para no repetir el campo en cada retorno, `base` se amplía tras calcular `previas`: `const conPrevias = { ...base, previas };`. Los retornos de `repetir`, `repetirComoLaUltima`, `subirRepsPrimera` y `subirPeso` usan `conPrevias`. `pocosDatos` (líneas 175-182) lleva `previas: []` en su objeto.
- El JSDoc de `decidirProgresion` (líneas 162-166) añade `previas`.

## 2. Textos (CA-2, CA-3, CA-5)
`src/utils/progresionSugerida.js`, `textoProgresion` (líneas 262-313):
- Rama final (líneas 302-312). Título con todas las series: carga `Repite ${kg(primera.peso)} × ${series.map((s) => s.repeticiones).join(', ')}`. Corporal `Repite ${…join(', ')} repeticiones`. Tiempo `Repite ${series.map((s) => seg(s.repeticiones)).join(', ')}`.
- Porqué de `serieCorta`: con `motivo.faltanSeries`, `La última vez hiciste ${motivo.hechas} de ${conNumero(motivo.objetivo, 'serie', 'series')}.`. Si no, `La última vez la serie ${motivo.serie} se quedó en ${motivo.hechas} de ${unidad(motivo.meta)}.`, con `unidad = modo === 'tiempo' ? seg : (n) => conNumero(n, 'repetición', 'repeticiones')`. Con `meta` 10 queda «en 9 de 10 repeticiones».
- Función nueva `textoPrevias(decision)`, exportada tras `textoProgresion`. Con `previas.length > 0` devuelve `Antes, como la última vez: ${previas.map((s) => `${kg(s.peso)} × ${s.repeticiones}`).join(', ')}.`. Si no hay, `null`.
- `objetivoDesdeProgresion` (líneas 319-327): `series: [...(decision.previas ?? []), ...decision.series].map(…)`.

## 3. Sugerencia guardada (CA-4)
`src/services/progresionPendiente.js:69`: `series: [...(Array.isArray(decision?.previas) ? decision.previas : []), ...(Array.isArray(decision?.series) ? decision.series : [])].map((s) => ({ ...s }))`. El tope de 20 series lo sigue comprobando `esPendienteValida`.

## 4. Tarjeta (CA-5, CA-6)
`src/components/entrenamientos/TarjetaProximaSesion.jsx`:
- Importar `objetivoDeHoy` de `../../utils/objetivoSerie`, `explicacionObjetivo` y `resumenSeriesCorto` de `./TarjetaUltimaSesion`, y `SESIONES_MINIMAS` y `textoPrevias` de `progresionSugerida`.
- Tras `ultimaSesion` (línea 69): `const objetivoPocos = decision.tipo === 'pocosDatos' && decision.modo !== 'tiempo' ? objetivoDeHoy(ultimaSesion) : null;`. Línea 66 pasa a calcular `titulo` y `porque` así: si hay `objetivoPocos`, `{ titulo: \`Próxima vez: ${resumenSeriesCorto(objetivoPocos.series)}\`, porque: \`${explicacionObjetivo(objetivoPocos)} · Con ${SESIONES_MINIMAS} sesiones te doy una sugerencia completa: llevas ${decision.motivo.sesiones}.\` }`. Si no, `textoProgresion(decision)` como hoy. `ultimaSesion` se declara antes de esa línea: se mueve el `useMemo` de la línea 69 arriba del cálculo del texto, sin cambiarlo.
- Bajo el título (línea 167): `{textoPrevias(decision) ? <Text style={styles.porque}>{textoPrevias(decision)}</Text> : null}`. Sin estilos nuevos.

## 5. IA (CA-7, CA-8)
`src/utils/progresionIA.js`:
- Importar `textoProgresion` de `./progresionSugerida`. No hay ciclo: `progresionSugerida` no importa este archivo.
- `construirContextoProgresion` (líneas 43-57): `series` sale de `[...(decision.previas ?? []), ...decision.series]` (línea 50). Al objeto devuelto se añade `porque: textoProgresion(decision).porque`.
- `firmaProgresionIA` (líneas 65-70): añade `porque: contexto?.porque` al JSON.
- `TEXTO_TIPO.repetir` (línea 107): «repetir las mismas series de la última vez».
- `construirPromptProgresion` (líneas 115-146): tras la línea «SUGERENCIA DE LA APP…» (línea 130), `MOTIVO DE LA APP: ${c.porque}`. En REGLAS, la regla 1 añade: «Explica la sugerencia con ese motivo; no des otro y no digas cuántas series o repeticiones logró si no está en los datos.».
- `validarProgresionIA` no cambia.

## 6. Tests
`__tests__/spec279.test.js`:
- CA-1 a CA-3: banca 60,5 × 8, 62,5 × 8, 62,5 × 7 / 60,5 × 9, 62,5 × 9, 62,5 × 8 / 60,5 × 10, 62,5 × 10, 62,5 × 9 (adulto, sin rutina) → `repetir`, `motivo.serie` 3, `hechas` 9, `meta` 10, series 62,5 × 10, 62,5 × 9, porqué «La última vez la serie 3 se quedó en 9 de 10 repeticiones.». Dominadas 5·5·4, 6·5·4, 7·6·4 (corporal) → series 7, 6, 4, título «Repite 7, 6, 4 repeticiones». Con rutina de 4 series y la última de 3 → 4 series, la cuarta con `objReps`. Falta de series → «La última vez hiciste 2 de 3 series.».
- CA-4: `previas` con el caso de banca. Vacío en descarga, en corporal y con rutina. `objetivoDesdeProgresion` con 3 series. `guardarProgresionPendiente` guarda 3 series válidas y `textoSeriesSugerencia` de la entrada da «60,5 kg × 10, 62,5 kg × 10, 62,5 kg × 9».
- CA-5 y CA-6: render de `TarjetaProximaSesion` (patrón de `spec271.test.js`, render de la tarjeta): la línea «Antes, como la última vez: 60,5 kg × 10.». Con 2 sesiones de dominadas, «Próxima vez: Mi peso × 7 · Mi peso × 6 · Mi peso × 5» y el porqué con «llevas 2». En plancha con 2 sesiones, «Necesito más sesiones para recomendarte».
- CA-7 y CA-8: `construirPromptProgresion(construirContextoProgresion(...))` con dominadas contiene «MOTIVO DE LA APP: La última vez la serie 2 se quedó en 6 de 7 repeticiones.» y no contiene «7, 7, 7». La firma cambia si cambia el porqué.
- Tests que fijan el comportamiento viejo y se actualizan a propósito (anotar en `tasks.md`): `spec271.test.js:124-130` (series de `repetir` y `serie: 3`, que sigue siendo 3 porque las tres series tienen el mismo peso), `:330-331` y `:414-415` (título «Repite 80 kg × 8, 8, 6» y porqué nuevo). Revisar con grep `serieCorta|quedaste corto|Repite ` en `spec271`, `spec272`, `spec273*` y `spec275*`.
- Correr antes y después: `spec271`, `spec272`, `spec273`, `spec273Caracterizacion`, `spec273LiveMode`, `spec275`, `spec275LiveMode`, `objetivoSerie`, `progresoEjercicio`, `progresoEjercicioUI` y `spec279`.

## Impacto en el resto de la app
| Qué se toca | Quién más lo usa (grep) | Qué podría romperse | Cómo se protege |
|---|---|---|---|
| `decidirProgresion` (`previas`, `repetir` por serie corta) | `TarjetaProximaSesion`, `EntrenamientosView` (objetivo de Live Mode, Spec 275), `progresionIA` | El «Objetivo de hoy» de Live Mode con 3 sesiones o más | `repetir` sigue dando `null` en `objetivoDesdeProgresion` (sin objetivo, Spec 275 CA-1). Con `previas`, el objetivo trae más filas. `spec275LiveMode` se corre. |
| Series de la sugerencia guardada con pesos distintos | Live Mode (`filasDeSugerencia`, `filasSonSugerencia`, `textoSeriesSugerencia`) | Filas con un peso vacío o un aviso mal escrito | Las tres funciones ya tratan pesos por serie (Spec 273b CA-6). Test del aviso con «60,5 kg × 10, 62,5 kg × 10…». |
| Sugerencias ya guardadas en `progresion_pendiente_v1` | Live Mode | Que una guardada con 2 series deje de valer | No cambia la validación: las viejas siguen valiendo hasta la próxima sesión. |
| Textos de la tarjeta | Lector de pantalla, `spec112LenguajeClaro`, `mensajesHonestos` | Palabras vetadas o reproches | «se quedó en 9 de 10» describe, no regaña. Se corren las guardas de texto. |
| Prompt, contexto y firma de la IA | `services/progresionIA`, `gemini.redactarProgresionConGemini` | Cachés viejas inválidas; prompt más largo | Las viejas dejan de leerse (firma distinta) y se podan solas. Solo viajan las mismas cifras más una frase de la app, sin datos personales nuevos. |
| `TarjetaProximaSesion` importa de `TarjetaUltimaSesion` | — | Ciclo de importación | `TarjetaUltimaSesion` no importa nada de la tarjeta de progreso. |

## Correcciones tras la revisión
### Bloqueante
- **`spec273.test.js:284-289` se actualiza a propósito (CA-6, CA-9).** El test «con pocos datos no hay botón ni línea de datos raros» monta `ModalProgresoEjercicio` con `LISTA.slice(0, 2)`: dos sesiones de press banca, la última 80 × 8 · 80 × 8 · 80 × 8. Con el CA-6, `objetivoDeHoy` da 80 × 9 en las tres series y la tarjeta deja de decir «Necesito más sesiones para recomendarte». El test pasa a esperar el título nuevo: `/^Próxima vez: 80 × 9 · 80 × 9 · 80 × 9\skg$/` (salida de `resumenSeriesCorto`), y el porqué «Una repetición más que la última vez · Con 3 sesiones te doy una sugerencia completa: llevas 2.». Se mantienen tal cual las comprobaciones de que no hay botón «Usar en mi próxima sesión» y de que no aparece «datos raros». Se anota en `tasks.md` junto a los de `spec271`.
- **`spec271.test.js:334` no cambia.** Prueba `textoProgresion` con `pocosDatos`, que sigue devolviendo «Necesito más sesiones para recomendarte» / «Llevas 2 de 3.»: el cambio del CA-6 vive en la tarjeta, no en `textoProgresion`.
- **Grep ampliado.** La revisión de tests afectados usa `serieCorta|quedaste corto|Repite |Necesito más sesiones|Llevas \d de` sobre todo `__tests__/` (no solo `spec271`, `spec272`, `spec273*` y `spec275*`). Los dos patrones nuevos solo dan hoy `spec273.test.js:286` y `spec271.test.js:334` (este último sin cambio, ver arriba); `gastoAdaptativo.test.js:225` («Llevas 5 de 10 días») es de otro apartado y no se toca. Con esto, `npm run gate` no debe fallar por textos viejos.

### Menores
- **Título de `repetir` en tiempo (§2).** Se queda la forma del plan, con la unidad en cada serie: «Repite 45 s, 40 s», igual que `seg` en el resto de títulos de tiempo. Se corrige la spec («Qué cambia» 2) para que diga «Repite 45 s, 40 s». Test en `spec279`: plancha 45 · 40 tras tres sesiones con una corta → título «Repite 45 s, 40 s» (con el espacio fino de `seg`, comprobado con `\s`).
- **Dónde va la línea de `previas` (§4).** Va justo después de la línea 165 (`<Text style={styles.porque}>{entrada ? entrada.porque : porque}</Text>`, el porqué) y antes de la 166 (marca «Redactado con IA»). No va «bajo el título (línea 167)»: la 167 es el aviso de fallo de la IA. Orden visual final: título, porqué, «Antes, como la última vez…», marca de IA, aviso de fallo.
- **Recorte a `objSeries` (§1), decisión explícita.** Si la rutina pide menos series que las de trabajo de la última sesión, `repetirComoLaUltima` se queda con las `objSeries` primeras. Es lo que ya hace hoy `repetir` (siempre da `objSeries` series) y evita sugerir más series de las que pide la rutina. Se añade al CA-3 de la spec. Test en `spec279`: rutina de 2 series y última sesión de 3 con una corta → `decision.series` tiene 2 series, las 2 primeras de la última sesión tal cual.
- **Test de `repetir` por `topeReps` (CA-3).** `spec271.test.js:128` sigue igual (las tres series tienen el mismo peso, así que la serie corta sigue siendo la 3). Se añade en `spec279` un caso que fija el título nuevo: menor de edad, tres sesiones de press banca 80 × 15 · 15 · 15. Las dos últimas están completas al mismo peso, `subirRepsPrimera` pide 16 > `TOPE_REPS_CARGA` (15) y devuelve `repetir` con `topeReps` (`progresionSugerida.js:207`). Se espera `decision.series` = 80 × 15 en las tres y el título `/^Repite 80\skg × 15, 15, 15$/`.
- **`previas` con `repetir` por `topeReps` (CA-4).** Coherente con el CA-4: la regla de `previas` del §1 no mira el motivo, así que también se anteponen aquí. Test en `spec279`: el mismo caso de menor, pero con la última sesión 60 × 15 · 80 × 15 · 80 × 15 · 80 × 15 → `previas` = [60 × 15], `series` = 80 × 15 en las tres, y `guardarProgresionPendiente` guarda 4 series, la primera de 60 kg. Con `asistida` no se añade test de `previas`: la regla es la misma y el caso de `topeReps` ya la fija.
- **Sin cambios, solo confirmar.** `progresoEjercicioUI.test.js:125` y los «Próxima vez: 82,5 kg × 8, 8, 8» de `spec271`, `spec272` y `spec273` son casos de `subirPeso`: no se tocan. Se confirma al correr las suites del §6.

### Lista final de tests que se actualizan a propósito (CA-9, para `tasks.md`)
- `spec271.test.js:124-130` (series de `repetir`; `serie: 3` sin cambio).
- `spec271.test.js:330-331` y `:414-415` (título «Repite 80 kg × 8, 8, 6» y porqué nuevo).
- `spec273.test.js:284-289` (título y porqué del CA-6 con pocos datos; mismas comprobaciones de botón y «datos raros»).
