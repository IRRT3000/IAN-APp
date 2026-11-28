# Plan — Spec 087
1. **Dependencia.** `EXPO_OFFLINE=1 npx expo install expo-notifications` (~58.1.9, ya hecho). Añadir `"expo-notifications"` a `plugins` de `app.json` (sin opciones). Mock global en `test-utils/setupComponentes.js`.
2. **Lógica pura** `src/utils/recordatorios.js`:
   - `HORA_POR_DEFECTO = 20`, `HORA_AUTO_MIN = 8`, `HORA_AUTO_MAX = 22`, `HORA_MIN = 6`, `HORA_MAX = 23`, `DIAS_PROGRAMADOS = 7`, `MIN_MUESTRAS = 5`, `DIAS_VENTANA = 14`, `PREFIJO_ID = 'ixn-recordatorio-'`, `FRASES` (7).
   - `horaHabitual(registros, hoy)`: `registros` = entrenos + comidas con `fecha` y `creadoEn`; filtra `fecha` en (hoy − 14, hoy] y `creadoEn` finito; hora local con `new Date(creadoEn).getHours()`; mediana (par: media de las dos centrales, redondeada); acotada.
   - `horaEfectiva(preferencia, registros, hoy)`: la fijada (6–23) o la habitual.
   - `planRecordatorios({ hoy, ahora, hora, hayActividadHoy })` → `[{ id, fecha, fechaHora: Date, cuerpo }]`: días hoy … hoy+6 con `sumarDias`; `fechaHora = new Date(a, m − 1, d, hora, 0, 0)`; hoy se salta si `hayActividadHoy` o `fechaHora <= ahora`. Frase = `FRASES[(a*372 + m*31 + d) % 7]`.
3. **Servicio** `src/services/recordatorios.js`:
   - Preferencias: `cargarRecordatorio()` → `{ activo, hora }` saneado; `guardarRecordatorio(cambios)` con spread sobre `leerPreferencias()`.
   - `cargarNotificaciones()` con `require('expo-notifications')` en `try` (null en web o si falla).
   - `pedirPermiso()`: `getPermissionsAsync` → si no `granted`, `requestPermissionsAsync`; devuelve booleano.
   - `prepararCanal()` (Android): `setNotificationChannelAsync('recordatorios', { name: 'Recordatorios', importance: AndroidImportance.DEFAULT })`.
   - `cancelarRecordatorios()`: `getAllScheduledNotificationsAsync` y `cancelScheduledNotificationAsync(id)` solo para `id` con el prefijo.
   - `reprogramarRecordatorios({ registros, hayActividadHoy, ahora })`: carga la preferencia; si no está activa → cancela y sale; si el permiso actual no es `granted` → sale sin pedirlo (nunca pide fuera de un toque); cancela y programa el plan con `trigger: { type: SchedulableTriggerInputTypes.DATE, date, channelId: 'recordatorios' }` y `identifier`. Una cola de promesas de módulo evita dos reprogramaciones a la vez. Nunca lanza (`try/catch`, sin `console.warn`).
   - `activarRecordatorio()` → pide permiso; si no, `false`; si sí, guarda `activo: true` y devuelve `true`. `desactivarRecordatorio()` guarda `activo: false` y cancela.
   - `LogBox.ignoreLogs([...])` de los dos avisos de Expo Go, al cargar el módulo.
4. **Hook** `src/utils/useRecordatorios.js` en `App.js`: con `datosCargados`, `entrenamientos`, `comidas`, `minutosEstudioHoy`, `fechaHoy` y una `version` (sube al cambiar la configuración). `hayActividadHoy` = entrenos o comidas de hoy, estudio > 0 o agua de hoy (`cargarAguaDia`/lectura de `@fitness_tracker_agua_v1` en el hook). Reprograma cuando cambia la clave `${fechaHoy}|${hayActividadHoy}|${version}` o cuando la app vuelve a `active` (`AppState`). Escucha `avisarCambioHabitos` (`useRefrescoHabitos`) para enterarse del agua.
5. **UI** `src/components/configuracion/SeccionRecordatorios.jsx`, insertada en `PanelConfiguracionLateral` tras «Sonido» (>500 líneas: editar por rangos) y solo si `Platform.OS !== 'web'`. Mismo estilo de fila con `Switch` (`accessibilityRole="switch"`, `aria-checked`), descripción «Un aviso al día, solo si aún no registraste nada. A las 20:00.» con «(automática)» cuando aplica, y fila de hora con «−»/«+» (`Pulsable` 44 pt, `aria-disabled` en los topes) y «Automática». Al cambiar llama a `onCambio` → sube `versionRecordatorios` en App. Tras restaurar un respaldo también se sube.
6. **Tests:** `__tests__/recordatorios.test.js` (CA-1), `__tests__/recordatoriosServicio.test.js` (CA-2), `__tests__/recordatoriosUI.test.js` (CA-3).
7. `npm run gate`, `tasks.md`, revisión de código, `MEMORY.md`.

## Cambios tras la revisión
- **(B1) Una sola cola.** Todas las operaciones que tocan avisos o la preferencia (`activar`, `desactivar`, `cambiarHora`, `cancelar`, `reprogramar`) pasan por la misma cola de promesas de módulo (`enCola(fn)`). Dentro de `reprogramar`, justo antes de programar, se relee la preferencia y se aborta si ya no está activa.
- **(B2) Canal antes del permiso.** `activarRecordatorio` llama a `prepararCanal()` antes de `requestPermissionsAsync()` (Android 13 no muestra el diálogo sin canal); `reprogramar` también lo llama antes de programar.
- **(B3) Datos frescos.** El hook solo dispara. La función que reprograma (`reprogramarDesdeDatos`) toma `obtenerFechaLocal()` y `new Date()` en cada ejecución, lee el agua de hoy con `await` (`cargarAgua()` de storage) antes de calcular `hayActividadHoy`, y recibe las listas por un ref actualizado en cada render (no por cierre).
- **Permiso revocado o respaldo ajeno.** `cargarRecordatorio` sanea (`activo === true`, `hora` entero 6–23 o `null`). La sección, al montar, consulta `getPermissionsAsync`: si está activo pero sin permiso, muestra el interruptor apagado y el texto «Sin permiso: actívalo en los ajustes del teléfono». (Esto carga el módulo al abrir Configuración; se acepta.)
- **Escrituras de preferencias.** `guardarRecordatorio` va por la cola; la reprogramación tras «−»/«+» espera 400 ms (debounce) y solo cuenta el último toque.
- **Expo Go.** `LogBox.ignoreLogs` se ejecuta antes del `require` e incluye los avisos de `index.js` y `DevicePushTokenAutoRegistration.fx.js` (los `console.warn` y los dos `console.error` de lectura de registro). Se comprueba en el emulador cuando el usuario lo pruebe.
- **Primer plano.** Sin `setNotificationHandler`: si el aviso coincide con la app abierta no se muestra (el usuario ya está en la app).
- **Plugin.** El plugin de `app.json` solo aplica a un APK nuevo; en Expo Go no hace falta. Se anota en `MEMORY.md`.
- **Viajes y horario de verano.** `new Date(a, m − 1, d, hora)` usa la hora local; un cambio de zona se corrige al siguiente `active`. Se acepta.
- **Mediana par:** media de las dos centrales con `Math.round` (19,5 → 20), con test.
- **Orden programar/cancelar:** se programa primero (mismo `identifier` reemplaza) y luego se cancelan los `ixn-recordatorio-*` que ya no están en el plan.
- **Tests.** Mock global de `expo-notifications` en `setupComponentes`. El test de web aísla el módulo (`jest.isolateModules` con `Platform.OS = 'web'`) o prueba `SeccionRecordatorios` directamente con su prop de plataforma. Los snapshots de Configuración que cambien se regeneran y justifican. El estilo de la sección cumple la escala de 4 pt.
- **UI.** «−»/«+» con etiquetas «Adelantar una hora» y «Atrasar una hora» (`aria-disabled` en los topes); la hora se lee como «20:00» (`padStart`).
- **Revisión de código:** `reprogramar` no carga el módulo si está apagado y aún no se cargó (RF-5); «−»/«+» acumulan sobre la última hora pedida; la sección se relee al volver de los ajustes y tras restaurar; `SeccionRecordatorios` entra en `escala4pt.test.js`. Pendiente en el próximo APK: icono pequeño de la notificación (el plugin va sin `icon`).
