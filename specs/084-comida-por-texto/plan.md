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

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS, Sonnet; 3 BLOQUEANTES)
- **«No es una comida» (B1).** El prompt de texto pide `"nombre": "No es una comida"`, cifras en 0 e `"ingredientes": []` cuando el texto no describe comida. En `ModalComidaManual`, si el nombre coincide con /no es una comida/i y las calorías no son > 0: aviso «No entendimos una comida en ese texto. Escribe qué comiste, por ejemplo "2 huevos y una tostada".» con rol de alerta, `anunciarError`, háptico de error, y no se tocan los campos ni se muestra la lista. Caso en CA-3.
- **Totales por diferencia (B2 y B3).** Al cambiar los gramos de un ingrediente, cada total pasa a `max(0, total actual del campo + (suma nueva − suma anterior))`, con calorías enteras y macros a 1 decimal. Así, si la lista no suma exactamente el total (aceite u otros que la IA no listó) el primer toque solo mueve lo que cambió, y si el usuario editó un total a mano, el siguiente toque parte de su valor. Función pura `aplicarCambioIngredientes(totalesActuales, anterior, nueva)`. Test con suma ≠ total y con un total editado a mano. En `ModalAnalisisComida`, `ingredientes` vuelve a `[]` al empezar cada `ejecutarAnalisis`.
- **Texto enviado.** `texto = [nombre, descripcion].map(trim).filter(Boolean).join('. ')`. El saneado del texto del usuario (recorte por `Array.from` a `LIMITE_DESCRIPCION_COMIDA` y `"` → `'`) pasa a un helper `limpiarTextoUsuario` compartido por los dos prompts. El cálculo de `contextoPerfil` también se extrae a `construirContextoPerfilComida(perfil)` y lo usan las dos funciones.
- **Edición.** Los ingredientes no se guardan: la lista solo vive mientras el modal está abierto. En edición, «Calcular con IA» sobrescribe las cifras y no toca el nombre.
- **Llamada en curso.** Con el modal cerrado (ref `montado`) el resultado se descarta. Si el usuario cambió el nombre o la descripción mientras esperaba, el resultado también se descarta (se compara el texto enviado con el actual) y se avisa «Cambiaste el texto: vuelve a calcular».
- **Nombre devuelto.** Se recorta a `LIMITE_NOMBRE_COMIDA`.
- **Teclado.** `Keyboard.dismiss()` al pulsar «Calcular con IA».
- **Accesibilidad.** «− 10 g» y «+ 10 g» con `aria-disabled` en los topes, objetivo táctil ≥ 44 pt; el anuncio se hace con `anunciar` (sustituye al anterior).
- **`sanearIngredientes`.** Acepta números como texto con coma; `id` es el índice tras filtrar; el tope de 15 se aplica tras sanear.
- **CA-5.** `ModalComidaManual` sin IA no cambia su aspecto (snapshot igual si existe). Al cerrar: `MEMORY.md` y evaluar `TROUBLESHOOTING.md`.
