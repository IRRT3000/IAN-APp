# Spec 183 · Bug: conteo de pesos en «Revisión semanal»

Origen: ronda 2 (Mariana). Con 3 pesos en 2 días (ayer y dos hoy) la tarjeta decía «Llevas 2 pesos en 1 día».

Causa: `estimarGasto` cuenta días con peso (la serie es de un punto por día) y `diasTramo` son los días entre el primero y el último, pero `textoFalta` los llamaba «pesos» y «en N días».

## Criterios
- CA-1: el texto dice lo que se cuenta: «Necesito tu peso de al menos 4 días distintos, con 14 días o más entre el primero y el último. Llevas 2 días con peso, con 1 día entre el primero y el último.»
- CA-2: la regla de cálculo no cambia (solo el texto).

Fuera de alcance: ocultar la tarjeta los primeros días (decisión de diseño pendiente).
