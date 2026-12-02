# Plan 251
1. `PanelConfiguracionLateral.jsx`:
   - Nuevo estado `masOpciones` (false), que se reinicia a false cada vez que el panel se abre, en el mismo efecto que reinicia `geminiAbierta` (~271-276).
   - Se mueven sin cambios tres bloques de JSX: Sonido + Entrenos (desde `{/* Spec 024` hasta antes de `{/* Spec 123`), Respaldo + Informe (desde `{/* Spec 025` hasta antes de `{/* Spec 103 (RF-5)`) y Datos (desde `{/* Spec 103 (RF-6)` hasta antes de `{/* Créditos`). Van tras Ayuda, dentro de `{masOpciones ? (<>…</>) : null}`, precedidos por el botón «Más opciones».
   - El botón reutiliza el patrón y los estilos de la cabecera plegable de Gemini (`cabeceraGemini`) con icono chevron-down o chevron-up, o un `Pulsable` con tokens.
2. Tests: los que usan Sonido, RPE, Respaldo, Informe o Borrar datos dentro del panel pulsan antes «Más opciones…». Test nuevo `__tests__/spec251.test.js` para CA-1 a CA-4.
