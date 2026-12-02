# Plan 241
1. `EntrenamientosView.jsx` ~461-464: `sinPesas = (entrenaSinPesas(entrenamientos, hoyDinamico) || Boolean(resumenPlan(planCero, hoyDinamico))) && !registrosConPeso(entrenamientosFecha)`; añadir `planCero` a las dependencias. Se usa `resumenPlan` (ya importado) porque `resumenPlanHoy` se declara más abajo.
2. Test en `spec238a241.test.js` y correr spec142.

Revisión del plan: `resumenPlan(...)?.terminado === false` (un plan terminado no cuenta) y se excluye `cero-gimnasio`, que sí usa máquinas con peso.
