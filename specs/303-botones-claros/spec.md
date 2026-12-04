# Spec 303: botones que parecen botones y estados claros

## Por qué
Ronda 1 de testers de la noche (2026-12-04, `testers/ronda-20261203/hallazgos.json`) y la prueba en Android de la PC de Ian: los 4 testers y el emulador dicen que no se sabe qué se puede tocar ni qué está elegido o desactivado. Hallazgos R1 de agua, alta, nueva materia, Ajustes e IA apagada, y A-2 y A-3.

## Criterios de aceptación
- **CA-1 Desactivado no parece activo.** En `base/Boton.jsx` un botón deshabilitado solo usa el relleno `accentDisabled` si es `primario`. `secundario` deshabilitado conserva su fondo `surfaceInteractive` con texto e icono `textMuted`. `fantasma` y `peligro` deshabilitados quedan sin fondo con texto `textMuted`. Rol, `aria-disabled` y `disabled` no cambian.
- **CA-2 Agua en una fila de chips.** En `nutricion/TarjetaAgua.jsx` (versión incrustada de Nutrición) la cabecera solo lleva «Agua». Bajo la barra y la cifra va una sola fila, alineada a la izquierda y con salto de línea, de chips `secundario` en este orden: «+ 250 ml», «+ 500 ml», «− 250 ml» y «Otra cantidad» (este último con el mismo aspecto de chip). No se repite «+ 250 ml». Etiquetas, límites y acciones no cambian. La versión no incrustada (con `Tarjeta`) no cambia.
- **CA-3 Opciones del alta como chips.** En el alta, las opciones de sexo y de objetivo pasan al patrón de chip de la Spec 302: sin elegir, fondo `surfaceInteractive` con radio `radii.md`; elegida, fondo `accentWhite` con título, detalle, icono y marca en `textInverse`. Se quita la raya izquierda de la Spec 300 en esas opciones. Rol radio, `checked` y alturas no cambian. Los chips se añaden a `cajasPermitidas.json`.
- **CA-4 El error del sexo se va al elegir.** En el paso del sexo, el aviso «Elige tu sexo…» desaparece en cuanto se elige una opción.
- **CA-5 Elegido y acción, distintos.** En «Nueva materia» de «Nueva sesión» de Estudio, el botón «Añadir» es `primario` (salvia) o `secundario`, nunca blanco como la categoría elegida.
- **CA-6 Interruptores apagados visibles.** En `base/InterruptorFila.jsx`, con el interruptor apagado, la pista y el pulgar contrastan con el fondo al menos 3:1 en oscuro y en claro (pista `borderControl` en Android y en iOS, y pulgar con al menos 3:1 frente a la pista). Encendido no cambia.
- **CA-7 Tema marcado.** En Ajustes > Pantalla, la opción de tema activa («Como el sistema», «Oscuro» o «Claro») se ve marcada al abrir, también la primera vez (sin preferencia guardada, «Como el sistema»).
- **CA-8** Solo tokens; `spec296` en verde; test `__tests__/spec303BotonesClaros.test.js` con CA-1 a CA-7; tests y snapshots actualizados a propósito anotados en `tasks.md`; `npm run gate` en verde.
