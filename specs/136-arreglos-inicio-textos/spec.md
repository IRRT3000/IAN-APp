# Spec 136 — Inicio y textos (testers Carla y Ramón, 2026-11-30)

## Fallos
- **I1 (Carla 6 y Ramón 5).** En «¿Cómo estás hoy?», con el ánimo elegido, el primer toque en «+» o «−» del sueño
  pone 7 h y la tarjeta se pliega enseguida, así que no se puede seguir subiendo.
- **I2 (Carla 7 y Ramón 8).** Plurales y frases raras: «Físico, 1 registros hoy» (nombre accesible de la pestaña),
  «Activo 1 de 1 día» en Inicio y «Entrenaste 1 de 1 día» y «Semana 1/4» en Entrenos.
- **I3 (Ramón 2).** En «Esta semana» de Inicio conviven «0 de 3 días con actividad» y «Activo 1 de 1 día». La línea
  «Activo» cuenta cualquier dato sin mirar las áreas elegidas; la meta sí las mira.

## Criterios de aceptación
- **CA-1 (I1).** Tocar el ánimo o los ± del sueño deja la tarjeta abierta. Se pliega con «Listo», como en el modo
  «Cambiar». Desde vacío, el primer toque sigue dando 7 h. Cada toque siguiente suma o resta 0,5 h, y se guarda en
  cada toque, como hoy.
- **CA-2 (I2).** «1 registro hoy» en singular (con `conNumero`). «Activo hoy» / «Entrenaste hoy» en vez de
  «1 de 1 día». «Semana 1 de 4» en vez de «Semana 1/4», con el texto leído igual que antes si ya era correcto.
- **CA-3 (I3).** En «Esta semana», la línea de la ventana cuenta los días con el mismo criterio que la meta (las
  áreas elegidas y `metaSemanalCuenta`). No se puede dar «Activo 1 de 1 día» junto a «0 de 3 días con actividad».
- **CA-4.** Tests nuevos. Los existentes se ajustan solo en lo que cambia a propósito (por ejemplo
  `checkinUI.test.js`, `spec116Logica.test.js` y `motivacionEntrenos.test.js`), y se dice cuáles.
