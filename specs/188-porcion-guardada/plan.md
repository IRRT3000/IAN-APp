# Plan Spec 188

1. `src/services/storage.js`:
   - `normalizarComidaNueva`: añadir `...([0.5, 1.5, 2].includes(Number(nuevaComida?.porcion)) ? { porcion: Number(nuevaComida.porcion) } : {})`.
   - `actualizarComida`: si `cambios.porcion !== undefined`, la comida actualizada lleva `porcion` cuando sea 0,5, 1,5 o 2, y no lo lleva en otro caso (se omite con un `Object.fromEntries` que filtra `porcion` de `original`). Si no viene, se conserva.
2. `src/components/NutricionView.jsx`, al añadir un plato reciente (en torno a la línea 586): `...(conPorcion ? { porcion: factor } : {})`. La normalización descarta el 1.
3. `src/components/ModalComidaManual.jsx`:
   - `porcionGuardada = [0.5, 1.5, 2].includes(Number(comidaInicial?.porcion)) ? Number(comidaInicial.porcion) : 1`.
   - `base` = lo anotado ÷ `porcionGuardada`, con las kcal sin redondear para que el redondeo se haga al escalar.
   - `factor` empieza en `porcionGuardada`.
   - `cambiarValor` en kcal: la coincidencia del chip y el ratio usan esa base. El ratio pasa a ser `kcal / base.kcal`, así que los macros quedan en base × ratio.
   - `guardar`: si `conPorcion`, añade `porcion: factor ?? 1` al objeto que se pasa a `onGuardar`.
   - Coma: `aTexto` devuelve `String(v).replace('.', ',')`. En `calcularConIA` y `cambiarIngredientes`, `String(x)` pasa a `String(x).replace('.', ',')`.
4. `NutricionView.handleGuardarManual`: `actualizarComida(id, { ...valores, tipo })` ya pasa `porcion`. Al crear, `guardarComida` recibe `porcion` solo si viene, y el modal de creación no lo manda.
5. Tests:
   - Nuevo `__tests__/spec188PorcionGuardada.test.js` (storage CA-1, CA-3, CA-4; modal CA-2, CA-5).
   - Ajustar `spec186EditarPorcion` si cambia algo.
   - Correr los tests de comida (comidaPorTexto, codigoBarrasUI, comidaManual y los que rendericen ModalComidaManual).
