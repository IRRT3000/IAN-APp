# Plan — Spec 053

## Archivos
- **Nuevo `src/utils/useCelebracionMetaSemanal.js`**: recibe `{ semana, hoy }` (de `useMotivacionEntrenos`, con `semana.cumplida` y el lunes de la semana; si no lo trae, se calcula con la misma función que usa `resumenSemanaEntrenos`). Guarda en un `useRef` el último `cumplida` visto (empieza en `null` hasta que la semana carga, para no celebrar al montar). Cuando pasa de `false` a `true`: lee `@fitness_tracker_celebraciones_v1`; si `metaSemanal` no es el lunes actual, guarda el lunes, llama a `vibrarExito()`, `reproducirSonido('exito')`, `anunciar('Meta de la semana cumplida')` y devuelve `celebrando: true` (estado). Devuelve `{ celebrando }`.
- **Nuevo `src/components/entrenamientos/FranjaMetaCumplida.jsx`**: presentación con Reanimated (`useSharedValue`, `withSpring` suave, `usePreferenciaMovimiento` para saltar la escala); `accessibilityRole="text"` y etiqueta igual al texto; tokens `accent`/`accentSubtle`.
- **`src/components/EntrenamientosView.jsx`** (por rangos): usa el hook con `motivacion.semana` y pinta la franja dentro de la tarjeta resumen cuando `celebrando`.
- **`src/components/TarjetaMotivacion.jsx`**: icono `award` delante del texto de estado cuando `semana.cumplida`.
- **Tests**: `__tests__/celebracionMeta.test.js` (CA-1 con `renderHook` y AsyncStorage simulado; CA-2 con `EntrenamientosView` y `rerender` de `entrenamientos`).
- Implementación del movimiento: `subagente-motion`.

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS sin BLOQUEANTE, Sonnet)
- La franja se pinta encima de la lista (fuera de la condición `esHoy`), así también se ve al cumplir la meta registrando un día pasado de esta semana (Spec 051).
- El lunes sale de `semana.dias[0].fecha` (ya lo calcula `resumenSemanaEntrenos`); el hook recibe solo `semana`.
- El `useRef` se fija solo cuando `semana` existe; si cambia el lunes (semana nueva), se reinicia al `cumplida` actual sin celebrar.
- Solo celebra si sube `diasEntrenados` (un registro), no si `cumplida` cambia porque se bajó la meta con «Cambiar meta».
- «Visible el resto del día» es estado de la sesión: al salir de Entrenos la franja desaparece y no vuelve a salir esa semana.
- Test extra: la clave `@fitness_tracker_celebraciones_v1` no viaja en el respaldo.

## Decisiones
- La clave de AsyncStorage no viaja en el respaldo (es un recuerdo de interfaz).
- Solo la meta semanal: es la única meta «positiva» clara (pasarse de calorías no es un logro).

## Riesgos
- Que la semana cargue en dos pasos (meta y descansos asíncronos) y parezca una transición: el `useRef` empieza en `null` y solo se fija cuando `semana` existe y `cargado` es true.
