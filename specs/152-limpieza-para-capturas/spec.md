# Spec 152 — Menos ruido en las pantallas

Origen: prueba de la app por el equipo de marketing (1 dic 2026, `marketing/prueba-app/growth.md` y `guionista.md`). Objetivo del lote: pantallas que se entiendan en 1 s y se puedan compartir, para los slideshows sin cara (`marketing/faceless/formatos-sin-cara.md`).

## Problema
Detalles que ensucian cada captura: «Completa tu perfil» se repite en 3 pantallas, la bienvenida dice «Son 11 preguntas» (asusta), el botón rojo «Borrar» está siempre a la vista en cada ejercicio y hay notas técnicas largas a la vista.

## Criterios de aceptación
- **CA-1:** «Completa tu perfil» aparece en un solo lugar (la «Siguiente acción» de Inicio) con barra de progreso; Nutrición y el resto muestran, como mucho, un enlace pequeño.
- **CA-2:** La bienvenida cambia el texto a «Unos 2 minutos para ajustar tus metas» (sin el número de preguntas).
- **CA-3:** En la tarjeta de un ejercicio de Entrenos, «Borrar» pasa a un menú «…» junto con «Editar»; borrar sigue pidiendo confirmación y se puede deshacer como hoy.
- **CA-4:** Las notas técnicas («Meta automática según tu perfil…», «Se envía a Google Gemini…») pasan a un ícono de información que abre el texto completo; el texto no se elimina.
- **CA-5:** (decidido por Ian, 1 dic 2026) Los 6 anillos de Inicio se mantienen tal cual; no se ocultan Ánimo ni Sueño.
- **CA-6:** Tests de texto actualizados (spec112 y los que busquen esos textos) y accesibilidad del menú «…».

## Nota de implementación (revisión de código)
- Físico conserva su botón «Completar perfil» dentro de la sección de perfil (acción del propio formulario, no un aviso repetido): excepción aceptada al CA-1.
- La línea «Activo X de los últimos 14 días» sigue también en la tarjeta de motivación: la protegen los tests de la Spec 116 (ventana y regreso con diciembre). Unificarla queda para una spec futura.
