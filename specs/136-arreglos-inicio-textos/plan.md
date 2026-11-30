# Plan — Spec 136

1. **I1.** `inicio/TarjetaCheckin.jsx`: en `pasoSueno` y en el `onPress` del ánimo, `setAbierta(true)`. Comprobar
   que «Listo» (~129) aparece cuando hay ánimo y sueño, y que al reabrir el día siguiente la tarjeta empieza plegada
   si ya hay datos.
2. **I2.**
   - `BarraNavegacionInferior.jsx` ~78: `conNumero(tab.contador, 'registro', 'registros')`.
   - `utils/constancia.js` ~73: con `total === 1`, devolver «Activo hoy» o «Entrenaste hoy».
   - `utils/motivacionEntrenos.js` ~136: `Semana ${d} de ${m}`.
3. **I3.** En `MenuBienvenida.jsx` (~327-370), calcular la actividad de hoy de la ventana con el criterio de la meta
   (`diaCuentaHabitos`, exportado de `motivacionEntrenos.js`) en lugar de `hoyHayActividad`, con las áreas activas.
   Si la línea de la ventana usa más días, aplicar el mismo criterio a todos.
4. **Pruebas** en `__tests__/spec136InicioTextos.test.js` y los tests relacionados.

## Ajustes tras la revisión del plan (sonnet, CAMBIOS_REQUERIDOS; resuelto aquí)

### I3, criterio fijado
La línea «Activo N de M días» cuenta un día como activo si tiene datos en alguna de las ÁREAS MARCADAS. Es la cuenta
«cualquiera» filtrada por `areasActivas`. No se usa `metaSemanalCuenta`, para que «Activo» conserve su sentido
general.
- Días pasados: una variante `fechasConActividad(…, { areas })` en `utils/constancia.js` que ignora las áreas
  desmarcadas. Sin `areas`, se comporta como hoy.
- Hoy: el mismo criterio con los datos en vivo que ya usa `hoyHayActividad`, filtrados por áreas, en una función
  nueva. `hoyHayActividad` no se toca porque lo usa `siguienteAccion`.
- `diaCuentaHabitos` no hace falta exportarlo.

Con el caso de Ramón (Entreno desmarcado y solo caminata), la línea y la meta coinciden: las dos dan 0, o las dos
cuentan si la Spec 134 vuelve a marcar Entreno.

### I1
- Probar el cambio de día con la tarjeta abierta: al cambiar `fechaHoy`, `abierta` vuelve a false.
