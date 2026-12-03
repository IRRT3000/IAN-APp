# Tareas de la Spec 294
## Parte A
- [x] `pendientesDeHoy` y sección «Hoy te falta» (CA-2)
- [x] Frase sin caja (CA-1)
- [x] Constancia y meta semanal sin caja (CA-3)
- [x] Orden nuevo (CA-6)
- [x] Tests Parte A y gate
## Parte B
- [ ] Tarjetas del día sin caja; «✦ Consejo del día» (CA-4)
- [ ] Ánimo 1–5 como opciones de texto (CA-4)
- [ ] Mes sin caja en Inicio (CA-5); anotar si quedan paddings sueltos en `contenedorMesCompleto`
- [ ] Tests Parte B y gate
## Tests actualizados a propósito
- Parte A: `spec158InicioCuatroBloques` (orden de CA-1): pasa a anillos → frase → «Hoy te falta» → constancia → tarjeta del día (Spec 294 CA-6) y comprueba que «Hoy te falta» aparece. Su `within('tarjeta-constancia')` de la meta (~207) sigue válido sin cambios.
- Parte A, revisados sin cambios (pasan): `spec150Constancia`, `spec160EstadosCero`, `areasAnimoSueno`, `inicioConectado`, `spec164UnaAccion` (la acción de la frase es `fantasma`; sigue un solo primario), `letraGrande`.
- Parte B: a anotar (heatmapV2, spec198Checkin).
