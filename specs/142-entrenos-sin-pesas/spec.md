# Spec 142 — Entrenos para quien no levanta pesas y «Hoy toca…» arriba

Origen: ideas 10 y 11 de Ramón (testers del 30/11/2026).

## Problema
- Quien solo camina y hace ejercicios con su cuerpo ve en Entrenos «Series 0 · Volumen 0 kg», que no le dice nada.
- «PC» en la casilla de peso no se entiende («peso corporal»).
- La tarjeta del plan («Hoy toca: caminar 10 min y movilidad») queda debajo de las métricas, «Empezar ejercicio»,
  «Rutinas» y «Registrar cardio». Con letra grande hay que bajar para verla.

## Qué cambia
1. **Métricas sin pesas.** Si en los últimos 28 días (hoy incluido) hay al menos un registro de Entrenos y ninguna
   serie con peso (mayor que 0, también lastre), la tarjeta de métricas del día muestra «Ejercicios» y «Minutos»
   (los minutos de cardio del día elegido) en lugar de «Ejercicios», «Series» y «Volumen». En cuanto haya una serie
   con peso en esa ventana, vuelve a la vista de siempre. Sin ningún registro en 28 días, la vista de siempre.
2. **«PC» pasa a «Mi peso»** en toda la app: casilla de peso de Live Mode, historial («Mi peso × 8»,
   «Mi peso + 10 kg × 8», «Mi peso − 20 kg × 8»), «La última vez», tarjeta para compartir y el glosario
   («Mi peso (peso corporal)»).
3. **«Hoy toca…» arriba.** Con un plan activo, su tarjeta sale la primera en Entrenos (tras el aviso de día pasado,
   si lo hay), antes de las métricas y los botones.

## Fuera de alcance
- No cambia cómo se guardan los datos; los registros viejos se leen igual.
- El CSV y el PDF mensual conservan sus columnas.

## Criterios de aceptación
- **CA-1.** Con solo caminatas y ejercicios sin peso en 28 días: «Ejercicios 4 · Minutos 10»; no se ven Series ni Volumen.
- **CA-2.** Con una serie de 20 kg hace 10 días: se ven Ejercicios, Series y Volumen.
- **CA-3.** Sin registros en 28 días: se ven Ejercicios, Series y Volumen.
- **CA-4.** La casilla de peso vacía de un ejercicio con el propio cuerpo muestra «Mi peso» y cabe a 320 px de ancho
  con «Más grande» (si no cabe, se reduce la letra de ese marcador, no se corta).
- **CA-5.** El historial muestra «Mi peso × 12» y «Mi peso + 10 kg × 8»; no queda ningún «PC» visible ni leído.
- **CA-6.** Con un plan activo, «Hoy toca…» es lo primero de Entrenos; sin plan, el orden no cambia.
- **CA-7.** Las pruebas existentes siguen pasando, con «PC» cambiado por «Mi peso».
