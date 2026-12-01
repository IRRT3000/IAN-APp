# Spec 153 — La IA escribe los números con cifras

## Problema
Desde la Spec 149 (veredicto «citable»), el análisis de la sesión a veces escribe los números con letra: «superaste tu récord previo con setenta kilos», «nueve repeticiones». En una captura o en la tarjeta para compartir se lee peor que «70 kg» y «9 repeticiones». Lo vio Ian al probar el lote 148–152.

## Criterios de aceptación
- **CA-1:** Los prompts de análisis de la sesión, explicar progreso, explicar la semana y consejo del día incluyen la regla: «Escribe los números con cifras (70 kg, 10 repeticiones, 3 días); nunca con letra.»
- **CA-2:** El resumen del día (se lee en voz alta, Spec 117) no cambia.
- **CA-3:** Tests: cada uno de esos 4 prompts contiene la regla; el del resumen del día no.
