# Spec 301: ánimo y sueño solo desde «Hoy te falta»

## Por qué
En la maqueta A de Inicio que eligió Ian (grill-me 22), la tarjeta «¿Cómo estás hoy?» desaparece: ánimo y sueño se anotan desde «Hoy te falta» o desde su anillo. Tras la Spec 294 la tarjeta sigue saliendo sola como tarjeta del día cuando falta el ánimo o el sueño, y repite lo que ya dice «Hoy te falta».

## Qué cambia
- La tarjeta del día ya no elige el check-in por estar pendiente. Solo se abre cuando se pide: fila «Ánimo» o «Sueño» de «Hoy te falta», anillo de ánimo o sueño, o «Ánimo y sueño» en la hoja «Registrar» (todos usan `irACheckin`, que ya fuerza la tarjeta y hace scroll).
- Al pedirla se ve igual que hoy (sin caja, Spec 294), y «Otra tarjeta» la quita como hoy.
- Sin pendientes de ánimo o sueño, nada cambia.

## Criterios de aceptación
- CA-1: con ánimo o sueño pendientes y sin pedirlo, Inicio no pinta `animos` ni «¿Cómo estás hoy?»; la tarjeta del día es otra candidata (consejo, semana pasada, etc.) o ninguna.
- CA-2: tocar «Falta ánimo: anotar ánimo y sueño», el anillo de ánimo o «Ánimo y sueño» en la hoja abre la tarjeta en edición, como hoy.
- CA-3: los tests que fijaban que el check-in pendiente salía solo (`spec158InicioCuatroBloques` 161-180 y los que fallen) se actualizan a propósito para entrar por «Hoy te falta»; anotados en `tasks.md`. `npm run gate` en verde.
