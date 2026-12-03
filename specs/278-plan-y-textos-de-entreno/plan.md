# Plan Spec 278

`EntrenamientosView.jsx` es grande: solo los rangos citados. El resto son archivos pequeños.

## 1. Día de descanso del plan (CA-1 a CA-3)
- `src/utils/planCero.js` `resumenPlan` (líneas 109-126): `const hechaHoy = estado.ultimaFecha === hoy;` y `descansoHoy: !hechaHoy && estado.ultimaFecha !== null && diasEntre(estado.ultimaFecha, hoy) === 1` (`diasEntre` ya se importa, línea 10). Actualizar el JSDoc (línea 106).
- `src/components/entrenamientos/TarjetaPlanActivo.jsx`:
  - Línea 22: `TEXTO_HECHO_HOY = 'Hecho por hoy. Mañana descansa: la siguiente sesión, pasado mañana.'`.
  - `textoHoyToca` (líneas 25-28): con `resumen.descansoHoy`, «Hoy toca descansar».
  - Constante nueva exportada `textoDescansoHoy(resumen)` = `Mañana: ${queToca(resumen)}. Si prefieres, puedes hacerla hoy.` con la primera letra de `queToca` tal cual («Sesión B», «caminar 15 min y movilidad»).
  - Líneas 64-68: tres casos: `hechaHoy` → `TEXTO_HECHO_HOY`; `descansoHoy` → `textoDescansoHoy(resumen)` con `styles.texto`; si no, `NOTA_DESCANSO_PLAN`.
  - Etiqueta del botón (líneas 76-78): «. Hecho por hoy, la siguiente sesión es pasado mañana». `deshabilitado` sigue siendo solo `hechaHoy`.
- `EntrenamientosView.jsx` (líneas 473, 1001 y 1005) usa `resumenPlan` sin tocar el campo nuevo; no cambia.

## 2. «Mi peso» en «Ver progreso» (CA-4)
`src/components/entrenamientos/ModalProgresoEjercicio.jsx`: línea 339 `\`Mi peso × ${mejor.repeticiones}\`` y línea 346 `\`mi peso por ${mejor.repeticiones}\``; el comentario de la línea 332 pasa a citar la Spec 278. Si existe `MARCADOR_MI_PESO` exportado de `LiveModeModal.jsx:105`, no se importa desde aquí (traería Live Mode al modal): se escribe el texto.

## 3. Repeticiones en la tarjeta sin peso (CA-5)
`src/components/EntrenamientosView.jsx` `resumenRegistro` (líneas 114-123): tras el «máx» (línea 118), si no se añadió peso: `const lista = seriesDeRegistro(item); const enSeg = lista.length > 0 && lista.every((s) => s.segundos === true); const total = lista.reduce((t, s) => t + (Number(s.repeticiones) || 0), 0); if (total > 0) partes.push(enSeg ? \`${total} s en total\` : conNumero(total, 'repetición', 'repeticiones'));`. `seriesDeRegistro` ya se importa (línea 81). Con peso, el texto no cambia (el test de `mensajesHonestos.test.js:108` lo fija).

## 4. Primera vez con estos ejercicios (CA-6)
- `src/utils/rutinas.js`, junto a `idsRegistrosRutina` (líneas 419-426): `export function primeraVezEjercicios(lista, ids, fecha)`: con `soloFuerza(lista)`, los nombres normalizados (`normalizarNombre`, ya importado en la línea 11) de los registros cuyo `id` está en `ids`; true si hay alguno y ningún registro de fuerza con `fecha < fecha` tiene uno de esos nombres. Sin ids, false.
- `EntrenamientosView.jsx` (líneas 917-921): tras `if (ids.length > 0) …`, `if (!entradaResumen.primera && primeraVezEjercicios(listaActualizada, ids, fechaConsolidacion)) entradaResumen = { ...entradaResumen, primeraRutina: true };` (después de la línea de `primera`).
- `src/services/resumenRutina.js` línea 37: conservar también `...(v.primeraRutina === true ? { primeraRutina: true } : {})`.
- `src/components/entrenamientos/TarjetaResumenRutina.jsx`: `textoRecordsRutina(records, primera = false, primeraRutina = false)` (líneas 22-25): sin récords, `primera ? 'Primera sesión hecha' : primeraRutina ? 'Primera vez con estos ejercicios' : 'Sin récords hoy'`. Las dos llamadas (líneas 36 y 74) pasan `resumen.primeraRutina === true`.

## 5. Tests
`__tests__/spec278.test.js`:
- CA-1: `resumenPlan` con `ultimaFecha` hoy, ayer y anteayer.
- CA-2 y CA-3: render de `TarjetaPlanActivo` en los tres casos (texto, título y botón activo o no), también con el plan de caminar.
- CA-4: render de `ModalProgresoEjercicio` con dominadas (patrón de `spec268.test.js`): «Mi peso × 10».
- CA-5: `resumenRegistro` con dominadas 3 × 9 → «3 series · 27 repeticiones»; plancha 3 × 40 s → «3 series · 120 s en total»; con peso, el texto de hoy.
- CA-6: `primeraVezEjercicios` (todo nuevo → true; un ejercicio con historial → false; sin ids → false); `textoRecordsRutina` con los tres casos; `resumenRutina` conserva `primeraRutina` al leer.
- Actualizar a propósito: `spec125UI.test.js:241,243`, `spec134ArreglosEntrenos.test.js:455,458,468` (texto nuevo del «Hecho por hoy»), `spec268.test.js:141-147` y `spec112LenguajeClaroUI.test.js:159-161` («Mi peso × N»).
- Correr antes y después: `spec125*`, `spec134ArreglosEntrenos`, `spec142SinPesas`, `spec139Rutinas`, `spec182PulidoRonda2`, `spec261*`, `spec268`, `spec112LenguajeClaroUI`, `mensajesHonestos`, `sinRachas`.

## Impacto en el resto de la app
| Qué se toca | Quién más lo usa (grep) | Qué podría romperse | Cómo se protege |
|---|---|---|---|
| `planCero.js` (`descansoHoy`) | `EntrenamientosView` (tres llamadas), `spec125*` | El cálculo de semana, sesión o «terminado» | Solo se añade un campo; los demás no cambian. |
| `TarjetaPlanActivo.jsx` | Entrenos, `spec125UI`, `spec134ArreglosEntrenos`, `spec142SinPesas` | «Hoy toca» va lo primero (Spec 142); el botón desactivado de la Spec 134 | El título sigue en el mismo sitio y con rol de encabezado; el botón solo se desactiva con `hechaHoy`, como hoy. |
| `ModalProgresoEjercicio.jsx` (texto) | `spec268`, `spec112LenguajeClaroUI`, `spec124Modal` | Tests con «Peso corporal × N» | Se actualizan a propósito (CA-7). |
| `resumenRegistro` | Tarjetas de la lista del día, `mensajesHonestos` | Textos de tarjetas con peso | Solo cambia sin peso; el test con peso sigue igual. |
| `rutinas.js`, `resumenRutina.js`, `TarjetaResumenRutina.jsx` | Fin de rutina, `spec139Rutinas`, `spec182PulidoRonda2`, `spec261*` | «Sin récords hoy» y «Primera sesión hecha» de hoy; resúmenes guardados | `primera` gana sobre `primeraRutina`; un resumen guardado sin el campo se lee como hoy. |
| Guardas estáticas | `sinRachas`, `mensajesHonestos`, `spec112LenguajeClaro` | Palabras de regaño o de racha | Textos sin «racha», sin «deberías». |

## Correcciones tras la revisión
1. **Bloqueante: `spec139Rutinas` «sin récords» (CA-6, CA-7).** El test de `__tests__/spec139Rutinas.test.js:394-397` guarda un previo de «Sentadilla» y la rutina «Mía» hace Remo y Curl (líneas 358-373). Con CA-6, `primeraVezEjercicios` da true y la tarjeta diría «Primera vez con estos ejercicios», así que `getByText('Sin récords hoy')` (línea 397) fallaría. Cambios, ya recogidos en CA-7 y en `tasks.md`:
   - En ese test, el previo pasa a `previo('Remo', [[80, 8], [80, 8]])`: Remo tiene historial (no es primera vez) y 60 kg no supera 80 kg (sin récord), así que sigue «Sin récords hoy». El comentario de la línea 395 se ajusta a «con un ejercicio repetido y sin récords». Si el implementador ve que con ese previo aparece algún récord, sube los pesos y lo anota en `tasks.md`.
   - Test nuevo en el mismo `describe`: «Spec 278 (CA-6): primera vez con estos ejercicios», con `hacerRutina({ lista: [previo('Sentadilla', [[100, 5]])] })`: `getByText('Primera vez con estos ejercicios')`, `queryByText('Sin récords hoy')` nulo, `queryByText('Primera sesión hecha')` nulo y, en `CLAVE_RESUMEN_RUTINA`, `primeraRutina: true`.
   - Sección 5: `spec139Rutinas.test.js:394-397` entra en la lista «Actualizar a propósito».
2. **Menor: líneas de `EntrenamientosView.jsx` (sección 1 y 4).** `resumenPlan` se usa en las líneas 479, 1037 y 1041 (no 473, 1001 y 1005). El bloque de `primera` está en 954-957 (no 917-921); la línea nueva de `primeraRutina` va justo después de la 957 y antes de `setResumenRutinaHoy`. `resumenRegistro` se localiza con `grep -n "function resumenRegistro"` antes de editar.
3. **Menor: spec.md.** La cita del «Por qué» pasa a `EntrenamientosView.jsx:957`.
4. **Menor: récords recalculados (sección 4).** `TarjetaResumenRutina` recalcula `records` con `recordsResumenRutina` (línea 55, Spec 268 CA-5). Si tras editar una serie aparece algún récord, la tarjeta muestra la lista y `primeraRutina` se ignora; es lo correcto, porque `textoRecordsRutina` solo mira `primera` y `primeraRutina` cuando no hay récords. En `spec278.test.js` se añade `textoRecordsRutina(['Remo'], false, true)` → «Récords: Remo».
5. **Menor: borde de CA-3.** Con `ultimaFecha` posterior a `hoy`, `diasEntre` es negativo y `descansoHoy` es false (la condición es `=== 1`). En `spec278.test.js` (CA-1) se añade ese caso: `resumenPlan` con `ultimaFecha` de mañana da `descansoHoy: false`.
