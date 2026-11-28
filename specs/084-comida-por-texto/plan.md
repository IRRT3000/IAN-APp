# Plan — Spec 084

## Archivos
- **`src/utils/ingredientes.js`** (nuevo, puro): `MAX_INGREDIENTES = 15`, `GRAMOS_MIN = 1`, `GRAMOS_MAX = 2000`, `PASO_GRAMOS = 10`.
  - `sanearIngredientes(lista)` → `[{ id, nombre, gramos, gramosBase, base: { calorias, proteinas, carbohidratos, grasas } }]` (`id` = índice; `base` = cifras para `gramosBase`).
  - `escalarIngrediente(ing, gramos)` acota los gramos y devuelve `{ ...ing, gramos }`.
  - `cifrasDe(ing)` = base × gramos / gramosBase.
  - `sumarIngredientes(lista)` → `{ calorias (entero), proteinas, carbohidratos, grasas (1 decimal) }`.
- **`src/services/gemini.js`** (archivo grande: grep y rangos):
  - el JSON pedido en `construirPromptAltaPrecision` suma `"ingredientes"` (sin tocar el resto del prompt);
  - `construirPromptTexto(tipoComida, contextoPerfil, texto)` y `analizarComidaPorTexto` (mismo perfil que la foto; `imagenesBase64: []`);
  - `interpretarComida` añade `ingredientes: sanearIngredientes(resultado?.ingredientes)`.
- **`src/components/nutricion/ListaIngredientes.jsx`** (nuevo): presentacional, `ingredientes` y `onCambiar(lista)`; anuncia con `anunciar`; hápticos ligeros con `Pulsable haptico="ligero"`.
- **`src/components/ModalComidaManual.jsx`**: props `conIA` y `perfilUsuario`; estados `descripcion`, `calculando`, `errorIA`, `ingredientes`; al cambiar la lista, escribe los totales en `valores`. La llamada se descarta si el modal se cerró (ref `montado`).
- **`src/components/ModalAnalisisComida.jsx`** (grep y rangos): guarda `ingredientes` del resultado; en la revisión pinta `ListaIngredientes` y al cambiar escribe los totales en los campos editables.
- **`src/components/NutricionView.jsx`**: pasa `conIA={tieneClave === true}` y `perfilUsuario` a `ModalComidaManual`.

## Tests
- `__tests__/ingredientes.test.js` (CA-1), `__tests__/comidaPorTexto.test.js` (CA-2, CA-3, CA-4) con `fetch` y la clave simulados como en `geminiNutricion.test.js`.

## Riesgos
- Los tests existentes del prompt de la foto pueden comparar el texto: se actualizan solo por la línea de ingredientes.
- CSP web: la llamada es al mismo dominio de Gemini, sin cambios.
- El modal manual usa la Spec 029 para el teclado; el campo multilínea nuevo va dentro del `ScrollView`.
