# Spec 083: Objetivo de hoy por serie y aviso de estancamiento

> Redactada por Claude Code el 2026-11-28 a partir de la lluvia de ideas aprobada por el dueño (nivel 1, esfuerzo S). Referencias: Hevy y Boostcamp (lo de la vez anterior en cada serie), Liftin' (doble progresión), Ladder (alertas de estancamiento).

## 1. Problema
- Live Mode ya muestra «La última vez» con «Repetir», y cada fila usa de placeholder lo de la vez anterior. Pero no dice qué intentar hoy: el usuario tiene que decidir solo cuándo subir peso o repeticiones.
- Nadie avisa cuando un ejercicio lleva varias sesiones sin mejorar.

## 2. Requerimientos Funcionales
- **RF-1. Objetivo de hoy (doble progresión).** Función pura `objetivoDeHoy(ultimaSesion)` sobre las series de la última vez (`ultimaSesionEjercicio`):
  - si todas las series con peso tienen 12 repeticiones o más → **subir peso**: cada serie con `peso + incremento` y 8 repeticiones. Incremento: 2,5 kg si el peso es de 20 kg o más; 1 kg si es menor.
  - si no → **una repetición más**: mismo peso y `repeticiones + 1` (sin pasar de 12) en cada serie; las series que ya estaban en 12 se quedan igual.
  - series sin peso (peso corporal) → siempre `repeticiones + 1`, sin tope;
  - devuelve `{ tipo: 'peso' | 'reps', series }`, o `null` sin última sesión.
- **RF-2. En Live Mode.** La tarjeta «La última vez» suma la línea «Objetivo de hoy: 60 × 9 · 60 × 9 kg» y una explicación corta («Una repetición más que la última vez» o «Llegaste a 12: toca subir peso»), y un segundo botón «Usar objetivo» que carga esas series igual que «Repetir» (borrador, háptico y anuncio «Objetivo de hoy cargado»). Con peso corporal, el resumen usa «× 9» sin «kg».
- **RF-3. Estancamiento.** Función pura `detectarEstancamiento(historial)` sobre el historial por día de un ejercicio (`indexarHistoriales`): con 4 sesiones o más, si el mejor valor de las 3 últimas no supera el mejor de todas las anteriores. Valor = `mejor1RM`, o `pesoMaximo` si el 1RM es 0 (más de 12 repeticiones). Devuelve `{ sesiones: 3 }` o `null`.
- **RF-4. Dónde se avisa.**
  - En Live Mode, bajo «La última vez», la línea «Llevas 3 sesiones sin mejorar en este ejercicio. Prueba bajar un poco el peso y sumar repeticiones.» (sin alarma ni color de peligro).
  - En Inicio, `siguienteAccion` suma la regla `estancamiento` después de la del agua y antes de «al día»: «Press banca lleva 3 sesiones sin mejorar. Prueba bajar un poco el peso y sumar repeticiones.», acción «Ir a Entrenos». Solo cuenta un ejercicio entrenado en los últimos 30 días; si hay varios, el entrenado más recientemente (empate: orden alfabético). Se muestra el nombre tal como lo escribió el usuario la última vez.
- **RF-5. Accesibilidad.** «Usar objetivo» con rol de botón y nombre «Usar el objetivo de hoy: …». Las líneas nuevas son texto legible.

## 3. Fuera de alcance
- Rangos de repeticiones configurables por ejercicio y descargas (deload) automáticas: van con los programas (spec media).
- Explicación con IA.

## 4. Criterios de Aceptación
- **CA-1:** Tests de `objetivoDeHoy`: 60×10, 60×8 → 60×11, 60×9 (`reps`); 60×12, 60×12 → 62,5×8, 62,5×8 (`peso`); 15×12 → 16×8; 0×15 → 0×16; 60×12, 60×10 → 60×12, 60×11; `null` sin sesión.
- **CA-2:** Tests de `detectarEstancamiento`: 3 sesiones → `null`; 4 sesiones con las 3 últimas por debajo o igual que la primera → estancado; con una de las 3 últimas por encima → `null`; con 1RM 0 usa el peso máximo.
- **CA-3:** UI de Live Mode: con última sesión se ven el objetivo y «Usar objetivo», que carga las series; con historial estancado se ve la línea del estancamiento.
- **CA-4:** `siguienteAccion` con `estancado: { nombre }` devuelve `estancamiento` cuando no aplica ninguna regla anterior; la función pura que elige el ejercicio respeta los 30 días y el desempate.
- **CA-5:** `npm run gate` en verde; snapshots justificados.
