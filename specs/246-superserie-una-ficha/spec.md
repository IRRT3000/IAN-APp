# Spec 246: una superserie guarda una ficha por ejercicio

Ronda 8 (Marco) y decisión de Ian (2026-12-02): cada ronda de una superserie se guardaba como una ficha nueva. Tres rondas de press + remo daban 6 fichas, cuando deberían ser 2. Cambia el CA-5 de la Spec 121, donde «7 pasos guardan 7 registros».

## Criterios
- CA-1: al terminar un paso de superserie con `ronda > 1`, si ese día ya hay una ficha del mismo ejercicio y del mismo implemento creada en esta rutina (`creadoEn >= rutina.empezadaEn`, que la 238 no desplaza), sus series se añaden a esa ficha y siguen la numeración (4, 5…). No se crea otra.
- CA-2: la ronda 1, los pasos fuera de superserie, otro día o una rutina anterior crean una ficha nueva, como antes.
- CA-3: «Rutina terminada» cuenta las series y el volumen de cada ronda una sola vez.
- CA-4: si no se encuentra la ficha (por ejemplo, porque la ronda 1 se saltó), se crea una nueva.
