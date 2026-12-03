# Tasks 289
- [x] Pasos 1–5 del plan
- [x] Tests actualizados a propósito:
  - `__tests__/tokensV3.test.js` («Tonos de cada barra en Nutrición»): las barras de proteína, carbos, grasa y agua esperaban su tono `dato.*`; ahora esperan `accentWhite` (CA-1). Título renombrado a «macros y agua en blanco cálido (spec 289)». Las líneas de `BarraProgreso` con color propio no se tocan.
  - `__tests__/datosSeguros.test.js` (CA-5 de spec 092, grasa 90 de 60): la etiqueta accesible pasa a «, 30 gramos por encima de la meta» y el texto visible de «Por encima de la meta» a «+30 g» (CA-2).
  - Ningún snapshot cambió.
- [x] Test nuevo spec289 (`__tests__/spec289UnSoloAcento.test.js`)
- [x] gate
