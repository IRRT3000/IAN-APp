# Plan Spec 198
1. `src/components/MenuBienvenida.jsx` (~506): `checkinPendiente = checkin.cargado && ((areas.includes('animo') && !Number.isInteger(checkinHoy?.animo)) || (areas.includes('sueno') && !(Number(checkinHoy?.suenoHoras) > 0)))` (CA-1, CA-4).
2. `src/components/inicio/TarjetaCheckin.jsx`: título según datos (CA-2). Estado `suenoGuardado` (las horas guardadas con éxito desde la tarjeta; se reinicia al cambiar de día); si `suenoGuardado === sueno`, texto «Guardado» (caption, textSecondary) tras el valor (CA-3).
3. Tests: `__tests__/spec198Checkin.test.js` con TarjetaCheckin (títulos y «Guardado») y MenuBienvenida (solo ánimo guardado → sigue «Falta tu sueño de hoy»).
