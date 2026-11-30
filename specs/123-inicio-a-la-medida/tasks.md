# Tareas de la Spec 123

Estado: IMPLEMENTADO (pendiente de revisión de código). Plan APROBADO (la revisión pidió cambios con 5 bloqueantes, resueltos en «Ajustes»; la re-revisión dio PLAN_APROBADO). Es la idea 3, aprobada por ian a las 18:43 UTC (los días pasados se recalculan al vuelo). Va después de la 122. Se apoya en la 116 (`resumenReciente`) y, si ya está, en la 117.

- [x] 1. `preferenciaAreas.js` con cola, saneo, respaldo y recarga (CA-1).
- [x] 2. Motor del mapa: contexto con `areasActivas`, App, `avisarCambioHabitos`, `DaySummaryModal`, leyenda y subtítulo (CA-2, CA-4).
- [x] 3. Anillos de Inicio y Siguiente acción, incluida la regla de regreso (CA-3).
- [x] 4a. `resumenSemanaHabitos` y la cuenta efectiva (CA-5).
- [x] 4b. Textos de la meta en la tarjeta, en Entrenos y en Inicio; celebración solo con entreno (CA-5).
- [x] 5. `SeccionAreasDia` con el selector de la meta en Configuración (CA-1, CA-7).
- [x] 6a. Alta: enlace «No entreno» en `PASO_EXPERIENCIA` con la fecha de hoy y las áreas de salud (CA-6).
- [x] 6b. Alta: `pasosDelFlujo` sin `PASO_PROTEINA`, el contador de pasos y la celebración sin «Desde» (CA-6).
- [x] 6c. Edición con Entreno desmarcado (CA-6).
- [x] 7. La línea del médico en `ModalMetaNutricion` (CA-8).
- [x] 8. Gate, Playwright y dejar el diff listo (CA-7, CA-9, CA-10).
- [x] 9. MEMORY.md; INC en TROUBLESHOOTING solo si surge algo.
