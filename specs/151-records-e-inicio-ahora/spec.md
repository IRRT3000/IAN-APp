# Spec 151 — Récords celebrados y «Inicio → Ahora»

Origen: prueba de la app por el equipo de marketing (1 dic 2026, `marketing/prueba-app/growth.md` y `guionista.md`). Objetivo del lote: pantallas que se entiendan en 1 s y se puedan compartir, para los slideshows sin cara (`marketing/faceless/formatos-sin-cara.md`).

## Problema
Falta una imagen de resultado tipo «antes → ahora» (como el mapa de músculos de Stronger), y los récords solo son una etiqueta pequeña.

## Criterios de aceptación
- **CA-1:** Al guardar una serie o sesión que supera el récord de peso máximo de un ejercicio, aparece una celebración breve (banda «¡Nuevo récord! Sentadilla 70 kg» + háptico de éxito de `haptics.js`), respetando «Quitar animaciones».
- **CA-2:** En «Ver progreso» de un ejercicio, una tarjeta «Inicio → Ahora»: primer registro vs. mejor actual (peso máximo y 1RM estimado), con la diferencia en kg y en %, y el periodo («en 6 semanas»). Si solo hay un registro, no se muestra.
- **CA-3:** La tarjeta «Inicio → Ahora» se puede compartir con el modal de la Spec 148 (variante «progreso»).
- **CA-4:** Tests: detección de récord nuevo (solo si supera, no si iguala), cálculo de la diferencia y caso de un solo registro.

**Depende de:** Spec 148.
