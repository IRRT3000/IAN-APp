# Spec 059: Aviso de «Nuevo récord» al guardar un ejercicio

> Redactada por Claude Code el 2026-11-28, como extra de la ronda 3 («nuevas funciones que aporten algo»). Usa la lógica de récords de la Spec 030 y el patrón de celebración de la Spec 053.

## 1. Problema
Cuando un ejercicio supera el mejor peso o el mejor 1RM estimado de los días anteriores, la tarjeta muestra la insignia «Récord» (Spec 030). Pero al guardar no pasa nada: no hay vibración, sonido ni anuncio, y la insignia queda abajo en la lista, donde a menudo no se ve. Superar una marca es el momento más motivador de un entreno de fuerza y la app lo deja pasar.

## 2. Requerimientos Funcionales
- **RF-1 (Cuándo).** Al guardar desde Live Mode un ejercicio nuevo (no una edición), se calcula `registroEsRecord(entrenamientosAntes, registroGuardado)` con la lista de antes de guardar. El registro guardado lleva `ejercicio`, `seriesDetalle` y `fecha`. Si devuelve `true`, se celebra. Con eso:
  - el primer registro de un ejercicio nunca es récord;
  - un día pasado se compara solo con los días anteriores a él.
- **RF-2 (Qué).**
  - Sin háptico ni sonido propios: el guardado desde Live Mode ya vibra (`vibrarEjercicioCompletado`) y suena (`exito`). Así no se duplican (cambio tras la revisión de código).
  - `anunciar('Nuevo récord en {ejercicio}')`.
  - Una franja en la tarjeta resumen de Entrenos: icono `award` y el texto «¡Nuevo récord en {ejercicio}!», con la misma presentación y el mismo movimiento que la franja de la meta semanal (Spec 053, sin escala si se reduce el movimiento).

  La franja se queda hasta que se guarda otro ejercicio o se sale de Entrenos.
- **RF-3 (Convivencia).** Si el mismo guardado cumple la meta semanal y además es récord, se ven las dos franjas, pero solo hay una vibración y un sonido. Se oyen dos anuncios seguidos: primero el del récord y después el de la meta.
- **RF-4 (Componente).** `FranjaMetaCumplida` pasa a ser una franja de logro reutilizable con la prop `texto`, que por defecto lleva el texto de la meta. La Spec 053 no cambia.

## 3. Fuera de alcance
- Récords de volumen.
- Récords al editar un registro.
- Historial de récords.

## 4. Criterios de Aceptación
- **CA-1:** Test de UI: con un registro anterior de 60 kg × 5 en un ejercicio, guardar 70 kg × 5 muestra «¡Nuevo récord en {ejercicio}!» y llama a `anunciar`, con un solo háptico y un solo sonido en total, contando los de Live Mode.
- **CA-2:** Test: guardar 50 kg × 5 con ese historial no muestra la franja. Guardar el primer registro de un ejercicio tampoco.
- **CA-3:** Test: si el guardado cumple la meta y es récord, hay un solo háptico y un solo sonido en total.
- **CA-4:** `npm run gate` en verde.
- **CA-5:** En el emulador, con dos registros de prueba del mismo ejercicio (anteayer 5 kg y hoy 10 kg), aparece la franja y vibra. Después se borran los registros. Captura en `specs/037-rediseno-ui/capturas/fase21/`.
