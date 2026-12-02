# Spec 239: nombre visible en la tarjeta de perfil a 360 px

Origen: ronda 13 (Gaby). Con «Perder grasa y ganar músculo», la etiqueta del objetivo ocupaba toda la fila y el nombre desaparecía.

## Criterios
- CA-1: la etiqueta del objetivo puede encoger (`flexShrink: 1`, `maxWidth: '45%'`) y se corta en una línea con «…» (`numberOfLines={1}`).
- CA-2: la etiqueta va en forma de oración, sin `.toUpperCase()` (Spec 161).
- CA-3: a 360 px en web, «Tu perfil» y el nombre se ven.
