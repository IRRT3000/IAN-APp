# Spec 132 — Atrás del navegador en la web vuelve a Inicio

## Contexto
El tester Nico (2026-11-30, M2) vio que, en la web y en la PWA, el botón Atrás del navegador (o el gesto Atrás de
Android en la PWA) desde una pestaña que no es Inicio, o desde «Tu año», sale de la app (`about:blank`). En el APK
el `BackHandler` de `App.js` lleva a Inicio y solo sale desde Inicio. Ian aprobó igualarlo (2026-11-30).

## Comportamiento esperado
- En la web, con una pestaña distinta de Inicio (o «Tu año») a la vista, Atrás lleva a Inicio y no sale de la app.
- Desde Inicio, Atrás hace lo de siempre: sale o vuelve a la página anterior del navegador.
- Con un modal abierto, Atrás sigue cerrando el modal de arriba, como en la Spec 107. Nunca cambia la pestaña de
  debajo mientras haya un modal.
- Cambiar de una pestaña a otra no añade más entradas al historial: hay como mucho una entrada propia.
- En nativo nada cambia.

## Criterios de aceptación
- **CA-1.** Web: Entrenos → Atrás deja la app en Inicio (en Playwright, `page.goBack()` no sale a `about:blank`).
- **CA-2.** Web: Inicio → «Ver año» → Atrás vuelve a Inicio.
- **CA-3.** Web: Entrenos → Nutrición → Físico → Atrás va a Inicio con un solo Atrás. Un segundo Atrás sale de
  la app como hoy desde Inicio.
- **CA-4.** Web: en Entrenos con «Registrar cardio» abierto, Atrás cierra la hoja y sigue en Entrenos. Otro Atrás
  lleva a Inicio.
- **CA-5.** Web: de Entrenos a Inicio tocando la pestaña, la entrada propia se quita (`history.back()` ignorado,
  como en la Spec 107) y un Atrás desde Inicio sale de la app.
- **CA-6.** Tests de `trampaHistorial` para la entrada «de fondo»: nunca se elige si hay un modal registrado.
  Ningún test existente cambia.

## Notas tras la revisión del plan
- El efecto depende solo de `vistaActiva !== 'bienvenida'`: Live Mode y el alta son modales y ya ganan a la entrada de fondo.
- Aceptado (igual que en la Spec 107): tras un Atrás propio, el botón Adelante del navegador vuelve a una entrada vacía.
- Verificado en Playwright (build web, 390×844): CA-1 a CA-5 en orden; desde Inicio, Atrás sale a `about:blank`.
