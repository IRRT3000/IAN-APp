# Plan Spec 276

`ModalComidaManual.jsx` tiene 603 líneas: solo grep y rangos. `NutricionView.jsx` es grande: solo la línea del historial (256-260).

## 1. Porción desde lo corregido (CA-1, CA-2)
`src/components/ModalComidaManual.jsx`:
- Línea 92: `const [base, setBase] = useState(…)` (mismo inicializador).
- Estado nuevo `const [ultimaPorcion, setUltimaPorcion] = useState(base.porcion)` junto a `factor` (línea 103).
- `elegirPorcion` (líneas 286-297): si `macrosManuales`, primero `const nueva = { kcal: n(valores.calorias) / ultimaPorcion, proteinas: n(valores.proteinas) / ultimaPorcion, carbohidratos: …, grasas: … }` (con `numeroEstricto` y 0 si no es número), `setBase(nueva)` y se escala desde `nueva`; si no, desde `base` como hoy. Después, `setUltimaPorcion(f)` además de lo de hoy (`setFactor(f)`, `setMacrosManuales(false)`, `setValores`).
- `cambiarValor` (líneas 249-284) no cambia: con solo kcal cambiadas, `macrosManuales` sigue false y se escala desde la base guardada (CA-2).
- `conPorcion` (línea 102) debe seguir dependiendo solo de la comida con que se abrió: pasa a `const [conPorcion] = useState(() => esEdicion && base.kcal > 0)`, así una base nueva con 0 kcal no oculta los botones de porción a mitad de edición.

## 2. Macros imposibles (CA-3, CA-4)
- `src/utils/validacionComida.js`, tras `kcalNoCuadran` (líneas 69-75): `export function macrosImposibles(valores = {})` que reutiliza `kcalNoCuadran` y `normalizarNumero`: `const deMacros = kcalNoCuadran(valores); if (deMacros === null) return null; const kcal = normalizarNumero(valores.calorias, false); return deMacros >= 2 * kcal || deMacros <= kcal / 2 ? deMacros : null;`.
- `ModalComidaManual.jsx`: importar `macrosImposibles` (línea 17). En `guardar` (línea 299), separar el cuerpo desde `guardandoRef.current = true` en `guardarCon(valoresAGuardar)` sin cambiar su contenido salvo que lee `valoresAGuardar` en vez de `valores`. Antes de tomar el candado: `const imposibles = kcalMacros > 0 ? null : macrosImposibles(valores)`; si no es null, `mostrarAlerta` (ya importado, línea 33) con los textos del CA-4 y los botones `{ text: 'Revisar', style: 'cancel' }`, `{ text: \`Usar ${imposibles} kcal\`, onPress: () => guardarCon({ ...valores, calorias: String(imposibles) }) }` y `{ text: 'Guardar igual', onPress: () => guardarCon(valores) }`; y salir. Si es null, `guardarCon(valores)` como hoy.
- El aviso en línea (líneas 498-511) no cambia.

## 3. Lo que más comes (CA-5 a CA-7)
- `src/utils/comidasRecientes.js` `comidasRecientes` (líneas 26-65): opción `contarVeces = false`. Con ella, antes del bucle de deduplicado, un `Map` de `normalizarNombre(nombre)` → número de candidatas; cada resultado lleva `veces`. Sin la opción, ni el `Map` ni el campo.
- `src/utils/buscarPlatos.js`:
  - `export const MAX_FRECUENTES = 3`.
  - Función interna `frecuentesDelHistorial(historial, mias)`: los de `veces >= 2`, sin los nombres de Mis comidas (mismo `Set` que `buscarEnHistorial`, línea 73), orden estable por `veces` descendente, hasta 3, con `aResultado({ id: \`frec-${normalizarBusqueda(h.nombre)}\`, nombre, porcion: '', kcal: h.calorias, … }, 'frecuente')`.
  - En la rama sin texto (líneas 116-122): `const frecuentes = frecuentesDelHistorial(…)`; `const hueco = Math.max(0, tope - destacados.length - frecuentes.length)`; resultado `[...mias.slice(0, hueco)…, ...frecuentes, ...destacados].slice(0, tope)`. Mis comidas sigue recortándose para dejar sitio, ahora también a los frecuentes.
  - Actualizar el JSDoc (`origen` admite `'frecuente'`; `historial` se usa también sin texto).
- `src/components/nutricion/HojaBuscarPlato.jsx`: `const frecuentes = resultados.filter((r) => r.origen === 'frecuente')` junto a las líneas 106-107; sección nueva con encabezado «Lo que más comes» antes de «Platos comunes / frecuentes» (líneas 280-289), mismo marcado que «De tu historial» (líneas 268-277). En la función del nombre accesible (línea 37), caso `frecuente`: «…, de lo que más comes».
- `src/components/NutricionView.jsx` línea 258: `{ dias: 180, max: 500, macrosExactas: true, contarVeces: true }`.

## 4. Tests
`__tests__/spec276.test.js`:
- CA-1 y CA-2 (render del modal en edición, patrón de `nutricionManualUI.test.js`): los valores del CA-1 tras cada toque y lo que llega a `onGuardar`; solo kcal cambiadas y «1» → vuelve a lo guardado.
- CA-3: `macrosImposibles` con los dos ejemplos y con kcal vacías (null).
- CA-4: crear con 100 / 500 / 30 / 12,5 → diálogo; «Revisar» no llama a `onGuardar`; «Usar 2233 kcal» llama con 2233; «Guardar igual» con 100. Con 600 kcal y macros de 850, `onGuardar` directo (sin diálogo).
- CA-5: `comidasRecientes` con y sin `contarVeces` (la salida sin opción es igual a la de hoy, `toEqual`).
- CA-6 y CA-7: `buscarPlatos('')` con avena 3 veces → primer resultado `frecuente`; con Mis comidas llenas, el total sigue en `max`; render de la hoja con el encabezado «Lo que más comes».
- Correr antes y después: `nutricionManualUI`, `spec208a211`, `spec186*`, `spec188*`, `spec253*`, `codigoBarrasUI`, `comidaPorTexto`, `momentoAlGuardar`, `confirmarDescarteFormularios`, `comidasRecientes`, `spec203a206`, `spec140ComidasSeries`, `spec122BuscarPlato`, `spec122Platos`, `spec159CamposPostel`, `spec112LenguajeClaro`.

## Impacto en el resto de la app
| Qué se toca | Quién más lo usa (grep) | Qué podría romperse | Cómo se protege |
|---|---|---|---|
| `ModalComidaManual.jsx` (porción y guardado) | `NutricionView` y 15 suites | Porciones de la Spec 186/188, guardado con IA o escáner, candado de doble toque | La porción solo cambia con `macrosManuales`; el cuerpo del guardado se mueve sin cambios a `guardarCon`; el diálogo solo sale con desvío ≥ ×2. Las 15 suites se corren antes y después. |
| `validacionComida.js` (función nueva) | Modal y `spec208a211` | — | Solo se añade una exportación; `kcalNoCuadran` no cambia. |
| `comidasRecientes.js` | Bloque «Recientes» de Nutrición, hoja «Añadir reciente», búsqueda | Que «Recientes» cambie | Opción nueva apagada por defecto; test de igualdad sin la opción. |
| `buscarPlatos.js` | Hoja de búsqueda, `spec122*`, `spec140`, `spec159` | Orden sin texto con Mis comidas; que algún test cuente 8 destacados con historial | Sin historial repetido, la salida sin texto es la de hoy. Si un test pasa historial con platos repetidos y cuenta destacados, se revisa: se ajusta solo si fija el comportamiento viejo a propósito (anotar en `tasks.md`). |
| `HojaBuscarPlato.jsx` | `NutricionView`, `spec122BuscarPlato` | Encabezados y nombres accesibles | Sección nueva solo con resultados `frecuente`. |
| Guardas estáticas | `mensajesHonestos`, `spec108Nombres`, `accesibilidadEstatica`, `spec112LenguajeClaro` | Textos nuevos | Frases llanas; los botones del diálogo tienen texto. |
| Datos guardados | — | — | No hay claves ni campos nuevos guardados (`veces` solo vive en memoria). |

## Correcciones tras la revisión
1. **Bloqueante, kcal base 0 (§1, `cambiarValor` línea 270).** Con `setBase(nueva)` la base puede quedar con `kcal: 0` (kcal vacías, macros a mano, se toca una porción). La línea pasa a `const r = kcal > 0 && !macrosManuales && base.kcal > 0 ? kcal / base.kcal : null;`. Con `r === null` solo cambian las kcal, así que los macros quedan como estaban y nunca salen `NaN` ni `Infinity`. `setFactor` (línea 268) ya da null con `base.kcal` 0, porque `Math.round(0 * f)` nunca es igual a una kcal > 0. Esto queda escrito en el CA-1 de `spec.md`. Test nuevo en §4 (CA-1): editar la comida del CA-1, vaciar las calorías, cambiar la proteína a 45, tocar «1» y escribir 500 kcal. Los campos quedan en 500 / 45 / 60 / 20 y ningún texto contiene `NaN` ni `Infinity`.
2. **`ultimaPorcion` desfasada (§1, `cambiarValor`).** Se actualiza también en `cambiarValor`: cuando `r !== null` (los macros se acaban de escalar desde la base), se añade `setUltimaPorcion(r)`. Así se usa la escala real con que se calcularon los campos, también en una kcal que no coincide con ningún factor. Con `r === null` (macros a mano o kcal vacías) no cambia, porque los macros no se escalaron. Caso del revisor: escribir 1420 kcal (r = 2, macros ×2), editar la proteína y tocar «1» divide por 2, no por 1. Esto queda escrito en el CA-1 de `spec.md`. Test nuevo en §4 (CA-1): partir del estado del CA-1 tras «1» (710 / 45 / 60 / 20), escribir 1420 kcal (macros 90 / 120 / 40), cambiar la proteína a 100 y tocar «1» da 710 / 50 / 60 / 20.
3. **Doble toque en «Guardar» con el diálogo abierto (§2).** El candado se toma antes del diálogo. En `guardar`, si `imposibles !== null`: primero `guardandoRef.current = true` y luego `mostrarAlerta`. «Revisar» lleva `onPress: () => { guardandoRef.current = false; }`. «Usar N kcal» y «Guardar igual» llaman a `guardarCon`, que suelta el candado en su `finally` como hoy. En la web, Escape pulsa el botón `cancel` (`indiceBotonEscape` en `dialogoApp.js`), así que también lo suelta. En Android, `Alert.alert` no se cierra tocando fuera por defecto. Así no se apilan dos diálogos. Test nuevo en §4 (CA-4): dos toques seguidos en «Guardar» → `mostrarAlerta` se llama una sola vez; tras «Revisar», un toque nuevo vuelve a mostrar el diálogo.
4. **Condición redundante (§2).** Queda solo `const imposibles = macrosImposibles(valores);`. Con `kcalMacros > 0` las kcal están vacías, `kcalNoCuadran` da null y `macrosImposibles` también.
5. **Hueco de Mis comidas (§3, impacto).** Con 3 frecuentes, Mis comidas sin texto baja de 12 a 9 (20 − 8 destacados − 3). Se añade esta fila de impacto: «`buscarPlatos` sin texto con historial repetido: hasta 3 puestos de Mis comidas pasan a "Lo que más comes"; el total sigue en `max`». El test de `spec122Platos` (líneas 107-113, cuenta 12 Mis comidas) no pasa historial, así que sigue valiendo y no se toca. Test nuevo en §4 (CA-6): 30 Mis comidas e historial con 3 platos repetidos → 9 `mias`, 3 `frecuente` y 8 destacados (20 en total).
6. **Detalle en `HojaBuscarPlato` (§3).** La función del nombre accesible es `etiquetaResultado` (líneas 35-40, no 37). Se añade antes del `return` final: `if (r.origen === 'frecuente') return \`${r.nombre}, ${r.kcal} kilocalorías, de lo que más comes\`;`. Sin este caso caería en «aproximado». Confirmado: `FilaResultado` (línea 41) solo marca `comun` con `origen === 'comun'`, así que una fila `frecuente` muestra «N kcal» sin «≈» ni la etiqueta «aproximado», como el historial (dato real). `FilaResultado` no se toca. Test en §4 (CA-7): `etiquetaResultado` de un `frecuente` termina en «, de lo que más comes» y no contiene «aproximado».
