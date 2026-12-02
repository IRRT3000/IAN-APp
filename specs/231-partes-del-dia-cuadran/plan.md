# Plan 231
1. `src/utils/repartoPorcentajes.js` nuevo y puro: `repartirRedondeo(valores)` (null se queda null; devuelve enteros cuya suma es `Math.round(suma)`, por restos mayores, desempate por orden).
2. `src/components/heatmap/DaySummaryModal.jsx` (~136): calcular los aportes exactos de las filas, repartirlos con `repartirRedondeo` y usarlos en `aporte` y `etiqueta`.
3. Test puro y de suma en `spec230a233`.
