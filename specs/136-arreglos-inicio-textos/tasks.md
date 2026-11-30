# Tareas — Spec 136

- [x] **T1 (I1, CA-1).** `inicio/TarjetaCheckin.jsx`: el toque en un ánimo y en los ± del sueño llama a
  `setAbierta(true)`, así que la tarjeta no se pliega sola. «Listo» aparece con ánimo y sueño y es lo que la pliega.
  Desde vacío, el primer toque sigue dando 7 h y cada toque siguiente suma o resta 0,5 h y se guarda.
- [x] **T2 (I1).** Prop nueva `fechaHoy` (la pasa `MenuBienvenida`). Cuando cambia el día, `abierta` vuelve a
  false con un ajuste durante el render (sin efecto). Al montarse con datos ya guardados, la tarjeta empieza plegada.
- [x] **T3 (I2, CA-2).** `BarraNavegacionInferior.jsx`: el nombre accesible usa `conNumero(contador, 'registro',
  'registros')`, así que dice «Físico, 1 registro hoy».
- [x] **T4 (I2, CA-2).** `utils/constancia.js`, `textoVentana`: si la ventana tiene un solo día, devuelve «Activo hoy»
  o «Entrenaste hoy».
- [x] **T5 (I2, CA-2).** `utils/motivacionEntrenos.js`, `textoSemana`: el texto visible pasa a «Semana 1 de 4». El
  texto leído no cambia.
- [x] **T6 (I3, CA-3).** `utils/actividadDias.js`: `hayActividadEnAreas(dia, areas)`, que funciona como
  `hayActividad` pero solo con las áreas marcadas. Sin lista de áreas, es igual que `hayActividad`.
- [x] **T7 (I3, CA-3).** `utils/constancia.js`: `fechasConActividad(resumen, hoy, { areas })` filtra por áreas (sin
  `areas` se comporta como antes), y `hoyActivoEnAreas({...})` usa los datos de hoy en vivo más el resumen de hoy,
  filtrados por áreas.
- [x] **T8 (I3, CA-3).** `MenuBienvenida.jsx`: la línea «Activo» usa `fechasConActividad(…, { areas })` y
  `hoyActivoEnAreas`. `hoyHayActividad` no cambia, porque lo usan `siguienteAccion` y los logros del regreso.
- [x] **T9 (CA-4).** Tests nuevos en `__tests__/spec136InicioTextos.test.js` (13 pruebas). Se ajustaron los tests
  que fijaban lo que cambia a propósito: `checkinUI`, `inicioConectado`, `spec116Logica`, `motivacionUI`,
  `mensajesHonestos`, `spec123MetaSemanal` y `entrenosV2`.
- [x] **T10.** `npx eslint .` sin errores y `npx jest` completo en verde: 235 suites y 3914 pruebas.
