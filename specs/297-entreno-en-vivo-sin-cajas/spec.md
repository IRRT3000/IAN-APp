# Spec 297: Entreno en vivo sin cajas («Tabla limpia»)

## Por qué
Plan «IXN sin cajas» (2026-12-03). Ian eligió para el modo en vivo la maqueta A «Tabla limpia» (`/mnt/project-files/ixn-sin-cajas/live-ab.png`, grill-me 20). Hoy `LiveModeModal` apila una tarjeta del ejercicio con insignias, una tabla en caja con campos en caja, filas hechas con fondo salvia, «La última vez» en otra tarjeta con botones de píldora, chips de descanso con caja y «Agregar serie» como botón con caja.

## Qué cambia
1. **Cabecera.** La píldora «En curso» pasa a texto con su punto, sin fondo ni borde. La X y la calculadora no cambian.
2. **Ejercicio sin tarjeta.** «Pecho · Mancuerna» como una línea de texto pequeño encima del nombre (sin insignias en caja). El nombre, la línea de rutina, la fecha y los extras (nota, «Cómo se hace», «Saltar ejercicio») siguen igual, sin caja alrededor.
3. **Tabla limpia.** La tabla de series sin fondo, borde ni radio. Cada fila con una línea fina abajo. La fila hecha ya no lleva fondo salvia: lo marca el círculo salvia con check (como hoy).
4. **Campos con raya.** Los campos de peso y reps pierden la caja: sin fondo, sin borde completo ni radio, con una raya inferior de 2 px (`borderControl`). Con foco, la raya pasa a `accent`. Con error, la raya en `danger` sin fondo rojo. Número igual de grande (Barlow).
   - Decisión: el círculo con el número sigue a la izquierda (la maqueta lo ponía a la derecha). Así no cambia dónde se toca para marcar la serie ni su prueba de contraste.
5. **«La última vez» como texto.** `TarjetaUltimaSesion` sin tarjeta: raya izquierda de 2 px (`borderStrong`) y el texto igual. «Usar objetivo» y «Repetir» pasan a botones de texto con icono, sin píldora ni fondo, 44 de alto.
6. **Aviso de sugerencia.** `AvisoSugerencia` sin caja de fondo: raya izquierda igual que «La última vez».
7. **Descanso como pestañas de texto.** Las opciones de descanso sin fondo ni borde: la elegida en `textPrimary` con raya salvia de 2 px abajo, las demás en `textSecondary`. Mismo `radiogroup`, roles y nombres, 44 de alto.
8. **«Agregar serie» como texto.** Sin fondo ni borde, con icono «+», 48 de alto. «Terminar y guardar ejercicio» no cambia.
9. Lo demás se queda: la franja de descanso, la barra del teclado, `AvisoError` y las hojas (calculadora, opciones de serie, cómo se hace).

## Criterios de aceptación
- CA-1: `badgeLiveMode` no tiene `backgroundColor` ni borde; el texto «En curso»/«Editando» y el punto siguen.
- CA-2: `tarjetaEjercicioActivo`, `badgeGrupo` y `badgeImplemento` no tienen `backgroundColor`, borde ni radio; grupo e implemento se leen como «{grupo} · {implemento}» en un solo `Text`. El texto de la rutina no cambia («Empuje · Ejercicio 1 de 5 · Después: Press inclinado»).
- CA-3: `tablaSeries` y `filaSerieHecha` no tienen `backgroundColor`, borde completo ni radio; `filaSerie` lleva `borderBottomWidth: StyleSheet.hairlineWidth`. El círculo de la serie (`circuloSerieCasilla` con `borders.widthFocus` y `borderControl`, `circuloSerieHecha` en `accent`) no cambia, ni su rol `checkbox` y nombre.
- CA-4: `inputSerie` no tiene `backgroundColor`, `borderRadius` ni `borderWidth` completo; lleva `borderBottomWidth: borders.widthFocus` y `borderBottomColor: borderControl`. El campo con foco usa `borderBottomColor: accent`; el inválido `danger` sin fondo. Tamaño de letra, `minHeight`, `placeholder` y etiquetas no cambian.
- CA-5: `TarjetaUltimaSesion` y `AvisoSugerencia` no tienen `backgroundColor`, borde completo ni radio; llevan `borderLeftWidth: borders.widthFocus`. «Usar objetivo» y «Repetir» no tienen fondo ni borde, tienen 44 de alto mínimo y conservan nombre y acción.
- CA-6: las opciones de descanso no tienen `backgroundColor`, borde completo ni radio; la activa lleva indicador de 2 px en `accent` y texto `textPrimary`. Siguen `radiogroup`, `radio`, `aria-checked` (o el estado que ya usan) y nombres.
- CA-7: «Agregar serie» no tiene `backgroundColor` ni borde, `minHeight` ≥ 48 y sin `height`; nombre y acción iguales.
- CA-8: sin hex, `rgba(` ni números sueltos nuevos en los estilos tocados de `LiveModeModal.jsx`, `TarjetaUltimaSesion.jsx` y `AvisoSugerencia.jsx`. Los tests que fijaban lo viejo se actualizan a propósito (lista en `tasks.md`). `npm run gate` en verde.

## Fuera de alcance
- Mover el círculo a la derecha, pasos con − y + o la vista «serie a serie» (maqueta B).
- `FranjaDescanso`, la barra del teclado, `AvisoError`, las hojas y `TarjetaResumenRutina` (Spec 295).
