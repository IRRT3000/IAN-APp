# Spec 110: Pantallas apretadas (zoom, letra grande y cortes)

Viene del inventario `/mnt/project-files/ixn-noche-2/pendientes-reparar.md`, sección 110. ian decidió el 2026-11-29:
- **D0. No hay modo horizontal.** La app va fija en vertical: `app.json` ya tiene `orientation: "portrait"`. Por eso se quitan de esta spec los puntos 1 y 2 del inventario, sobre la sesión en vivo y «Empezar ejercicio» en horizontal.
- **D1.** Si la etiqueta de una pestaña no cabe, la pestaña muestra solo el icono. El nombre accesible se mantiene.
- **D2.** El nivel 1 del mapa sube hasta un contraste de al menos 3:1 frente al día vacío.

## 1. Objetivo
Que con el zoom al 200 %, con «Más grande» o a 320 px de ancho no se corte ningún texto importante ni se peguen las etiquetas. Que el día de hoy en el mapa se distinga.

## 2. Requisitos
- **RF-1. Pestañas.** La barra inferior mide el ancho de cada pestaña frente al de su etiqueta con la escala de texto efectiva. Si alguna etiqueta no cabe en una línea, todas las pestañas pasan a solo icono: la etiqueta deja de pintarse, el nombre accesible sigue igual y el icono queda centrado. Ya no hay «Entr…».
- **RF-2. Tira de días.** Con el zoom al 200 % o con «Más grande» a 320 px:
  - los días de `SelectorSemanal` no se juntan («23242526…»);
  - cada día conserva su ancho mínimo y la tira se desplaza;
  - el rango («23 – 29 nov») se ve entero porque puede bajar de línea.
- **RF-3. Chips.** `Chip` deja de usar `numberOfLines={1}`: la etiqueta puede ocupar dos líneas y el grupo puede pasar a la línea siguiente. «Otro» de Estudio se ve entero con «Más grande».
- **RF-4. Gráfica de peso.**
  - Las fechas del eje no se cortan («0..», «1..»): se reduce el número de etiquetas según el ancho y la escala, y cada etiqueta tiene sitio para «28/11».
  - Las cifras de arriba (ACTUAL, CAMBIO, MÍN, MÁX) no se cortan («CAM…»): pasan a una rejilla de 2×2 cuando no caben 4 en una fila.
  - La fila de rangos (30 d, 90 d…) no corta sus textos.
- **RF-5. Hoy en el mapa.** El día de hoy con nivel 1 se distingue del día vacío con un contraste de al menos 3:1 entre sus fondos (o su borde). Se puede subir el color del nivel 1 en la paleta. Hay que comprobar que la leyenda y el resto de niveles siguen en orden de claridad.
- **RF-6. «Reducir movimiento» en la web.**
  - Se comprueba si `AccessibilityInfo.isReduceMotionEnabled` de RNW lee `prefers-reduced-motion`. Si no lo lee, `movimiento.jsx` usa `window.matchMedia('(prefers-reduced-motion: reduce)')` en la web y escucha sus cambios.
  - Con la preferencia del sistema activa, Configuración muestra la nota de que el sistema ya reduce el movimiento.

## 3. Fuera de alcance
- La orientación horizontal (D0).
- Rediseñar las pantallas.
- Accesibilidad de teclado, que es la Spec 109.

## 4. Criterios de aceptación
Las comprobaciones se hacen en Chromium (Playwright) con estas tres configuraciones: 390×844 al 200 % (`deviceScaleFactor` 1 y CSS zoom o viewport de 195 px de ancho), 320×568 con «Más grande» y 390×844 normal. En cada caso se guarda una captura.
- **CA-1.** Ninguna etiqueta de pestaña termina en «…».
  - Con zoom o con «Más grande» a 320 px, las pestañas son solo icono y los nombres accesibles siguen intactos.
  - A 390 px con texto normal, se ven las etiquetas.
  - Hay un test unitario para la decisión de mostrar u ocultar.
- **CA-2.** La tira de días no se solapa: cada día tiene un ancho de 40 px o más, y el rango se lee completo.
- **CA-3.** `Chip` no tiene `numberOfLines` y «Otro» se ve entero con «Más grande».
- **CA-4.** En la gráfica de peso, ninguna fecha ni título de cifra termina en «…» o «..». Hay un test de la función que elige cuántas etiquetas de fecha caben.
- **CA-5.** Una función de contraste (WCAG) entre el fondo de nivel 1 y el de nivel 0 da 3 o más. Hay test.
- **CA-6.** Con `prefers-reduced-motion: reduce` emulado en Playwright, `usePreferenciaMovimiento().reducirSistema` es true y Configuración muestra la nota. Hay un test con un `matchMedia` simulado.
- **CA-7.** `npm run gate` pasa.
