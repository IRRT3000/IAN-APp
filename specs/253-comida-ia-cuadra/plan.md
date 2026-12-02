# Plan Spec 253

1. `src/services/gemini.js` (CA-1, CA-2):
   - `interpretarComida`: sanear ingredientes primero; si la lista no está vacía, `const s = sumarIngredientes(lista)` (importar de `utils/ingredientes`) y usar `s` para calorías y los tres macros (también en `macros`). Sin lista, igual que hoy.
   - `construirPromptTexto`, paso 2: reemplazar por «Solo suma aceite, mantequilla o azúcar si la preparación descrita normalmente los lleva (frito, guisado, capeado, endulzado) y dilo en "detalles". Nunca los añadas a bebidas, productos envasados o instantáneos ni alimentos crudos.» Añadir paso: «No supongas versiones light, descremadas, sin azúcar o zero si el usuario no lo dice: usa la versión normal (un refresco normal lleva unos 10,6 g de azúcar por cada 100 ml).»
   - Ambos prompts (foto y texto): línea final «Las cifras del total deben ser la suma exacta de las cifras de "ingredientes".» En el de foto, el mismo aviso de no suponer versiones light.
2. `src/utils/ingredientes.js` (CA-3, CA-5): `ingredientesGuardados(lista)`: valida la forma guardada (`nombre`, `gramos`, `gramosBase`, `base` con los 4 campos ≥ 0, máx. 15) y devuelve copias limpias con `id` por índice; lo inválido se omite; si no es array, `[]`.
3. `src/services/storage.js` (CA-3, CA-5):
   - `normalizarComidaNueva`: si `ingredientesGuardados(nuevaComida.ingredientes)` no está vacío, añade `ingredientes`; si `textoIA` es texto no vacío, añade `textoIA` (recortado a `LIMITE_DESCRIPCION_COMIDA` o 300 caracteres).
   - `actualizarComida`: si `cambios.ingredientes` es array, guardar `ingredientesGuardados(...)` (vacío = quitar la clave); si `cambios.textoIA` es string, lo mismo; si no llegan, se conservan (ya pasa por `...sinPorcion`).
4. `src/components/ModalComidaManual.jsx` (CA-3, CA-4): estado inicial `ingredientes` = `ingredientesGuardados(comidaInicial?.ingredientes)`, `descripcion` = `comidaInicial?.textoIA || ''`. En `guardar`, añadir `ingredientes` y `textoIA: descripcion.trim()` al objeto de `onGuardar`. `usarProducto` ya los vacía.
5. `src/components/ModalAnalisisComida.jsx` (CA-3): `onGuardar` recibe también `ingredientes`.
6. `src/components/NutricionView.jsx` (CA-3): `handleGuardarManual` y el guardado de la foto pasan `ingredientes`/`textoIA` tal cual (comprobar que el objeto llega a `guardarComida`/`actualizarComida`).
7. `src/services/respaldo.js` (CA-5): comprobar que una comida con `ingredientes` pasa la validación; si la forma de comidas es estricta, permitir las dos claves.
8. Tests `__tests__/spec253.test.js`: CA-1 (interpretarComida con suma distinta al total), CA-2 (textos de prompt), CA-3/CA-5 (storage), CA-4 (render del modal en edición con ingredientes y cambio de gramos).

## Notas de la revisión del plan (PLAN_APROBADO)
- Paso 7: `respaldo.js` no valida la forma de las comidas (`topesRespaldo.js` `comidaEnRango` admite claves extra): no tocarlo; basta un test de ida y vuelta.
- `ingredientesGuardados` exige `gramos` y `gramosBase` entre `GRAMOS_MIN` y `GRAMOS_MAX` y reutiliza `MAX_INGREDIENTES`.
- Al guardar, los modales envían el estado actual de `ingredientes` (gramos ajustados); storage lo pasa por `ingredientesGuardados`.
