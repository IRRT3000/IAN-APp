# Plan — Spec 165
1. `tokens.js`: añadir `fontSize` (CA-1). En `typography`: `display` 800→700, `callout` y `caption` 500→400.
2. Script de codemod fuera del repo (Node o Python), por archivo de `src/components/**/*.{js,jsx}`:
   - `fontSize: (\d+)` literal → `fontSize: TOKENS.fontSize.<paso>` según el mapeo del CA-2. Solo coincidencias exactas de número literal (no expresiones).
   - `fontWeight: '(500|800|900|bold)'` → peso del CA-3.
   - Si el archivo no importa `TOKENS`, añadir `import { TOKENS } from '<ruta relativa>/theme/tokens';`.
   - Imprimir lista de cambios por archivo para revisar.
3. CA-4: tras el codemod, buscar en los estilos tocados pares `fontSize` + `lineHeight` numérico donde `lineHeight < nuevo tamaño` y corregir a mano.
4. Archivos >500 líneas: revisar con `git diff <archivo>`, no leerlos completos.
5. Test `__tests__/spec165Tipografia.test.js` (CA-5) y regenerar snapshots afectados (`-u` solo en los que fallen por estilos; revisar diff).
6. Jest de los archivos tocados; al final la suite completa una vez.
7. Revisión visual en build web a 390 px de las 5 pestañas y Configuración: nada cortado ni solapado (los 11→12 son los que más riesgo tienen en filas apretadas).

## Correcciones tras la revisión del plan
- Regex con decimales: `fontSize:\s*(\d+(?:\.\d+)?)(?=\s*[,}\n])`. Mapeo de decimales: 11.5 y 12.5 → xs; 13.5 → sm; 14.5 → md; 15.5 → base (onboarding `estilosParte1/2/3.js`). Cifra real: 315 literales en 37 archivos (todos ya importan `TOKENS`; el import queda como salvaguarda).
- Alcance ampliado a `src/utils/barraPestanas.js` (`ESTILO_ETIQUETA_TAB`, 11 → `xs`) y `src/utils/filaMinutos.js`; actualizar `__tests__/barraPestanas.test.js`.
- Test del CA-5 con AST (`@babel/parser`, como `__tests__/tamanoTexto.test.js`): en `src/components`, `src/theme` y esos dos utils, `fontSize` solo como referencia (`TOKENS.*`, variable o expresión), nunca número literal; `fontWeight` solo `'400'|'600'|'700'` o referencia a `TOKENS.*`.
- Tests a revisar: `tokensV2.test.js`, `spec161Etiquetas.test.js`, `tamanoTexto.test.js`, `barraPestanas.test.js`. Snapshots: `caracterizacionCambioFisico`, `caracterizacionOnboarding`, `humoComponentes`.
