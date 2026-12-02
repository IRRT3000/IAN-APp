# Plan — Spec 174
1. Script de una pasada sobre `src/components` (no estilos ni `onboarding/base.js`): textos JSX y cadenas entre comillas en MAYÚSCULAS con espacio o paréntesis → frase normal; siglas intactas; unidades en minúscula. Se revisó la lista completa (107) y se excluyó un trazado SVG que el patrón tomaba por texto. (CA-1)
2. `cambioFisico/renderCabeceraLista.js`: Cámara y Galería `secundario`; «Anotar peso» `primario`. `SesionEstudioModal.jsx`: fondo `accent`, texto e ícono `onAccent`. `base/InterruptorFila.jsx`: pista activa `accent`. (CA-2)
3. `entrenamientos/HojaSesionEjercicio.jsx`: título «Kilos movidos». (CA-3)
4. Tests: mismos textos por mapeo exacto; `/^Descanso /` → `/^Descanso \d/` (la etiqueta «Descanso entre series» ya no es mayúscula); la prueba de Spec 164 sin primarios condicionales; snapshots. (CA-4)
