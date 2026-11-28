# Tareas — Spec 070
- [x] T1 Prompt nuevo y foto primero en la petición (RF-1, RF-2, CA-1, CA-2)
- [x] T2 Textos sin jerga en el modal (RF-4, CA-4)
- [x] T3 «Cambiar foto» del mismo origen y modal que no se vuelve a montar (RF-5, CA-3)
- [x] T4 `npm run gate` (CA-5)
- [x] T5 Revisión de código (Opus)
- [x] T6 `MEMORY.md`

## Cierre
- Implementada por Claude Code (rol `implementador`). Revisión del plan (Sonnet): PLAN_APROBADO con notas, aplicadas. Revisión de código (Opus): CODIGO_APROBADO con 6 MENOR; se añadieron el sonido de error en «sin comida», el escape de comillas de la descripción y los tests de cancelar y de cámara.
- La foto siempre iba en la petición; el problema era que el prompt hacía de la descripción una «verdad base» y dejaba la foto para lo secundario. Ahora la foto identifica plato y porción, y la imagen va antes del texto.
- La captura de Físico en la vista previa del dueño era, casi seguro, una captura de pantalla elegida en la galería: ahora Gemini responde «No se ve comida en la foto» y el modal lo avisa sin pasar a la revisión.
- Sin emulador: allí no hay clave de Gemini. Falta probarlo en el celular con la clave real (foto con detalles, sin detalles y una captura de pantalla). Gate en verde.
