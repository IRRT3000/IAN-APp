# Spec 258: las medias de la semana no se engañan con días a medias

## Por qué
Ronda de testers del 2026-12-02 (Lupita, Andrés):
- Nutrición, a las 9:00, dice «Media de esta semana: 1445 kcal» contando el día de hoy, que solo lleva el desayuno.
- Una comida guardada sin calorías («Barbacoa») baja la media: «1346 kcal (4 días registrados)».
- «Tu semana pasada» dice «Media de 1508 kcal» y sale «bien» porque el domingo solo se anotó el desayuno.
- «Activo 4 de 7 días» para quien empezó a usar la app el jueves (fueron 4 de 4).

## Qué cambia
- La media de Nutrición no cuenta el día de hoy (salvo que sea el único día con comidas: entonces no se muestra la media) ni los días con alguna comida sin calorías, y dice «días completos».
- Con meta de calorías, un día por debajo del 40 % de la meta se toma como día a medias y no entra en la media (Nutrición y «Tu semana pasada»).
- «Activo X de N días»: N son los días de esa semana desde el primer día con registro en la app (7 si empezó antes).

## Criterios de aceptación
- CA-1: `resumenSemanaNutricion(comidas, fechaSemana, hoy, { metaKcal })` excluye `hoy`, los días con alguna comida sin calorías (todas sus cifras en 0) y, con `metaKcal` > 0, los días con menos del 40 % de la meta. Devuelve también `diasExcluidos`.
- CA-2: Nutrición muestra «Media de esta semana: X kcal y Y g de proteína (N días completos)»; con 0 días válidos la línea no aparece.
- CA-3: `datosSemanaPasada` aplica el umbral del 40 % (con meta) a los días de la media de kcal y devuelve `diasPosibles` (días de la semana desde la primera fecha con actividad en `resumenPorFecha`, de 1 a 7).
- CA-4: la tarjeta dice «Activo X de N días» con N = `diasPosibles`; el prompt de «Explicar mi semana» usa el mismo N.
- CA-5: los tests existentes siguen en verde (actualizando solo los esperados que esta spec cambia).
