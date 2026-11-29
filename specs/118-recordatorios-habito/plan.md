# Plan de la Spec 118

Reglas: buscar con grep y leer por rangos, fechas locales (`fechaHora` armada con componentes, como en `planRecordatorios`), `aria-*`, roles según INC-035, inmutabilidad y `mostrarAlerta`. Sin dependencias nuevas: `expo-notifications` ya está instalado.

1. **Lógica pura** (`src/utils/recordatoriosHabito.js`):
   - `HABITOS` es una lista cerrada con `id`, `etiqueta`, `frases[3]`, `horasMax` y `diasPorDefecto`.
   - `configHabitoValida` y `sanearConfigHabitos`.
   - `planHabitos({ hoy, ahora, config, hechoHoy })` devuelve `[{ id: 'ixn-habito-<habito>-<fecha>-<hhmm>', habito, fechaHora, cuerpo }]`.
   - `recortarAlLimite(planGeneral, planHabitos, 60)` aplica la prioridad de RF-4.
2. **Estado de «hecho hoy»** (`src/utils/hechoHoyHabitos.js`): `hechoHoy({ hoy, agua, metaAgua, cambiosFisicos, comidas, sesiones, checkins, entrenamientos, ultimoRespaldo })` devuelve un booleano por hábito. La fecha del último respaldo sale de la clave `@fitness_tracker_ultimo_respaldo_v1` (ver «Ajustes tras la revisión», B1).
3. **Servicio** (`src/utils/recordatorios.js`; el hook está en `src/utils/useRecordatorios.js`):
   - `reprogramarRecordatorios` pasa a programar el general y los hábitos en un solo paso: cancela los ids con prefijo `ixn-recordatorio-` y `ixn-habito-` que ya no están en el plan y programa los nuevos con disparador de fecha.
   - Persistencia en `@fitness_tracker_recordatorios_habito_v1`, que se añade a `CLAVES_EXACTAS` de `respaldo.js` con validador y saneador.
   - Hay que mantener la cola y el candado que ya tiene la 087.
4. **Hook** (`useRecordatorios.js`): reunir los datos de `hechoHoy`. App ya pasa entrenos, comidas y sesiones; agua y check-ins se leen como hoy. Faltan cambios físicos y la meta de agua. Revisar cómo llegan y pasarlos con la misma clave de `version`.
5. **UI** (`configuracion/SeccionRecordatorios.jsx`, o un nuevo `SeccionRecordatoriosHabito.jsx` si la primera pasa de 400 líneas):
   - Una fila por hábito con `InterruptorFila` (Spec 105) y un desplegable con la hora (selector de hora y minutos en pasos de 15, el mismo de la báscula en 24 h si es reutilizable) y los días (`Chip` con rol `checkbox` dentro de un `group` con nombre).
   - Agua tiene «Añadir hora» hasta 3.
   - Web según RF-6.
   - Permiso según RF-5, reutilizando `permisoConcedido` y el flujo de la 087.
6. **Tests:** unitarios del plan, del recorte, de `hechoHoy` y del saneador; integración del servicio con `expo-notifications` simulado (CA-1 a CA-5); RNTL de la sección en nativo y en web (CA-6); respaldo de ida y vuelta (CA-7).
7. **Cierre:** gate, Playwright (web, la nota), video de 30 s o menos, `tasks.md`, MEMORY.md y TROUBLESHOOTING.md si aparece una trampa (por ejemplo, el límite de 64 de iOS).

## Ajustes tras la revisión (mandan sobre lo anterior)

**Bloqueantes**
- **B1, fecha del último respaldo.** Hoy no se guarda en ningún sitio. Se crea una clave propia, `@fitness_tracker_ultimo_respaldo_v1`, con `'YYYY-MM-DD'`, **fuera** de `CLAVES_EXACTAS`: así un respaldo viejo restaurado no la hace retroceder, y `borrarTodo` la cubre por prefijo. Se escribe después de `Sharing.shareAsync` (`respaldo.js:516`) y de `descargarEnWeb` (`:505`), y luego se llama a `avisarCambioHabitos()`. `shareAsync` resuelve aunque se cancele la hoja, así que cancelar cuenta como respaldo hecho; se documenta en el JSDoc como límite aceptado.
- **B2, saneo al importar.** La clave `@fitness_tracker_recordatorios_habito_v1` va en `CLAVES_EXACTAS` con `forma: esObjeto` (laxo, para que una configuración hostil no marque todo el respaldo como `danado`). Además, junto a `respaldo.js:321` se añade una rama de saneo al importar que aplica `sanearConfigHabitos` y vuelve a serializar. `cargarConfigHabitos()` también sanea al leer.
- **B3, forma de la configuración.**
  - `{ [habito]: { activo: boolean, horas: [{ h, m }], dias: number[] } }`.
  - Los hábitos salen de la lista cerrada `HABITOS`; nada de `__proto__` ni de claves que no estén en ella.
  - `h` es un entero de 6 a 23. `m` vale 0, 15, 30 o 45, así que se admite 23:45.
  - El agua admite entre 1 y 3 horas, sin repetidas (se deduplica por `hhmm`); los demás hábitos, exactamente 1.
  - `dias` usa la convención `getDay()` (0 = domingo), calculada con componentes locales (`new Date(a, m-1, d).getDay()`). La lista no puede quedar vacía; si queda vacía, vale lo que haya por defecto.
  - Por defecto todos los hábitos están apagados, a las 20:00, todos los días. El respaldo, el domingo a las 20:00. El agua, a las 11:00.
- **B4, servicio.**
  - El general y los hábitos son planes independientes. `reprogramarRecordatorios` arma el plan del general (vacío si está apagado) más el de los hábitos (vacío si ninguno está activo). Se sigue programando aunque el general esté apagado.
  - `cancelarSobrantes` cancela los dos prefijos. `desactivarRecordatorio` cancela solo `ixn-recordatorio-` (los planes son independientes). `cancelarTodosLosRecordatorios()` cancela ambos y solo se usa en «Borrar todo». Para que «Borrar todo» cancele también los avisos de los hábitos, `borrarTodo.js:61` llama a una función nueva, `cancelarTodosLosRecordatorios()`.
  - El orden es: **primero se cancela** lo que ya no está en el plan y **luego se programa** lo nuevo, para no pasar de 64 en un pico transitorio.
  - `pedirPermisoNotificaciones()` es una función aparte, sin efectos sobre la preferencia del general; llama a `prepararCanal` antes de pedir el permiso (como `recordatorios.js:148`). `activarRecordatorio` la reutiliza.

**Importantes**
- **Datos del hook.**
  - App pasa `cambiosFisicos` a `useRecordatorios` (que lo añade a `datosRef` y a las dependencias, `useRecordatorios.js:49`).
  - La meta de agua se calcula dentro del hook con `cargarMetaAgua()` + `resolverMetaAgua(guardada, perfil)`, el mismo patrón de `useAguaHoy.js:30`. App también pasa el `perfil`.
  - Al cambiar la configuración de hábitos se llama a `onCambio` o `avisarCambioHabitos`. `guardarMetaAgua` ya lo hace.
- **Qué cuenta como hecho:**
  - entrenar: cualquier entrada de `entrenamientos` con `fecha === hoy` (también cardio);
  - peso: un `cambiosFisicos` con fecha de hoy y peso numérico válido;
  - comida: `comidas` con `fecha === hoy`;
  - estudio: minutos de hoy mayores que 0 (un cronómetro en marcha no cuenta);
  - ánimo y sueño: `hayCheckinRegistrado(checkins[hoy])`;
  - agua: `ml >= meta` (a propósito, distinto del `> 0` del general);
  - respaldo: `ultimoRespaldo` en los últimos 6 días.
- **Permiso.** Solo al encender el primer hábito:
  1. Se muestra una explicación previa con `mostrarAlerta`.
  2. Se llama a `pedirPermisoNotificaciones()`.
  3. Si se deniega, el interruptor vuelve a apagado y aparece `mostrarAlerta` con «Abrir ajustes», que lleva a `Linking.openSettings()` (precedente: `EscanerCodigo.jsx:129`).

  En los tests, se simula la denegación y se comprueba que el interruptor queda apagado y que `openSettings` se llama al tocar.
- **Web e `InterruptorFila`.** No se toca `InterruptorFila` (es un componente base). En la web, cada fila de hábito es una `Pulsable` sin `disabled` (no se usa `InterruptorFila`), con el texto «Apagado»; al tocarla muestra la nota «Los recordatorios funcionan en la app del teléfono» (patrón de `SeccionRecordatorios.jsx:24-34`). CA-6 se mide con `getByText` de la nota y 0 llamadas al mock de `expo-notifications`.
- **Recorte.** Peor caso: 70 avisos (63 de hábitos y 7 del general). Se quitan días enteros, empezando por el más lejano (día 7, luego el 6…). Dentro del día que se recorta, primero salen los hábitos en el orden inverso de `HABITOS` y al final el general. Hoy y mañana nunca se recortan (20 avisos como máximo). El tope es 60 en iOS y en Android, y nada más en la app programa notificaciones.
- **Orden de implementación.** Va después de la 114 y antes de la 115–117. Las claves de `respaldo.js` chocan solo como merge trivial. Los tests de respaldo y de «Borrar todo» de todas las specs tienen que convivir.

**Menores**
- Las frases usan el `fraseDe` determinista de `src/utils/recordatorios.js:55`, que pasa a exportarse. En `reprogramarRecordatorios` se borra también el atajo `modulo === undefined` para considerar los hábitos activos.
- Los avisos de hábito usan el mismo `channelId` y `prepararCanal` (`recordatorios.js:58`).
- El componente nuevo es `configuracion/SeccionRecordatoriosHabito.jsx`, decidido de entrada.
- **CA-3, concretado:** hoy son las 9:00, con todos los hábitos activos, el agua a las 10:00, 13:00 y 17:00, y el resto a las 20:00. Hay que comprobar 60 avisos o menos y que hoy y mañana están completos.
- **CA-8:** gate y video de 30 s o menos de la sección en la web con la nota (se quita «si es posible»).
