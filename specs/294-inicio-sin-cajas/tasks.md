# Tareas de la Spec 294
## Parte A
- [x] `pendientesDeHoy` y sección «Hoy te falta» (CA-2)
- [x] Frase sin caja (CA-1)
- [x] Constancia y meta semanal sin caja (CA-3)
- [x] Orden nuevo (CA-6)
- [x] Tests Parte A y gate
## Parte B
- [x] Tarjetas del día sin caja; «✦ Consejo del día» (CA-4)
- [x] Ánimo 1–5 como opciones de texto (CA-4)
- [x] Mes sin caja en Inicio (CA-5); `contenedorMesCompleto` ya sin números sueltos: el padding vertical pasa de 14 a `spacing.ms` (12) y el horizontal 8 a `spacing.sm`. Como `contenedorMes` pone fondo y borde, el mes completo los anula (`transparent` y `borderWidth: 0`). Los números sueltos de `contenedorMes` (14, 8, 4, 1) no se tocan: no cambia sin `anchoCompleto`.
- [x] Tests Parte B y gate
## Tests actualizados a propósito
- Parte A: `spec158InicioCuatroBloques` (orden de CA-1): pasa a anillos → frase → «Hoy te falta» → constancia → tarjeta del día (Spec 294 CA-6) y comprueba que «Hoy te falta» aparece. Su `within('tarjeta-constancia')` de la meta (~207) sigue válido sin cambios.
- Parte A, revisados sin cambios (pasan): `spec150Constancia`, `spec160EstadosCero`, `areasAnimoSueno`, `inicioConectado`, `spec164UnaAccion` (la acción de la frase es `fantasma`; sigue un solo primario), `letraGrande`.
- Parte B: ampliado `spec294InicioSinCajas` (CA-4, CA-5 y CA-7 de lo tocado). Revisados sin cambios (pasan): `heatmapV2` (no fija `contenedorMesCompleto`), `spec198Checkin`, `checkinUI`, `consejoInicio`, `consejoDiario`, `spec155Esqueleto`, `spec263`, `spec115Apartados`, `regresoActividad`, `descubrimientos`, `spec158InicioCuatroBloques`, `spec164UnaAccion` y `letraGrande`.
- Parte B, notas: `TarjetaConsejoSinClave` solo pierde la caja y sigue con su encabezado sin destello (no es un consejo de IA y su `BotonIA` ya lleva el destello). En `TarjetaRegreso` y `TarjetaSemanaPasada` se quitó la `View` exterior que dejaba la caja (la región con su `testID` ya envuelve todo). Código ajeno sin tocar: el comentario de `MenuBienvenida.jsx` (~849) «MonthBlock ya dibuja su propia caja» queda desfasado.
