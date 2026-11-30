# Spec 131 — Arreglos del tester que intentó romper la app

## Contexto
Tras la serie de optimización (Specs 127–130), tres testers probaron la app (informes en
`/mnt/project-files/ixn-testers-2026-11-30/`). Ian autorizó arreglar sin pedirle permiso los fallos que encontrara
el tester que intentó romperla (Nico). El resto del comportamiento de la app no cambia.

## Fallos que se arreglan
- **A1 (alta).** Si la clave del historial de entrenos, comidas o cambios físicos está dañada (JSON truncado o un
  valor que no es un arreglo), la lectura daba una lista vacía y el siguiente guardado sobrescribía todo el
  historial. Además, un `null` dentro del arreglo tumbaba la lectura entera.
- **A2 (alta).** Un doble toque físico en «Borrar» borraba dos filas: tras borrar, la lista se recoloca y el
  segundo toque caía en el «Borrar» de la fila de debajo. «Deshacer» solo recuperaba una.
- **M1 (media).** Justo al abrir «Anotar peso», que viene relleno con el último peso, un toque que llegaba en el
  mismo punto confirmaba «Guardar» y anotaba un peso sin querer.
- **B1 (baja).** Tras restaurar un respaldo, la revisión semanal de Nutrición seguía con los pesos de antes.
- **B3 (baja).** Un doble toque en «Añadir» de la hoja de un plato reciente abría la hoja del plato de debajo.
- **B5 (baja).** Las fechas de las tarjetas y del detalle de Estudio decían «Viernes, 20 de Noviembre de 2026».
  El resto de la app dice «Viernes, 20 de noviembre» y solo pone el año si es otro (Spec 111).
- **B6 (baja).** Con el alta saltada, Configuración mostraba el objetivo «MANTENER MI PESO» aunque no se eligió.
- **B7 (baja).** Un `null` en un mes de sesiones de Estudio ocultaba todas las sesiones y las estadísticas.

## Fuera de alcance (se informa a Ian)
- **M2.** En la web, el botón Atrás del navegador sale de la app. Tocarlo choca con la trampa del historial (Spec 109)
  y es riesgoso.
- **M3.** En Live Mode a 320×568 no se ve ninguna fila de serie. Es de maquetación y pide una decisión de diseño.
- **B4.** Los campos de Live Mode aceptan letras. Es una decisión de la Spec 105a («nada se quita en silencio»): al
  guardar salta el error y no entra basura.
- Lo que Nico marcó como diseño: el día de Nutrición tras la medianoche, el candado de 400 ms de las pestañas, el año
  de «Tu año», el redondeo de 330,5, el doble 250 ml y el encabezado de Inicio.

## Criterios de aceptación
- **CA-1.** Con una clave de historial dañada, la lectura guarda una copia exacta en `<clave>:corrupto:<ts>`, una sola
  vez por contenido, antes de devolver []. Los elementos que no son objetos se descartan y el resto se lee.
- **CA-2.** Dos toques en cualquier «Borrar» con la hora del evento a menos de 400 ms solo borran una vez. Un evento
  sin hora no se bloquea nunca.
- **CA-3.** «Guardar peso» no hace nada en los 400 ms siguientes a abrir la hoja. Después guarda igual que antes.
- **CA-4.** Restaurar un respaldo avisa con `avisarCambioHabitos` y la revisión semanal relee los pesos.
- **CA-5.** Un chip de «Recientes» no reabre la hoja en los 400 ms siguientes a cerrarla.
- **CA-6.** Las fechas de Estudio usan `fechaEncabezado`, con el mes en minúscula y el año solo si es otro.
- **CA-7.** Sin perfil real, la insignia de objetivo de Configuración muestra «—» y se lee como «Objetivo: sin dato».
- **CA-8.** Las sesiones de Estudio que no son objetos con `fecha` de texto se descartan y las demás se muestran.
- **CA-9.** Ningún test existente cambia y `npm run gate` pasa. Las guardas de tiempo van apagadas en Jest
  (`NODE_ENV === 'test'`) salvo que una prueba las encienda, porque Jest dispara toques seguidos con la misma hora.
