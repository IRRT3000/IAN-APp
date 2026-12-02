# Spec 237: los interruptores de recordatorio tienen nombre propio
Origen: ronda 12 (Emilio, lector de pantalla). En Ajustes, «Estudio», «Agua» y «Comida» eran a la vez el interruptor del recordatorio y otro control (pestaña o «Qué cuenta en tu día»): el lector decía lo mismo para dos cosas distintas.
## Criterios
- CA-1: el nombre accesible de cada interruptor de recordatorio de hábito es «<hábito>: recordatorio» (empieza por el texto visible, Spec 108). El texto visible no cambia.
- CA-2: `InterruptorFila` acepta `etiqueta` opcional para el nombre accesible; sin ella, sigue usando `titulo` (los demás interruptores no cambian).
