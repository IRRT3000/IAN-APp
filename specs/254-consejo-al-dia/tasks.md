# Tareas Spec 254
- [x] franjaDelDia y caché por franja
- [x] diasUso y regla de primer día
- [x] Sueño, ánimo y áreas activas en contexto y prompt
- [x] Consejos recientes
- [x] Regla del botón de agua
- [x] Hook y MenuBienvenida pasan la franja
- [x] Tests spec254
- Nota: `obtenerConsejoDelDia` usa la franja de la hora actual si no llega `franja`; `consejoDiario.test.js` adaptado (caché con `franja`).

## Ajustes tras revisión de código
- [x] `MenuBienvenida`: el consejo se habilita solo con `checkin.cargado` y las áreas cargadas (`areasCargadas`: prop `areasActivas` como array o `useAreasActivas().cargado`). `App.js` pasa `areasActivas` a Inicio solo cuando `areasCargadas` (antes llegaba siempre el array de las seis).
- [x] `construirPromptConsejo`: la cabecera («app de registro (…)») y el ejemplo de la regla 1 se arman con las áreas activas; si ninguna aplica, se omiten los paréntesis. Las reglas 6 y 7 (enumeración del esquema) no cambian.
- [x] Test en `spec254.test.js` (cabecera y regla 1 sin estudio ni descanso con esas áreas apagadas).
