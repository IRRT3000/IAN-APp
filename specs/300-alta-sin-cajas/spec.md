# Spec 300: el alta sin cajas

## Por qué
Ian eligió «Directo, mismo estilo» para Ajustes, el alta y los modales (decisión 23 del grill-me de «sin cajas»). Las pestañas ya no tienen cajas, pero el alta (la primera pantalla que ve alguien nuevo) sigue llena de tarjetas con fondo, borde y esquinas: los pilares de bienvenida, la tarjeta del nombre, las de sexo y objetivo, los «instrumentos» de medidas, los paneles en vivo, el pasaporte final y el aviso de error.

## Qué cambia
El alta usa el mismo lenguaje que el resto: grupos separados por una línea fina, opciones como filas con una raya a la izquierda cuando están elegidas, cifras en vivo sin recuadro y avisos con raya. Los controles (pasos +/−, ruedas de fecha, botón de cabecera, «Empecé hoy», campos de texto) se quedan como están.

## Criterios de aceptación
- **CA-1 Bienvenida.** Los pilares (`heroPilarCard`) no tienen fondo, borde completo ni radio: son filas separadas por una línea fina inferior. El icono (`heroPilarIconBox`) va sin fondo ni borde.
- **CA-2 Nombre.** `inputSectionCard` no tiene fondo, borde ni radio. El campo de texto no cambia.
- **CA-3 Opciones de sexo y objetivo.** `sexCard` y `objectiveCard` no tienen fondo ni radio. Sin elegir llevan una raya izquierda transparente de `borders.widthFocus` (nada salta al elegir). Elegidas, la raya es `accent`, el título sigue en `textPrimary` en negrita y se ve el icono de marca (`check-circle` o el radio con `check`) en `accent`. Ya no hay textos en `textInverse` sobre fondo blanco. Los círculos de icono (`sexCardIconCircle`, `objectiveIconBox`) van sin fondo ni borde. El radio (`objectiveRadioOuter`) sigue siendo un círculo: sin elegir con borde `borderStrong`, elegido con borde `accent`. Siguen con `accessibilityRole="radio"` y `accessibilityState.checked`, y miden 44 de alto como mínimo.
- **CA-4 Los pasos de días (`stepperPillBtn`) no cambian de aspecto.** Hoy usan `objectiveCardActive` y `objectiveTitleTextActive`; pasan a sus propios estilos con los mismos valores de ahora.
- **CA-5 Medidas y paneles en vivo.** `instrumentCard` queda sin fondo, borde completo ni radio, con `paddingBottom` y línea fina inferior `borderSubtle`. `anthropometryLiveCard`, `timelineLiveCard` y `liveAgePanel` quedan sin fondo, borde ni radio (cifras sueltas). `bioCalibrationBanner` y `geminiCalibrationBox` pasan a raya izquierda `borders.widthFocus` en `borderStrong`, sin fondo ni radio.
- **CA-6 Pasaporte final.** `passportCard` no tiene fondo, radio ni bordes laterales: solo línea superior e inferior de `borders.widthFocus`, cuyo color sigue animando `pasaporteCardBorderStyle`. `passportStatusBadge` es texto, sin píldora (sin fondo, borde ni radio).
- **CA-7 Aviso de error.** `errorBannerRow` (en `OnboardingBienvenidaModal`) no tiene fondo ni radio: raya izquierda `borders.widthFocus` en `danger`.
- **CA-8** Solo tokens; ningún hex ni `Tarjeta` nuevo; los controles nombrados arriba no cambian.
- **CA-9** Test `__tests__/spec300AltaSinCajas.test.js` que fija CA-1 a CA-8. Los tests y snapshots que cambien a propósito (por ejemplo `caracterizacionOnboarding`) se anotan en `tasks.md`.
