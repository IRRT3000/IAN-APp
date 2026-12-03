# Plan de la Spec 301

Una parte. `MenuBienvenida.jsx` (más de 500 líneas): grep y rangos (~610-660).

1. En `contextoDia` (~630), `checkinPendiente: false` deja de empujar el check-in en la prioridad de `useTarjetaDelDia`/`ordenTarjetasDelDia`. Conservar la variable `checkinPendiente` si se usa en otro sitio (p. ej. «Hoy te falta» usa `faltaAnimo`/`faltaSueno`).
2. En `disponibles` (~647), `'checkin'` solo con `anulacionCheckin && checkin.cargado`. `tarjetaHoy` (~657) igual.
3. No tocar `useTarjetaDelDia.js` ni `tarjetaDelDia.js` (siguen sirviendo con contexto falso). Si `leerTarjetaDelDia` devolviera un 'checkin' guardado de la sesión, `tarjetaVisible` ya lo descarta al no estar en `disponibles`; comprobarlo en el test.
4. Test nuevo `__tests__/spec301AnimoDesdeHoyTeFalta.test.js`: CA-1 (pendiente sin pedir → sin `animos`), CA-2 (fila «Falta ánimo…» → `animos`; anillo → `animos`). Actualizar a propósito `spec158InicioCuatroBloques` (161-180) y los que fallen (`spec198Checkin`, `spec136InicioTextos`, `checkinUI`, `inicioConectado`, `letraGrande`, `spec116UI`, `spec114PequenosPedidos` 424-441) entrando por la fila o el anillo; anotarlos en `tasks.md`.
5. `npm run gate`.
