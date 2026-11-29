# Tareas — Spec 089
- [x] Extraer `caloriasConObjetivo`, `aplicarPisoKcal` y `repartoMacros` de `detalleMetaNutricional` (mismo resultado).
- [x] `src/utils/gastoAdaptativo.js`: `estimarGasto`, `metaPropuesta` y textos.
- [x] `src/components/nutricion/TarjetaRevisionSemanal.jsx` e inserción en `NutricionView` (solo hoy).
- [x] Tests: `__tests__/gastoAdaptativo.test.js` (CA-1, CA-2) y `__tests__/revisionSemanalUI.test.js` (CA-3).
- [x] `npm run gate` en verde (CA-4, 1714 tests).
- [x] Revisión de código: CODIGO_APROBADO. Menores aplicados: el padre se entera aunque la sección se oculte, `falta: 'datos'` con texto neutro para gastos poco realistas, «Tu meta ya encaja con tu gasto real.».
- Pendiente menor: mover `perfilCompleto` a `metaNutricional.js`.
