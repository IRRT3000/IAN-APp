# Spec 149 — El análisis de la IA se entiende en 1 segundo

Origen: prueba de la app por el equipo de marketing (1 dic 2026, `marketing/prueba-app/growth.md` y `guionista.md`). Objetivo del lote: pantallas que se entiendan en 1 s y se puedan compartir, para los slideshows sin cara (`marketing/faceless/formatos-sin-cara.md`).

## Problema
El análisis de la sesión es un muro de texto (resumen de hasta 240 caracteres + 3 puntos de hasta 160). En una captura no se lee el mensaje principal.

## Criterios de aceptación
- **CA-1:** El resumen pasa a ser un veredicto de una sola frase, máximo 90 caracteres (`LARGO_RESUMEN_SESION`), y los puntos máximo 90 caracteres cada uno, máximo 3. El prompt lo pide así y pide que el veredicto sea una frase citable, sin emojis.
- **CA-2:** `TarjetaAnalisisSesion` muestra el veredicto en grande (tipografía de título), las viñetas debajo y la «Próxima vez» en un bloque destacado con acento verde.
- **CA-3:** Los análisis guardados con el formato largo se siguen mostrando (se recortan con «…» si hace falta) y no se invalidan.
- **CA-4:** Tests: prompt con los nuevos límites; validación recorta a 90; la tarjeta pinta el veredicto con el estilo de título.
