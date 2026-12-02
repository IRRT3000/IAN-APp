# Spec 160 — Estados en cero que invitan a empezar

Origen: opinión del equipo de diseño sobre los principios de UX pendientes (`marketing/diseno/principios-pendientes.md`, 1 dic 2026), aprobada por Ian para planear.

## Problema
Con 0 registros, Nutrición muestra «0 kcal» y «0 g» en cuatro sitios, e Inicio muestra «–» en Ánimo y Sueño. Se ve vacío en capturas y no dice qué hacer.

## Criterios de aceptación
- **CA-1:** Nutrición sin comidas del día: en lugar de calorías 0 y los tres macros en 0, una sola línea «Registra tu primera comida de hoy» con el botón de registrar; los macros aparecen con el primer registro.
- **CA-2:** Inicio, anillos de Ánimo y Sueño sin dato: debajo del anillo, «Anotar» en color apagado (en vez de «–»), y tocar el anillo abre el registro correspondiente. Los 6 anillos se mantienen.
- **CA-3:** Accesibilidad: cada estado vacío se lee como acción («Anotar ánimo», «Registrar tu primera comida de hoy») con rol de botón.
- **CA-4:** Tests de los estados vacíos y de que con datos todo se ve como hoy.

**Depende de:** Spec 158.
