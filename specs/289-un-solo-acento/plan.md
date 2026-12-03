# Plan 289

1. `src/components/NutricionView.jsx` ~953: quitar `color={TOKENS.colors.dato.calorias}` de la barra de kcal (CA-1).
2. Mismo archivo ~992: quitar `color={TOKENS.colors.dato[tono]}` de la barra de cada macro. Si `tono` queda sin uso, quitarlo del arreglo y de la desestructuración (CA-1).
3. Mismo archivo, dentro del `map` de macros: `const exceso = porEncima ? formatearDecimal(totalesDia[clave] - metaMostrada[clave]) : null;` (`formatearDecimal` ya importado). El texto `Por encima de la meta` → `` `+${exceso} g` ``; en las dos etiquetas accesibles `', por encima de la meta'` → `` `, ${exceso} gramos por encima de la meta` `` (CA-2). Estilo `textoPorEncima` se queda (ya es `textSecondary`).
4. `src/components/nutricion/TarjetaAgua.jsx` ~140: quitar `color={C.dato.agua}` (CA-1).
5. `src/components/inicio/HojaRegistro.jsx:243`: `dato.agua` → `textSecondary` (CA-3).
6. Actualizar a propósito `__tests__/tokensV3.test.js` (~58–61: esperar `accentWhite`; las líneas ~21–23 usan `BarraProgreso` con color propio y no se tocan), `__tests__/datosSeguros.test.js` (~183 regex «, por encima de la meta» → «, 30 gramos por encima de la meta» y ~184 `getByText('+30 g')`) y cualquier otro que `grep -rn "dato\.\(agua\|calorias\|proteina\|carbohidratos\|grasa\)\|Por encima de la meta" __tests__` muestre ligado a estas barras (CA-5). Regenerar solo snapshots afectados y anotarlos.
7. Test nuevo `__tests__/spec289UnSoloAcento.test.js`: CA-1 y CA-3 estáticos (leer archivo y buscar el patrón), CA-2 con render de Nutrición con grasa por encima, CA-4 estático acotado a las `<BarraProgreso` de NutricionView y TarjetaAgua (sin `danger|error` en sus props), para no chocar con otros usos de `error`. Localizar las líneas por texto: 287 y 288 las mueven.
8. `npm run gate`.
