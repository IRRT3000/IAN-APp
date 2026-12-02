# Plan 220
1. `src/components/inicio/TarjetaCheckin.jsx`: quitar la rama del título «Falta tu sueño de hoy».
2. Fila del sueño: si `sueno === null && animo !== null`, texto «Falta» con estilo nuevo `valorFalta` (`T.callout`, `C.textSecondary`); si no, igual que hoy.
3. Actualizar `__tests__/spec198Checkin.test.js` (los dos títulos de sueño) y test nuevo en `spec217a221`.
