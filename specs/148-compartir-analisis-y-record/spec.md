# Spec 148 — Compartir el análisis de la IA y los récords

Origen: prueba de la app por el equipo de marketing (1 dic 2026, `marketing/prueba-app/growth.md` y `guionista.md`). Objetivo del lote: pantallas que se entiendan en 1 s y se puedan compartir, para los slideshows sin cara (`marketing/faceless/formatos-sin-cara.md`).

## Problema
El análisis de la sesión es la pantalla que más vende, pero no se puede compartir. Ya existe «Compartir entreno» (Spec 085: `ModalCompartirEntreno` + `TarjetaCompartirEntreno`, `react-native-view-shot` + `expo-sharing`), que solo comparte el resumen del entreno.

## Criterios de aceptación
- **CA-1:** En `TarjetaAnalisisSesion`, con un análisis listo, aparece el botón «Compartir» (accesible, con `accessibilityLabel`). Abre el mismo modal de compartir con una nueva variante «análisis».
- **CA-2:** La tarjeta de la variante «análisis» es vertical 9:16 (1080×1920 al capturar), estilo Dark Luxury: arriba el ejercicio y la fecha legible, en grande el veredicto (resumen) del análisis, hasta 3 viñetas, la «Próxima vez» destacada y la marca «IXN» abajo. No muestra nombre, foto ni datos del perfil.
- **CA-3:** Si la sesión tiene récord (`esRecord`), la tarjeta lleva la insignia «Récord» con el peso; la tarjeta de compartir entreno de siempre sigue igual.
- **CA-4:** Se captura la tarjeta visible (regla de la Spec 085: nunca una vista oculta) y se comparte con el menú del sistema; en web, descarga el PNG. Si falla, mensaje claro y nada se rompe.
- **CA-5:** Tests: la variante «análisis» pinta veredicto, viñetas, próxima vez e insignia solo con récord; el botón no aparece sin análisis.

## Nota de implementación
- CA-4 en web: igual que la Spec 085, compartir solo aparece donde `puedeCompartir` (Android/iOS); en web no se muestra el botón (capturar en web necesitaría `html2canvas-pro`). Aceptado para este lote.
