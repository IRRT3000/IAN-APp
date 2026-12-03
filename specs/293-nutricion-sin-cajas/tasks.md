# Tareas de la Spec 293
## Parte A
- [x] Preferencia `preferenciaVistaKcal` y cifra de kcal con toque (CA-1). Mientras se lee la preferencia se reserva el alto de la cifra (no se pinta ningún modo). El enlace «Meta» («Editar meta diaria») se conserva tal cual junto a la cifra, porque lo exigen `spec168Encabezado` y `registrarYSaltar`.
- [x] Macros en una línea (CA-2), con «+N g» (p. ej. «+17 g») sin color de error.
- [x] Agua sin caja (CA-3)
- [x] Sin `Tarjeta` en el resumen; revisión semanal fuera (CA-4). Ya va en el pie, dentro de una `Seccion` sin título (el título «Revisión semanal» lo sigue pintando el propio componente).
- [x] Tests Parte A y gate. Test nuevo: `__tests__/spec293NutricionSinCajas.test.js`.

### Tests actualizados a propósito (Parte A)
- `nutricionManualUI` («barra de progreso y textos de meta»): «de 2000 kcal» pasa a «Comiste 500 de 2000» y «de 150 g» a «40/150».
- `spec160EstadosCero` (CA-4): lo mismo; la etiqueta de la cifra pasa a «Te quedan 1500 de 2000 kcal. Toca para ver lo comido».
- `spec288TextoSinRelleno` (CA-1 y CA-2): «de N kcal» y «de N g» pasan a «Comiste X de N» y «X/N»; sin meta, la línea muestra los gramos («40 g») y su etiqueta «Proteína 40 g, …».
- `spec289UnSoloAcento` (CA-2): ya no hay barra de grasas; el exceso se comprueba en la etiqueta de `linea-macros` (sigue el «+17 g» visible).
- `tokensV3` (barras de Nutrición): sin barras de macros; quedan el agua y las kcal.
- `datosSeguros` (CA-5): sin barras de macros ya no hay salvia ni check por macro; se comprueba la línea y el «+30 g».
## Parte B
- [x] `agruparPorMomento` y encabezados por momento con «+» (CA-5). «Otras» no lleva «+» (no es un momento de `ModalComidaManual`). Se quita el encabezado «Hoy · N comidas» (ningún test lo exigía); la pista «Toca una comida…» se queda.
- [x] Filas de comida sin caja y papelera (CA-6). Sin la línea del momento; macros «P 28 · C 35 · G 26»; las kcal siguen a la derecha.
- [x] Barra fija «Anotar comida» y hoja de opciones (CA-7). `nutricion/BarraAnotarComida.jsx` (primario con cámara + icono «Buscar plato», `secundario`) y `nutricion/HojaAnotarComida.jsx` (Foto y Galería como `BotonIA forma="fila"` con `disponible={tieneClave}`, Manual como `FilaLista`, aviso sin clave y la nota de privacidad de la IA). La hoja se cierra y la opción arranca tras `RETARDO_TRAS_ALERTA_MS`. El vacío y la línea «Registra tu primera comida de hoy» nombran o abren «Anotar comida»; en un día pasado la línea abre el registro a mano. Desaparece `reserva-acciones-nutricion`.
- [x] Revisión semanal en el pie (hecho en la Parte A, por el CA-4)
- [x] Tests Parte B y gate. Ayudante nuevo `test-utils/anotarComida.js` (abre la hoja, elige y espera el retardo).

### Tests actualizados a propósito (Parte B)
Motivo común: Foto, Galería, Manual, «Buscar plato» y el aviso sin clave dejan la pantalla y pasan a la barra fija y a la hoja «Anotar comida» (CA-7).
- `nutricionSinClave`: cada toque de Foto o Galería se hace desde la hoja; el aviso y «Ir a Configuración» se buscan con la hoja abierta; «reordena los botones» pasa a «la hoja pasa a sin clave».
- `nutricionV2` (CA-2): el vacío nombra «Anotar comida»; Foto y el aviso se comprueban en la hoja. CA-3: «· 1 comida» pasa al encabezado «Comida · 800 kcal» (CA-5).
- `nutricionManualUI`: «Manual» desde la hoja; macros de la fila «P 5 · C 0 · G 0» (CA-6, sin «g»).
- `momentoAlGuardar`, `movimientoPremium`, `analisisFotoYDescripcion`, `spec108Nombres`: Foto, Galería y Manual desde la hoja.
- `diasPasados`: el vacío del día pasado dice «Pulsa «Anotar comida»…» y la hoja ofrece un solo «Añadir comida a mano al …».
- `spec160EstadosCero`: el principal es «Anotar comida»; la línea vacía abre la hoja.
- `pulidoVisual` (CA-2): sin `reserva-acciones-nutricion`; la hoja con la clave sin conocer solo ofrece «Añadir comida a mano».
- `spec115Apartados` (Nutrición): la foto sin clave es una fila de IA (detalle «Conecta la IA en Configuración», sin marca «IA»), en la hoja.
- `spec122BuscarPlato` (M4): «Buscar plato» es un botón de icono de la barra, sin texto visible.
- `tecladoYFoco` (CA-c2): el `scrollPaddingBottom` de Nutrición suma la barra fija, como Físico.
- `spec298HistorialCorto` (CA-3): `BotonBorrar soloIcono` también en las filas de comida (CA-6).
- Sin cambios: `spec164UnaAccion` (sigue un primario, el de la barra), `spec166Vacios`, `spec242a245`, `spec168Encabezado`, `registrarYSaltar`, `spec140ComidasSeries`, `spec208a211`, `copiarComidas`, `spec289UnSoloAcento`.
