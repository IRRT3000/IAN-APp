# Spec 280: entreno en vivo sin sorpresas al retomar, al saltar y al copiar el peso

## Por qué
Ronda de testers del 2026-12-02, rondas 3 y 4 (`testers/ronda-20261202/hallazgos.json`). Todo cae en `LiveModeModal`.
- **R4-4 (menor, Valeria y Raúl):** hay una sugerencia guardada de «Mi próxima sesión». Al empezar el ejercicio, cambiar una fila, cerrar la app y volver, el borrador se reabre sin el aviso de la sugerencia, sin «Usar lo de la última vez» y sin «Volver a la sugerencia», aunque la sugerencia sigue guardada. El borrador gana (Spec 273b, CA-10) y el aviso solo vuelve si las filas son la sugerencia sin tocar (`LiveModeModal.jsx:400-405`).
- **R4-27 (menor, Sofía y Mateo):** en un ejercicio con peso corporal (dominadas, sentadilla), «Usar objetivo» y «Usar lo de la última vez» escriben «0» en el peso en vez de dejarlo vacío con «Mi peso» (`LiveModeModal.jsx:739` y `:858`, `pesoATexto(0)` da «0»).
- **R3-23 (menor, Nico; verificado):** en la rutina Torso, un doble toque en «Saltar ejercicio» sobre Press militar abre «Cómo se hace» del ejercicio siguiente. Ese botón aparece en el mismo hueco (`LiveModeModal.jsx:1409-1431`) y `saltarEjercicio` no frena el segundo toque (línea 1167).
- **R3-26 (menor, Nico; verificado):** en Remo con barra, marcar la serie 1 con 40 × 12 copia 40 kg a la serie 2, pero la 3 queda vacía hasta marcar la 2. Es lo que pide la Spec 218 (CA-1, solo la fila N+1, `LiveModeModal.jsx:962-978`). Para quien entrena se lee como un fallo.

## Qué cambia
1. **Retomar con sugerencia.** Si el borrador gana y hay una sugerencia usable que no coincide con sus filas, sale el aviso «Retomaste tus series. Tu sugerencia: 62,5 kg × 10, 10, 10.» con el botón «Volver a la sugerencia». Como las filas ya no son la sugerencia, el botón siempre pregunta antes de cambiarlas. Tras volver, sale el aviso de siempre con «Usar lo de la última vez».
2. **Peso corporal sin «0».** «Usar objetivo» y «Repetir» o «Usar lo de la última vez» dejan vacío el peso de cada serie con 0 kg en un ejercicio de peso corporal. Así se ve «Mi peso», como al escribir a mano. Con lastre (peso mayor que 0), igual que hoy.
3. **Doble toque al saltar.** Durante 600 ms tras saltar un ejercicio, se ignoran «Saltar ejercicio» y «Cómo se hace».
4. **El peso baja en cascada.** Al marcar una serie, su peso pasa a todas las filas siguientes que rellenó la app (`copiaAuto`), sin marcar, con repeticiones y sin peso. Se para en la primera fila que no cumpla. Las condiciones de la Spec 218 (ni segundos, ni peso corporal, ni plan sin columna de peso) no cambian.

## Criterios de aceptación
- CA-1 (R4-4): en el efecto que crea las filas, rama del borrador (`LiveModeModal.jsx:393-405`), si `sugerenciaUsable` existe y `filasSonSugerencia` da false, el estado nuevo `retomadoConSugerencia` pasa a true. `filasCargadasRef.current` pasa a `filasDeSugerencia(sugerenciaUsable, { conPeso })`, así «Volver a la sugerencia» ve las filas como cambiadas y pregunta. En cualquier otra rama, el estado es false.
- CA-2 (R4-4): con `retomadoConSugerencia && sugerencia`, encima de la tabla sale `AvisoSugerencia` con el texto «Retomaste tus series. Tu sugerencia: ${textoSeriesSugerencia(sugerencia)}.» y `accion` «Volver a la sugerencia». Al tocarlo, sale «¿Cambiar tus series por la sugerencia?». Con «Cambiar», las filas son la sugerencia, el estado vuelve a false y sale el aviso de la Spec 273 con «Usar lo de la última vez». Con «Cancelar», nada cambia.
- CA-3 (R4-4): con la sugerencia sin tocar, el borrador se reabre como hoy (CA-12 de la 273b). Sin sugerencia, no sale ningún aviso.
- CA-4 (R4-27): en `repetirUltimaSesion` y `usarObjetivo`, si `corporal` es true y `Number(s.peso)` no es mayor que 0, la fila lleva `peso: ''`. Con dominadas (implemento «Corporal») y objetivo 7 · 6 · 5, «Usar objetivo» deja las tres filas con peso vacío (se ve «Mi peso») y reps 7, 6, 5. Terminar guarda 3 series de 0 kg, igual que escribir solo las reps (Spec 105a). Con lastre de 10 kg, la fila lleva «10». Fuera del peso corporal, igual que hoy (incluido el «0» de la Spec 275 CA-5 para una sugerencia corporal con barra).
- CA-5 (R3-23): ref nuevo `saltoRecienteRef` con la hora (`Date.now()`) del último salto, que se guarda dentro de `saltar` (línea 1173). `saltarEjercicio` y el `onPress` de «Cómo se hace» no hacen nada si han pasado menos de 600 ms (`ESPERA_TRAS_SALTAR_MS = 600`). Dos toques con 120 ms de diferencia sobre «Saltar ejercicio» en Press militar saltan un ejercicio y no abren «Cómo se hace: Jalón al pecho en polea». Un toque en «Cómo se hace» a los 700 ms sí lo abre.
- CA-6 (R3-26): al marcar la serie `idx`, el peso hecho se copia a las filas `idx+1`, `idx+2`… mientras cada una cumpla las condiciones de `rellenarSiguiente` de hoy (`copiaAuto`, sin `hecha`, sin peso, con repeticiones, sin segundos). Se para en la primera que no las cumpla. Las condiciones del ejercicio no cambian (`itemRutina.segundos`, `corporal`, `sinColumnaPeso`, peso hecho no vacío). Con Remo con barra de la plantilla Torso (3 filas `copiaAuto`, peso vacío y 8 reps), marcar la serie 1 con 40 × 12 deja S2 y S3 en 40 kg. Si la S2 tenía un peso escrito a mano, no se toca ni la S2 ni la S3.
- CA-7: los tests existentes siguen en verde. Los que fijan la copia de una sola fila (Spec 218) o el «0» en peso corporal se actualizan y se anotan en `tasks.md`.

## Fuera de alcance
- Botón principal «Usar objetivo» frente a «Repetir» (R4-28, sin verificar).
- Temporizador de descanso al recargar (R4-30, sin verificar).
- Cambiar el orden o el estilo de «Cómo se hace» y «Saltar ejercicio».
