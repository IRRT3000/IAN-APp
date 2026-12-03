# Spec 278: el plan deja días de descanso y los textos de entreno dicen lo mismo en todas partes

## Por qué
Ronda de testers del 2026-12-02, ronda 3 (`testers/ronda-20261202/hallazgos.json`). Todo es texto o estado de la pestaña Entrenos.
- **R3-32 (menor, Sofía):** el plan «Empiezo de cero» es de 3 días por semana (`planesCero.js:35`), pero tras la Sesión A del lunes la tarjeta dice «Hecho por hoy. La siguiente sesión, mañana.» (`TarjetaPlanActivo.jsx:22`) y el martes «Hoy toca: Sesión B». La app no deja ningún día de descanso.
- **R3-9 (menor, Andrés):** tres incoherencias de texto:
  1. La serie sin peso se escribe «Mi peso × 9» en Live Mode y en la lista del día (Spec 142), pero «Peso corporal × 9» en «Ver progreso» (`ModalProgresoEjercicio.jsx:339`, Spec 268).
  2. La tarjeta de un ejercicio sin peso (dominadas) solo dice «3 series» (`resumenRegistro`, `EntrenamientosView.jsx:114-123`): sin peso no hay «máx» ni volumen, y no queda nada más.
  3. La primera sesión de Empuje dice «Primera sesión hecha», pero la primera de Pierna, al día siguiente, dice «Sin récords hoy», aunque ninguno de sus ejercicios tenía historial con el que comparar (`EntrenamientosView.jsx:957`: solo cuenta como primera si no hay ningún entreno de otro día).

## Qué cambia
1. **Un día de descanso en el plan.** Al terminar la sesión del día, la tarjeta dice «Hecho por hoy. Mañana descansa: la siguiente sesión, pasado mañana.». Al día siguiente de una sesión, el título es «Hoy toca descansar» y una línea dice «Mañana: Sesión B. Si prefieres, puedes hacerla hoy.»; el botón «Empezar sesión» sigue activo.
2. **«Mi peso» en todas partes.** «Ver progreso» escribe «Mi peso × 10», como el resto de la app (y el glosario, «Mi peso (peso corporal)»).
3. **Repeticiones en la tarjeta sin peso.** Un ejercicio sin peso muestra «3 series · 27 repeticiones».
4. **Primera vez con estos ejercicios.** Si ninguno de los ejercicios de la rutina terminada tenía registros de días anteriores, la tarjeta dice «Primera vez con estos ejercicios» en lugar de «Sin récords hoy». Si es el primer entreno de todos, sigue «Primera sesión hecha».

## Criterios de aceptación
- CA-1 (R3-32): `resumenPlan(estado, hoy)` devuelve además `descansoHoy: true` cuando no se hizo sesión hoy y `estado.ultimaFecha` es justo el día anterior a `hoy` (`diasEntre(ultimaFecha, hoy) === 1`); si no, false.
- CA-2 (R3-32): `TEXTO_HECHO_HOY` es «Hecho por hoy. Mañana descansa: la siguiente sesión, pasado mañana.», y el nombre del botón desactivado termina en «Hecho por hoy, la siguiente sesión es pasado mañana».
- CA-3 (R3-32): con `descansoHoy`, `textoHoyToca` da «Hoy toca descansar», la tarjeta muestra «Mañana: Sesión B. Si prefieres, puedes hacerla hoy.» (en «Caminar y movilidad», «Mañana: caminar 15 min y movilidad. …») en lugar de la nota del descanso entre series, y «Empezar sesión» está activo y arranca la sesión que toca. Dos días después de la última sesión, «Hoy toca: Sesión B» como hoy.
- CA-4 (R3-9.1): en «Ver progreso», una sesión cuya mejor serie no tiene peso se escribe «Mi peso × 10» y se lee «mi peso por 10».
- CA-5 (R3-9.2): `resumenRegistro` de un registro sin peso máximo y con series da «N series · R repeticiones» (R = suma de repeticiones de `seriesDeRegistro`, con `conNumero`); con peso, igual que hoy («1 serie · máx 12 kg · volumen 72 kg»). En segundos (plancha), «N series · S s en total».
- CA-6 (R3-9.3): función pura `primeraVezEjercicios(lista, ids, fecha)` en `src/utils/rutinas.js`: true si ninguno de los ejercicios de los registros con esos `ids` tiene un registro de fuerza con fecha anterior a `fecha` (por `normalizarNombre`). Al terminar una rutina, si no es la primera sesión de todas pero sí `primeraVezEjercicios`, el resumen guarda `primeraRutina: true` y la tarjeta dice «Primera vez con estos ejercicios». Con algún ejercicio repetido y sin récords, «Sin récords hoy» como hoy.
- CA-7: los tests que fijan a propósito los textos viejos se actualizan y se anotan en `tasks.md`: `spec125UI` (líneas 241 y 243), `spec134ArreglosEntrenos` (líneas 455, 458 y 468), `spec268` (líneas 141-147), `spec112LenguajeClaroUI` (línea 161) y `spec139Rutinas` (test «sin récords», líneas 394-397: con CA-6 su montaje, un previo de «Sentadilla» y una rutina de Remo y Curl, pasa a dar «Primera vez con estos ejercicios»; el previo pasa a ser de «Remo» con pesos mayores que los de la rutina, para que siga sin récords y con un ejercicio repetido). En `spec139Rutinas` se añade un test del caso «Primera vez con estos ejercicios» con el montaje antiguo. El resto siguen en verde sin cambios.

## Fuera de alcance
- Bloquear la sesión en un día de descanso o contar días de la semana del plan.
- Cambiar «Mi peso» por otro término en Live Mode o en el glosario.
- Recalcular la línea de récords de tarjetas de rutina ya guardadas.
