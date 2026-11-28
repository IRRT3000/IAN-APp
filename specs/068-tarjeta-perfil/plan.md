# Plan — Spec 068

## Archivos
- **Nuevo `src/utils/textosPerfil.js`** (puro, sin AsyncStorage): `textoEdadCorto(anios)` → `{ valor, unidad }`; `textoEntrenoCorto({ anios, mesesTotales, dias })` → `{ valor, unidad }` (usa `mesesTotales` y `dias` de `calcularTiempoEntrenando`; si `mesesTotales === 0 && dias === 0` → «Hoy»); `textoPesoCorto(kg)` → «74» o «74,5» (redondeo a 1 decimal, coma decimal).
- **`src/components/base/FilaMetricas.jsx`**: prop `columnas` (por defecto `undefined`). Con `columnas={2}`: `flexWrap: 'wrap'`, `columnGap: layout.cardGap`, `rowGap: spacing.md`, celda `flexBasis: '47%'`, `flexGrow: 1`, `minWidth: 0`, sin divisores; una columna (`flexBasis: '100%'`) si `fontScale > 1.3 && width < 340`. Sin la prop, el código actual queda igual.
- **`src/components/cambioFisico/renderCabeceraLista.js`**: los 4 items con `valor`, `unidad`, `etiquetaAccesible` (RF-4) y `pie`. El pie lleva `accessibilityElementsHidden` e `importantForAccessibility="no-hide-descendants"` para no leerse dos veces. `columnas={2}`, `conDivisores={false}`. Se quita `alturaMetrosPerfil` del destructurado si deja de usarse (no del contexto).
- **`src/components/cambioFisico/estilosParte1.js`**: `subvalorBio` → `caption`, `textSecondary`, `marginTop: TOKENS.spacing.xs`, y `numberOfLines={2}` en el texto.
- **Tests**: `__tests__/textosPerfil.test.js` (CA-1), `__tests__/tarjetaPerfil.test.js` (CA-2, con `CambioFisicoView` y el patrón de `caracterizacionCambioFisico`), y casos de `FilaMetricas` (CA-3) mockeando `useWindowDimensions`.
- Snapshot de `caracterizacionCambioFisico` se actualiza (CA-5).

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS sin BLOQUEANTE, Sonnet)
- **Pie oculto y tests.** El pie sigue oculto al lector; en `tarjetaPerfil.test.js` las consultas de los pies usan `{ includeHiddenElements: true }`.
- **`columnas={2}` anula `compacta`.** En ese modo se usa un estilo de fila propio (sin el `gap` base, con `columnGap` 12 y `rowGap` 16) y se ignora del todo la rama `compacta` (fontScale > 1.2): ni celda al 45 % ni cambio de divisores.
- **Etiquetas accesibles.** Las arma `etiquetaPerfil(etiqueta, { valor, unidad }, pie)` en `textosPerfil.js`, con test: «Entrenando: 27 días, desde el 01/11/2025»; «Entrenando: hoy, desde el …». Unidades largas en la etiqueta: «cm» → «centímetros», «kg» → «kilogramos».
- **Pie del peso.** «Último registro» solo si hay algún registro con peso (`listaRegistros[0].pesoKg > 0`); si el peso viene del perfil, «Del perfil». `textoPesoCorto` devuelve «—» si el número no es finito o es ≤ 0.

## Riesgos
- `subvalorBio` está en `estilosParte1.js`, que `escala4pt` no vigila; aun así los valores nuevos son tokens múltiplos de 4.
- `pie` dentro de la celda pero fuera del nodo `accessible` de `Metrica`: por eso se oculta del lector y su texto va en `etiquetaAccesible`.
