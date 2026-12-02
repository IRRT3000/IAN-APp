# Spec 225: el descanso arranca al marcar la serie
Origen: ronda 10 (Joaquín). En una plantilla (reps ya escritas) el descanso arrancaba solo al teclear el peso (Spec 101 RF-9, de antes de la casilla de la Spec 120) y al marcar la serie no se reiniciaba, así que el descanso real salía corto. Contradice la pista de la Spec 200 «Toca el número al terminar la serie».
## Criterios
- CA-1: en una plantilla, escribir peso y reps de una fila y esperar 1 s no arranca el descanso ni anuncia «Descanso de».
- CA-2: marcar la serie 1 anuncia «Serie 1 hecha. Descanso de 90 segundos» y arranca el descanso.
- CA-3: marcar otra serie con el descanso en marcha lo reinicia a la duración completa (se anuncia de nuevo).
- CA-4: desmarcar y volver a marcar la misma serie no lo reinicia (Spec 194).
- CA-5: superseries (`descansoEnSuperserie`) y «Agregar serie» siguen igual.
