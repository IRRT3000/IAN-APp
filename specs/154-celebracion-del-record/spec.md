# Spec 154 — La celebración del récord se siente

Origen: reels de Charles Liu que mandó Ian (1 dic 2026, «20 principios de UX y animación» y «20 términos de diseño»; `marketing/referencias-reels/`). Ian pidió llevar a IXN las animaciones y principios que sirvan. Reglas comunes: Reanimated en el hilo de UI, hápticos por `haptics.js`, todo respeta «Quitar animaciones» (`usePreferenciaMovimiento`) y la regla «frecuencia de uso»: lo que se usa muchas veces al día anima poco o nada. Lo implementa `subagente-motion`.

## Problema
El aviso de récord (Spec 151, `FranjaMetaCumplida`) ya entra animado, pero es igual que cualquier aviso. Es el momento más compartible de la app y no se siente especial.

## Criterios de aceptación
- **CA-1:** Anticipación + squash & stretch: la insignia «Récord» hace un pequeño retroceso (escala 0.92, ~80 ms) y luego entra con resorte (sube a ~1.12 y se asienta en 1), sin pasar de 450 ms en total.
- **CA-2:** Follow-through + acción secundaria: después de asentarse, la cifra («70 kg») cuenta desde el récord anterior hasta el nuevo (≤ 400 ms) y salen 6–8 chispas pequeñas que se apagan (≤ 600 ms).
- **CA-3:** Exageración medida: háptico de éxito único al asentarse (no dos seguidos, corrige la Spec 151 en Live Mode: un solo háptico cuando hay récord).
- **CA-4:** Con «Quitar animaciones» activo, la insignia aparece sin movimiento, la cifra final directa, sin chispas; el háptico se mantiene si la preferencia de hápticos está activa.
- **CA-5:** Tests: la secuencia se programa con las duraciones previstas, sin animación con movimiento reducido y un solo háptico por récord.

## Ajuste de diseño (1 dic 2026)
Tras la opinión de `subagente-ui`: anticipación 0.96, estiramiento 1.05 (la franja es de ancho completo y 0.92/1.12 pisaba los márgenes) y opacidad de entrada 120 ms para que la anticipación se vea.
