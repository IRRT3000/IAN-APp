# Spec 157 — Ritmo rápido y toques fáciles

Origen: reels de Charles Liu que mandó Ian (1 dic 2026, «20 principios de UX y animación» y «20 términos de diseño»; `marketing/referencias-reels/`). Ian pidió llevar a IXN las animaciones y principios que sirvan. Reglas comunes: Reanimated en el hilo de UI, hápticos por `haptics.js`, todo respeta «Quitar animaciones» (`usePreferenciaMovimiento`) y la regla «frecuencia de uso»: lo que se usa muchas veces al día anima poco o nada. Lo implementa `subagente-motion`.

## Problema
Hay transiciones de 600–1600 ms en la app (algunas en acciones frecuentes) y controles pequeños (íconos «…», (i), flechas de semana, −/+ de agua) que se fallan al tocar. Principios: timing ágil (< 300 ms en UI), ley de Fitts y áreas de toque más grandes que lo que se ve, frecuencia de uso.

## Criterios de aceptación
- **CA-1:** Auditoría de duraciones (`grep duration`): toda transición de UI en acciones frecuentes (cambiar de pestaña o de día, abrir/cerrar hojas y menús, marcar series) dura ≤ 300 ms; las excepciones (celebraciones, primera carga) quedan listadas con su motivo en el spec.
- **CA-2:** Áreas de toque: todo control interactivo de menos de 44×44 lleva `hitSlop` hasta 44×44 sin cambiar su aspecto (íconos «…», (i), flechas de la semana, −/+ de agua, chips pequeños).
- **CA-3:** Frecuencia de uso: en Live Mode, «Serie N hecha» no anima nada más que el cambio de estado (sin rebotes), porque se pulsa decenas de veces por sesión.
- **CA-4:** Test de guarda que falle si un control con `onPress` de los componentes listados no alcanza 44×44 (tamaño + hitSlop).
