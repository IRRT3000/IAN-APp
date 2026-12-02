# Spec 205: el peso del alta no se marca «En ayunas»
Origen: rondas 6 y 7. El peso del alta se guardaba con el momento sugerido por la hora («En ayunas» a las 8) sin preguntarlo.
## Criterios
- CA-1: el registro de peso que crea el alta guarda `momentoDia: ''`.
- CA-2: en Físico, un peso sin momento muestra solo la hora («08:57»), sin « · » colgando. Los pesos con momento se ven igual que antes.
