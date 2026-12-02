# Plan Spec 209
1. `EntrenamientosView.jsx`: `diasConEntreno = useMemo(() => [...new Set(entrenamientos.map((e) => e?.fecha).filter(Boolean))], [entrenamientos])` y pasarlo a `SelectorSemanal` en lugar de `diasConActividad`.
2. La prop `diasConActividad` de EntrenamientosView queda sin uso: se quita de la firma y de `App.js` (solo esa prop; `diasConActividad` de App sigue para Inicio).
3. Test: con un entreno el lunes y comida el martes, solo el lunes lleva punto (mirar cómo `SelectorSemanal` expone el punto en tests existentes).
