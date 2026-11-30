# Spec 176 · Primer paso y cierre de entreno

Origen: testers de la noche del 2026-12-02 (Sofía no sabía por dónde empezar; Diego y Valeria echaron de menos un cierre al terminar la rutina). Aprobada por diseño y marketing (decision-diseno.md, decision-marketing.md).

## Criterios
- **CA-1.** Si el historial no tiene ningún entreno y hoy no hay ejercicios, «Siguiente acción» de Inicio dice «¿Tu primer entreno? Empieza con un plan en casa, sin material.» y su botón «Empezar en casa» abre Entrenos con la lista de rutinas y planes abierta.
- **CA-2.** Al terminar una rutina, el único resumen es la tarjeta «Rutina terminada» de la Spec 139 (integrada esta noche). Diseño retiró la hoja modal de la 176 porque apilaba modales al cerrar Live Mode. La tarjeta dice «Kilos movidos» (con kg) y no lo muestra con 0 kg; «Analizar mi sesión» queda como secundario.
- **CA-3.** Sin rachas ni confeti.
