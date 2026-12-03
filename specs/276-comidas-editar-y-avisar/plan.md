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
