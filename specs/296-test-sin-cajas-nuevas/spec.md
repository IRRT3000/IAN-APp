# Spec 296: un test que no deja volver las cajas

## Por qué
Las Specs 286 a 301 quitaron las cajas decorativas de toda la app. Sin un freno, cualquier pantalla nueva puede volver a meter tarjetas con fondo, borde y esquinas, y la app volvería a verse como «AI slop». Hace falta un test que falle cuando aparece una caja nueva.

## Qué es una «caja» para el test
Un bloque de estilo de `StyleSheet.create` (o de un objeto de estilos exportado) en `src/` que tiene un `backgroundColor` de superficie (`surface`, `surfaceElevated`, `surfaceInteractive`, `accentSubtle`, `badgeBg`, `dangerBg`, `accentWhite`, o cualquier otro token de fondo `surface*` que exista en `tokens.js`) y además `borderRadius` o un `borderWidth` mayor que 0. También cuentan los bordes discontinuos (`borderStyle: 'dashed'`) y cada uso del componente `<Tarjeta`.
Un `borderWidth` con token (p. ej. `TOKENS.borders.width`) cuenta como mayor que 0. El color se reconoce con los alias `TOKENS.colors.`, `colors.` y `C.`; un test aparte falla si un fondo de superficie usa otro alias. Límite conocido: solo se miran bloques sin llaves internas, salvo `shadowOffset: {…}`, que se ignora.

## Criterios de aceptación
- **CA-1** Test `__tests__/spec296SinCajasNuevas.test.js` que recorre todos los `.js` y `.jsx` de `src/` y lista las cajas según la definición de arriba como `archivo:nombreDelEstilo`.
- **CA-2** Lista de permitidas en `__tests__/fixtures/cajasPermitidas.json`: las cajas que hoy existen y deben quedarse (controles como botones, chips, campos, pasos +/−; contenedores de hojas y modales; pistas de barras; y las que aún quedan, cada una con un motivo corto). Se genera una vez con el estado actual de la rama.
- **CA-3** El test falla si aparece una caja que no está en la lista, con un mensaje en español que dice el archivo, el estilo y cómo resolverlo (quitar la caja o, si es un control, añadirla a la lista con su motivo).
- **CA-4** El test falla si la lista tiene una entrada que ya no existe en el código (la lista solo puede encogerse a mano, no quedar con basura).
- **CA-5** Lo mismo para `<Tarjeta` (lista `tarjetas` en el mismo JSON) y para `borderStyle: 'dashed'` (lista `discontinuos`).
- **CA-6** El test corre en menos de 5 s dentro de `npm run gate` y no depende de renders.
- **CA-7** `CLAUDE.md` gana una línea en «Arquitectura»: sin cajas decorativas nuevas; el test `spec296` las bloquea y la lista de permitidas solo admite controles y contenedores de hoja.
