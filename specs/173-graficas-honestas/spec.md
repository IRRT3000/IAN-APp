# Spec 173 — Gráficas honestas

Origen: testers del 2 dic 2026 (Diego, Valeria, Sofía: B4). Aprobada por diseño y marketing.

## Criterios de aceptación
- **CA-1:** la gráfica de progreso por ejercicio ajusta el eje al rango: con datos de 40 a 113 kg el eje va de 40 a 120 (antes de 0 a 200 y la línea quedaba aplastada). Se añaden los pasos 3 y 4 × 10ⁿ a la lista de pasos «bonitos»; los casos que ya cumplían siguen igual.
- **CA-2:** la gráfica de peso de Físico usa una escala de al menos 4 kg centrada en los datos: 57,5 → 58 ya no va de la barra mínima a la máxima (el «bloque blanco» de Sofía) y 0,4 kg no parecen un salto (Valeria).
- **CA-3:** tests de ambas escalas; suite en verde.

Fuera: «Peso promedio» es la tendencia suavizada (ya con 1 decimal cuando hace falta), no la media simple; la línea con media móvil que pidió Valeria queda como idea.
