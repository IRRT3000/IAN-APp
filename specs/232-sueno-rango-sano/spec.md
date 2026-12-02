# Spec 232: el sueño se cumple entre 7 y 10 h
Origen: ronda 11 (Paola). 14 h de sueño salían como meta cumplida (check), porque el anillo usaba valor ≥ 7.
## Criterios
- CA-1: el anillo de sueño de Inicio muestra el check solo entre 7 y 10 h (incluidas); con más de 10 h, anillo lleno sin check (como las calorías por encima).
- CA-2: `estadoSueno(h)` en `utils/estadoMeta.js`: 'en-curso' por debajo de 7 (o sin dato), 'cumplida' de 7 a 10 y 'por-encima' por encima de 10.
