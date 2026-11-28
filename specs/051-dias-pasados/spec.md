# Spec 051: Registrar y corregir días pasados en Entrenos y Nutrición

> Redactada por Claude Code el 2026-11-28 (ronda 3). Idea 2 de `specs/037-rediseno-ui/investigacion.md`: hoy los días pasados son de solo lectura y olvidarse de anotar un entreno o una comida no tiene arreglo.

## 1. Problema
En Entrenos y Nutrición, al elegir un día anterior en la tira semanal solo se puede mirar. Si ayer no anotaste la cena o un ejercicio, el día queda incompleto para siempre (y con él la racha, el mapa de calor y los totales).

## 2. Requerimientos Funcionales
- **RF-1 (Alcance).** Los días que muestra la tira semanal (hoy y los 6 anteriores) se pueden completar y corregir. No hay fechas futuras (la tira no las muestra). Todas las fechas son locales `YYYY-MM-DD` (nada de `toISOString` ni `new Date('YYYY-MM-DD')`).
- **RF-2 (Entrenos en un día pasado).**
  - Aparece el botón principal «Añadir ejercicio» (etiqueta accesible «Añadir ejercicio al {día legible}») y la búsqueda de la cabecera.
  - El ejercicio se guarda con la fecha del día elegido (no con la de hoy). La fecha se fija al abrir Live Mode y viaja en el borrador de sesión, de modo que si la app se cierra a mitad, al volver se guarda con esa fecha.
  - En Live Mode, la cabecera indica el día cuando no es hoy («Registrando el sábado 22 de noviembre»), y el temporizador de descanso no se muestra (no tiene sentido al registrar a posteriori).
  - Las tarjetas de ese día tienen «Editar» y borrar, como las de hoy.
  - Al guardar, la vista se queda en ese día (no salta a hoy).
- **RF-3 (Nutrición en un día pasado).**
  - Botón principal «Añadir comida a mano» (etiqueta «Añadir comida al {día legible}»), los chips de tipo y «Recientes». Foto y galería siguen solo para hoy (la foto es del plato de ahora).
  - La comida se guarda con la fecha del día elegido. Editar (tocar la tarjeta) y borrar funcionan en ese día.
  - Añadir un reciente en un día pasado lo guarda en ese día (el mensaje lo dice: «¿Añadir X (N kcal) como Cena el sábado 22?»).
- **RF-4 (Banner).** El `BannerHistorial` mantiene «Volver a hoy» y suma el texto «Puedes añadir o corregir registros de este día.».
- **RF-5 (Coherencia).** Racha, meta semanal, mapa de calor y totales se recalculan con los cambios (ya dependen de las listas). La meta semanal y la racha cuentan el día pasado añadido.

## 3. Fuera de alcance
Días anteriores a la semana de la tira, Físico y Estudio, y mover un registro de un día a otro.

## 4. Criterios de Aceptación
- **CA-1:** Test de Entrenos: en ayer aparece «Añadir ejercicio al …»; al terminar Live Mode se llama a `guardarEntrenamiento` con `fecha` = ayer; el borrador guarda `fecha`; las tarjetas de ayer tienen «Editar»; tras guardar, la vista sigue en ayer.
- **CA-2:** Test de Live Mode: con `fechaRegistro` distinta de hoy muestra «Registrando el …» y no muestra la elección de descanso.
- **CA-3:** Test de Nutrición: en ayer, el registro manual guarda con `fecha` = ayer; un reciente pide confirmación con el día y guarda con esa fecha; la tarjeta de ayer se puede editar; no hay botón de foto.
- **CA-4:** Test de storage: el borrador conserva `fecha` válida y descarta una inválida.
- **CA-5:** `npm run gate` en verde.
- **CA-6:** Emulador: añadir un ejercicio y una comida de prueba en ayer, ver que aparecen ese día (y en la racha o el mapa), borrarlos; capturas a 1.0 y 130 % en `specs/037-rediseno-ui/capturas/fase13/`.
