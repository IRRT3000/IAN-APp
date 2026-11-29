# Plan — Spec 090
1. **Motor** `src/utils/waterGlassEngine.js`:
   - `calcularAreasDia`: añade `animo` (`Number.isInteger(d.animo) ? 1 : 0` si `c.animoCuenta`, si no `null`) y `sueno` (`Math.min(numeroPositivo(d.suenoHoras) / HORAS_SUENO_AREA, 1)` si `c.suenoCuenta`, si no `null`). `HORAS_SUENO_AREA = 7` exportada.
   - `calcularContextoHabitos({ …, checkins = {} })`: recorre el mapa (fechas válidas) y saca `primeraFechaAnimo` (entradas con `animo` entero) y `primeraFechaSueno` (con `suenoHoras` > 0). Devuelve también esos campos.
   - `contextoDeFecha`: `animoCuenta` y `suenoCuenta` con el mismo patrón que el agua.
   - Paleta: etiquetas «Nivel N de 4». Comentarios de cabecera a 6 áreas.
2. **Storage** `obtenerResumenAnualHabitos` (archivo >500 líneas, por rangos): importa `cargarCheckins` de `./checkin` (sin ciclo: checkin solo importa AsyncStorage y dateUtilsLocal). En el `Promise.all`, `opciones?.checkins ?? cargarCheckins()`. La entrada base gana `animo: null, suenoHoras: null`. Paso 6b: por cada check-in del año, crea la entrada y copia `animo` / `suenoHoras` válidos. `calcularContextoHabitos({ agua, sesionesEstudio, checkins, metaKcal, metaAgua })`.
3. **App.js** `refrescarHabitosConcurrentes`: lee `cargarCheckins()` junto al agua y lo pasa en `opciones.checkins` (y por tanto a `calcularContextoHabitos`).
4. **Check-in** `services/checkin.js`: `guardarCheckin` llama a `avisarCambioHabitos()` justo después del `setItem` (dentro de la tarea). `utils/avisoHabitos.js` no importa nada, así que no hay ciclo.
5. **Actividad** `utils/actividadDias.js` → `hayActividad` también con `Number.isInteger(dia.animo)` o `Number(dia.suenoHoras) > 0`. `utils/useRecordatorios.js` (Spec 087) calcula `hayActividadHoy` por su cuenta: añade `cargarCheckins()` junto a `cargarAgua()` y cuenta el check-in de hoy (ánimo o sueño); `guardarCheckin` ya avisa (paso 4) y eso dispara la reprogramación; y `MenuBienvenida.hoyHayActividad` suma el check-in de hoy.
6. **Inicio**:
   - `MenuBienvenida.jsx`: dos anillos más con los datos de `checkin.checkins[checkin.hoy]`. Texto del ánimo con las etiquetas de `TarjetaCheckin` (exportar la lista de nombres 1–5 si no lo está). Horas con coma decimal. `onPress` → `irACheckin`: `scrollRef.current?.scrollTo({ y: yCheckinRef.current, animated: true })` (y guardada en `onLayout` del bloque) y `setEditarCheckin(n => n + 1)`.
   - `TarjetaCheckin.jsx`: prop `pedirEdicion` (número); un efecto con el valor previo en ref abre la edición cuando cambia y es > 0. Prop `racha` (`{ actual, comodines }`) y línea «N días seguidos registrando» si `actual ≥ 2`, más `leidoComodines(comodines)`.
   - Racha en `useCheckins` o en `MenuBienvenida` con `useMemo`: `rachaDias(Object.keys(checkins), hoy, { comodines: true })`.
   - `AnillosDelDia.jsx`: celda de 33,33 % (`flexBasis: '33.33%'`), la variante de 2 por fila se queda.
7. **Resumen del día** `DaySummaryModal.jsx`: filas `animo` (icono `smile`) y `sueno` (icono `moon`) tras estudio; detalle con la misma etiqueta de ánimo y horas con coma. Comentarios a 6 áreas.
8. **Mapa** `MapaCalorAnual.jsx`: texto de RF-7.
9. **Tests**: ampliar o crear `__tests__/areasAnimoSueno.test.js` (CA-1, CA-2 con AsyncStorage simulado, CA-3, CA-4), `__tests__/inicioAnillosCheckin.test.js` (CA-5) y casos en el test del resumen del día y de `checkinUI` (CA-6). Ajustar los tests que cuentan 4 anillos o 4 áreas.
10. `npm run gate`, `tasks.md`, revisión de código, `MEMORY.md` (línea de la 088 → áreas completas).

## Cambios tras la revisión
- **(B1) Consejo diario.** `utils/consejoDiario.js` (`construirContextoConsejo`): una entrada cuenta en `diasConRegistro` solo si tiene entreno, descanso, comida, agua o estudio. Un día con solo check-in no hace `hayDatos = true` (el consejo con IA queda fuera de alcance y no recibe ánimo ni sueño). Test: una semana con solo check-ins → `hayDatos === false`.
- **(B2) Días activos del mapa.** `HeatmapView.jsx` (`diasActivos`): la condición suma `Number.isInteger(e.animo)` y `Number(e.suenoHoras) > 0`, manteniendo el descanso como ya contaba. Test con un día solo check-in → 1 día activo.
- **Aviso seguro.** `guardarCheckin` llama a `avisarCambioHabitos()` cuando la tarea ya resolvió (`tarea.then(() => avisarCambioHabitos())` antes de devolverla, con su propio `catch` vacío), así un fallo del aviso nunca hace fallar el guardado; `avisarCambioHabitos` ya atrapa los fallos de cada oyente.
- **App.js:** basta con meter `checkins` en `opciones`; `calcularContextoHabitos(opciones)` ya recibe ese objeto y así `contextoHabitos` (resumen de días vacíos) lleva `primeraFechaAnimo` y `primeraFechaSueno`.
- **Inicio:** `hoyHayActividad` suma el check-in de hoy solo si tiene `animo` entero o `suenoHoras` > 0.
- **Efecto en días pasados** (se anota en la spec): desde el primer check-in, los días sin ánimo ni sueño pasan a medirse con 6 áreas y su score baja, igual que pasó con el agua. Editar un check-in de un día anterior mueve ese corte hacia atrás.
- **Tests a tocar:** `mapaCalorCompleto.test.js` («las 4 áreas»), `inicioConectado.test.js` («4 anillos»), comentarios de `DaySummaryModal`. `etiquetasFecha.js` ya habla de niveles: no cambia.
- **CA con valores fijos:** sueño 3,5 h → 0,5 y 10 h → 1; día con agua, estudio, ánimo y sueño a 1 y entreno y comida a 0 → score 0,67. CA-4 suma `diasSinActividad` con un día solo check-in y `useRecordatorios` (hoy con solo check-in → `hayActividadHoy` true). CA-6: `hoy = 2026-12-01`, check-ins el 29, 30 y 1 → «3 días seguidos registrando».
