# Plan — Spec 173
1. `utils/graficaEjercicio.js`: `PASOS_BASE = [1, 2, 2.5, 3, 4, 5]`; comentario de `escalaEje`. (CA-1)
2. `cambioFisico/GraficaPeso.jsx`: `RANGO_MIN_ESCALA_KG = 4` y `escalaConRangoMinimo(min, max)`, usada en el `useMemo` de la escala. `alturaBarra` no cambia. (CA-2)
3. Tests: caso 40–113 en `spec124Grafica`; `escalaConRangoMinimo` y el test de alturas de `graficaPesoUI` (ya no son 120 y 12, sino ordenadas y dentro). (CA-3)
