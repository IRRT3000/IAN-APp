# Plan Spec 260

1. `src/constants/catalogoEjercicios.js` (CA-1): `medida: 'segundos'` en `base-core-3` y en la plancha lateral.
2. `src/utils/tipoSerie.js` o un util cercano (CA-1): `esEjercicioDeTiempo(nombre)` busca en el catálogo por `normalizarNombre` (evitar ciclos de import: si `progresoEjercicio` importa este archivo, poner la función en un archivo nuevo `utils/ejercicioDeTiempo.js`) y aplica la regla del nombre.
3. `src/components/LiveModeModal.jsx` (CA-2; archivo grande: solo grep y rangos): rama `else` del efecto de filas (~línea 394) y la rama de rutina (~379), y la función de añadir serie (buscar con grep `serie: ` / `agregarSerie`): flag `segundos: true` cuando `esEjercicioDeTiempo(ejercicioActivo?.nombre)`.
4. `src/utils/progresoEjercicio.js` (CA-3, CA-4): `maxReps` en `resumirSeries` (series no en segundos con `pesoEfectivo` 0; usar el helper de peso de `tipoSerie` que ya existe y que cuenta asistida como 0); `recordsEjercicio` con `mejoresReps` (`maxReps`) y `mejorTiempo` (`maxSegundos`); `registroEsRecord`: si `propio.pesoMaximo <= 0`, comparar `maxReps` y `maxSegundos` con los máximos anteriores (true solo si alguno es > 0 y supera).
5. `src/components/entrenamientos/ModalProgresoEjercicio.jsx` (CA-5): `METRICAS` con `maxReps` (título «Reps», nombre «Repeticiones», unidad «reps») y `maxSegundos` («Tiempo», unidad «s»); la ficha y el eje usan la unidad de la métrica (hoy fijo en kg). Revisar las fichas de récord para que en peso corporal muestren reps y tiempo.
6. `src/utils/explicacionProgreso.js` (CA-5): `METRICAS_EXPLICACION` y `NOMBRE_METRICA` con las dos métricas; el prompt usa la unidad de la métrica en cada punto; actualizar `SUFIJO_EXPLICACION_PROGRESO`.
7. Tests `__tests__/spec260.test.js` con CA-1 a CA-5.

## Correcciones tras la revisión del plan (ronda 1)
- Paso 1 se elimina: el catálogo NO gana campo `medida`. `esEjercicioDeTiempo(nombre)` (archivo nuevo `utils/ejercicioDeTiempo.js`) usa solo la regla por nombre normalizado (empieza por «plancha» o contiene «isometric»), que cubre las dos planchas del catálogo.
- Paso nuevo: `SUFIJO_EXPLICACION_PROGRESO` (`explicacionProgreso.js:29`) acepta `maxReps|maxSegundos`, con test de respaldo (ida y vuelta de una explicación con esas métricas; `respaldo.js:205`).
- `maxSegundos` ya existe en `resumirSeries`: solo se añade `maxReps`.
- Live Mode: además de las ramas de filas (~379 y ~394), cambiar `conPeso` (~377) y `seriesEnUnidad` (~1116), que hoy miran `itemRutina.segundos === true`, para que usen `itemRutina.segundos === true || esEjercicioDeTiempo(ejercicioActivo?.nombre)`. Añadir serie (~566, ~940) ya copia el flag.
- Conservar la línea del 1RM estimado que añade la 256 en `explicacionProgreso.js`.
