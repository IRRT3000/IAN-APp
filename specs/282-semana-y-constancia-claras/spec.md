# Spec 282: Inicio y Entrenos cuentan la semana y la constancia sin contradecirse

## Por qué
Ronda de testers del 2026-12-02, rondas 3 y 4 (`testers/ronda-20261202/hallazgos.json`). Todo cae en la siguiente acción de Inicio (`siguienteAccion.js`) y en los textos de la ventana de constancia (`constancia.js`).
- **R4-8 (menor, Sofía y Valeria):** con un plan de 3 días y la Sesión A hecha el lunes, el martes Entrenos dice «Hoy toca descansar» (Spec 278) y la siguiente acción de Inicio dice «Aún no entrenas hoy. Te faltan 2 días esta semana». Inicio no lee el plan.
- **R4-9 (menor, Raúl; verificado):** con meta de 4 días y ningún entreno en la semana, el viernes 1/1/2027 Inicio dice «Te faltan 4 días esta semana». Solo quedan 3 (viernes, sábado y domingo). `siguienteAccion.js:160-166` resta la meta menos los días hechos sin mirar cuántos quedan.
- **R4-10 (menor, Mateo y Valeria):** Entrenos muestra «Entrenaste 1 de 4 días desde tu primer registro» justo debajo de «1 de 2 días esta semana», y más tarde «5 de 5 días desde tu primer registro». Son dos cifras con dos denominadores distintos para lo mismo.
- **R3-22 (menor, Nico; verificado):** anotar un entreno de un día anterior al alta empeora la cifra de Inicio. Pasa de «1 día activo» a «2 de 8 días activos · Desde tu primer registro». La ventana empieza en el registro más antiguo (`constancia.js:88-95`), así que cada día anotado hacia atrás suma al total.

## Qué cambia
1. **Día de descanso del plan.** Si el plan en curso dice que hoy toca descansar, Inicio no propone «Aún no entrenas hoy» y pasa a la siguiente regla (comida, proteína, agua…), como cualquier día ya cubierto.
2. **Nunca más días de los que quedan.** Si la meta pide más días de los que quedan en la semana (hoy incluido), el texto dice «Aún no entrenas hoy. Quedan 3 días en la semana.» en vez de «Te faltan 4 días».
3. **Sin denominador mientras la ventana es corta.** Mientras no haya 14 días desde el primer registro, la constancia no da una fracción. Dice «2 días activos» (cifra de Inicio) o «Activo 2 días desde tu primer registro» (lectura en voz). Anotar días hacia atrás ya no la empeora.
4. **Una sola cifra en Entrenos.** Mientras la ventana es corta, Entrenos no enseña la línea «Entrenaste … desde tu primer registro»: ya está la fila de la semana. Con 14 días o más, la línea «Entrenaste N de los últimos 14 días» sigue como hoy.

## Criterios de aceptación
- CA-1 (R4-8): `siguienteAccion` acepta `d.descansoPlanHoy` (booleano, por defecto falso). Si es true, la regla `id: 'entreno'` (líneas 160-169) no se aplica y se sigue con las siguientes. `MenuBienvenida` lee el plan al montar con `cargarPlanCero()` (como el borrador de la línea 286) y pasa `descansoPlanHoy: resumenPlan(planCero, fechaHoy)?.descansoHoy === true`. Con el plan de 3 días, la Sesión A el lunes y el martes sin entreno, Inicio no muestra «Aún no entrenas hoy».
- CA-2 (R4-9): `siguienteAccion` acepta `d.diasQuedanSemana` (entero de 1 a 7; si falta o no es válido, no limita). En la regla `entreno`, si `meta - entrenados > diasQuedanSemana`, el texto es «Aún no entrenas hoy. ${plural(quedan, 'Queda', 'Quedan')} ${conNumero(quedan, 'día', 'días')} en la semana.» («Queda 1 día», «Quedan 3 días») y la acción no cambia. Si no, el texto de hoy. `MenuBienvenida` pasa `diasQuedanSemana` con los días de `motivacion.semana.dias` con fecha `>= fechaHoy`. Con el caso de R4-9 sale «Quedan 3 días en la semana.».
- CA-3 (R3-22, R4-10): `textoDiasActivosVentana`, con `v.desdeInicio` y `v.total > 1`, devuelve `conNumero(v.activos, 'día activo', 'días activos')` («2 días activos»), sin «de N». Con la ventana completa, igual que hoy («9 de 14 días activos»). La línea corta «Desde tu primer registro» (`textoVentanaCorta`) no cambia.
- CA-4 (R3-22): `textoVentana`, con `v.desdeInicio`, devuelve `${verbo} ${conNumero(v.activos, 'día', 'días')} desde tu primer registro` («Activo 2 días desde tu primer registro»). Con `total === 1` y con la ventana completa, igual que hoy. Con el caso de R3-22 (alta el 7, entreno el 7 y el 30 de noviembre), la cifra de Inicio es «2 días activos» y la lectura en voz «Tu constancia. Activo 2 días desde tu primer registro, …».
- CA-5 (R4-10): en `EntrenamientosView`, `lineaVentanaEntrenos` (líneas 397-400) es `null` si la ventana es `desdeInicio`. Si no, `textoVentana(v, 'Entrenaste')` como hoy. Con meta de 2 días y 4 días de historial, Entrenos no muestra `linea-ventana-entrenos`. Con 20 días de historial, muestra «Entrenaste N de los últimos 14 días».
- CA-6: los tests existentes siguen en verde. Los que fijan los textos con «de N días desde tu primer registro» se actualizan a propósito y se anotan en `tasks.md`.

## Fuera de alcance
- Si una caminata cuenta como día de entreno para la meta semanal (R3-31). Es una decisión de Ian: la Spec 143 y los planes con caminata cuentan con ello.
- El «pasado mañana» del viernes al terminar una sesión (R4-8, sin verificar).
- Limitar la ventana con la fecha del alta (no se guarda esa fecha).
