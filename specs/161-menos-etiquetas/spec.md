# Spec 161 — Menos etiquetas y menos texto

Origen: auditoría anti «AI slop» del equipo de diseño (doc «IXN: diseño sin AI slop», 2 dic 2026). Grill-me con Ian: quitar las etiquetas obvias y dejar el resto como título corto en minúsculas.

## Problema
Casi cada tarjeta lleva encima una etiqueta pequeña en MAYÚSCULAS con letras separadas (TU CONSTANCIA, SIGUIENTE ACCIÓN, PLAN DE REPASO…). Es el patrón más típico de las apps hechas con IA. Además, varias tarjetas explican en dos frases lo que el botón ya dice.

## Criterios de aceptación
- **CA-1:** El token `typography.label` deja de transformar a mayúsculas y de separar letras (sin `textTransform`, `letterSpacing` 0), con 13 px y peso 600. Todos los textos que lo usan (encabezados de sección, etiquetas de métricas y de anillos) se ven en forma de oración («Tu constancia», «Calorías»).
- **CA-2:** Los 5 estilos que escriben `textTransform: 'uppercase'` a mano (Configuración, resumen del día del mapa, catálogo de ejercicios y dos en la bienvenida) quedan sin mayúsculas forzadas ni espaciado extra.
- **CA-3:** Se quita la etiqueta «Siguiente acción» de Inicio: la tarjeta empieza por su sugerencia, que pasa a ser el encabezado accesible (rol `header`).
- **CA-4:** Textos más cortos: Entrenos vacío «Aún no hay ejercicios hoy.»; Estudio vacío «Aún no hay sesiones hoy.»; Plan de repaso «Qué repasar, según tus últimos 14 días.»; Revisión semanal sin la nota «Funciona mejor si registras todo lo que comes.».
- **CA-5:** Los tests que buscaban los textos viejos se actualizan; el resto de la suite pasa.
