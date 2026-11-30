# Spec 137 — Web, foco y pantallas apretadas (testers Carla y Ramón, 2026-11-30)

## Fallos
- **W1 (Carla 9 y Ramón 11).** En la web sale un recuadro blanco alrededor de los títulos («Configura tu perfil»,
  «Hola, Ramón») sin haber usado el teclado. Es el anillo de foco del navegador sobre un título enfocado por
  programa (`tabindex=-1`).
- **W2 (Ramón 12).** En la web, tras cerrar un diálogo con Escape, el foco va al título H1 y no al botón que lo abrió.
- **W3 (Ramón 3).** Al cerrar Configuración con animaciones, el fondo invisible del panel sigue encima unos 850 ms y
  se come los toques en las pestañas.
- **W4 (Ramón 9).** Con texto «Más grande» a 320 px, la tira de días queda cortada por la izquierda.
- **W5 (Ramón 10).** Con texto «Más grande»:
  - la píldora «Perder grasa y ganar músculo» corta su segunda línea;
  - «Escanear código de barras» se sale del botón;
  - «Empiezas» toca el borde de la tarjeta.

## Fuera de alcance (es de diseño)
- **Ramón 4:** los ~400 ms tras cerrar una hoja en que las pestañas ignoran los toques. Es el candado de la
  Spec 117 contra toques fantasma; Nico también lo dio por diseño.

## Criterios de aceptación
- **CA-1 (W1).** Un título con `tabindex="-1"` enfocado por programa no muestra contorno (`outline: none` solo en
  ese caso, por CSS en la plantilla web). Los controles siguen mostrando el foco del teclado como hoy.
- **CA-2 (W2).** Al abrir un modal se recuerda el elemento que tenía el foco antes de abrir (no uno de dentro del
  modal). Al cerrar con Escape o «Cancelar», el foco vuelve a ese elemento si sigue en la página. Verificado en
  Playwright con «Registrar cardio» y «Rutinas» en Entrenos.
- **CA-3 (W3).** Cuando el panel deja de verse (fin del fundido), el fondo ya no recibe toques. En Playwright, tocar
  «Nutrición» 300 ms después de cerrar cambia de pestaña.
- **CA-4 (W4).** A 320 px con «Más grande», los 7 días de la tira caben sin desplazamiento ni recorte.
- **CA-5 (W5).** A 320 y 360 px con «Más grande», ninguno de los tres textos se sale de su contenedor (medido en
  Playwright con las cajas).
- **CA-6.** Sin cambios a 390 px con letra normal (capturas iguales o diferencias de ≤ 1 px). Los tests existentes
  se ajustan solo en lo que cambia a propósito.
