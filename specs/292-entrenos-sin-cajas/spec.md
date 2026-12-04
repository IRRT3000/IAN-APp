# Spec 292: Entrenos sin cajas («Semana y lista»)

## Por qué
Plan «IXN sin cajas» (2026-12-03). Ian eligió para Entrenos la maqueta A «Semana y lista» (`/mnt/project-files/ixn-sin-cajas/entrenos-ab.png`, grill-me 19). Hoy Entrenos mete las cifras y la línea de la semana en una `Tarjeta`, pone dos botones secundarios con caja y un chip, y cada ejercicio es una tarjeta con borde, un botón «Ver progreso» con caja, un «⋯» con caja y las series como chips con fondo. El análisis de IA es un botón grande y su resultado otra tarjeta.

## Qué cambia (de arriba abajo)
1. **Cifra de la semana.** Donde hoy está la línea «⚡ 3 de 4 días esta semana» (mismas condiciones: hoy, la cuenta de la semana es «entreno» y ya cargó), `CifraHeroe` con los días entrenados de esta semana: «3» + «de 4 entrenos esta semana». Al llegar a la meta lleva check y salvia (`cumplida`). Debajo sigue «Entrenaste X de los últimos 14 días» como texto secundario.
2. **Cifras sin caja.** «Ejercicios / Series / Kilos movidos» (y Cardio) en columnas sin `Tarjeta`, sin fondo ni borde. El orden de Spec 142 se respeta: las cifras siguen antes del botón principal.
3. **Atajos de texto.** El botón principal no cambia. Debajo, una fila de tres atajos de texto con icono y sin caja: «Rutinas» (list), «Cardio» (clock) y «Catálogo» (search). Mismas etiquetas accesibles y mismas acciones que hoy. Con letra grande se apilan como hoy.
4. **Ejercicios en filas.** Cada ejercicio es una fila sin tarjeta (línea fina abajo): miniatura de 40, nombre (con «Récord» en texto salvia si toca), «Pecho · Mancuerna» y el resumen «4 series · máx 70 kg · volumen 2536 kg». El «⋯» queda a la derecha del nombre, como icono sin caja. Debajo, una línea de acciones de texto sin caja: «Ver progreso» y «Ver 4 series ⌄». Al abrir, las series van como líneas de texto («S1  12 × 60 kg @ 8»), sin chips con fondo. El cardio (`TarjetaCardio`) toma la misma forma de fila.
   - Decisión: la maqueta abría la fila entera al tocarla; para no esconder «Ver progreso» ni cambiar los nombres accesibles que ya usan las pruebas y los lectores de pantalla, las dos acciones quedan visibles como texto y el toque de la fila no hace nada nuevo.
5. **«Analizar mi sesión» en fila.** `BotonIA forma="fila"` con detalle «La IA revisa tus series y te dice qué subir». El resultado se pinta debajo sin `Tarjeta`: veredicto, puntos y «Próxima vez» con raya izquierda salvia en lugar de fondo. El esqueleto de carga, sin caja.
6. **Plan activo sin caja.** `TarjetaPlanActivo` pierde fondo, borde y radio; su contenido no cambia.
7. Lo demás se queda: `BannerHistorial`, `EstadoVacio`, `FranjaMetaCumplida` (celebración), `TarjetaResumenRutina` (va con el modo en vivo, Spec 297) y modales (Spec 295).

## Criterios de aceptación
- CA-1: hoy, con la cuenta en «entreno» y la motivación cargada, Entrenos muestra `CifraHeroe` (`testID="hero-entrenos"`) con `valor` = días entrenados de la semana, unidad «de {meta} entrenos esta semana», `cumplida` cuando la semana está cumplida y etiqueta accesible = el texto leído de `textoSemana`. No queda el icono `zap` ni la fila de texto de la semana. `linea-ventana-entrenos` sigue igual (texto y condiciones).
- CA-2: el bloque de cifras no usa `Tarjeta` ni fondo de caja; las etiquetas de `FilaMetricas` («Kilos movidos: 1300 kg», etc.) no cambian.
- CA-3: «Rutinas», «Cardio» y «Catálogo» son botones de texto con icono sin fondo ni borde (`Boton variante="fantasma"`), con 44 de alto mínimo y las etiquetas «Rutinas: abrir la lista», «Cardio: registrar» (o con fecha) y «Buscar en catálogo de ejercicios». Sigue habiendo un solo `Boton` primario.
- CA-4: `TarjetaEntrenamientoItem` y `TarjetaCardio` se pintan como filas sin `backgroundColor`, sin borde ni radio (solo `borderBottomWidth: StyleSheet.hairlineWidth`). «Ver progreso de X», «Más opciones de X», «Ver N series» / «Ocultar series» (con `aria-expanded`), «Editar X» y «Borrar X» conservan nombre y acción, y no tienen fondo ni borde (salvo `BotonBorrar`, que no se toca). Las series abiertas son texto sin fondo. «Récord» sin fondo de insignia, con su etiqueta «Nuevo récord personal».
- CA-5: `TarjetaAnalisisSesion` pinta `BotonIA forma="fila"` con `texto="Analizar mi sesión"`, `detalle` «La IA revisa tus series y te dice qué subir», misma etiqueta, `testID`, `ocupado` y `onPress`. El resultado y la carga no usan `Tarjeta`; «Próxima vez» usa `borderLeftWidth: borders.widthFocus` en `accent` sin fondo. Los `testID` del resultado no cambian.
- CA-6: `TarjetaPlanActivo` no tiene `backgroundColor`, borde ni radio; `testID="tarjeta-plan-activo"` y su contenido no cambian.
- CA-7: en lo tocado de `EntrenamientosView.jsx`, `TarjetaCardio.jsx`, `MenuOpcionesRegistro.jsx`, `TarjetaAnalisisSesion.jsx` y `TarjetaPlanActivo.jsx` no hay hex ni números sueltos en estilos (los `size` de Feather se aceptan).
- CA-8: los tests que fijaban la estructura vieja se actualizan a propósito (lista en `tasks.md`). `npm run gate` en verde.

## Fuera de alcance
- Modo en vivo y `TarjetaResumenRutina` (Spec 297), modales (Spec 295), `BannerHistorial` y `EstadoVacio` (Spec 295/296), `FranjaMetaCumplida`.
- Cambiar la lógica de la meta semanal o del análisis.
