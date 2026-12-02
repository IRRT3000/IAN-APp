# Plan Spec 191
1. `src/utils/nombresEjercicio.js`, `coincideBusquedaEjercicio`: quitar `de|del|con` como palabras sueltas de la consulta normalizada. Si queda vacía, usar la consulta original. Comparar cada palabra que queda con `includes` sobre el campo, para que «press banca» case con «press de banca». Hoy se compara la consulta entera; el cambio es: todas las palabras deben aparecer en el mismo campo.
2. `src/utils/copiaSerie.js`, `avisoCopiasAlGuardar`: nuevos textos de título, mensaje, `botonTodas` y `botonSin` según CA-2 y CA-3. El mensaje usa la serie `primera - 1` y sus valores (`lista[primera - 2]`).
3. `src/components/base/DialogoApp.jsx`, `varianteDeBoton`: un botón con `secundario: true` da la variante 'secundario' sin ser cancel. Escape y foco no cambian, porque siguen buscando `style: 'cancel'`.
4. `src/components/LiveModeModal.jsx` (~1112-1123): orden Cancelar, `botonTodas`, `{ text: botonSin, secundario: true }`.
5. Tests: ajustar `spec134ArreglosEntrenos` (textos) y añadir `spec191BuscarYCopias.test.js` (búsqueda, textos, variante del diálogo).
