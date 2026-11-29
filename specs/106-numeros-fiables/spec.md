# Spec 106: Números fiables y en el mismo formato

Esta spec viene del inventario de arreglos pendientes tras la Spec 105, en `/mnt/project-files/ixn-noche-2/pendientes-reparar.md` (sección 106). Recoge lo que los 7 perfiles de prueba encontraron sobre números:

- un dato que se guarda distinto de lo tecleado;
- cifras que cambian según la pantalla;
- puntos decimales en lugar de comas;
- horas en formato inglés;
- rangos y topes que no coinciden entre sí.

Las decisiones son de ian, que respondió el grill-me el 2026-11-29 a las 15:08 UTC: «Todo está perfecto».

- **D1:** un solo rango de peso corporal, de 20 a 300 kg, en todas partes: el alta, «Anotar peso», el perfil, el objetivo y el respaldo.
- **D2:** las horas se muestran siempre en formato de 24 h, y se quita el selector AM/PM de la báscula.
- **D3:** el peso de una serie admite 2 decimales (101,25) y se guarda tal cual.
- **D4:** el tope de minutos es de 720 tanto para el cardio como para el estudio.

## 1. Objetivo
Que ningún número se guarde distinto de lo que la persona tecleó sin decírselo. Que el mismo dato salga con la misma cifra en todas las pantallas. Que todo número visible use la coma decimal y que las horas estén en formato de 24 h.

## 2. Requisitos

- **RF-1. «Anotar peso» no quita el signo.**
  - El campo de «Anotar peso» conserva lo tecleado. Ya no borra el «-», las letras ni otros signos.
  - Al guardar, un texto que no sea un número positivo simple da el error «Escribe el peso con números, por ejemplo 72,5.» y no guarda nada. Por ejemplo: «-80», «8a», «1e2» o «,».
  - Un número fuera de rango da el error de siempre: «El peso debe estar entre 20 y 300 kg.».
  - El peso corporal sigue con 1 decimal.
- **RF-2. Series con 2 decimales.**
  - El campo de peso de la sesión en vivo deja escribir hasta 2 decimales.
  - Al guardar, se redondea a 2 decimales y no a 1, así que «100,25» se guarda como 100.25.
  - En pantalla, el peso de una serie, el récord de peso de un ejercicio y el volumen se escriben con hasta 2 decimales y sin ceros sobrantes, por ejemplo «100,25», «100,5» o «100».
  - El 1RM estimado, el peso corporal, la tendencia y los cambios de peso siguen con 1 decimal.
- **RF-3. «Otro» en Estudio no corta lo tecleado.**
  - El campo «Otro» de minutos acepta hasta 5 caracteres.
  - Con «45,5» el campo muestra «45,5» y el error de minutos enteros, en lugar de quedarse en «45,».
- **RF-4. Un solo rango de peso (D1).**
  - Una sola pareja de constantes, `PESO_MIN_KG = 20` y `PESO_MAX_KG = 300` en `utils/entradaNumerica.js`, vale para el alta (peso actual y objetivo), «Anotar peso», «Meta de peso», el saneado del perfil en `storage.js`, la gráfica (`evolucionPeso`), la preferencia de peso objetivo y el respaldo.
  - Los textos de ayuda dicen «Rango: 20 – 300 kg».
  - Ya no queda ningún 30, 250 ni 400 como límite de peso corporal.
- **RF-5. El mismo peso en todas partes.**
  - Una función pura, `pesoActualConocido(registros, perfil, { hoy })`, devuelve el peso actual. Es el del registro más reciente con un peso válido dentro del rango y con fecha hasta hoy. Si hay dos en el mismo día, cuenta el de `creadoEn` mayor. Si no hay ninguno y el perfil está completo, devuelve el peso del perfil. Si no, devuelve `null`.
  - La usan la celda «Peso» de Físico, el valor inicial de «Anotar peso» y la tarjeta «PESO» de Configuración, que recibe los registros desde `App.js`.
  - El pie «Último registro» o «Del perfil» dice de dónde sale el número.
  - Con registros, «ACTUAL» de la gráfica (rango «Todo»), la celda de Físico y Configuración muestran la misma cifra.
- **RF-6. Coma decimal en todo número visible.**
  - Un formateador común, `formatearDecimal(n, { decimales = 1 })` en `utils/formatoNumero.js`:
    - redondea a `decimales`;
    - quita los ceros sobrantes;
    - pinta la coma;
    - pone un espacio fino de miles desde 10 000, como el `formatearKg` actual.
  - `formatearKg` y `textoPesoCorto` lo usan por dentro.
  - Se aplica a los textos de la sección 3 del plan: Configuración, resumen y celebración del alta, báscula, tarjetas de Físico, veredictos, macros de Nutrición y los campos de una serie al reabrirla en edición.
- **RF-7. Horas en formato de 24 h (D2).**
  - Las horas se muestran como «H:mm», por ejemplo «9:05» o «21:30».
  - Los registros viejos guardados como «10:06 AM» o «12:00 PM» se muestran convertidos, sin migrar los datos guardados.
  - La báscula de Físico tiene horas de 0 a 23 y ningún selector AM/PM.
  - Los registros nuevos guardan la hora en formato de 24 h, en el mismo campo `hora12h` para no romper los respaldos.
- **RF-8. Fecha del respaldo legible.**
  - Al restaurar, el diálogo dice «Respaldo del 29 de noviembre de 2026 a las 10:53» en lugar de «Respaldo del 2026-11-29 10:53».
  - Si el texto no tiene ese formato, se muestra tal cual.
- **RF-9. Tope de 720 minutos (D4).**
  - `MINUTOS_CARDIO_MAX` pasa a 720, y el mensaje de error sale de la constante.
  - El respaldo acepta cardio de hasta 720 minutos.

## 3. Fuera de alcance
- Unidades en libras.
- Formatear las cifras que van a Gemini dentro de los prompts.
- Cambios de diseño.
- Lo de las Specs 107 a 112.
- Migrar los datos guardados. Las horas viejas se convierten solo al mostrarlas.

## 4. Criterios de aceptación
- **CA-1.** En `ModalAnotarPeso`, teclear «-80» deja «-80» en el campo, y «Guardar» muestra «Escribe el peso con números, por ejemplo 72,5.» sin llamar a `onGuardar`. «72,5» llama a `onGuardar(72.5, …)`. «301» da el error de rango.
- **CA-2.** `prepararSeriesParaGuardar` con peso «100,25» devuelve `peso: 100.25`. En la sesión en vivo, teclear «100,25» deja «100,25» en el campo, con coma. «100,255» queda en «100,25».
- **CA-3.** `formatearPesoSerie(100.25)` da «100,25», `formatearPesoSerie(100.5)` da «100,5» y `formatearPesoSerie(100)` da «100». La chip de la serie en Entrenos y «La última vez» muestran «100,25 kg».
- **CA-4.** En «Otro» de Estudio, teclear «45,5» deja «45,5» en el campo y muestra el mensaje de minutos enteros.
- **CA-5.** Un grep de `30.0`, `250`, `400` y `PESO_ALTA_` en los archivos de peso corporal no encuentra ningún límite. `validarAlta` acepta un peso de 20 y de 300 y rechaza 19,9 y 300,1, tanto en el peso actual como en el objetivo. `sanitizarPesoKg(280)` devuelve 280.
- **CA-6.** `pesoActualConocido`:
  - con registros `[ {fecha hoy, sin peso}, {fecha ayer, 62.4} ]` y un perfil de 62.5, devuelve 62.4;
  - sin registros, con un perfil completo de 62.5, devuelve 62.5;
  - con un perfil incompleto, devuelve null;
  - ignora un registro con fecha futura o fuera de rango.
  - La tarjeta PESO de Configuración usa la misma función.
- **CA-7.** `formatearDecimal(82.5)` da «82,5», `formatearDecimal(92)` da «92», `formatearDecimal(192.46)` da «192,5», `formatearDecimal(12345.6)` da «12 345,6» con espacio fino, y `formatearDecimal(1.25, { decimales: 2 })` da «1,25». Además:
  - un grep de `toFixed(1)` en `components/` solo encuentra usos que no se muestran (cálculos internos);
  - Configuración muestra «82,5 kg»;
  - el alta muestra «92 kg» o «92,5 kg»;
  - los macros de Nutrición muestran «192,5 g».
- **CA-8.** `horaParaMostrar('10:06 AM')` da «10:06», `horaParaMostrar('12:00 AM')` da «0:00», `horaParaMostrar('12:30 PM')` da «12:30», `horaParaMostrar('9:05 PM')` da «21:05» y `horaParaMostrar('21:05')` da «21:05». `formatearHora24(new Date(2026, 10, 29, 9, 5))` da «9:05». Además:
  - la báscula no tiene ningún texto «AM» ni «PM»;
  - un registro nuevo guarda `hora12h` sin «AM» ni «PM»;
  - el resumen de Estudio dice «Generado a las 21:05».
- **CA-9.** `textoCreadoRespaldo('2026-11-29 10:53')` da «29 de noviembre de 2026 a las 10:53», y un texto raro se devuelve igual.
- **CA-10.** `validarCardio` acepta 700 minutos y rechaza 721. El mensaje dice «de 1 a 720». `topesRespaldo` acepta cardio de 700 minutos.
- **CA-11.** `npm run gate` pasa: lint, tests y bundle. Los snapshots que cambien lo hacen solo por la coma o la hora.
