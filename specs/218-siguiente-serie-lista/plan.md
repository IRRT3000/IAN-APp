# Plan 218
1. `src/components/LiveModeModal.jsx`, `alternarHecha`: tras `marcarHecha`, si `resultado.marcada`, `finales` = `resultado.series` con la fila `idx+1` rellenada según CA-1 (peso de `resultado.series[idx].peso`; requiere `copiaAuto === true`, `!hecha`, peso vacío, `!corporal`, `!sinColumnaPeso`, `itemRutina?.segundos !== true`); se conserva `copiaAuto`. Usar `finales` en `seriesRef`, `setSeries` y `persistirDraftInmediato`. Si no se marcó, igual que hoy.
2. Tras marcar: `setCampoActivo((prev) => (prev?.idx === idx ? (finales[idx + 1] ? { ...prev, idx: idx + 1 } : null) : prev))`.
3. Tests en `__tests__/spec217a221.test.js`: copia a la fila siguiente con `copiaAuto`; no pisa un peso escrito; desmarcar no cambia la siguiente; los ± pasan a la serie 2.
