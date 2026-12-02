# Spec 176 · Primer paso y cierre de entreno

Origen: testers de la noche del 2026-12-02 (Sofía no sabía por dónde empezar; Diego y Valeria echaron de menos un cierre al terminar la rutina). Aprobada por diseño y marketing (decision-diseno.md, decision-marketing.md).

## Criterios
- **CA-1.** Si el historial no tiene ningún entreno y hoy no hay ejercicios, «Siguiente acción» de Inicio dice «¿Tu primer entreno? Empieza con un plan en casa, sin material.» y su botón «Empezar en casa» abre Entrenos con la lista de rutinas y planes abierta.
- **CA-2.** Al terminar el último ejercicio de una rutina sale una hoja «Entreno terminado» con los ejercicios y series de esa pasada, los kilos movidos (si hay) y los récords (o «Sin récords esta vez.»), con un solo botón primario «Listo».
- **CA-3.** Sin rachas ni confeti; la hoja usa `ModalAccesible`, que apaga el fundido con «Quitar animaciones».
