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

## Mediciones (Playwright, Chromium, deviceScaleFactor 1, datos de `respaldo-6-meses.json`)
Antes es el build sin cambios; después, el build con la Spec 137.
- **CA-1.** H1 «Hola, Prueba» enfocado por programa sin interacción previa (`:focus-visible` verdadero): antes
  `outline: auto 1px`, después `none`. Un botón enfocado con Tab sigue con `outline: auto 1px`.
- **CA-2.** «Registrar cardio» y «Rutinas» en Entrenos, abiertos con Enter o clic y cerrados con Escape o «Cancelar».
  Con animaciones, el foco ya volvía al botón antes y lo sigue haciendo. Con movimiento reducido (el caso que falla):
  antes iba al H1 «Entrenos» en los 6 casos; después vuelve al botón en los 6.
- **CA-3.** Tras cerrar Configuración con su botón: a 300 ms, antes el modal seguía montado y `#root` inerte; después ya
  no hay modal y `#root` no está inerte. Primer clic en «Nutrición» que cambia de pestaña: antes a ~1300 ms, después a
  ~650 ms. A 300 ms el clic todavía no cambia de pestaña por el candado de 400 ms de la Spec 107/117 tras cerrar un
  modal, que esta spec deja fuera de alcance (Ramón 4). Cumplir el CA-3 al pie de la letra exige excluir este cierre
  del candado; queda para decidir.
- **CA-4.** 320 px, «Más grande», en Nutrición, Entrenos y Físico, con el día elegido en cada extremo: antes la tira
  medía 304 en 280 (se desplazaba, el primer día empezaba en x = −4); después 280 en 280, días de 36,6 px, ninguno
  fuera. A 360 px no cambia (42,3 px por día).
- **CA-5.** Con «Más grande»:
  - Chip «Perder grasa y ganar músculo»: antes 1 px de holgura arriba y abajo (alto 54), después 5 px (alto 62), a 320
    y 360 px.
  - «Escanear código de barras» a 320 px: antes el texto se salía 21,6 px por la izquierda y 2,4 px por la derecha;
    después ocupa dos líneas dentro del botón (41 px de margen a la izquierda y 17 a la derecha, alto 54). A 360 px
    cabe en una línea, igual que antes.
  - «Empiezas» a 320 px: antes se pasaba 15,3 px de su celda y quedaba a 1,7 px del borde de la tarjeta; después la
    rejilla va en una columna y le sobran 130 px. A 360 px cabe en su celda antes y después (4,7 px de margen).
- **CA-6.** 390 × 844, letra normal: 32 capturas (las 5 pestañas desplazadas de arriba abajo, el registro manual y
  Configuración) idénticas píxel a píxel antes y después.
- **Fuera de alcance, visto de paso:** con animaciones, un Escape pulsado durante la apertura de un modal (~60 ms) se
  ignora (antes y después igual); un segundo Escape lo cierra.
