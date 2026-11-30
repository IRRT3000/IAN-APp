# Spec 141 — La semana va de lunes a domingo en todas las pestañas

Origen: idea 7 de Carla (testers del 30/11/2026).

## Problema
En Entrenos, Nutrición, Físico y Estudio la tira de días muestra los últimos 7 días (p. ej. «M 24 – L 30»), mientras
que en Inicio la semana va de lunes a domingo. Son dos ideas de «semana» distintas y confunden.

## Qué cambia
- La tira de días de las cuatro pestañas muestra siempre una semana de lunes a domingo: la de hoy, o la que contiene
  el día elegido al navegar con «Semana anterior» / «Semana siguiente».
- Los días de la semana actual que aún no llegan salen apagados: no se pueden elegir, el lector dice
  «sábado 5 de diciembre, todavía no llega» y no tienen punto de actividad.
- Al cambiar a otra semana se elige su día más reciente: hoy en la semana actual y el domingo en las pasadas.
- Se puede volver atrás 52 semanas completas (como hoy).
- Nutrición gana las flechas «Semana anterior» / «Semana siguiente», como las otras tres, para poder llegar a la
  semana pasada.
- El rango del encabezado («24 – 30 nov») pasa a ser el de esa semana de lunes a domingo.

## Fuera de alcance
- Inicio, la meta semanal y «Activo N de los últimos 14 días» no cambian (ya usan lunes a domingo o no son una tira).

## Criterios de aceptación
- **CA-1.** Con hoy = miércoles 2 de diciembre de 2026, la tira va de L 30 nov a D 6 dic; J, V, S y D salen apagados.
- **CA-2.** Tocar un día futuro no cambia el día elegido ni vibra.
- **CA-3.** Con hoy = domingo, la tira va de lunes a hoy y no hay días apagados.
- **CA-4.** «Semana anterior» lleva a la semana lunes-domingo previa y elige su domingo; «Semana siguiente» vuelve y
  elige hoy.
- **CA-5.** Con un día elegido de hace 3 semanas (p. ej. tras guardar un registro en esa fecha), la tira muestra
  su semana de lunes a domingo.
- **CA-6.** «Semana anterior» se apaga al llegar a 52 semanas atrás.
- **CA-7.** Fechas locales, nunca UTC: el cambio de año (29 dic – 4 ene) y de mes salen bien.
- **CA-9.** En Nutrición, el lunes se puede ir a la semana anterior y elegir el domingo.
- **CA-10.** Un día futuro nunca sale marcado como elegido.
- **CA-8.** Las pruebas existentes siguen pasando, ajustadas a la semana de lunes a domingo.
