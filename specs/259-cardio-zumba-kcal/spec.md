# Spec 259: zumba y baile en cardio, con calorías estimadas

## Por qué
Ronda de testers del 2026-12-02 (Lupita). No encontró zumba ni baile en Cardio y tuvo que adivinar que era «Clase dirigida». La app tampoco le dijo cuántas calorías quemó, que es lo primero que buscaría alguien que quiere bajar de peso.

## Qué cambia
- Nueva actividad «Baile o zumba» (antes de «Clase dirigida», que pasa a llamarse «Clase (spinning, aeróbicos)»). Buscar «zumba» o «baile» la encuentra.
- Cada cardio muestra una estimación de calorías gastadas («unas 320 kcal») con el peso del perfil: MET de la actividad × peso × horas. Es solo informativa: no cambia la meta de calorías del día (el gasto diario ya cuenta la actividad del perfil).

## Criterios de aceptación
- CA-1: `ACTIVIDADES_CARDIO` incluye `{ id: 'baile', etiqueta: 'Baile o zumba' }` antes de `clase`; `clase` se llama «Clase (spinning, aeróbicos)»; `actividadCardioDeBusqueda('zumba')` y `('baile')` devuelven `'baile'`; los registros antiguos con `clase` siguen funcionando.
- CA-2: `kcalCardio({ actividad, minutos }, pesoKg)` = redondeo a 10 de MET × peso × minutos/60, con MET: caminar 3,5; correr 9,8; bici 7,5; nadar 7; yoga 3; fútbol 7; baile 6,5; clase 6,5; otra 5. Sin peso válido (30–300 kg) o sin minutos, `null`.
- CA-3: la tarjeta de cardio en Entrenos muestra «· unas N kcal» con el peso actual del perfil; sin estimación no muestra nada. Su nombre accesible incluye «unas N kilocalorías estimadas».
- CA-4: los tests existentes siguen en verde.
