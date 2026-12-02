# Spec 164 — Una acción principal por pantalla

Origen: regla 3 del reel (jerarquía visual) y auditoría anti «AI slop». Aprobada por Ian.

## Problema
En Inicio, un usuario nuevo ve dos botones «Registrar» verdes a la vez: el de la tarjeta de constancia vacía y el fijo de abajo. «Completar perfil» aparece también como botón grande en Físico mientras Inicio ya lo propone en su sugerencia.

## Criterios de aceptación
- **CA-1:** Inicio, constancia sin actividad: la tarjeta queda solo con su título y la frase «Tu primer día activo empieza aquí»; sin botón propio (el «Registrar» fijo de abajo es la acción principal). La prop `onRegistrar` deja de usarse en esa tarjeta y se quita de quien la pasa si no se usa en otro sitio.
- **CA-2:** Físico, sin perfil: el botón «Completar perfil» pasa de variante principal a `secundario` si hoy es `primario`, para que la acción principal de la pantalla siga siendo la del pie («Registrar peso» o la que sea hoy). Si ya es secundario, no se toca.
- **CA-3:** Repaso de las 5 pestañas a 390 px en estado nuevo y con datos: como máximo un `Boton` `primario` visible a la vez en cada una; si hay otro caso, se corrige igual (a `secundario`) y se anota en `tasks.md`.
- **CA-4:** Tests de Inicio y Físico actualizados; suite de esos archivos pasa.
