# Spec 126 — Arreglos tras las ideas (113–125)

## Objetivo
Corregir los fallos pequeños que aparecieron al implementar y revisar las specs 113–125. Son fallos de teclado, de pantallas apretadas, de datos mostrados de forma confusa y de un paso del alta que no tiene sentido. No añade funciones nuevas.

## Requisitos
- **RF-1 Espacio en la casilla «Serie N hecha» (web).** Con el foco en la casilla de la Spec 120, Espacio la marca o desmarca, igual que Enter. Mantener Espacio pulsado no la alterna varias veces. Es el mismo patrón que `SeccionAreasDia` (INC-044). Revisar también las demás casillas y radios propios (`role="checkbox"` o `role="radio"` sobre un `Pulsable`) que usen el mismo patrón, y arreglarlos igual.
- **RF-2 Chip de objetivo en Físico.** A 320 px con «Más grande», el chip «Perder grasa y ganar músculo» no sobresale de su contenedor (hoy sobresale 6 px, INC-043). El texto se parte en líneas en lugar de recortarse.
- **RF-3 Tarjetas de récord (Spec 030).** En «Ver progreso», a 320 px con «Más grande», las tarjetas no parten palabras a mitad («MÁXIM O», «116, 5 kg»). La cifra y su unidad van juntas: se usa un espacio duro antes de «kg» y el número nunca se corta. Si no cabe, la tarjeta pasa a ocupar el ancho completo o la letra de la cifra se reduce con `adjustsFontSizeToFit`, como mínimo a 0,8.
- **RF-4 «Registrar cardio» en Entrenos.** A 320 px con «Más grande», el botón no queda cortado por la derecha.
- **RF-5 Fechas con año en la gráfica de peso.** En la gráfica de Físico, las fechas con año («06/12/23») no se recortan. Primero se mide con Playwright, con datos que crucen de año. Si se recortan, se aplica la misma solución que en la Spec 124 (ancho de 52 solo para las fechas con año), sin cambiar el aspecto de las fechas sin año.
- **RF-6 Alta tras «No entreno».** Si se elige «No entreno» (Spec 123), el alta no pregunta «¿Cuántos días entrenas a la semana?». Ese paso se salta y se guarda `diasEntrenoSemana: 0`. El contador «Paso x de n» y la duración del alta usan la lista ya filtrada. Si se vuelve atrás y se elige una fecha, el paso vuelve. El cálculo de calorías con 0 días no debe dar error ni valores fuera de rango.
- **RF-7 Series en segundos (plancha, Spec 125).**
  - Una serie en segundos se guarda con `segundos: true` en el registro. Es un campo opcional: si falta, la serie es de reps, como hasta ahora. Lo ya guardado no se toca y los respaldos viejos siguen siendo válidos.
  - En el historial, la tarjeta de compartir, el CSV y el informe de la 119, y en «Ver progreso», se muestra «40 s» en lugar de «PC × 40» o «0 x 40».
  - En el CSV la fila es `fecha,fuerza,<ej> serie n,40,s`.
  - Las series en segundos no cuentan para volumen, 1RM ni récords de peso.

## Criterios de aceptación
- **CA-1:** En Chromium, con Tab hasta «Serie 1 hecha» y Espacio, la casilla pasa a `aria-checked="true"` y arranca el descanso. Mantener Espacio pulsado no la cambia más de una vez. Un test de Jest cubre el manejador (tecla y `repeat`).
- **CA-2:** En Playwright a 320 px con «Más grande», ningún elemento de Físico (con el modal de la Spec 120 abierto y sin él), de «Ver progreso» ni de Entrenos sobresale de su contenedor, y el texto de las tarjetas de récord no se parte a mitad de palabra. Se hace una captura de cada pantalla.
- **CA-3:** RF-5 queda medido. Si había recorte, después del arreglo desaparece y los tests de la 110 siguen pasando.
- **CA-4:** Un test del alta comprueba que «No entreno» quita el paso de días, guarda 0 y deja el contador de pasos correcto, y que al volver y elegir una fecha el paso vuelve.
- **CA-5:** Un test comprueba que una sesión del plan con plancha se guarda con `segundos: true` y que se ve como «40 s» en el historial, en `tarjetaCompartir` y en `csvMes`. Otro test comprueba que un registro antiguo, sin el campo, sigue igual.
- **CA-6:** `npm run gate` en verde, Playwright sin errores de consola ni scroll horizontal, y un video de 30 s o menos.
