# Spec 133 — Live Mode en pantallas bajas (320×568)

## Contexto
El tester Nico (M3) vio que, a 320×568, la barra fija de abajo de Live Mode ocupa 278 px (descanso en dos líneas,
«Agregar Serie» y «Terminar y guardar ejercicio» en dos líneas). Lo que queda para desplazar es una franja de unos
190 px que llena la tarjeta del ejercicio, y no se ve ninguna serie. Ian aprobó adaptarlo (2026-11-30).

## Comportamiento esperado
Con la ventana baja (alto < 700 px), la barra fija y la cabecera se compactan sin quitar nada:
- La franja de descanso cabe en una línea: textos y botones iguales, con menos relleno.
- La barra tiene menos relleno y menos separación.
- El texto del botón principal usa un tamaño menor para caber en una línea a 320 px.
- La cabecera tiene menos relleno vertical.
- Los botones mantienen al menos 44 px de alto.
Con la ventana de 700 px o más, todo queda igual que hoy.

## Criterios de aceptación
- **CA-1.** A 320×568, tras «Agregar Serie» tres veces, en Playwright al menos una fila de serie queda completa
  dentro de la parte visible sin desplazar, o, si no cabe, asoma ≥ 44 px de la primera fila.
- **CA-2.** A 320×568, la franja de descanso ocupa una sola línea y el texto de «Terminar y guardar ejercicio» una
  sola línea.
- **CA-3.** A 390×844 la barra mide lo mismo que antes (±1 px) y las capturas no cambian.
- **CA-4.** Todos los botones de la barra miden ≥ 44 px de alto en modo compacto.
- **CA-5.** Ningún test existente cambia.

## Notas tras la revisión del plan
- CA-2 (una línea) se mide con letra normal. Con «Más grande» el texto puede pasar de línea y el botón crece.
- También se compacta en apaisado o en una ventana de escritorio con menos de 700 px de alto.
- Con el teclado a la vista se conserva el modo de antes, para no hacer saltar la maquetación en la web.
- Medido en Playwright: a 320×568 el pie pasó de 278 a 176 px y asoman 49 px de la fila 1 (el campo mide 52).
  Los botones del pie miden 44 px. A 390×844 nada cambia: pie de 222 px.
