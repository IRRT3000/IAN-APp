# Plan — Spec 163
1. Crear `src/components/base/Tocable.jsx` (forwardRef, pasa todas las props; `activeOpacity` por defecto 0.72; si `disabled` y `estiloDesactivado !== false`, añade `{ opacity: 0.4 }` al final del `style`). Exportar en `base/index.js`.
2. Codemod con un script (fuera del repo): en cada archivo de `src/components` que importa `TouchableOpacity` de `react-native`, quitarlo de ese import, añadir `Tocable` al import de `base` (ruta relativa correcta según carpeta) o crear el import; reemplazar `<TouchableOpacity`/`</TouchableOpacity>` por `<Tocable`/`</Tocable>`; borrar `activeOpacity={…}`. Revisar el diff a mano en los archivos > 500 líneas solo por `git diff`.
3. Revisar antes del codemod si algún sitio ya tiene su propio estilo de desactivado (opacidad o color) → en esos pasar `estiloDesactivado={false}`; buscar `disabled=` en los archivos afectados.
4. `public/index.html`: regla `:focus-visible` del CA-3 junto a la de la Spec 137.
5. Jest: buscar tests que usen `TouchableOpacity` (`grep -rl TouchableOpacity __tests__`) y actualizar; correr esos y luego la suite completa una vez.

## Correcciones tras la revisión del plan
- Cifras reales: 54 `activeOpacity` en 35 archivos de `src/components` (no 260).
- Codemod también para `activeOpacity` en objetos de estilo/props (p. ej. `NutricionView.jsx:~1155`, `activeOpacity: 0.8`): quitar esa clave. Conservar `ref=` (Tocable con `forwardRef`; 6 archivos lo usan). Confirmar que no hay `createAnimatedComponent(TouchableOpacity)`.
- `Tocable` acepta `style` objeto, arreglo o función; la opacidad de desactivado se añade sin aplanar (arreglo `[style, {opacity:0.4}]`; si `style` es función, envolverla). «Estilo propio de desactivado» = cualquier `style` o `color` condicionado a la misma variable que `disabled`; ahí `estiloDesactivado={false}`.
- Ningún archivo de `base/` importa `TouchableOpacity`, así que exportar `Tocable` desde `base/index.js` no crea ciclos; `Tocable` no importa nada de `base`.
- Tests: añadir `'Tocable'` a `ENVOLTORIOS_TACTILES` en `accesibilidadEstatica.test.js:16` (actualizar deudas toleradas si cambian de clave); `rutinas.test.js:~349` acepta `Tocable` en su regex; regenerar snapshot de `caracterizacionCambioFisico`. `diasPasados` y `entrenosSemanasAnteriores` mockean react-native: comprobar que siguen pasando.
