# Plan: Spec 106, números fiables y en el mismo formato

Archivos de más de 500 líneas: `storage.js`, `LiveModeModal.jsx`, `NutricionView.jsx`, `PanelConfiguracionLateral.jsx`, `SesionEstudioModal.jsx`, `CambioFisicoView.jsx` y `gemini.js`. En ellos, localiza con `grep` y lee solo el rango que necesitas. No pases prettier sobre archivos completos.

## 1. Utilidades puras nuevas

**`src/utils/formatoNumero.js`**
- `formatearDecimal(valor, { decimales = 1 } = {})`:
  - Pasa el valor a número con `Number`. Si no es finito, devuelve `'—'`.
  - Redondea con `Math.round(n * 10^d) / 10^d`.
  - Parte en entero y decimal con `String(n)`. No uses `toFixed`, así los ceros sobrantes no aparecen.
  - Pone un espacio fino de miles (` `, el mismo que usa hoy `formatearKg`) cuando el entero tiene más de 4 cifras.
  - Une con coma. Conserva el signo «-» de los negativos.
- `formatearPesoSerie(valor)`: llama a `formatearDecimal(valor, { decimales: 2 })`.

**`src/utils/formatoHora.js`**
- `formatearHora24(fecha = new Date())`: devuelve `${h}:${mm}`, con la hora sin cero delante y los minutos con dos cifras.
- `formatearHora24DeValores(hora, minutos)`: la misma salida a partir de los números sueltos.
- `horaParaMostrar(texto)`: acepta «h:mm AM/PM» (mayúsculas o minúsculas, con o sin espacio) y lo convierte. «12 AM» es 0 y «12 PM» es 12. Si el texto ya es «H:mm» o «HH:mm», devuelve «H:mm». Con cualquier otro texto, lo devuelve tal cual. Con vacío, devuelve `''`.

**`src/utils/pesoActual.js`**
- `pesoActualConocido(registros, perfil, { hoy = obtenerFechaLocal(), perfilReal })`. Sigue la regla de RF-5:
  - Un peso es válido si es finito y está entre `PESO_MIN_KG` y `PESO_MAX_KG`.
  - El orden es por fecha como texto y, dentro del mismo día, por `creadoEn`.
  - Redondea a 1 decimal.
  - Sin registros válidos: si `perfilReal` es verdadero, devuelve `perfil.pesoKgActual` y, si no lo hay, `perfil.pesoKgBase`, los dos ya validados. Si `perfilReal` es falso, devuelve `null`.

**`src/services/respaldo.js`** (o una utilidad pura en `utils/textoRespaldo.js`)
- `textoCreadoRespaldo(creado)`: con la regex `/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/`, devuelve `${dia} de ${NOMBRES_MESES_COMPLETOS[mes-1].toLowerCase()} de ${anio} a las ${H}:${mm}`.
  - Antes de usarlo, comprueba en `dateUtilsLocal` si los nombres de los meses ya vienen en minúscula.
  - Si la regex no casa, devuelve el texto tal cual.
  - No uses `new Date('YYYY-MM-DD')`.

## 2. Rangos y topes únicos (RF-4, RF-9)
- `utils/entradaNumerica.js`: ya tiene `PESO_MIN_KG = 20` y `PESO_MAX_KG = 300`, así que es la fuente única.
- `utils/evolucionPeso.js`: `PESO_MINIMO_VALIDO` y `PESO_MAXIMO_VALIDO` pasan a ser reexportaciones de `PESO_MIN_KG` y `PESO_MAX_KG`. Así no hay que tocar a quien los importa, y el 400 desaparece.
- `utils/validacionAlta.js`:
  - `PESO_ALTA_MIN_KG` y `PESO_ALTA_MAX_KG` se quitan y se usan las constantes únicas. Busca quién los importa con grep, también en los tests.
  - Hay que corregir el comentario de la línea 127.
- `components/onboarding/renderPaso2Antropometria.js:80` y `:126`: «Rango: 20 – 300 kg», armado desde las constantes.
- `components/onboarding/useAccionesOnboarding.js:143`: el ajuste con +/− se limita a `PESO_MIN_KG` y `PESO_MAX_KG`.
- `components/onboarding/useEstadoOnboarding.js:255`: el rango 30–250 pasa a ser el único.
- `services/storage.js:119-128` (`sanitizarPesoKg`): el tope pasa de `min(250, max(30, …))` a las constantes únicas.
  - Un perfil guardado con 280 se lee ahora como 280.
  - Los valores de menos de 20 o de más de 300 siguen limitándose, como hoy.
- `utils/cardio.js`:
  - `MINUTOS_CARDIO_MAX = 720`.
  - `MENSAJES_CARDIO.minutos` y `MENSAJES_CARDIO.distancia` se arman con template desde las constantes. Para la distancia, usa `formatearDecimal` en `DISTANCIA_MIN_KM`.
  - `topesRespaldo.js` ya usa la constante.

## 3. Coma decimal (RF-6) y series con 2 decimales (RF-2)
- `utils/progresoEjercicio.js:166`: `formatearKg(valor, { decimales = 1 } = {})` delega en `formatearDecimal`.
- `utils/textosPerfil.js:39`: `textoPesoCorto` delega en `formatearDecimal`. Conserva el «—» cuando el valor es menor o igual a 0.
- Peso de una serie, récord de peso y volumen, ahora con `formatearPesoSerie`:
  - `TarjetaUltimaSesion.jsx:23`;
  - `EntrenamientosView.jsx:83` (máx), `:86` (volumen), `:192` (chip) y `:752` (volumen);
  - `ModalProgresoEjercicio.jsx:39`, `:91`, `:95`, `:96`, `:215` y `:223`, siempre el peso o la métrica de peso. El 1RM de `:224` y `:228` sigue con `formatearKg`.
  - `TarjetaCompartirEntreno.jsx:62`;
  - `utils/tarjetaCompartir.js:15`;
  - `utils/validacionSeries.js:125` y `:128`.
  - Revisa con grep `formatearKg(` que no quede ningún peso de serie con 1 decimal.
- `utils/validacionSeries.js:102`: `Math.round(numeroEstricto(pesoTexto) * 100) / 100`.
- `LiveModeModal.jsx`:
  - En `:406`, `limpiarDecimal(crudo, { decimales: 2 }).replace('.', ',')`.
  - En `:210` (edición), el peso pasa a texto con coma: `String(s.peso).replace('.', ',')`.
  - `anterior()` se queda igual en edición. Sin edición, si devuelve un peso, usa `formatearPesoSerie` para el placeholder. Comprueba primero que no lo lea ningún cálculo.
  - El borrador en `storage.js:1054` guarda el texto como está, sin cambios.
- Revisa que ningún cálculo de progreso vuelva a redondear el peso de una serie a 1 decimal antes de guardarlo: `objetivoSerie.js`, `progresoEjercicio.js` y la función de repetir sesión. Las sugerencias de objetivo pueden seguir con 1 decimal.
- Textos con punto que pasan a `formatearDecimal`:
  - `PanelConfiguracionLateral.jsx:428-432`: el peso lo da `pesoActualConocido` (sección 4).
  - `ResumenEstudioCard.jsx:251`, el veredicto.
  - `CambioFisicoView.jsx:64` y `:67`.
  - `renderModalBascula.js:44`: la báscula sigue enseñando siempre un decimal, con `formatearDecimal`. Si quieres conservar «72,0» aquí, usa `toFixed(1).replace('.', ',')`. Decide y anótalo.
  - `renderizarTarjetaCambio.js:71`, `:91` y `:154`. En `:38-44` la coma ya está, pero pasa también a `formatearDecimal`.
  - `useAccionesCambioFisico.js:280`.
  - `renderPaso2Antropometria.js:14` (`conUnDecimal`).
  - `renderEscenaCelebracion.js:48`, y también `:23` si se muestra.
  - `NutricionView.jsx:793` (`totalesDia[clave]` y `metaMostrada[clave]`) y `:1009` (`prot`, `carb` y `gras`). Busca en el archivo otros textos de macros en gramos y aplica `formatearDecimal`.
- Los `toFixed` que no se muestran no se tocan: `useAccionesOnboarding.js:43` y `:142`, `useDerivadosOnboarding.js:61` y `waterGlassEngine.js`.

## 4. Un solo peso actual (RF-5)
- `cambioFisico/useEstadoCambioFisico.js:137-146`: `ultimoPesoConocido = pesoActualConocido(listaRegistros, perfilActivo, { hoy: fechaHoy, perfilReal })`. Así se conserva el comportamiento de la Spec 093 cuando el perfil no está completo, porque solo cuenta un registro real.
- `cambioFisico/renderCabeceraLista.js:25`: `hayPesoRegistrado` mira lo mismo, si existe algún registro válido. Lo más simple es una segunda función `hayPesoRegistrado(registros, { hoy })` en `pesoActual.js`.
- `PanelConfiguracionLateral.jsx`:
  - Recibe una prop nueva, `cambiosFisicos = []`. En `App.js:639` se le pasa `cambiosFisicos={cambiosFisicos}`.
  - `pesoActualPasaporte = pesoActualConocido(cambiosFisicos, perfilActivo, { perfilReal })`. Se pinta con `formatearDecimal` y «—» cuando es null.

## 5. Horas en formato de 24 h (RF-7)
- `cambioFisico/base.js`:
  - `obtenerEstadoHoraInicial` devuelve `hora` de 0 a 23 y deja de devolver `periodo`.
  - `formatearHora12h` se sustituye por `formatearHora24DeValores`, que se importa desde `utils/formatoHora`.
- `useEstadoCambioFisico.js:41`: se quita `periodo12`. `hora12` pasa a ser la hora de 0 a 23; si quieres, puedes renombrar a `hora24` y `minutos`, pero el cambio mínimo es mantener los nombres y añadir un comentario.
- `useAccionesCambioFisico.js`:
  - `ajustarHora12` pasa a ser cíclico de 0 a 23: `(prev + delta + 24) % 24`.
  - Se quita `alternarPeriodo12`, y con ello sus usos en `CambioFisicoView.jsx:35` y `:69` y la línea `:15` del render.
  - En `:258-260`, `:305` y `:335`/`:375`, la hora se arma con `formatearHora24DeValores`.
  - En `:453`, el texto usa `horaParaMostrar`.
- `renderModalBascula.js:122-150`: se quita el bloque `columnaAmPm`. La hora en pantalla es `String(hora)` con dos cifras, la etiqueta accesible dice «Hora» y los botones suman o restan 1 hora.
- `renderizarTarjetaCambio.js:32` y `:57`: usan `horaParaMostrar(item.hora12h)`.
- `utils/resumenEstudio.js:26`: `formatearHora12h` se sustituye por `formatearHora24`. Actualiza el import en `gemini.js:31` y `:1357`. Si `formatearHora12h` se exporta para algo más, quítala.
- `ResumenEstudioCard.jsx:174`: `horaParaMostrar(entradaResumen.hora12h)`.
- `storage.js:1449`: el valor por defecto `'12:00 PM'` pasa a `'12:00'`.
- `gemini.js:434`: el texto «(formato 12h)» pasa a «(24 h)».
- Los respaldos con el campo `hora12h` siguen funcionando sin migrar nada.

## 6. Campos de entrada
- `cambioFisico/ModalAnotarPeso.jsx`:
  - `onChangeText` guarda el texto tal cual: `setTexto(t)`. Sube `maxLength` a 7.
  - `parsearPeso` usa `numeroEstricto`. Si da NaN o un número menor o igual a 0, devuelve null.
  - En `guardar`, si es null, muestra el error de formato de RF-1. Si es un número fuera de rango, muestra el error de rango.
  - Exporta `MENSAJE_PESO_FORMATO`.
  - Ojo: «-80» con `numeroEstricto` da -80, que es un número negativo. Hay que separar «no es número o es menor o igual a 0», que da el error de formato, de «fuera de rango», que da el error de rango.
- `SesionEstudioModal.jsx:573`: `maxLength={5}`.
- `ModalPesoObjetivo.jsx`: revisa que use `numeroEstricto` y no quite el signo. Si lo quita, aplica la misma regla.

## 7. Respaldo (RF-8)
- `SeccionRespaldo.jsx:125`: `` `Respaldo del ${textoCreadoRespaldo(validado.creado)}` ``.

## 8. Tests
- Nuevos: `formatoNumero.test.js`, `formatoHora.test.js`, `pesoActual.test.js` y `textoRespaldo.test.js` (o un bloque en el test del respaldo). También tests de `ModalAnotarPeso` (CA-1), de `validacionSeries` (CA-2), de la sesión en vivo (teclear «100,25» deja «100,25»), de Estudio «Otro» (CA-4), de `validarAlta` y `sanitizarPesoKg` en los bordes (CA-5) y de `validarCardio` (CA-10).
- Ajustar los tests que esperan «AM» o «PM», el punto decimal, 600 minutos, 250 o 400 kg, o `alternarPeriodo12`. Si cambia algún snapshot, debe ser solo por la coma o la hora, y hay que revisarlo.
- Al cerrar, `npm run gate`.

## 9. Verificación en la web
Exporta para la web y comprueba con Playwright a 390 px:
- «Anotar peso» con «-80» da el error.
- Una serie de «100,25» se guarda y la chip muestra «100,25 kg».
- Configuración muestra el mismo peso que la celda de Físico.
- La báscula no tiene AM/PM.
- Graba un video de 30 segundos o menos.

## Orden
1. Las utilidades puras con sus tests.
2. Los rangos.
3. Los campos.
4. El peso actual.
5. Las horas.
6. La coma.
7. El respaldo.
8. El gate.

## Ajustes tras la revisión (mandan sobre el resto)
- **B1 (bloqueante).** `LiveModeModal.jsx:53` `unDecimal` redondea a 1 decimal y lo usan «Repetir última sesión» (:461), «Usar objetivo» (:482) y el placeholder (:512). Pasa a 2 decimales con coma (`formatearPesoSerie`, o un texto con coma que `numeroEstricto` lea). Test: «Repetir» con 100,25 precarga «100,25» y se guarda 100.25.
- **I1.** `PanelConfiguracionLateral.jsx:580-588`: la celda PESO deja de depender de `perfilReal`: si `pesoActual` es null pinta «—» (con `accessibilityLabel` «Peso: sin dato»); si no, `formatearDecimal(pesoActual)` kg. Debajo, el pie «Último registro» o «Del perfil» (con `hayPesoRegistrado`), con el mismo estilo que la etiqueta, para que se vea de dónde sale.
- **I2.** `useAccionesCambioFisico.js:211-215`: se quita `setPeriodo12(...)`; `setHora12(estadoHora.hora)` recibe ya la hora de 0 a 23. `base.js:15,31` deja de calcular y devolver `periodo`. Buscar con grep `periodo` en `cambioFisico/` y en los tests.
- **I3.** `pesoActualConocido` toma el último punto de `seriePeso(registros, { dias: 0, hoy })`, así que hay una sola regla (rango, fecha futura, empate y redondeo). `hayPesoRegistrado` es `seriePeso(...).length > 0`. Si no hay ningún punto, se usa la parte del perfil de RF-5.
- **M1.** `parsearPeso` devuelve null si da NaN o un número ≤ 0 (error de formato), y `pesoValido` decide el rango. Se borra la frase contradictoria de la sección 6. `ModalPesoObjetivo` usa el mismo `parsearPeso`: también da el error de formato con «-80» o «1e2».
- **M2.** `validacionAlta.js` importa de `entradaNumerica`, no de `evolucionPeso`, y cambia también las líneas 157-159. El comentario a corregir está en las líneas 123-125.
- **M3.** `sanitizarPesoKg` importa las constantes únicas y sigue redondeando a 1 decimal. Test con 280 → 280, 19 → 20 y 301 → 300.
- **M4.** Comprobar que `renderPaso2Antropometria.js:108` (la etiqueta accesible de los +/−) no lleva punto decimal.
- **M5.** `gemini.js:361`: el valor por defecto pasa de `'12:00 PM'` a `'12:00'`.
- **M6.** Tests de `horaParaMostrar`: «12:00 AM» da «0:00», «12:30 PM» da «12:30», «9:05 pm» y «9:05pm» dan «21:05», «09:05» da «9:05», «0:30 AM» da «0:30», «» da «» y «raro» da «raro». `ResumenEstudioCard.jsx:509` toma la hora ya convertida. `useAccionesCambioFisico.js:453-454` usa `horaParaMostrar`.
- **M7.** `objetivoSerie.js:14,38` redondea a 2 decimales (`redondear2`), para que la sugerencia sobre 100,25 no salga 102,8.
- **M8.** La báscula (`renderModalBascula.js:44`) usa siempre un decimal: `toFixed(1).replace('.', ',')`, para que no salte al ajustar con ±0,1.
- **M9.** Comprobar que `GraficaPeso.jsx:72` (`formatearRitmo`) usa coma. Actualizar el comentario de `resumenEstudio.js:21-22`.
- **M10.** `MENSAJES_CARDIO.distancia` usa `formatearDecimal(DISTANCIA_MIN_KM)`, que da «0,1».
