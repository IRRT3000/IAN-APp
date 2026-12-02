# Plan Spec 258

1. `src/utils/resumenNutricion.js` (CA-1): cuarto parámetro opcional `{ metaKcal }`; límite superior = el día anterior a `hoy` (`sumarDias(hoy, -1)`) si `hoy` está en la semana; por día se guarda también si alguna comida tiene las 4 cifras en 0 (mover el criterio `esSinCalorias` de NutricionView a una función exportada aquí y reutilizarla en NutricionView); se filtran los días sin calorías y los < 40 % de la meta. Devuelve `{ dias, mediaCalorias, mediaProteinas, diasExcluidos }`.
2. `src/components/NutricionView.jsx` (CA-2): pasar la meta activa de kcal (la que ya usa la vista) a `resumenSemanaNutricion`; texto «días completos»; ocultar la línea con `dias === 0` (comprobar que hoy ya se oculta con 0).
3. `src/utils/constancia.js` (CA-3, CA-4): en `datosSemanaPasada`, filtrar `conComidas` con el 40 % si hay meta; `diasPosibles` desde la primera fecha con `hayActividad` del resumen completo (fechas como texto; `Math.min(7, días desde esa fecha hasta el domingo + 1)` si cae dentro de la semana); `lineasSemanaPasada` usa `diasPosibles` (por defecto 7).
4. `src/utils/explicacionSemana.js` (CA-4): el contexto lleva `diasPosibles` y el prompt dice «de N».
5. Tests `__tests__/spec258.test.js` (CA-1 a CA-4); actualizar esperados de tests existentes que cambien a propósito.

## Correcciones tras la revisión del plan (ronda 1)
- `diasPosibles` sale de `primeraActividad` (fecha del primer registro de TODO el historial: `actividadTotal.primera`, Spec 116, en `MenuBienvenida.jsx`), que se pasa como parámetro nuevo a `datosSemanaPasada({ ..., primeraActividad })` y a quien lo llame (grep `datosSemanaPasada`). Sin ese dato, 7.
- CA-2: se mantiene el umbral actual de la vista (la línea sale con `dias >= 2`); solo cambia el texto a «días completos».
- `esSinCalorias` se exporta desde `utils/resumenNutricion.js` y NutricionView lo importa en sus tres usos (líneas ~99, ~705, ~1213).
- Tests que cambian a propósito: `mediaSemanal.test.js` («días registrados») y `resumenNutricion.test.js`. Regenerar snapshots afectados con justificación en tasks.md.
