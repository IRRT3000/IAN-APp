# Spec 099 — Quitar las rachas

Origen: decisión de ian (2026-11-29), «Sin rachas». Las rachas castigan el día que falta y repiten lo que ya cuentan los anillos, el mapa de calor y la meta semanal. Se quitan todas: la de entrenos (Inicio y Entrenos), la de estudio, la de ánimo y sueño («N días seguidos registrando»), los comodines de la Spec 082 y la racha de la imagen de compartir. Quedan los anillos, el mapa de calor, los totales y la meta semanal de entrenos.

## 1. Objetivo
Que ninguna pantalla, etiqueta accesible, imagen compartida ni texto para Gemini hable de rachas, comodines o días seguidos. Todo lo demás sigue igual: la meta semanal, su celebración, el mapa de calor, los anillos y «Siguiente acción».

## 2. Requisitos
- **RF-1. Inicio, tarjeta «Esta semana»** (`TarjetaMotivacion`):
  - Se quitan la columna «RACHA» (cifra, «Mejor: N» y su etiqueta accesible) y la fila de comodines.
  - Se quedan la cifra «N de M días» con su etiqueta, los 7 puntos con su etiqueta de imagen, el estado («Te faltan…», «Meta de la semana cumplida.») y «Cambiar meta».
  - Mientras carga, la reserva de altura sigue, ajustada a la tarjeta sin la columna.
- **RF-2. Entrenos:** la línea bajo las métricas de hoy dice «Semana 1/3». Su nombre accesible es «Esta semana 1 de 3 días». Sigue saliendo solo hoy y con la meta cargada.
- **RF-3. Estudio** (`EstadisticasEstudioCard`):
  - Quedan dos cifras, «ESTA SEMANA» y «MEDIA».
  - Se quitan la cifra «RACHA» y la fila de comodines.
  - La tarjeta aparece si hay al menos una sesión válida en el historial; si no, no aparece (igual que ahora).
- **RF-4. Ánimo y sueño** (`TarjetaCheckin`): se quita la línea «N días seguidos registrando» con su lectura de comodines. Lo demás no cambia: los anillos 5 y 6, el mapa, el resumen del día y `hayActividad`.
- **RF-5. Compartir entreno:**
  - La imagen y su etiqueta accesible ya no llevan «Racha de N días».
  - `resumenParaCompartir` ni recibe ni devuelve `racha`.
- **RF-6. Bienvenida de regreso:** la regla `regreso` de «Siguiente acción» se queda tal cual: 3 días o más sin actividad, nada hoy y solo con `datosCargados`. No es una racha, porque no cuenta días seguidos ni muestra contador. Solo saluda a quien vuelve («Qué bueno verte de nuevo…») y nunca habla de perder ni romper nada.
- **RF-7. Consejo diario:**
  - El contexto sigue sin datos de rachas (ya no los llevaba).
  - El prompt añade la regla «No menciones rachas ni días seguidos.» para que Gemini no las deduzca de los conteos de 7 días.
- **RF-8. Código:**
  - Se borran `src/utils/rachas.js` (`rachaDias`, comodines) y `src/utils/textosRacha.js`.
  - `sumarDias` pasa a importarse de `utils/tendenciaPeso`.
  - `useMotivacionEntrenos` devuelve `{ semana, meta, cargado, cambiarMeta }` y deja de leer los días de descanso, que solo servían de puente para la racha.
  - App deja de pasar `recargaDescansos`.
- **RF-9. Datos:**
  - No cambia ninguna clave de `AsyncStorage` ni el respaldo, porque la racha nunca se guardó.
  - Los días de descanso siguen guardándose y cuentan en el mapa y en el consejo.

## 3. Fuera de alcance
- La meta semanal (`diasEntrenados` de N) y su celebración, que se quedan.
- El título «Constancia» del mapa de calor y la función de días de descanso.
- La duplicación de `sumarDias` entre `tendenciaPeso` y otros módulos.
- Textos de onboarding, bienvenida, notificaciones y descubrimientos: se revisaron y ninguno habla de rachas.
- El cardio (Spec 097), que no amplía las rachas.

## 4. Criterios de Aceptación
- **CA-1 Sin rastro:** una prueba recorre todos los `.js` y `.jsx` de `src/` y `App.js`, y ninguno coincide con `/racha|comod[ií]n|d[ií]as seguidos/i`, salvo la única línea de `src/utils/consejoDiario.js` que contiene «No menciones rachas» (la regla del RF-7), que la prueba ignora a propósito. `src/utils/rachas.js` y `src/utils/textosRacha.js` no existen.
- **CA-2 Inicio:** con 2 entrenos esta semana y meta 4, `TarjetaMotivacion`:
  - muestra la etiqueta «Esta semana: 2 de 4 días»;
  - lleva la imagen «Esta semana entrenaste 2 de 4 días: lunes y miércoles»;
  - muestra «Te faltan 2 días para tu meta.»;
  - no tiene ningún texto ni etiqueta con `/racha|comod/i`;
  - con `cargado={false}` muestra la reserva `reserva-tarjeta-motivacion`.
- **CA-3 Hook:**
  - `useMotivacionEntrenos` devuelve exactamente las claves `semana`, `meta`, `cargado` y `cambiarMeta`;
  - `cargarDiasDescanso` se llama 0 veces;
  - `cargado` pasa a true al cargar la meta;
  - un aviso de meta que llega antes de terminar la carga gana a la carga.
- **CA-4 Entrenos:**
  - con 2 ejercicios hoy y meta 3 salen el texto «Semana 1/3» y la etiqueta «Esta semana 1 de 3 días»;
  - `queryByText(/racha/i)` da null;
  - en un día pasado la línea no aparece.
- **CA-5 Ánimo y sueño:** `TarjetaCheckin`, compacta o abierta y con cualquier dato del día, no muestra `/registrando|racha|comod/i`.
- **CA-6 Estudio:**
  - con sesiones hoy, ayer y anteayer salen «Esta semana: 3 horas 50 minutos» y «Media: 1 hora 6 minutos por semana»;
  - no salen «RACHA» ni «comodín»;
  - con una sola sesión pasada la tarjeta aparece;
  - sin sesiones válidas no aparece.
- **CA-7 Compartir:**
  - `resumenParaCompartir({ registros, racha: 5 })` no tiene la propiedad `racha`;
  - la etiqueta de la tarjeta en el modal no contiene «Racha».
- **CA-8 Regreso:** las pruebas de `diasSinActividad` y de la regla `regreso` (Spec 082, CA-4) pasan sin cambios en su nuevo archivo, y su texto no coincide con `/racha|perd|romp/i`.
- **CA-9 Consejo:**
  - `JSON.stringify(construirContextoConsejo(...))` no coincide con `/racha/i`;
  - `construirPromptConsejo` contiene «No menciones rachas ni días seguidos.».
- **CA-10 Meta semanal intacta:** las pruebas de `resumenSemanaEntrenos` (Spec 034, CA-3) y de la celebración (Specs 053 y 055) pasan. Solo se les quita la prop `racha`.
- **CA-11 Fechas:** `sumarDias('2028-03-01', -1)` da `'2028-02-29'` y `sumarDias('2026-12-31', 1)` da `'2027-01-01'` desde `utils/tendenciaPeso`.
- **CA-12:** `npm run gate` en verde, sin ningún `.snap` modificado.
