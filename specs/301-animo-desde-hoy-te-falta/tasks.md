# Tareas de la Spec 301
- [x] Check-in solo al pedirlo (CA-1, CA-2): `checkinPendiente: false` en `contextoDia` y `'checkin'` en `disponibles` solo con la anulación (`MenuBienvenida.jsx`). Se quitó la constante `checkinPendiente`, que quedó sin uso.
- [x] Tests y gate (CA-3): test nuevo `__tests__/spec301AnimoDesdeHoyTeFalta.test.js`.
## Tests actualizados a propósito
- `spec158InicioCuatroBloques` (CA-2, «estable durante el día»): ya no espera el check-in solo; entra por la fila «Falta ánimo…» antes de registrarlo.
- `spec294InicioSinCajas` (CA-6, orden): entra por la fila «Falta ánimo…» para que `animos` exista y se pueda comprobar que va tras la constancia.
- `spec198Checkin` (CA-1): comprueba que «¿Cómo estás hoy?» no sale solo y la abre con la fila «Falta sueño…».
- `inicioConectado` (Spec 090, CA-5): abre el check-in con el anillo «Anotar ánimo» antes de registrar.
- `consejoInicio` (Spec 263, CA-4): el check-in pendiente ya no va delante; ahora el consejo es la tarjeta del día y se habilita.
- No hizo falta tocar `spec136InicioTextos`, `letraGrande`, `spec116UI`, `checkinUI`, `spec114PequenosPedidos` ni `spec217a221` (siguen en verde).
## Anotado, sin tocar
- La cabecera de `src/utils/tarjetaDelDia.js` (prioridad con «check-in pendiente») y el JSDoc de `src/utils/useTarjetaDelDia.js` quedan desfasados: Inicio ya no pasa el check-in pendiente. El plan prohíbe tocarlos.
