# Spec 155 — La IA responde al instante (esqueleto y entrada por partes)

Origen: reels de Charles Liu que mandó Ian (1 dic 2026, «20 principios de UX y animación» y «20 términos de diseño»; `marketing/referencias-reels/`). Ian pidió llevar a IXN las animaciones y principios que sirvan. Reglas comunes: Reanimated en el hilo de UI, hápticos por `haptics.js`, todo respeta «Quitar animaciones» (`usePreferenciaMovimiento`) y la regla «frecuencia de uso»: lo que se usa muchas veces al día anima poco o nada. Lo implementa `subagente-motion`.

## Problema
Mientras la IA piensa (3–15 s) solo se ve «Analizando…». Por el umbral de Doherty (responder en < 400 ms) parece lenta, y cuando llega el texto aparece de golpe.

## Criterios de aceptación
- **CA-1:** Esqueleto: en < 100 ms tras pulsar «Analizar mi sesión», «Explicar mi semana» o el consejo del día, la tarjeta muestra la forma del resultado (1 barra gruesa para el veredicto, 3 finas para viñetas, 1 bloque para «Próxima vez») con un brillo suave que recorre de izquierda a derecha (1.2 s en bucle).
- **CA-2:** Entrada por partes (staging): al llegar el resultado, el veredicto entra primero (fade + 8 px hacia arriba, 200 ms, ease-out) y luego cada viñeta y la «Próxima vez» con 60 ms de diferencia.
- **CA-3:** Con «Quitar animaciones»: esqueleto estático (sin brillo) y el resultado aparece de una vez.
- **CA-4:** Accesibilidad: el esqueleto se anuncia una vez como «Analizando tu sesión» y queda oculto al lector; al terminar se anuncia «Análisis listo».
- **CA-5:** Tests: el esqueleto aparece al pulsar, se cambia por el resultado y respeta movimiento reducido.

## Ajuste de diseño (1 dic 2026)
Brillo del esqueleto a opacidad 0.3 con `Easing.inOut(quad)`: a 0.6 lineal se veía como un código de barras sobre negro OLED.
