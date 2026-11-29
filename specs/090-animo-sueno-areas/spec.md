# Spec 090: Ánimo y sueño como áreas completas

> Redactada por Claude Code el 2026-11-29. ian eligió «Áreas nuevas completas» para el check-in de la Spec 088: ánimo y sueño cuentan como áreas del día, igual que agua y estudio.

## 1. Problema
En la Spec 088 el ánimo y el sueño se guardan como un registro aparte: no llenan el mapa de calor, no tienen anillo en Inicio, no salen en el resumen del día y no tienen racha. ian quiere que sean áreas de verdad.

## 2. Requerimientos
- **RF-1. Dos áreas nuevas** en `calcularAreasDia` (`utils/waterGlassEngine.js`):
  - `animo`: 1 si ese día hay ánimo registrado, 0 si no. Se premia registrar, no tener buen ánimo (un día malo no debe apagar el mapa).
  - `sueno`: `min(horas / 7, 1)` si hay sueño registrado, 0 si no. 7 h es la misma referencia que usan los descubrimientos (`UMBRAL_SUENO` de `utils/descubrimientos.js`).
  - Como el agua y el estudio (Spec 077, RF-2), cada una vale `null` (no cuenta) antes de la primera fecha en que se registró. Así los días antiguos no se apagan.
  - El score del día sigue siendo la media de las áreas que cuentan.
- **RF-2. Resumen anual.** `obtenerResumenAnualHabitos` lee los check-ins (`opciones.checkins ?? cargarCheckins()`) y añade `animo` y `suenoHoras` a la entrada del día (crea la entrada si solo hay check-in). `calcularContextoHabitos` recibe `checkins` y calcula `primeraFechaAnimo` y `primeraFechaSueno`; `contextoDeFecha` devuelve `animoCuenta` y `suenoCuenta`. App lee los check-ins una vez por refresco, como el agua.
- **RF-3. Refresco al guardar.** `guardarCheckin` llama a `avisarCambioHabitos()` tras escribir, así el mapa y los recordatorios se actualizan al momento.
- **RF-4. Actividad.** `hayActividad` cuenta un día con ánimo o sueño registrado. Afecta a «días sin actividad», la siguiente acción de Inicio y los recordatorios (Spec 087), que ya usan esa función o el resumen.
- **RF-5. Anillos de Inicio.** Seis anillos: Entreno, Calorías, Agua, Estudio, Ánimo y Sueño.
  - Ánimo: valor = ánimo de hoy (0 sin registro), meta 5, cifra «4/5» o «–», icono `smile`.
  - Sueño: valor = horas, meta 7, cifra «7,5 h» o «–», icono `moon`.
  - Etiqueta accesible: «Ánimo: 4 de 5, Bien. Registrar ánimo y sueño» / «Ánimo: sin registrar. …»; igual para sueño con horas.
  - Al tocarlos, la pantalla se desplaza hasta la tarjeta de ánimo y sueño y la abre en modo edición si estaba compacta.
  - Rejilla: 3 por fila (2 filas). Con letra grande y pantalla estrecha, 2 por fila como ahora.
- **RF-6. Resumen del día** (`DaySummaryModal`): dos filas más, «Ánimo» (`4 de 5, Bien` o «Sin registrar») y «Sueño» (`7,5 h` o «Sin registrar»), con su aporte o «aún no cuenta», igual que las demás.
- **RF-7. Textos del mapa.** `MapaCalorAnual`: «Cada día suma 6 áreas: entreno o descanso, comida, agua, estudio, ánimo y sueño.» Las etiquetas de la paleta dejan de decir «N de 4 áreas» (no se muestran, pero quedan fieles): pasan a «Nivel N de 4».
- **RF-8. Racha.** La tarjeta de ánimo y sueño muestra «N días seguidos registrando» cuando la racha actual (cualquier campo registrado, `rachaDias` con comodines) es de 2 o más, y la frase de comodines de la Spec 082 si los hay.

- **Efecto en días pasados:** desde el primer check-in, los días sin ánimo ni sueño se miden con 6 áreas y su score baja (como pasó con el agua). Editar un check-in de un día anterior mueve el corte hacia atrás.
- **RF-9.** Un día con solo check-in cuenta como día activo en el mapa, pero no como «día con registro» para el consejo diario con IA.

## 3. Fuera de alcance
Cambiar los descubrimientos de la Spec 088, mandar el ánimo y el sueño al consejo con IA, notificaciones propias del check-in.

## 4. Criterios de Aceptación
- **CA-1:** Tests de `calcularAreasDia` y `contextoDeFecha`: ánimo 1/0, sueño proporcional con tope, `null` antes de la primera fecha, score con 6 áreas.
- **CA-2:** Test de `obtenerResumenAnualHabitos`: un día con solo check-in aparece con `animo`, `suenoHoras` y su score; los días anteriores al primer check-in no cambian de score.
- **CA-3:** Test de `guardarCheckin`: avisa del cambio de hábitos tras escribir y no avisa si falla.
- **CA-4:** `hayActividad` cuenta el check-in.
- **CA-5:** Test de UI de Inicio: los seis anillos con sus cifras y etiquetas; tocar Ánimo abre la tarjeta en edición.
- **CA-6:** Test de UI del resumen del día con las filas de ánimo y sueño, y de la racha en la tarjeta («3 días seguidos registrando»).
- **CA-7:** `npm run gate` en verde; snapshots que cambien, justificados.
