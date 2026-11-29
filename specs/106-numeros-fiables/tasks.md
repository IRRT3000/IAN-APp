# Tareas de la Spec 106: números fiables y en el mismo formato

Estado: plan escrito y APROBADO el 2026-11-29 (re-revisión: PLAN_APROBADO). La revisión pidió CAMBIOS_REQUERIDOS (1 bloqueante), que ya están en «Ajustes tras la revisión» de plan.md y mandan sobre el resto. Las decisiones D1–D4 son de ian, del grill-me de las 15:08 UTC.

- [x] 1. Utilidades puras con sus tests:
  - `formatoNumero.js` (`formatearDecimal` y `formatearPesoSerie`);
  - `formatoHora.js` (`formatearHora24`, `formatearHora24DeValores` y `horaParaMostrar`);
  - `pesoActual.js` (`pesoActualConocido` y `hayPesoRegistrado`);
  - `textoCreadoRespaldo`.
  - Notas: el separador de miles es U+00A0, el mismo de `formatearKg`. `formatearDecimal` devuelve «—» sin número y conserva el «-». `textoCreadoRespaldo` vive en `utils/textoRespaldo.js` (los meses de `dateUtilsLocal` van con mayúscula, así que se pasan a minúscula). `pesoActualConocido` usa el último punto de `seriePeso` (I3) y el perfil solo si `perfilReal` es verdadero (por defecto, falso). Tests: `formatoNumeroHora.test.js` y `pesoActual.test.js`.
- [x] 2. Un solo rango de peso de 20 a 300 kg en `evolucionPeso`, `validacionAlta`, el onboarding y `sanitizarPesoKg`, y cardio con un tope de 720 minutos y mensajes armados desde las constantes.
  - Notas: `PESO_MINIMO_VALIDO`/`PESO_MAXIMO_VALIDO` reexportan las constantes únicas; `PESO_ALTA_*` borradas; `validacionAlta` importa de `entradaNumerica` (M2). También pasan a las constantes la báscula de Físico (`ajustarPesoBascula`) y los +/− del alta. `sanitizarPesoKg` se exporta para su test (280 → 280, 19 → 20, 301 → 300). `ModalPesoObjetivo` importa las constantes de `entradaNumerica`.
- [x] 3. Campos: «Anotar peso» sin quitar el signo y con el error de formato, «Otro» de Estudio con `maxLength` 5 y la serie con 2 decimales y coma.
  - Notas: `parsearPeso` usa `numeroEstricto` y da null con NaN o ≤ 0 (error de formato); `pesoValido` decide el rango (M1). `ModalPesoObjetivo` usa el mismo `parsearPeso` y deja de quitar caracteres. `maxLength` 7 en los dos. En Live Mode, `unDecimal` pasa a `pesoATexto` (`formatearPesoSerie`) en «Repetir», «Usar objetivo» y el placeholder (B1); la edición muestra el peso con coma; `prepararSeriesParaGuardar` redondea a 2 decimales; `objetivoSerie` usa `redondear2` (M7).
- [x] 4. Un solo peso actual en Físico, en «Anotar peso» y en Configuración, con la prop `cambiosFisicos` desde `App.js`.
  - Notas: la celda PESO de Configuración ya no depende de `perfilReal` (I1): «—» con «Peso: sin dato», o la cifra con el pie «Último registro»/«Del perfil». La prop va sin `= []` porque con ese valor por defecto el lint de React Compiler fallaba (INC-032). `renderCabeceraLista` usa `hayPesoRegistrado`.
- [x] 5. Horas en formato de 24 h: la báscula sin AM/PM, los registros nuevos, la conversión de los viejos al mostrarlos y el resumen de Estudio.
  - Notas: se mantienen los nombres `hora12`/`minutos12` (con comentario) y se quitan `periodo12`, `setPeriodo12`, `alternarPeriodo12`, `formatearHora12h` (de `cambioFisico/base` y de `resumenEstudio`) y los estilos `AmPm` sin uso. La hora de la báscula lleva `accessibilityLabel` «Hora: N». La comparativa guarda y muestra `fechaAnterior` con la hora convertida. Valores por defecto `'12:00'` en `storage.js` y `gemini.js` (M5); el prompt dice «(24 h)».
- [x] 6. Coma decimal en todos los textos de la sección 3 del plan. Peso de la serie, récord y volumen con 2 decimales.
  - Notas: `formatearKg` y `textoPesoCorto` delegan en `formatearDecimal`. Peso de serie, récord de peso y volumen con `formatearPesoSerie` en Entrenos, Progreso del ejercicio (1RM con `formatearKg`), «La última vez», compartir y los avisos de `validacionSeries`. Báscula con `toFixed(1).replace('.', ',')` (M8), así que «72,0» se conserva. Los +/− del alta pasan a «-1,0», «+0,5»… (M4). Veredictos, tarjetas de Físico, celebración del alta, macros de Nutrición (tarjeta y lista) y «En tu peso base». `formatearRitmo` ya usaba coma (M9).
- [x] 7. Fecha del respaldo legible.
  - Notas: `SeccionRespaldo` usa `textoCreadoRespaldo`.
- [x] 8. Ajustar los tests y los snapshots, y pasar `npm run gate`.
  - Tests ajustados: `validacionAlta` (30–250 → 20–300 y 400 → 300), `hooksExtraidos` (tope 300 y `fechaAnterior` en 24 h), `graficaPesoMeta` y `onboardingTecleable` (20 y 300), `topesRespaldo` y `cardio` (601 → 721, 700 y 720 valen), `datosSeguros` y `entrenosV2` («82.5»/«55.5» → coma), `pesoDiaPasado` (AM/PM → `H:mm`, «76,0 kg» → «76 kg»), `seccionRespaldo` (fecha legible) y `resumenEstudio` (`formatearHora12h` → `formatearHora24`).
  - Snapshots: `caracterizacionCambioFisico` y `caracterizacionOnboarding`, solo por la coma, la hora y el bloque AM/PM quitado.
  - Nuevo `numerosFiables.test.js`: CA-1, CA-2 (incluido «Repetir» con 100,25 y el borrador con coma leído al guardar), CA-3, CA-4, CA-5, CA-6 en Configuración y CA-8.
  - `npm run gate` en verde: 175 suites, 2631 tests, 21 snapshots.
- [x] 9. Verificado en la web con Playwright, export estático a 390 px:
  - «-80» en «Anotar peso» da el error de formato;
  - «62,2» se guarda y Físico (celda y ACTUAL) y Configuración muestran 62,2 kg «Último registro»;
  - la serie «100,25» se queda así en el campo y la chip muestra «100,25 kg».
  - Al teclear justo después del clic, Playwright perdía la primera cifra por `selectTextOnFocus`; esperando 500 ms no pasa, así que es del test.
  - Video: `/mnt/project-files/ixn-noche-2/video-106-numeros.mp4` (29 s).
- [x] 10. Revisión del código: CODIGO_APROBADO. Menores aplicados:
  - el pie de Físico vacío cuando el peso es «—»;
  - `Number.EPSILON` en `formatearDecimal`;
  - `pesoATexto` sin separador de miles.
  - El gate quedó otra vez en verde: 175 suites, 2631 tests.
