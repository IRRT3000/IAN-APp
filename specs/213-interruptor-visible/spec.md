# Spec 213: el interruptor encendido se ve claro
Origen: ronda 8 (Marco). Encendido, el botón del interruptor sale del color del lienzo sobre la pista salvia y casi no se distingue de apagado.
## Criterios
- CA-1: encendido, el botón (`thumbColor` y `activeThumbColor`) usa `C.textPrimary`; apagado sigue en `C.textSecondary`.
- CA-2: el test de la Spec 182 comprueba el nuevo color (sigue fijando `activeThumbColor` para la web).
