# Plan — Spec 059

## Archivos
- **`src/components/entrenamientos/FranjaMetaCumplida.jsx`**: se añade la prop opcional `texto` (por defecto, el texto de la meta). La etiqueta accesible es igual al texto.
- **`src/utils/useCelebracionMetaSemanal.js`**: se añade la opción `silencioso`, o una función que devuelve si va a celebrar, para que la vibración, el sonido y el anuncio vayan juntos con los del récord (RF-3). Hay una opción más sencilla que se prefiere: el hook expone `celebrando` y llama a `vibrarExito`, `reproducirSonido` y `anunciar` como ya hace. El récord, en cambio, no vibra ni suena si la meta celebra en ese mismo ciclo. Para saberlo, `EntrenamientosView` guarda en una ref la marca de tiempo de la última celebración de la meta, que el hook expone con un callback `onCelebrar`. Hay que elegir una de las dos formas y justificarla.
- **`src/components/EntrenamientosView.jsx`** (por rangos):
  - En `manejarTerminarLiveMode`, rama de un registro nuevo y antes de `guardarEntrenamiento`, se guarda `const antes = entrenamientos`. Después de guardar se calcula `registroEsRecord(antes, { ejercicio, seriesDetalle, fecha: fechaConsolidacion })`.
  - Si es récord: estado `recordReciente = { ejercicio }`, más vibración, sonido y anuncio (con la regla de RF-3).
  - La franja va junto a la de la meta, dentro de la tarjeta resumen.
  - `recordReciente` se limpia al empezar otro guardado.
- **Tests**: `__tests__/avisoRecord.test.js` (CA-1 a CA-3), con el patrón de `celebracionMeta.test.js` y `diasPasados.test.js` para montar Entrenos y guardar desde Live Mode.

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS sin BLOQUEANTE, Sonnet)
- **RF-3, opción elegida (sustituye a las dos que el plan dejaba abiertas).** El récord celebra al momento. El hook de la meta se calla si acaba de haber un récord.
  1. En `EntrenamientosView` se añade `const recordEnRef = useRef(0)`.
  2. En la rama de registro nuevo, después de las limpiezas de Live Mode y dentro de su propio `try/catch` (para que un fallo no muestre «No se pudo guardar»), se calcula `registroEsRecord(antes, { ejercicio, seriesDetalle, fecha })`.
     - Si es `true`: `recordEnRef.current = Date.now()`, `vibrarExito()`, `reproducirSonido('exito').catch(() => {})`, `anunciar('Nuevo récord en {ejercicio}')` y `setRecordReciente({ ejercicio })`.
     - Si es `false`: `setRecordReciente(null)`.
     Todo esto ocurre antes de `onEntrenamientosActualizados(listaActualizada)`.
  3. El hook recibe `silenciarSi: () => Date.now() - recordEnRef.current < 3000`. Justo antes de `vibrarExito()`, si `silenciarSi()` devuelve verdadero, se salta la vibración y el sonido, pero mantiene `anunciar` y `setCelebrando(true)`.
- **RF-3 en la spec:** una vibración y un sonido; dos anuncios seguidos (récord y meta).
- **Mismo día:** un segundo registro de hoy que supera al primero de hoy no celebra. Es lo mismo que hace la insignia (solo cuenta los días anteriores).
- **Día pasado:** se celebra si bate a sus días anteriores, aunque haya marcas mayores después. Coincide con la insignia.
- **`FranjaMetaCumplida`:** `texto = TEXTO_META_CUMPLIDA` se usa en el `<Text>` y en la `accessibilityLabel`. El comentario del archivo indica que es la franja de logro.
- **Tests:** `vibrarExito`, `reproducirSonido` y `anunciar` se simulan con `jest.mock`, como en `celebracionMeta.test.js`. CA-3 monta un caso donde el mismo guardado cierra la meta y es récord.

## Cambios tras la revisión de código (CODIGO_RECHAZADO, 1 BLOQUEANTE)
- Live Mode ya llama a `vibrarEjercicioCompletado()` y a `reproducirSonido('exito')` en cada guardado (`LiveModeModal.jsx`, unas 425 líneas). Por eso el récord ya no vibra ni suena: solo anuncia y muestra la franja.
- `recordEnRef` pasa a ser `guardadoEnRef` y se marca en cada guardado nuevo que sale bien. Con eso la meta semanal también se calla tras un guardado de Live Mode, y se corrige la vibración doble que traía la Spec 053.
- Los tests cuentan los dos hápticos (`vibrarExito` + `vibrarEjercicioCompletado`) y los sonidos `exito`: debe haber exactamente uno de cada.

## Decisiones
- Se reutiliza la franja de logro. Un récord personal es una meta cumplida, así que el verde (`accent`) mantiene su significado.
- Se compara con la lista de antes de guardar. Así el propio registro no cuenta y el cálculo es puro.

## Riesgos
- Que la meta y el récord dupliquen la vibración (RF-3). Lo cubre CA-3.
