# Spec 238: la pausa no cuenta en el tiempo de la rutina

Origen: ronda 13 (Gaby). Dejó la rutina a medias, volvió horas después y la tarjeta «Rutina terminada» dijo «Tiempo 242 min».

## Criterios
- CA-1: con un borrador de rutina cuyo `iniciadaEn` es T y `actualizadoEn` es T+2 min, al cargarlo en T+242 min la rutina vuelve con `iniciadaEn` = T+240 min. Al terminar, el tiempo es de unos 2 min, no 242.
- CA-2: si la pausa es de 15 min o menos, `iniciadaEn` no cambia.
- CA-3: sin rutina, o sin `actualizadoEn` válido, el borrador vuelve igual que antes.
