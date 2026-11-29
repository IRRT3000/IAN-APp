# Spec 118: recordatorios por hábito

Idea 1 de `ideas-nuevas.md`, aprobada por ian en el grill-me del 2026-11-29 a las 18:43 UTC. La pidieron el adulto mayor, el estudiante, QA y accesibilidad.

## Punto de partida
Ya existe un recordatorio diario general (Spec 087):
- `src/services/recordatorios.js` (`reprogramarRecordatorios`, `activarRecordatorio`, `cambiarHoraRecordatorio`);
- `src/utils/recordatorios.js` (`planRecordatorios`, 7 días con disparadores de fecha y sin aviso si hoy ya hay actividad);
- `src/utils/useRecordatorios.js`;
- `configuracion/SeccionRecordatorios`.

No funciona en la web.

## Requisitos
- **RF-1. Lista de hábitos.** En Configuración > Recordatorios, debajo del general, hay una lista de recordatorios por hábito: **Agua**, **Pesarme**, **Comida**, **Estudio**, **Ánimo y sueño**, **Entrenar o caminar** y **Hacer el respaldo**.
  - Cada uno tiene un interruptor (apagado por defecto), una hora (de 6 a 23, en punto o con minutos en pasos de 15) y los días de la semana en que suena (todos por defecto).
  - «Hacer el respaldo» trae por defecto un día a la semana, el domingo.
  - El agua admite hasta 3 horas al día (por ejemplo 10:00, 13:00 y 17:00).
- **RF-2. Texto neutro.** Cada hábito tiene 3 frases que nunca culpan y que rotan por fecha, por ejemplo «¿Un vaso de agua?» o «¿Cómo dormiste?».
- **RF-3. No avisar de lo hecho.** Si el hábito ya está registrado ese día cuando llega la hora, el aviso de ese día no sale:
  - agua: llegaste a la meta;
  - peso: hay un peso de hoy;
  - comida: hay una comida;
  - estudio: hay minutos;
  - ánimo y sueño: hay un check-in;
  - entrenar: hay un entreno o cardio;
  - respaldo: se hizo en los últimos 6 días.

  Se reprograma al registrar algo, al volver a primer plano y al cambiar la configuración (el mismo mecanismo de la 087).
- **RF-4. Límite de iOS.** Nunca hay más de 60 notificaciones pendientes en total, contando el recordatorio general. Se programan los próximos 7 días y, si no caben, se recortan primero los días más lejanos, sin perder el de hoy ni el de mañana de ningún hábito activo.
- **RF-5. Permiso.** Al encender el primer hábito, si falta el permiso, se pide con una explicación previa. Si se deniega, el interruptor vuelve a apagado y se ofrece abrir los ajustes del sistema.
- **RF-6. Web.** En la web la sección se ve, pero con la nota «Los recordatorios funcionan en la app del teléfono» y los controles desactivados (`aria-disabled`; el patrón de la 115 deja que se enfoquen).
- **RF-7. Respaldo.** La configuración de los hábitos se guarda en una clave nueva que viaja en el respaldo y se sanea al importar.

## Criterios de aceptación
- **CA-1.** Con Agua activado a las 10:00 y a las 17:00 todos los días, hoy a las 9:00 y sin agua, se programan 2 avisos hoy y 2 por día durante los 6 días siguientes (mock de `expo-notifications`).
- **CA-2.** Si hoy ya está la meta de agua, no sale ningún aviso de agua para hoy, pero sí los de los días siguientes. Lo mismo vale para cada uno de los otros 6 hábitos, con su propia condición.
- **CA-3.** Con todos los hábitos activados y Agua con 3 horas, el total programado es de 60 o menos, y cada hábito activo mantiene sus avisos de hoy (los que no han pasado) y de mañana.
- **CA-4.** Un hábito apagado no programa nada. Al apagarlo se cancelan sus avisos pendientes, y los demás no se tocan.
- **CA-5.** Si se deniega el permiso, el interruptor vuelve a apagado y aparece la opción «Abrir ajustes».
- **CA-6.** En la web, los controles se ven con `aria-disabled` y la nota, y no se llama a `expo-notifications`.
- **CA-7.** El respaldo de ida y vuelta conserva la configuración. Una configuración hostil, con horas fuera de rango, días inválidos o `__proto__`, se sanea.
- **CA-8.** Gate en verde y video de 30 s o menos de la sección (en la web con la nota y, si es posible, capturas del plan en los tests).
