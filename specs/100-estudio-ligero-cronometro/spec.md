# Spec 100 — Estudio más ligero con cronómetro

Origen: pruebas con 7 perfiles (2026-11-29), hallazgo 12. Para anotar «45 min de Cálculo» hoy hay que escribir el tema y al menos 10 caracteres de apuntes, y no hay forma de medir la sesión. El estudiante lo resumió así: «A la segunda semana dejaría de registrar estudio». Decisión de ian: en una sesión son obligatorios la materia, los minutos y el tema. La comprensión y los apuntes pasan a ser opcionales. Además se añade un cronómetro (iniciar, pausar y terminar) que rellena los minutos.

## 1. Objetivo
Registrar una sesión de estudio en pocos toques, con los minutos medidos por la app si se quiere. El análisis con IA sigue disponible cuando hay apuntes que analizar.

## 2. Requisitos
- **RF-1. Campos obligatorios:** materia, minutos (de 1 a 720, con la validación de la Spec 092 sin cambios) y tema (de 1 a 120 caracteres).
- **RF-2. Comprensión opcional:**
  - Al crear una sesión no hay ningún nivel marcado; antes venía «Bien».
  - Un toque marca un nivel y un segundo toque sobre el mismo lo quita.
  - El rótulo es «NIVEL DE COMPRENSIÓN (OPCIONAL)» y el grupo tiene `accessibilityRole="radiogroup"`.
  - Sin nivel, la sesión se guarda con `comprension: null`. Un valor fuera de la lista se sigue rechazando.
- **RF-3. Apuntes opcionales:**
  - Ya no hay mínimo de caracteres. El máximo de 5000 se mantiene.
  - Vacíos, se guardan como `''`.
  - El rótulo es «APUNTES (OPCIONAL)» y el texto de ayuda dice «Notas, fórmulas o conceptos. Con apuntes, la IA puede analizar tu día.».
- **RF-4. Tarjeta y detalle:**
  - Sin comprensión, la tarjeta de la lista no muestra la insignia.
  - El detalle muestra «SIN INDICAR» con estilo neutro (`surfaceElevated` y `textMuted`).
  - Sin apuntes, el detalle no muestra la sección «APUNTES Y NOTAS».
  - En ningún sitio se ve «undefined», «null» ni una insignia vacía.
- **RF-5. Análisis con IA:**
  - El botón «Analizar mi día de estudio» solo aparece si alguna sesión de hoy tiene apuntes. Si no, en su lugar se ve el texto no interactivo «Añade apuntes a una sesión de hoy para analizarla con IA».
  - Las sesiones sin apuntes viajan en el prompt con «Sin apuntes» y sin bloque de apuntes. Si no tienen comprensión, se indica «no la indicó».
  - Gemini no debe inventar ni la comprensión ni los apuntes. Para un tema sin comprensión declarada, la que devuelve en `temasPorRepasar` es su estimación, con uno de los cuatro valores.
  - `manejarAnalizar` no llama a Gemini si hoy no hay apuntes.
  - Un resumen ya guardado se muestra igual que antes.
- **RF-6. Cronómetro: inicio.**
  - En la barra fija de Estudio, viendo hoy y con el cronómetro inactivo, junto a «Nueva sesión» aparece el botón secundario «Cronómetro» (icono `play`, nombre accesible «Iniciar cronómetro de estudio»).
  - Viendo un día pasado no aparece.
  - Al iniciarlo no se pide nada más.
- **RF-7. Cronómetro: en marcha.** Mientras está activo (en marcha o en pausa), la barra fija lo muestra en lugar de «Nueva sesión», sea cual sea el día que se vea. La barra contiene:
  - el tiempo en formato «MM:SS», o «H:MM:SS» a partir de una hora, con cifras tabulares y la palabra «En pausa» cuando lo está;
  - «Pausar» o «Reanudar» (icono `pause` o `play`);
  - «Descartar» (icono `x`), solo en pausa;
  - «Terminar» (botón principal).
  - La barra conserva su alto (`ALTO_BARRA_ACCION_FIJA`). El «+» de Inicio sigue abriendo «Nueva sesión».
- **RF-8. Medición robusta:**
  - El tiempo se calcula con marcas de hora (`Date.now`), no contando ticks. El estado vive en AsyncStorage, así que sobrevive a cambiar de pestaña, bloquear la pantalla, pasar a segundo plano y cerrar la app.
  - Al volver a primer plano se recalcula en el momento.
  - Si el reloj del sistema retrocede, el tramo en curso cuenta 0 y nunca sale negativo.
  - Un estado guardado inválido o con fecha de inicio futura se borra y el cronómetro queda inactivo.
- **RF-9. Tope:** al llegar a 720 min el cronómetro se pausa solo en 12:00:00. Se anuncia «El cronómetro llegó a 12 horas, el máximo de una sesión, y se detuvo.» y vibra una vez con `vibrarAviso`.
- **RF-10. Terminar:**
  - Pausa el cronómetro y abre «Nueva sesión» con la fecha de inicio. Si la sesión cruzó la medianoche, queda en el día en que empezó.
  - Los minutos se rellenan con el tiempo medido, redondeado al minuto más cercano, de 1 a 720. Si coinciden con un chip (15, 30, 45, 60 o 90), ese chip queda marcado. Si no, el valor va en «Otro».
  - Si se guarda, el cronómetro se borra y la barra vuelve a «Nueva sesión» y «Cronómetro».
  - Si se cierra el formulario sin guardar, el cronómetro sigue en pausa con el mismo tiempo.
- **RF-11. Descartar:** pide confirmación con `mostrarAlerta`: «¿Descartar el cronómetro?», «Se perderán N min medidos.», con «Seguir» (cancel) y «Descartar» (destructive). Al confirmar, se borra.
- **RF-12. Accesibilidad y feedback:**
  - Todos los botones del cronómetro miden al menos 44 pt y tienen `accessibilityRole="button"` y un nombre claro: «Pausar cronómetro», «Reanudar cronómetro», «Terminar y registrar la sesión» y «Descartar cronómetro».
  - El tiempo lleva `accessibilityRole="timer"` y un nombre que cambia por minutos, nunca por segundos («Tiempo de estudio: 1 hora y 5 minutos, en pausa»). No hay región viva.
  - Se anuncia con `anunciar`: «Cronómetro en marcha», «Cronómetro en pausa: N min» y «Cronómetro descartado».
  - Cada toque vibra con `vibrarSeleccionBascula` (`services/haptics.js`).
- **RF-13. Datos:** el estado vive en `@fitness_tracker_cronometro_estudio_v1` y no viaja en el respaldo. Las sesiones no cambian de forma. Los respaldos con sesiones antiguas o nuevas se restauran igual.

## 3. Fuera de alcance
Pomodoro y avisos de fin de bloque. Ver el cronómetro fuera de Estudio (Inicio, notificaciones o la pestaña). Elegir la materia al iniciar. Varios cronómetros a la vez. Iniciar en un día pasado. Cambiar la fecha desde el formulario. Rachas (se quitan en la Spec 099).

## 4. Criterios de Aceptación
- **CA-1 Validación (`validarSesionEstudio`):**
  - Con `comprension` `null`, `undefined` o `''` es válida y devuelve `comprension: null`. «Excelente» da error. Los cuatro niveles siguen siendo válidos.
  - Con `apuntes` `''`, `'a'` y 5000 caracteres es válida. Con 5001 da error. `APUNTES_MIN` deja de existir.
  - Sin tema da «El tema es obligatorio.». Sin materia, error de materia.
  - Minutos: «0», «721», «12,5» y vacío siguen dando `MENSAJE_MINUTOS`.
- **CA-2 Almacenamiento:**
  - `guardarSesionEstudio` sin comprensión ni apuntes guarda en el índice 0 `{ comprension: null, apuntes: '' }` con su `fecha`.
  - `actualizarSesionEstudio` de una sesión antigua con «Bien» y apuntes los conserva.
  - Un respaldo con esas sesiones pasa `validarRespaldo` y se restaura idéntico.
- **CA-3 Formulario (UI):**
  - Al abrir «Nueva sesión», ningún radio de «Comprensión: …» tiene `aria-checked` true.
  - Con la materia preseleccionada, el tema «Derivadas» y 45 por defecto, «Guardar» llama a `onGuardar` con `comprension: null` y `apuntes: ''`.
  - Tocar dos veces «Comprensión: Bien» lo deja sin marcar.
  - Sin tema aparece «El tema es obligatorio.» y no se llama a `onGuardar`.
  - Editar una sesión con «No tanto» la abre marcada.
- **CA-4 Tarjeta y detalle:** con una sesión sin comprensión ni apuntes:
  - `TarjetaSesionEstudio` no tiene insignia de comprensión;
  - el detalle muestra «SIN INDICAR» y no muestra «APUNTES Y NOTAS»;
  - no aparecen los textos «undefined» ni «null».
- **CA-5 IA:**
  - `construirContextoResumenEstudio` da `comprension: null`, no «Bien», en `sesionesHoy` y `sesionesPrevias`.
  - El prompt, con una sesión sin apuntes y otra con apuntes, contiene «Sin apuntes», «no la indicó» y el bloque `"""` de la segunda, y no contiene «undefined» ni «null».
  - `ResumenEstudioCard` con sesiones sin apuntes no tiene el botón «Analizar mi día de estudio con inteligencia artificial» y muestra el texto del RF-5. Con una sesión con apuntes, sí lo tiene.
  - Sin apuntes, `manejarAnalizar` no llama a `analizarEstudioDelDiaConGemini`.
- **CA-6 Lógica pura del cronómetro:**
  - Iniciar en t=0 y consultar en t=125 s da 125 000 ms.
  - Pausar en 125 s y consultar en 600 s sigue dando 125 000.
  - Reanudar en 600 s y consultar en 660 s da 185 000.
  - Con un reloj que retrocede, el transcurrido no baja del acumulado.
  - `minutosDeCronometro`: 20 s → 1, 89 s → 1, 90 s → 2, 44 min 29 s → 44, 800 min → 720.
  - `formatearCronometro`: 0 → «00:00», 307 s → «05:07», 3723 s → «1:02:03».
  - `textoCronometroLeido`: «menos de un minuto», «12 minutos», «1 hora y 5 minutos».
  - `leerEstadoCronometro` rechaza el JSON corrupto, `desdeMs` NaN, `acumuladoMs` negativo y `fechaInicio` futura o mal formada.
- **CA-7 Persistencia (UI):**
  - Iniciar escribe la clave con `{ version: 1, fechaInicio: <hoy>, desdeMs, acumuladoMs: 0 }`.
  - Desmontar `EstudioView`, avanzar 10 min y volver a montarla muestra «10:00».
  - Un `AppState` `active` tras 30 min en segundo plano muestra «30:00» sin esperar al siguiente tick.
  - Con un valor corrupto en la clave, la vista arranca inactiva y la clave se borra.
- **CA-8 Flujo (UI):**
  - Viendo hoy, la barra muestra «Nueva sesión» y «Cronómetro». Viendo un día pasado, solo «Nueva sesión».
  - «Pausar» congela el tiempo aunque avance el reloj.
  - «Terminar» con 30 min abre el formulario con «30 minutos» marcado. Con 37 min, «Otro» vale «37». La fecha es la de inicio.
  - Al guardar se borra la clave y la barra vuelve a su estado inicial.
  - Al cerrar el formulario con la X, el cronómetro queda en pausa con el mismo tiempo.
  - Si se inicia a las 23:50 y se termina a las 00:20, se guarda con la fecha del día anterior.
  - «Descartar» y su confirmación borran la clave y llaman a `anunciar('Cronómetro descartado')`.
- **CA-9 Tope:** tras 721 min la barra muestra «12:00:00 · En pausa». `anunciar` recibe el texto del RF-9 y `vibrarAviso` se llama una sola vez.
- **CA-10 Accesibilidad y hápticos:**
  - Cada botón del cronómetro tiene `minHeight` de al menos `TOKENS.touchTarget.minSize` y su nombre del RF-12.
  - El tiempo tiene `accessibilityRole="timer"` y su nombre cambia de «…: 1 minuto» a «…: 2 minutos» al pasar de 119 s a 120 s, no cada segundo.
  - No hay `aria-live` ni `accessibilityLiveRegion` en la barra.
  - Iniciar, pausar y reanudar llaman a `vibrarSeleccionBascula` y a `anunciar` con sus textos.
- **CA-11 Fechas:** un test con `fs` no encuentra `toISOString`, `new Date('` ni `new Date("` en el código, sin contar comentarios, de `utils/cronometroEstudio.js`, `services/cronometroEstudioStorage.js`, `utils/useCronometroEstudio.js` y `components/estudio/BarraCronometroEstudio.jsx`.
- **CA-12 Respaldo:** `esClavePermitida('@fitness_tracker_cronometro_estudio_v1')` es false, también con `incluirFotos`.
- **CA-13:** `npm run gate` en verde. La barra nueva entra en `escala4pt.test.js` y cada test ajustado tiene su motivo en `tasks.md`.

## 5. Decisiones tomadas sin ian (a confirmar)
1. Comprensión sin marcar al crear; un segundo toque la quita.
2. Apuntes sin mínimo; máximo 5000.
3. IA solo si alguna sesión de hoy tiene apuntes (el análisis es uno al día).
4. Cronómetro en la barra fija de Estudio, solo se inicia viendo hoy y no se ve fuera de Estudio.
5. Redondeo al minuto más cercano, mínimo 1 min; editable en el formulario.
6. Una sesión que cruza la medianoche se guarda con la fecha de inicio.
7. La materia se elige al terminar, no al iniciar.
8. Cerrar el formulario tras «Terminar» deja el cronómetro en pausa.
9. El cronómetro no viaja en el respaldo.
