# Spec 082: Racha sin culpa (comodines y mensaje de regreso)

> Redactada por Claude Code el 2026-11-28 a partir de la lluvia de ideas aprobada por el dueño (nivel 1, esfuerzo S). Referencias: Duolingo (protector de racha), Gentler Streak y Finch (sin castigo, recibir bien al que vuelve).

## 1. Problema
- La racha de entrenos (Inicio y Entrenos) y la de estudio (Estudio) se rompen con un solo día sin actividad, aunque el usuario lleve semanas de constancia. Los días de descanso marcados ya no la rompen (Spec 034), pero un descanso que no se marcó, sí.
- Cuando alguien deja de usar la app unos días, Inicio le sigue hablando como si nada («Aún no entrenas hoy…»), sin reconocer que volvió.

## 2. Requerimientos Funcionales
- **RF-1. Comodines.** `rachaDias(fechas, hoy, { puentes, comodines: true })` recorre los días desde la primera actividad hasta hoy:
  - cada 7 días con actividad (contados en el recorrido, aunque la racha se haya roto antes) se gana 1 comodín, con un máximo de 2 guardados;
  - un día pasado sin actividad ni descanso gasta 1 comodín si hay: la racha sigue sin sumar ese día;
  - sin comodines, la racha se rompe como hoy;
  - hoy sin actividad nunca gasta ni rompe (el día no ha terminado).
  - Devuelve además `comodines` (disponibles al final) y `diasProtegidos` (fechas en que se gastó uno). Sin la opción, el resultado de siempre (compatibilidad con los tests de la Spec 033/034).
  - Es un cálculo puro sobre los datos: no se guarda nada nuevo.
- **RF-2. Dónde se usa.** Con `comodines: true` en `useMotivacionEntrenos` (Inicio y Entrenos) y en `EstadisticasEstudioCard`. «Mejor racha» sale del mismo recorrido.
- **RF-3. Cómo se ve.** En la cifra «RACHA» de `TarjetaMotivacion` y de `EstadisticasEstudioCard`, el detalle pasa de «Mejor: 12» a «Mejor: 12 · 1 comodín» (o «2 comodines»; sin comodines, como antes). La etiqueta accesible suma «Tienes 1 comodín: si un día no registras, tu racha sigue.»
- **RF-4. Mensaje de regreso.** Función pura `diasSinActividad(resumenPorFecha, hoy)`: días desde el último día con alguna actividad (entreno, comida, agua o estudio) estrictamente antes de hoy; `null` sin historial. En `siguienteAccion`, después de la regla del perfil, si hoy no hay nada registrado y `diasSinActividad ≥ 3`: id `regreso`, texto «Qué bueno verte de nuevo. Empieza con algo pequeño: un vaso de agua ya cuenta.», acción «+ 250 ml» (la misma del agua).
- **RF-5. Textos sin culpa.** Ninguno de los textos nuevos habla de «perder» o «romper» la racha.

## 3. Fuera de alcance
- Una racha global de constancia que cuente cualquier área (día mínimo). Se puede plantear después.
- Notificaciones (spec propia).
- Reparar una racha ya rota.
- El regreso tras un cambio de año usa solo el resumen del año en curso (el 2 de enero no ve diciembre): aceptado.

## 4. Criterios de Aceptación
- **CA-1:** Tests puros de `rachaDias` con comodines: 7 días seguidos + 1 hueco + 1 día → racha 8, `comodines` 0, `diasProtegidos` con la fecha del hueco; 6 días + hueco + 1 → racha 1; 14 días + 2 huecos seguidos + 1 → racha 15; el tope de 2 comodines; hoy vacío no gasta; sin la opción, los resultados de siempre.
- **CA-2:** Los descansos siguen siendo puentes y no gastan comodín.
- **CA-3:** UI: `TarjetaMotivacion` y `EstadisticasEstudioCard` muestran «· 1 comodín» y su etiqueta accesible; con 0, el texto de siempre.
- **CA-4:** Tests de `diasSinActividad` (sin historial → `null`; última actividad hace 3 días → 3; un día solo con agua cuenta como actividad; hoy no cuenta) y de `siguienteAccion` (regla `regreso` con ≥ 3 días y nada hoy; con algo hoy, no sale; el perfil incompleto sigue ganando).
- **CA-5:** `npm run gate` en verde; snapshots justificados.
