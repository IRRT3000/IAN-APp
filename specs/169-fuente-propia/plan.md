# Plan — Spec 169
1. `npx expo install @expo-google-fonts/barlow-condensed @expo-google-fonts/inter-tight` (si la red falla, parar y avisar; no usar `npm i`).
2. `src/theme/fuentes.js`: mapa `FAMILIAS = { texto: {400,600,700}, cifras: {600,700} }` con los nombres exportados por los paquetes, y `familiaPara(fontSize, fontWeight)`.
3. `App.js`: `useFonts({...})` con los 5 archivos; mientras `!cargadas && !error` se mantiene la carga actual (localizar la pantalla de carga existente con grep); con `error`, seguir sin fuentes.
4. `base/Texto.jsx`: tras `escalarEstilo`, aplanar (`StyleSheet.flatten`), y si no hay `fontFamily`, añadir la de `familiaPara` y quitar `fontWeight`. Memo para no recalcular. Un flag `fuentesListas` (contexto simple o módulo) para no aplicar familias si no cargaron.
5. Tests: `__tests__/spec169Fuente.test.js`; mock de `useFonts` en el setup de Jest si hace falta; regenerar snapshots afectados revisando que el diff sea solo `fontFamily`/`fontWeight`.
6. Revisión visual a 390 y 320 px con «Normal» y «Más grande» (pestañas, anillos, Live Mode, Configuración), y el bundle web exportado (que las fuentes carguen en la web).

## Correcciones tras la revisión del plan
- Umbral de 20 px sobre el tamaño BASE (antes de `escalarEstilo`): en `Texto.jsx` aplanar el estilo original, decidir familia con su `fontSize`, y después escalar. Con «Más grande» un texto de 17 px no salta a Barlow.
- Pantalla de carga: `App.js` no tiene; usar `expo-splash-screen` (`preventAutoHideAsync` al importar y `hideAsync` cuando `loaded || error`) si ya está en el proyecto; si no, `return null` hasta `loaded || error` (con `npx expo install expo-splash-screen` solo si hace falta). En web se acepta el breve FOUT.
- Comprobar los nombres reales exportados por los paquetes y ejecutar `npx expo-doctor` tras instalar.
- `familiaPara` cubre `'bold'`, numéricos y `undefined` (= 400). Se quita `fontWeight` también en web (evita negrita sintética).
- `tabular-nums`: verificar que Barlow Condensed tenga cifras tabulares; si no, aceptar y anotarlo (las cifras animadas pueden bailar 1 px). `fontStyle: italic` en `DaySummaryModal`: se acepta la itálica sintética. Los `fontFamily` monoespaciados de Configuración se respetan.
- Flag de fuentes listas: módulo `fuentes.js` con `marcarFuentesListas()` y `fuentesListas()`; los tests lo controlan con `jest.mock` o llamando a la función.
- Snapshots: revisar solo `fontFamily`/`fontWeight`.
