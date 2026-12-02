# Spec 229: la ayuda de «Tendencia» no dice «media»
Origen: ronda 10 (Joaquín). Con 62,8 y 63 kg la tarjeta dice «Tendencia: 62,8 kg» y debajo «Media de tus pesos», pero la media sería 62,9. La tendencia es una media exponencial (Spec 081), no la media simple.
## Criterios
- CA-1: la ayuda bajo «Tendencia» dice «Tu peso sin los altibajos de cada día: cambia poco a poco.»
- CA-2: el test de la Spec 210 comprueba el texto nuevo.
