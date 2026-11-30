# Tareas de la Spec 124

Estado: APROBADO (la revisión pidió cambios con 3 bloqueantes, resueltos en «Ajustes»; la re-revisión dio PLAN_APROBADO). Es la idea 6 (parte de ejercicios), aprobada por ian a las 18:43 UTC. Va después de la 123. La 115 es un requisito previo.

- [x] 1. `graficaEjercicio.js`: puntos, agrupación, escala y textos (CA-1, CA-2).
- [x] 2. `GraficaEjercicio.jsx` con SVG, ejes, capa táctil, recorrido y teclado (CA-3, CA-4).
- [x] 3. `ModalProgresoEjercicio`: rango, hoja de sesión y lista pulsable (CA-3).
- [x] 4. «Explicar mi progreso» con IA, caché, `CLAVES_POR_PREFIJO` con sufijo estricto y poda al guardar y al restaurar (CA-5). Necesita que la 115 esté implementada.
- [x] 5. Gate, Playwright y dejar el diff listo (CA-6).
- [x] 6. MEMORY.md y evaluar TROUBLESHOOTING.md.

Resultado (2026-11-30, Claude Code como implementador): gate en verde (226 suites, 3780 tests). Playwright en Chromium a 390 y 320 px, normal y «Más grande», con y sin clave falsa (Gemini simulado con `route`): 208/208 comprobaciones bien. Video de 25 s. Desvíos y lo que falta en un teléfono, en el informe de la implementación.
