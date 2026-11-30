# Spec 144 — Fecha de nacimiento más fácil, foco más grueso y proteína prudente

Origen: ideas 12, 14 y 15 de Ramón (testers del 30/11/2026).

## Problema
- En el alta, la fecha de nacimiento tiene 3 casillas (día, mes, año). Al escribir «15031963» seguido solo queda
  «15», porque no se pasa sola a la casilla siguiente. Y el «+» del año empieza en 1996 (30 años): para llegar a 1963
  hay que pulsar 33 veces.
- Con la letra «Más grande», el marco de foco del teclado en la web es fino y cuesta verlo.
- La meta de proteína es una fórmula (no usa IA): peso × 1,6 a 2,2 g/kg según el objetivo. A Ramón (63 años,
  sedentario, 92,5 kg, quiere perder grasa) le da 185 g, que es mucho para una persona mayor que no entrena.

## Qué cambia
1. **Fecha que salta sola.** Al escribir 2 cifras en el día, el foco pasa al mes; al escribir 2 cifras en el mes,
   pasa al año. Si se pega o teclea «15031963» en el día, se reparte en 15 / 03 / 1963. Borrar no salta hacia atrás.
2. **Año en edad media.** Con el año vacío, el primer «+» o «−» pone el año de alguien de 40 años (1986 en 2026),
   en lugar de 30.
3. **Foco más grueso.** En la web, el marco de foco de teclado de los controles es de 2 px y, con la letra
   «Más grande», de 3 px, en blanco cálido y separado 2 px del control. Los títulos siguen sin marco (Spec 137).
4. **Proteína prudente.** Si tienes 60 años o más y tu actividad diaria es «sedentaria», la proteína automática es
   1,2 g por kg (en vez de 1,6 a 2,0). Si elegiste tú una preferencia («normal», «alta», «muy alta»), se respeta.
   A partir de 60 años, junto a la cifra de proteína se ve «Consúltalo con tu médico», en el resumen del alta y en
   la meta de Nutrición. La revisión semanal usa la misma regla.

## Fuera de alcance
- No cambian las calorías ni el agua.
- La fecha de inicio del alta («¿Desde cuándo entrenas?») no cambia.

## Criterios de aceptación
- **CA-1.** Escribir «15» en el día lleva el foco al mes; «03» en el mes lo lleva al año.
- **CA-2.** Escribir «15031963» en el día deja día 15, mes 3 y año 1963, con el foco en el año.
- **CA-3.** Con el año vacío, «+» del año pone el año actual − 40.
- **CA-4.** En la web, un botón enfocado con Tab tiene `outline` de 2 px; con «Más grande», de 3 px.
- **CA-5.** Hombre de 63 años, 92,5 kg, sedentario, objetivo Definición, preferencia automática: proteína 111 g
  (92,5 × 1,2) y la nota «Consúltalo con tu médico».
- **CA-6.** La misma persona con actividad «ligera»: 185 g como hoy, con la nota (tiene 60 o más).
- **CA-7.** La misma persona sedentaria con preferencia «alta»: 185 g (2,0 g/kg), con la nota.
- **CA-8.** Con 59 años, sedentario: como hoy y sin nota.
- **CA-9.** Las calorías no cambian en ningún caso; los carbohidratos absorben la diferencia.
- **CA-10.** Las pruebas existentes siguen pasando.
