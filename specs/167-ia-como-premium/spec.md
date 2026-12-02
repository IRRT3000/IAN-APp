# Spec 167 — Funciones con IA como algo premium, no como error

Origen: auditoría anti «AI slop» y grill-me con Ian (2 dic 2026): «visibles con estilo IA, bloqueo al tocar».

## Problema
Sin clave, cada botón de IA (12 usos de `BotonIA`) se ve apagado, con candado y la nota «Necesita tu clave de Gemini», que además se corta en Nutrición. Para un usuario nuevo parece un error. Con el login de Google e IA incluida en camino, deberían verse como una función deseable.

## Criterios de aceptación
- **CA-1:** `BotonIA` sin clave: mismo tamaño y forma que el botón con clave, variante secundaria, con un ícono «destello» propio (estrella de 4 puntas en SVG, 16 px, color `accent`) en lugar del candado; sin la nota de texto debajo. Solo lleva una pequeña marca «IA» (texto `caption`, `accent`) a la derecha del título.
- **CA-2:** Al tocarlo sigue explicando qué falta y ofrece «Ir a Configuración» (comportamiento actual de `avisarSinClaveIA`). El nombre accesible conserva que no está disponible y por qué (`etiquetaSinClave`).
- **CA-3:** Con clave, el botón usa el mismo destello en lugar del ícono de IA actual (una sola identidad visual de IA en toda la app).
- **CA-4:** El caso «con clave pero sin datos» (`motivoNoDisponible`, Spec 117) mantiene su nota de motivo: ese sí es un estado a explicar.
- **CA-5:** Nada se corta a 320 px (Foto y Galería en Nutrición caben en una línea). Tests de `BotonIA` actualizados (sin clave, con clave, sin datos); suite en verde.
