# Plan Spec 281

`MenuBienvenida.jsx` (869 líneas) y `gemini.js` (1709) solo con grep y rangos. `gemini.js` no se toca. Sin claves guardadas nuevas.

## 1. El consejo se queda (CA-1)
`src/services/consejoDiario.js:105`: `if ((guardado.renovaciones || 0) >= 1) return consejoGuardado;`. Encima, el comentario de la Spec 263 (línea 99) añade «Spec 281 (CA-1): agotada la renovación, se queda el guardado.».

## 2. Botón del consejo (CA-2)
`src/components/inicio/TarjetaConsejoDelDia.jsx:71-73`: `const accion = consejo.area === 'descanso' ? null : ACCIONES_CONSEJO[consejo.accion];`, con el comentario «Spec 263 (CA-8) y Spec 281 (CA-2): un consejo de descanso no lleva botón.».

## 3. Tildes (CA-3)
`src/utils/consejoDiario.js`:
- Antes de `validarConsejo` (línea 352): `const TILDES_COMUNES = Object.freeze({ asi: 'así', habitos: 'hábitos', … })`, con la lista del CA-3. `RE_TILDES` es una expresión regular con `\b(?:asi|habitos|…)\b` y la bandera `giu`. Como `\b` no ve las letras con tilde, se usan límites `(?<![\p{L}])` y `(?![\p{L}])`, como `RE_KG` en `progresionIA.js:150`. `RE_TOMATE = /(?<![\p{L}])(t)omate(?= (?:un|una|el|la|tu|unos|unas|algo|tiempo)(?![\p{L}]))/giu`.
- `export function corregirTildesComunes(texto)`: si no es texto, lo devuelve igual. Reemplaza con `RE_TILDES` y devuelve la palabra con tilde, con la primera letra en mayúscula si el original la tenía. Después aplica `RE_TOMATE` y devuelve `${t}ómate` conservando la «t» o «T».
- `validarConsejo` (líneas 354-355): `recortarTextoIA(corregirTildesComunes(json.titulo), LARGO_TITULO)` y lo mismo para `consejo`. Como `recortarTextoIA` ya recibe texto, si el valor no es texto `corregirTildesComunes` lo devuelve igual y `recortarTextoIA` decide como hoy.

## 4. Regla de kcal en el consejo (CA-4)
`src/utils/consejoDiario.js`, `construirPromptConsejo`, lista `reglasExtra` (líneas 270-282): antes de `...reglasSpec263(c, recientes)`, `Number(c.metas?.kcal) > 0 && Number(c.hoy?.kcal) >= Number(c.metas.kcal) ? 'Hoy ya llegó a su meta de calorías: no le pidas comer más ni registrar más comida.' : null,`. La numeración de las reglas sale sola (línea 346).

## 5. Resumen del día (CA-5 a CA-7)
- `src/utils/resumenDia.js`, `datosResumenDia` (líneas 29-72): parámetros nuevos `proteinas = 0, metaProteinas = 0, objetivo = null` tras `metaEstudio`. En el retorno (tras `...datos`, junto a `areas`): `proteinas: comida ? Math.round(positivo(proteinas)) : 0`, `metaProteinas: comida && metaOpcional(metaProteinas) !== null ? Math.round(metaOpcional(metaProteinas)) : null` y `objetivo: comida && typeof objetivo === 'string' ? objetivo : null`. Van fuera de `datos` para que `hayDatos` no cambie. `textoResumenDia` no los lee.
- `src/components/MenuBienvenida.jsx:266-280`: añadir `proteinas: proteinasHoy, metaProteinas, objetivo: perfilUsuario?.objetivo ?? null` a la llamada y `proteinasHoy, metaProteinas, perfilUsuario?.objetivo` a las dependencias (línea 280).
- `src/utils/resumenDiaIA.js`:
  - `construirContextoResumenDia(datos, fecha, hora = null)` (líneas 33-50): añade `proteinas: datos.proteinas || 0`, `metaProteinas: datos.metaProteinas ?? null`, `objetivo: datos.objetivo ?? null` y `hora: Number.isInteger(hora) && hora >= 0 && hora <= 23 ? hora : null`.
  - `construirPromptResumenDia` (líneas 53-105): dentro de `if (activa('comida'))`, tras la línea de calorías, `if (c.metaProteinas) lineas.push(\`- Proteína: ${c.proteinas} g de una meta de ${c.metaProteinas} g.\`)` y `if (c.objetivo) lineas.push(\`- Objetivo: ${etiquetaObjetivo(c.objetivo)}.\`)`. Importar `etiquetaObjetivo` de `./textosObjetivo`.
  - `extra` (líneas 84-87): las tres reglas del CA-7, cada una con su condición. Las dos de comida solo con `activa('comida')`.
- `src/services/resumenDia.js:34`: `construirContextoResumenDia(datos && { ...datos, areas }, fecha, new Date().getHours())`.
- La firma del resumen guardado (`firmaResumenDia`, el texto local) no cambia, así que un resumen ya guardado hoy no se invalida. Es lo esperado: se renueva al cambiar los datos del día.

## 6. Tests
`__tests__/spec281.test.js`:
- CA-1: caché con firma A y `renovaciones: 1`; pedir con firma C → devuelve el guardado y `pedir` no se llama.
- CA-2: render con `{ area: 'descanso', accion: 'semana' }` → sin botón «Ver tu año». Con `{ area: 'comida', accion: 'comida' }` → «Registrar comida».
- CA-3: `corregirTildesComunes` con los ejemplos del CA-3, con «Habitos» → «Hábitos» y con una palabra que contiene «dia» dentro («media», «radiador») sin cambios. `validarConsejo` devuelve el texto corregido.
- CA-4: `construirPromptConsejo` con kcal 1890 y meta 1600 contiene la regla. Con 1200 y 1600, no.
- CA-5 a CA-7: `datosResumenDia` con y sin Comida. Prompt con el caso de R4-17 (Definición, 1165/1600, 73/131, hora 21): línea de proteína, «Objetivo: Bajar de peso» y las tres reglas. Con Mantenimiento y hora 14, ninguna de las tres.
- Test actualizado a propósito: `spec263.test.js:92` (tercer cambio → el consejo guardado).
- Correr antes y después: `spec263`, `spec254`, `consejoDiario`, `spec155Esqueleto`, `spec270`, `borrarTodoEnCurso`, `spec117Logica`, `spec117UI`, `spec256`, `spec264`, `spec146FechasIA`, `spec153NumerosCifras` y `spec281`.

## Impacto en el resto de la app
| Qué se toca | Quién más lo usa (grep) | Qué podría romperse | Cómo se protege |
|---|---|---|---|
| `resolver` del consejo | Inicio (`MenuBienvenida`) | Un consejo viejo que no cuadra con lo nuevo del día | Es el de la misma franja y ya renovado una vez. Mejor que una tarjeta vacía. Nunca hay más de 2 llamadas por franja (presupuesto de la Spec 263). |
| Botón del consejo | `spec263`, `spec270` (botón repetido) | Quitar un botón útil | Solo en el área «descanso», donde ninguna acción de la lista le corresponde. |
| `corregirTildesComunes` | Solo `validarConsejo` | Cambiar palabras correctas | Lista cerrada de palabras sin homónimo frecuente sin tilde, y solo palabras completas. «tomate» solo con su contexto. Tests con contraejemplos. |
| `datosResumenDia` (campos nuevos) | `HojaResumenDia`, `textoResumenDia`, lectura en voz | Que el texto local o `hayDatos` cambien | Los campos van fuera de `datos` y el texto local no los usa. `spec117*` y `spec256` se corren. |
| Prompt y contexto del resumen | `gemini.resumirDiaConGemini` | Datos personales de más | Solo números y la etiqueta del objetivo, como en el consejo del día. Nada de nombre ni texto libre. |
