# Spec 109: Accesibilidad II, teclado en grupos y en el mapa

Viene del inventario `/mnt/project-files/ixn-noche-2/pendientes-reparar.md`, sección 109. Lo pidió sobre todo Laura (perfil de accesibilidad, usa teclado y lector de pantalla). ian aprobó estas recomendaciones el 2026-11-29:
- **D1. Flechas en grupos de radios:** mueven el foco y marcan, como los radios nativos. En la barra de pestañas, la flecha también cambia de pestaña (activación automática).
- **D2. Mapa de calor:** cuenta como una sola parada de Tab y se recorre con las flechas. Enter abre el día.
- **D3. Días del mapa mensual:** miden 40 px, comprobando que caben a 320 px.

Todo esto es solo para la web (teclado). En nativo no cambia nada.

## 1. Objetivo
Que con teclado se pueda usar cualquier grupo de opciones, las pestañas y el mapa como en una app nativa, sin pasar por cientos de paradas. Que la página tenga una estructura clara para el lector: zona principal y niveles de encabezado.

## 2. Requisitos
- **RF-1. Teclado en grupos (web).** Un solo gestor global de teclado, instalado una vez, actúa sobre cualquier `[role="radiogroup"]` y `[role="tablist"]`.
  - **Flechas:** derecha y abajo van al siguiente miembro habilitado; izquierda y arriba, al anterior. Al llegar al final vuelven al principio, y al revés.
  - **Inicio y Fin:** van al primer y al último miembro.
  - **Marcar:** al moverse, el nuevo miembro recibe el foco y se marca o activa, como un toque.
  - **Espacio** marca el radio que tiene el foco. **Enter** también, como hoy.
  - **Miembros:** son los `[role="radio"]` o `[role="tab"]` cuyo grupo más cercano es ese contenedor. Los de un grupo anidado no cuentan.
  - **Foco itinerante:** en cada grupo solo el miembro marcado tiene `tabindex="0"` (si no hay ninguno marcado, el primero) y el resto tiene `-1`. Así el grupo es una sola parada de Tab. Se mantiene al cambiar la selección y al montar grupos nuevos.
- **RF-2. Grupos que faltan.** Llevan `radiogroup` con nombre accesible:
  - «Tiempo dedicado» de Estudio (`SesionEstudioModal.jsx:~532`);
  - el filtro del catálogo (`CatalogoEjerciciosModal`);
  - la tira de días (`SelectorSemanal`).

  Además, se buscan con grep los demás `accessibilityRole="radio"` sin contenedor `radiogroup` y se les añade.
- **RF-3. Mapa con una sola parada (web).**
  - Cada mes del mapa (mensual en Inicio y anual en «Ver año») es un grupo con nombre «Mapa de noviembre de 2026».
  - Todo el mapa forma una sola parada de Tab: tiene `tabindex="0"` el día de hoy si está, o si no el último día no futuro. El resto de los días tiene `-1`.
  - Izquierda y derecha mueven un día, arriba y abajo una semana, también entre meses en el anual. Inicio y Fin van al primer y al último día del mes.
  - Enter y Espacio abren el resumen del día, como hoy.
  - Los días futuros se pueden enfocar, pero siguen deshabilitados.
- **RF-4. Estructura.**
  - El contenido de la pestaña activa va dentro de un único `role="main"` (`<main>`) en `App.js`.
  - `EncabezadoPantalla` lleva `aria-level={1}`.
  - `EncabezadoSeccion` y los títulos de tarjeta con rol `header` llevan `aria-level={2}`.
  - Los títulos de los modales llevan `aria-level={2}`.
- **RF-5. Objetivos pequeños.**
  - El campo «Otro» de los minutos de Estudio mide al menos 44 px de alto en su zona táctil.
  - Los días del mapa mensual (tamaño grande) miden 40×40.
  - Hay que comprobar a 320 px de ancho que la semana entera cabe sin desbordar.

## 3. Fuera de alcance
- Los gestos de lector en nativo.
- Rediseñar el mapa anual (los días pequeños siguen igual; la parada única ya resuelve el problema del Tab).
- Las pantallas apretadas (Spec 110).

## 4. Criterios de aceptación
- **CA-1.** Tests puros del gestor de teclado con un DOM de jsdom:
  - en un `radiogroup` de 3 radios, flecha derecha desde el 1 enfoca el 2 y le hace clic;
  - Fin va al 3 e Inicio al 1;
  - desde el 3, derecha vuelve al 1;
  - Espacio hace clic en el que tiene el foco;
  - un radio de un grupo anidado no cuenta;
  - el foco itinerante pone `tabindex` 0 solo en el marcado.
- **CA-2.** En Chromium:
  - en «Nueva sesión» de Estudio, Tab llega una sola vez al grupo de ánimo, la flecha derecha cambia la opción marcada (`aria-checked`) y Espacio marca;
  - en la barra de pestañas, la flecha derecha pasa de Inicio a Entrenos;
  - el sexo del alta y los chips de objetivo de Físico responden igual.
- **CA-3.** Los tres grupos de RF-2 tienen `role="radiogroup"` y nombre. Un test o un grep demuestra que no queda ningún radio sin grupo.
- **CA-4.**
  - En Chromium, el mapa mensual de Inicio es una sola parada de Tab: se cuentan las paradas antes y después, y la diferencia la da el mapa.
  - Desde hoy, la flecha izquierda enfoca ayer, la flecha arriba enfoca hace 7 días y Enter abre el resumen de ese día.
  - En «Ver año» pasa lo mismo, y la flecha arriba desde el día 3 del mes cruza al mes anterior.
- **CA-5.**
  - En Chromium hay exactamente un `main`.
  - El título de la pestaña tiene `aria-level="1"` y los títulos de sección `aria-level="2"`.
- **CA-6.**
  - El campo «Otro» mide 44 px o más de alto en Chromium.
  - Los días del mapa mensual miden 40 px.
  - A 320 px no hay desbordamiento horizontal.
- **CA-7.** `npm run gate` pasa.
