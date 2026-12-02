# Plan Spec 186

Archivo: `src/components/ModalComidaManual.jsx` (490 líneas) y un test nuevo `__tests__/spec186EditarPorcion.test.js`.

1. Importar `Chip` de `./base` y `FACTORES_PORCION`, `escalarPlato`, `textoFactor` de `../utils/buscarPlatos`.
2. `base` (useState perezoso, solo edición): kcal y macros numéricos de `comidaInicial` (`Number(...) || 0`). `conPorcion = esEdicion && base.calorias > 0`.
3. Estados `factor` (1 al abrir) y `macrosManuales` (false).
4. `elegirPorcion(f)`: `escalarPlato({ nombre: '', kcal: base.calorias, ...macros base }, f)` → `setValores` con los cuatro como texto (`aTexto`), `setFactor(f)`, `setMacrosManuales(false)`. Háptico `vibrarSeleccionBascula` como en HojaAnadirReciente.
5. `cambiarValor`: si `conPorcion`:
   - clave `calorias`: `setFactor(null)`; si `!macrosManuales` y `numeroEstricto(texto) > 0`, escalar macros con `r = kcal / base.calorias` (redondeo 1 decimal) en el mismo `setValores`; `setFactor` al factor cuyo `round(base*f)` iguale las kcal, si lo hay.
   - otra clave: `setMacrosManuales(true)`.
   La validación y el anuncio de errores siguen igual.
6. JSX: antes de «Calorías y macros», si `conPorcion`: etiqueta «Porción», fila `radiogroup` de `Chip` (etiqueta `textoFactor`, etiqueta accesible «½ porción», «2 porciones»…), y el texto de ayuda del CA-4 (`styles.textoAyuda`).
7. Estilo `filaPorcion` con tokens (igual a `fila` de HojaAnadirReciente).
8. Tests: CA-1 (½ sobre 640/30/60/32 → 320/15/30/16), CA-2 (kcal 320 → macros a la mitad; kcal vacía no toca macros), CA-3 (editar proteína y luego kcal → macros no cambian; elegir 2 los fija), CA-5 (sin fila al crear), y que «Guardar cambios» envía los valores escalados.

## Cambios tras la revisión del plan
- (BLOQUEANTE 1) `calcularConIA`, `cambiarIngredientes` y `usarProducto` reemplazan los valores: ahí `setFactor(null)` y `setMacrosManuales(true)`. Ninguna porción queda elegida y las kcal ya no escalan macros desde una base vieja; elegir una porción vuelve a lo anotado ×factor.
- `base` lee los macros con el mismo fallback `?? comidaInicial.macros?.x`.
- El escalado por kcal parte siempre de `base`, no del valor actual, y `setValores` sigue en forma funcional.
- Test extra: abrir y cancelar sin tocar no pide descartar; tras elegir ½ y volver a 1, tampoco cambia nada visible respecto a lo anotado (valores enteros).
