# Tareas de la Spec 117

Estado: plan APROBADO el 2026-11-29 (la revisión pidió CAMBIOS_REQUERIDOS con 1 bloqueante; la re-revisión dio PLAN_APROBADO, con los menores aplicados). Cubre la idea 2 y la respuesta 2 del grill-me (18:43 UTC). Va después de la 115 y la 116.

- [x] 1. `expo-speech` y `voz.js`. Hace falta una build nueva del APK (CA-2).
- [x] 2. `resumenDia.js` con los textos exactos (CA-1).
- [x] 3. `HojaResumenDia` y botón en Inicio, con tests y snapshots.
- [x] 4. Resumen con IA (esquema, prompt, validador y cola) (CA-3).
- [x] 5. Plan de repaso: contexto, IA, validador y `TarjetaPlanRepaso` (CA-4).
- [x] 6. Respaldo: dos prefijos con validador de contenido y tope de 30 (CA-6).
- [x] 7. Gate, Playwright y video (CA-5). Commit pendiente: lo hace la sesión principal.

Implementado por Claude Code el 2026-11-29. Gate en verde (206 suites, 3424 pruebas). Playwright: 184/184 a 390 y 320 px, normal y «Más grande», con y sin clave falsa (`/tmp/claude-0/impl117`); video de 25 s en `/tmp/claude-0/impl117/video/spec117-recorrido.webm`. Falta en un teléfono: la voz real de `expo-speech` (TalkBack y voces `es-MX`/`es-ES`), con un APK nuevo.
