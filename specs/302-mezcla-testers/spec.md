# Spec 302: la mezcla (lo que pidieron los testers)

## Por qué
En la ronda a ciegas del 2026-12-04 (`/mnt/project-files/ixn-sin-cajas/ronda-testers-vieja-vs-nueva.md`) la versión sin cajas empató 3 a 3 con la vieja. Todos quieren sus números grandes, pero varios dijeron que «no se ve qué se puede tocar», que se ve vacía y que el día elegido casi no se nota. Ian estuvo de acuerdo con los testers (2026-12-03 20:23, hora de México) y eligió la «mezcla»: quedarse con la versión nueva y corregir eso, sin volver a las cajas decorativas.

## Decisiones de Ian (grill-me, 2026-12-03 20:29 hora de México)
1. Inicio: frase destacada con raya salvia y botón chip; «Hoy te falta» con iconos; el orden se queda (no vuelve «¿Cómo estás hoy?» fija ni sale el calendario).
2. Lo elegido (día, ánimo, comprensión) en blanco, como la versión vieja.
3. Macros en tres columnas con barra.
4. Solo la mezcla esta noche; lo demás tras la próxima ronda de testers.

## Regla de la mezcla
Lo que se toca vuelve a parecer pulsable con un **chip tenue**: fondo `surfaceInteractive`, radio `radii.md`, sin borde, al menos 44 de alto. Una opción elegida es un chip lleno `accentWhite` con texto `textInverse` (como en la versión vieja, que los testers leían al instante). Los bloques de información siguen sin caja. Cada chip nuevo se añade a `__tests__/fixtures/cajasPermitidas.json` con motivo «control».

## Criterios de aceptación
### Parte A: que se vea qué se toca
- **CA-1 Atajos de Entrenos.** «Rutinas», «Cardio» y «Catálogo» son `Boton` `secundario` de tamaño `mediano` (chip tenue, 44 de alto), en una fila; mismos textos, iconos, etiquetas y acciones.
- **CA-2 Frase de Inicio destacada.** El bloque de `TarjetaSiguienteAccion` lleva una raya izquierda `borders.widthFocus` en `accent` con `paddingLeft` (sin fondo ni radio). Su botón de acción («Ir a Entrenos» y las demás) es `secundario`; «Resumen del día» sigue como enlace de texto (`fantasma`).
- **CA-3 «Hoy te falta».** Cada fila lleva el icono de su área, el mismo que su anillo: Entreno `activity`, Comida `zap`, Ánimo `smile`, Sueño `moon`. Títulos, etiquetas y acciones no cambian.
- **CA-4 Opciones.** Las opciones de ánimo 1 a 5 (`TarjetaCheckin`) y las de comprensión de «Nueva sesión» de Estudio (`opcionComprension`) son chips tenues; la elegida es chip `accentWhite` con número y nombre en `textInverse`. Se quita la raya inferior de `animo`. Roles (`radio`), estados (`checked`), etiquetas y alturas mínimas no cambian.
- **CA-5 Día elegido.** En `SelectorSemanal` la celda del día elegido es una píldora `accentWhite` (radio `radii.md`) con inicial, número y punto en `textInverse`; su raya inferior queda transparente. «Hoy» sin elegir conserva su raya `borderStrong`. Los días sin elegir no cambian. Rol `radio` y `aria-checked` iguales.

### Parte B: que no se vea vacía
- **CA-6 Macros con barras.** Debajo de la cifra de kcal, proteína, carbos y grasa van en tres columnas: nombre corto, cifra (`110/159`, o `110 g` sin meta) y, si hay meta, una `BarraProgreso` fina con su altura por defecto y sin etiqueta propia (sin meta no hay barra). El exceso sigue como texto «+17 g» junto a la cifra, sin rojo. El contenedor conserva `testID="linea-macros"` y la misma etiqueta accesible; las columnas no se leen por separado.
- **CA-7 Momentos vacíos.** Un momento sin comidas muestra solo su fila de título con «+» (título en `textSecondary`); desaparece el texto «Sin comidas aún».
- **CA-8 Entrenos vacío.** Hoy sin ejercicios ya no pinta filas fantasma (`vistaPrevia` 0). Quien ya entrenaba antes ve el botón «Elegir una rutina» (icono `list`) que abre Rutinas; quien empieza sigue viendo «Ver planes en casa».
- **CA-9 Un solo aviso de IA.** `BotonIA` en forma fila acepta `detalleSinClave` (por defecto «Conecta la IA en Configuración»). `TarjetaPlanRepaso` pasa su detalle de siempre, así Estudio sin clave dice «Conecta la IA en Configuración» una sola vez. La fila sigue apagada y su toque sigue llevando a Configuración.

### Común
- **CA-10** Solo tokens; nada de hex ni números sueltos nuevos. `spec296SinCajasNuevas` en verde con los chips añadidos a la lista y su motivo.
- **CA-11** Test `__tests__/spec302Mezcla.test.js` que fija CA-1 a CA-9. Tests y snapshots que cambien a propósito se anotan en `tasks.md`. `npm run gate` en verde.

## Fuera de alcance (anotado para después)
Fotos de progreso con más presencia en Físico, color salvia en la gráfica de peso, acortar Inicio, opciones del alta como chips. Ian (pregunta 4 del grill-me): solo la mezcla esta noche; lo demás tras la próxima ronda de testers.
