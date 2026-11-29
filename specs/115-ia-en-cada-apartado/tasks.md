# Tareas de la Spec 115

Estado: plan APROBADO el 2026-11-29. La revisión pidió CAMBIOS_REQUERIDOS con 3 bloqueantes; la re-revisión los dio por resueltos y dejó menores, ya aplicados. Sale de la respuesta 2 del grill-me de ian (18:43 UTC).

- [x] 1. `useClaveIA`, el evento desde `apiKeyStorage` y el contador de versión (CA-2).
- [x] 2. `BotonIA` propio, sin `disabled` en la web, y los textos comunes (CA-1, CA-4).
- [x] 3. `onAbrirConfiguracion`/`abrirConfiguracionGemini` en las 5 vistas.
- [x] 4. Aplicar el botón en Nutrición, Físico (modal y «Comparar»), Estudio (con apuntes) e Inicio (tarjeta sin clave) (CA-1, CA-5).
- [x] 5a. `analisisSesion.js`: esquema, prompt, validador y caso en `gemini.js`.
- [x] 5b. Almacenamiento por día con prefijo y control de generación.
- [x] 5c. `TarjetaAnalisisSesion` en Entrenos (CA-3).
- [x] 6. Nota de privacidad con lista cerrada (CA-6).
- [x] 7. Tests, gate, Playwright con y sin una clave falsa (Tab, clic y 0 peticiones), video (CA-7). El commit queda para quien coordina (el implementador no hace commits).

## Cierre de la implementación (2026-11-29)
- Gate en verde: 201 suites, 3290 pruebas, lint sin avisos y `bundle:check` limpio.
- Chromium (export web en :8126, clave falsa y Gemini interceptado con `page.route`): 111 comprobaciones OK a 390 y 320 px, con y sin «Más grande». Video de 26 s en `/tmp/claude-0/impl115/video/spec115-recorrido.webm`.
- Desviaciones: el botón sin clave lleva `aria-disabled="true"` también en la web (decisión de ian: «siempre visible, desactivado»; se pone en el nodo con un ref porque el Pressable de RNW lo quita, y sin `disabled` nativo para que siga enfocable). Inicio recibe una prop nueva `onAbrirConfiguracionIA` en lugar de cambiar `onAbrirConfiguracion`, que también usa el engranaje. Físico y Nutrición conservan su botón propio con clave (llevan la nota de privacidad con `NotaPrivacidadIA`).
- Falta probar en un teléfono: TalkBack/VoiceOver sobre un botón con `aria-disabled` que sí responde al doble toque.
- MENOR de la revisión de código (2–7) aplicados: el recorte de 60 días no borra lo recién guardado; el consejo se habilita con `claveIA.disponible`; «Analizando…» por día; Físico no pinta el botón activo mientras se lee la clave; `useClaveIA` devuelve la instantánea congelada; tests de doble toque en Estudio y «Comparar». Este último halló un doble toque real en «Comparar» (dos llamadas): ahora hay un candado con ref en `useAccionesCambioFisico`. Gate: 3294 pruebas en verde.
