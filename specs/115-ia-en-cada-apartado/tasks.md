# Tareas de la Spec 115

Estado: plan APROBADO el 2026-11-29. La revisión pidió CAMBIOS_REQUERIDOS con 3 bloqueantes; la re-revisión los dio por resueltos y dejó menores, ya aplicados. Sale de la respuesta 2 del grill-me de ian (18:43 UTC).

- [ ] 1. `useClaveIA`, el evento desde `apiKeyStorage` y el contador de versión (CA-2).
- [ ] 2. `BotonIA` propio, sin `disabled` en la web, y los textos comunes (CA-1, CA-4).
- [ ] 3. `onAbrirConfiguracion`/`abrirConfiguracionGemini` en las 5 vistas.
- [ ] 4. Aplicar el botón en Nutrición, Físico (modal y «Comparar»), Estudio (con apuntes) e Inicio (tarjeta sin clave) (CA-1, CA-5).
- [ ] 5a. `analisisSesion.js`: esquema, prompt, validador y caso en `gemini.js`.
- [ ] 5b. Almacenamiento por día con prefijo y control de generación.
- [ ] 5c. `TarjetaAnalisisSesion` en Entrenos (CA-3).
- [ ] 6. Nota de privacidad con lista cerrada (CA-6).
- [ ] 7. Tests, gate, Playwright con y sin una clave falsa (Tab, clic y 0 peticiones), video y commit (CA-7).
