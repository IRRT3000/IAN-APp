# Spec 168 — Encabezado común y semana solo donde sirve

Origen: auditoría anti «AI slop» y grill-me con Ian (2 dic 2026): «Encabezado común, semana donde sirve».

## Problema
El botón de la esquina superior hace algo distinto en cada pestaña (Ajustes en Inicio, buscar en Entrenos, meta en Nutrición, perfil en Físico, materias en Estudio) con íconos parecidos y sin pista. Inicio usa un título más grande que las demás. Y la tira de 7 días se repite en 4 pestañas, también en Físico, donde los chequeos son semanales y no diarios.

## Criterios de aceptación
- **CA-1:** Las 5 pestañas usan `EncabezadoPantalla` con el mismo tamaño de título (`title1`, sin `grande` en Inicio) y la misma acción de esquina: ícono `settings`, etiqueta «Abrir configuración», que abre Ajustes (`abrirConfiguracion` de `App.js`, nueva prop `onAbrirAjustes` en cada vista; no se reutiliza `onAbrirConfiguracion`, que hoy abre la sección de Gemini).
- **CA-2:** Las acciones que estaban en la esquina pasan al contenido, junto a lo que controlan, como enlace de `EncabezadoSeccion` o chip:
  - Entrenos: «Catálogo» (abre el catálogo en modo búsqueda) a la derecha del encabezado «Hoy · N ejercicios».
  - Nutrición: «Meta» (abre `ModalMetaNutricion`) en la sección de Calorías.
  - Estudio: chip «Materias» con ícono `sliders` al final de la fila de chips de materias (abre la gestión).
  - Físico: «Editar» (o «Completar» sin perfil real) en el encabezado «Tu perfil», con la misma lógica de la Spec 093.
- **CA-3:** Físico sin tira de semana: la fecha seleccionada queda en hoy y la lista muestra los chequeos de todas las fechas, del más reciente al más antiguo, agrupados por fecha con su encabezado legible (`fechaEncabezado`). El vacío pasa a «Sin chequeos todavía…» solo si no hay ninguno. Anotar peso y fotos siguen guardando con la fecha de hoy.
- **CA-4:** Entrenos, Nutrición y Estudio conservan su tira de semana sin cambios.
- **CA-5:** Accesibilidad: cada acción movida conserva su nombre accesible anterior. Tests de las 5 vistas y de `App` actualizados; suite en verde.
