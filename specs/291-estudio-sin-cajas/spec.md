# Spec 291: Estudio sin cajas («Diario»)

## Por qué
Plan «IXN sin cajas» (2026-12-03). Ian eligió para Estudio la maqueta A «Diario» (`/mnt/project-files/ixn-sin-cajas/estudio-ab.png`). Grill-me, decisión 10: la cifra principal son los minutos de hoy con su meta. Hoy Estudio apila chips en caja, una línea suelta «Meta diaria: 60 min», tarjetas de sesión con insignias de colores, «Estadísticas» con cajas dentro de la caja, y dos tarjetas de IA con cajas de aviso dentro.

## Qué cambia (de arriba abajo)
1. **Cifra del día.** Bajo la tira de semana (solo sin materia filtrada), `CifraHeroe` con los minutos del día elegido: «65» + «min hoy» (o «min el 26 nov» en otro día). Al llegar a la meta lleva check y salvia (`cumplida`). Debajo, «de 60 min» y un botón de texto «Cambiar» (abre la hoja de meta de hoy), y una barra fina (`BarraProgreso`: blanco cálido, salvia al cumplir). Sustituye a la línea «Meta diaria: N min · Cambiar».
2. **Materias como pestañas de texto.** «Todas», cada materia y «Materias ›» pasan a texto sin fondo ni borde: el elegido en `textPrimary` con raya salvia de 2 px; el resto en `textSecondary`. Sin punto de categoría ni icono de rejilla. Roles y etiquetas iguales.
3. **Sesiones en filas.** Sección «Sesiones de hoy» («Sesiones del 26 nov» en otro día; «Sesiones» con materia filtrada). Cada sesión es una fila: «Inglés · Tema 1», debajo «Personal · No tanto» (con materia filtrada, la fecha delante), y a la derecha «65 min ›». Sin tarjeta, sin insignias de colores; separador fino.
4. **«Con IA» en filas.** Sección «Con IA» con dos filas: «Resumen de hoy» y «Plan de repaso», cada una con el destello de IA, una línea de estado debajo y chevron. Los estados de hoy no cambian, solo su forma: sin clave («Conecta la IA en Configuración» y lleva a Configuración), sin datos (el motivo de hoy), ocupado («Analizando…» / «Armando el plan…»), listo («Analiza tu día de estudio» / «Qué repasar según tus últimos 14 días»). Esto se hace con una forma nueva de `BotonIA` (`forma="fila"`) que reutiliza toda su lógica.
   - Si ya hay resumen del día, debajo de la fila va el resultado de hoy sin la caja exterior ni la caja del icono; sus bloques internos con fondo (temas por repasar, sugerencia, detalle desplegado) pasan a texto con raya izquierda.
   - Si hay plan de repaso, sus puntos van debajo de su fila como texto, sin `Tarjeta`.
5. **Estadísticas sin cajas.** Sección «Estadísticas»: «Esta semana» y «Media semanal» en dos columnas sin fondo; la gráfica de 8 semanas igual. Sección aparte «Últimos 30 días»: una fila por materia con su tiempo (sin barras), «y N materias más» igual.
6. Lo demás se queda: barra fija «Nueva sesión» + «Cronómetro», `BannerHistorial`, estado vacío y modales (Spec 295).

## Criterios de aceptación
- CA-1: sin materia filtrada y con datos cargados, Estudio muestra `CifraHeroe` (`testID="hero-estudio"`) con la suma de minutos de las sesiones del día elegido (función pura `minutosDelDia(sesiones, fecha)` en `src/utils/metaEstudio.js`), unidad «min hoy» o «min el {fecha corta}», `cumplida` cuando minutos ≥ meta, el texto «de {meta} min» y un botón «Cambiar» con etiqueta «Cambiar meta diaria de estudio» que abre `HojaMetaEstudio`. Hay una `BarraProgreso` con `valor` = minutos y `meta` = meta. El bloque conserva `testID="fila-meta-estudio"` y va dentro de `lista-estudio`. No queda el texto «Meta diaria:».
- CA-2: las pestañas de materia no tienen `backgroundColor` ni `borderWidth`; la elegida tiene un indicador de 2 px (`borders.widthFocus`) en `accent` y texto `textPrimary`; conservan `tab`, `aria-selected`, `Filtrar por …` y 44 de alto mínimo. «Materias» sigue siendo `button` «Abrir gestión de materias».
- CA-3: `TarjetaSesionEstudio` se pinta como fila sin `backgroundColor` ni borde (solo línea inferior fina), con título «{materia} · {tema}», detalle «{categoría} · {comprensión}» (y la fecha primero si `mostrarFecha`), y «{min} min» con chevron. Mismo rol, misma etiqueta accesible y mismo `onPress`. Sin colores de `escalaComprension` en esta fila.
- CA-4: `BotonIA` acepta `forma="fila"`: pinta una fila (rol button, alto ≥ 48, icono de IA, título = `texto`, detalle según el estado, chevron) y conserva el comportamiento de cada estado (sin clave → `onIrAConfiguracion`/aviso; `motivoNoDisponible` → su aviso; `ocupado` → no llama y anuncia `aria-busy`; doble toque protegido). Sin `forma`, nada cambia.
- CA-5: el resumen de hoy (sin resultado) y el plan de repaso se pintan bajo una sección «Con IA» como `BotonIA forma="fila"`, sin `Tarjeta`, sin la caja del icono y sin cajas de aviso. El resultado del resumen y los puntos del plan, si existen, se pintan debajo sin caja exterior.
- CA-6: `EstadisticasEstudioCard` no tiene caja exterior ni cajas en las cifras; «Últimos 30 días» se pinta en filas nombre + tiempo sin barras. Las etiquetas accesibles de las cifras, de la gráfica y de cada materia no cambian.
- CA-7: `EstudioView.jsx`, `TarjetaSesionEstudio.jsx`, `EstadisticasEstudioCard.jsx`, `estudio/TarjetaPlanRepaso.jsx` y la parte «sin resultado» de `ResumenEstudioCard.jsx` no usan `Tarjeta` ni fondos de caja (`surface`, `surfaceElevated` como `backgroundColor`) salvo la barra fija; sin hex ni números sueltos en estilos (los `size` de Feather se aceptan).
- CA-8: los tests que fijaban la estructura o los textos viejos se actualizan a propósito (lista en `tasks.md`). `npm run gate` en verde.

## Fuera de alcance
- Funciones nuevas de IA (la frase diaria de la maqueta B no se hace).
- Modales de sesión, detalle, materias, meta y cronómetro (Spec 295).
- `BannerHistorial` y `EstadoVacio` (son piezas comunes: Spec 295/296).
