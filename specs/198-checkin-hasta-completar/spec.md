# Spec 198: «¿Cómo estás hoy?» sigue hasta tener ánimo y sueño

Origen: ronda 6 (Renata, bug B2). Anotó el ánimo, volvió a la app y la tarjeta ya no estaba, aunque faltaba el sueño.

## Criterios
- CA-1: la tarjeta del día «checkin» cuenta como pendiente mientras falte el ánimo (si el área Ánimo está activa) o el sueño (si el área Sueño está activa). Con las dos áreas activas y solo el ánimo puesto, la tarjeta sigue en Inicio.
- CA-2: con el ánimo puesto y el sueño sin anotar, el título de la tarjeta es «Falta tu sueño de hoy»; con el sueño puesto y sin ánimo, «Falta tu ánimo de hoy». Sin ninguno, «¿Cómo estás hoy?».
- CA-3: tras cambiar las horas de sueño en la tarjeta abierta, junto al valor se ve «Guardado».
- CA-4: `hayCheckinRegistrado` no cambia (actividad del día y mapa siguen igual).
