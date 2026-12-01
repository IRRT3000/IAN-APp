# Spec 156 — Constancia y cifras que se mueven solo cuando cambian

Origen: reels de Charles Liu que mandó Ian (1 dic 2026, «20 principios de UX y animación» y «20 términos de diseño»; `marketing/referencias-reels/`). Ian pidió llevar a IXN las animaciones y principios que sirvan. Reglas comunes: Reanimated en el hilo de UI, hápticos por `haptics.js`, todo respeta «Quitar animaciones» (`usePreferenciaMovimiento`) y la regla «frecuencia de uso»: lo que se usa muchas veces al día anima poco o nada. Lo implementa `subagente-motion`.

## Problema
La tarjeta «Tu constancia» (Spec 150) y las cifras de Inicio aparecen fijas. Un movimiento breve cuando algo cambia guía la vista (staging) sin cansar, si se respeta la frecuencia de uso.

## Criterios de aceptación
- **CA-1:** Al registrar algo que vuelve activo el día de hoy, la celda de hoy del mapa de 8 semanas se rellena con slow-in/slow-out (escala 0.6→1 y color, 250 ms) y la cifra «N de 14 días activos» cuenta hasta el nuevo valor (≤ 300 ms).
- **CA-2:** Frecuencia de uso: al abrir Inicio normalmente NO hay animación; solo cuando el valor cambió desde la última vez que se vio (se guarda el último valor mostrado en memoria de la sesión).
- **CA-3:** Los anillos de Inicio (ya animados) usan la misma curva ease-out y ≤ 300 ms cuando cambian por un registro; la primera carga del día puede durar hasta 600 ms.
- **CA-4:** Con «Quitar animaciones», todo aparece en su valor final.
- **CA-5:** Tests: anima solo con cambio, no al reabrir sin cambios; respeta movimiento reducido.

**Relación:** comparte `ContadorAnimado` con la Spec 154.

## Ajuste de diseño (1 dic 2026)
Propuesto: celda a 300 ms para terminar junto con la cifra. No aplicado: los tests distinguen la celda de la cifra por su duración; queda para cuando se toque esta tarjeta.
