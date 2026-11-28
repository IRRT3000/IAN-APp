# Spec 037: sistema de diseño v2 de IXN

> Documento de diseño de `subagente-ui` (2026-11-28), a partir de `investigacion.md`, `investigacion-referencias.md`, `tokens.js` v1 y las capturas de `capturas/antes/`. Es el contrato visual de las fases 038–043. El engranaje gris arriba a la izquierda de las capturas es el botón de herramientas de Expo Go, no de la app.

## 1. Dirección visual
1. Negro OLED puro de fondo, tarjetas de carbón separadas por un borde de 1 px y nunca por sombras. Lo que da el lujo es el espacio y la tipografía, no el adorno.
2. Cada pantalla se lee igual: título grande, una franja de métricas con números grandes y tabulares, una sola acción principal y luego la lista.
3. Todo es escala de grises. El único color, el verde «meta cumplida», aparece solo cuando algo llega al 100 %.
4. Hay menos cajas: nada de tarjetas dentro de tarjetas. Las secciones se separan con un encabezado de sección y espacio.
5. Los textos dicen la tarea y no venden: «Registrar comida», no «Ojo Nutricional Multimodal».

## 2. Tokens v2 (`src/theme/tokens.js`)
Los nombres v1 se conservan. Se cambian valores y se añaden claves nuevas, sin renombrar ninguna.

### 2.1 Colores
| Token | Hex | Uso |
|---|---|---|
| canvas | `#000000` (antes `#0A0A0A`) | Fondo de pantalla y de la barra de pestañas |
| surface | `#121212` | Tarjeta estándar |
| surfaceElevated | `#1C1C1E` | Campos, chips inactivos, celdas, hojas modales |
| surfaceInteractive | `#222222` (sin cambio) | Fondo al pulsar e indicador de pestaña activa. Se queda en v1 porque `textMuted` sobre `#262626` daba 4.4:1 (revisión del plan 038) |
| borderSubtle | `#1A1A1A` | Divisores dentro de una tarjeta |
| borderDefault | `#262626` | Borde de tarjetas, campos y barra |
| borderStrong | `#3A3A3A` | Botón secundario y chip inactivo |
| borderFocus | `#FFFFFF` | Anillo de foco |
| textPrimary | `#FFFFFF` | Títulos, valores y texto principal |
| textSecondary | `#AEAEB2` (antes `#8E8E93`) | Subtítulos, unidades y descripciones |
| textMuted | `#898989` | Etiquetas en mayúsculas, valores anteriores, pestaña inactiva. AA solo sobre canvas, surface y surfaceElevated |
| textInverse | `#000000` | Texto sobre relleno blanco o verde |
| accentWhite | `#FFFFFF` | Botón primario, chip activo, barra de progreso en curso |
| accentDisabled | `#262626` | Botón deshabilitado |
| **accent** (nuevo) | `#4ADE80` | Solo «meta cumplida»: barra al 100 %, punto de semana con meta alcanzada, check de meta |
| **accentSubtle** (nuevo) | `#0F2A1A` | Fondo de la etiqueta «Meta cumplida» |
| danger / dangerBg | `#FF453A` / `#2C1515` | Solo errores y borrar |
| **trackProgress** (nuevo) | `#262626` | Pista vacía de las barras |
| **scrim** (nuevo) | `rgba(0,0,0,0.72)` | Fondo detrás de modales |
| badgeBg / badgeText | `#FFFFFF` / `#000000` | Contador de la barra |
| heatmap.* | igual que v1, `level0.bg` pasa a `#121212` | Mapa de calor |

Contrastes (WCAG): accent sobre `#121212` 10.6:1 y sobre `#1C1C1E` 9.8:1; `#000` sobre accent 12:1; `#898989` sobre `#1C1C1E` 4.9:1 pero sobre `#262626` 4.4:1 (no cumple, de ahí la regla); danger sobre `#121212` 5.5:1; `#AEAEB2` más de 7:1. Si `#000` puro deja estela al hacer scroll en un AMOLED real, la vuelta atrás es `canvas: '#0A0A0A'`.

### 2.2 Tipografía
Fuente del sistema. Las métricas llevan `fontVariant: ['tabular-nums']`. Los estilos no fijan `color`.

| Token | fontSize / lineHeight | weight | letterSpacing | Uso |
|---|---|---|---|---|
| display | 34 / 40 | 800 | -0.6 | Saludo de Inicio |
| title1 | 28 / 36 | 700 | -0.4 | Título de pestaña |
| title2 | 22 / 28 | 700 | -0.3 | Título de hoja, modal y Live Mode |
| headline | 17 / 24 | 600 | -0.2 | Nombre de ejercicio o comida, título de tarjeta |
| body | 16 / 24 | 400 | 0 | Texto corrido y campos |
| callout | 14 / 20 | 500 | 0 | Botones pequeños, subtítulos, filas secundarias |
| caption | 12 / 16 | 500 | 0.1 | Notas y fechas en listas |
| label | 11 / 16 | 600 | 0.8, mayúsculas | Etiquetas de métrica y sección |
| metricXL | 48 / 52 | 700 | -1.0, tabular | Calorías de hoy, temporizador |
| metricL | 34 / 40 | 700 | -0.6, tabular | Peso y reps en Live Mode, peso corporal |
| metricM | 22 / 28 | 700 | -0.3, tabular | Métricas en FilaMetricas |

Alias v1: `hero` = display, `title` = headline, `subtitle` = callout, `labelCategory` = label, `metricValue` = metricM, `metricLabel` = label (los alias conservan su `color` v1 para no romper a quien los usa con spread). Mínimo 11 px. Con letra al 130 %, metricXL no va en contenedores de altura fija y FilaMetricas pasa a 2 columnas si `fontScale > 1.2`. Pestañas, tira semanal y badges usan `maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}`.

### 2.3 Espaciado (4 pt)
`xs 4 · sm 8 · ms 12 (nuevo) · md 16 · lg 24 · xl 32 · xxl 48`.

### 2.4 Radios (unificados)
xs 4 (barras, puntos) · sm 8 (badges, celdas de la tira) · md 12 (botones, campos, chips) · lg 16 (tarjetas) · bar 24 (bordes superiores de hojas) · pill 9999.

### 2.5 Bordes y elevación
- `borders: { width: 1, widthFocus: 2 }`. Sin `hairlineWidth` (desaparece en web).
- En OLED la elevación es luminosidad más borde, nunca sombra. Nivel 0: canvas. Nivel 1: surface con borderDefault. Nivel 2: surfaceElevated con borderDefault.
- Fuera `shadow*` y `elevation`.

### 2.6 Táctil
`minSize 44`, `androidMinSize 48`, `ctaHeight 52`, `iconButtonSize 44`, `minHeight 48`, `barHeight 56`. Lo visual por debajo de 44 lleva `hitSlop` hasta 44.

### 2.7 Layout (nuevo `layout`)
`screenMargin 20`, `cardGap 12`, `sectionGap 32`, `cardPadding 16`, `bottomBarClearance 80` (único token para el hueco de la barra: `paddingBottom: bottomBarClearance + insets.bottom`). `safeArea.bottomBarClearanceOffset` queda como alias.

## 3. Componentes base (`src/components/base/`)
Todos usan `Text` de `./Texto`, `Pressable` con estilo según `pressed`, `accessibilityRole` y `accessibilityLabel`, y estado con `aria-*`. Pulsado: opacidad 0.72 o fondo de pulsado; con movimiento, escala 0.97.

- **EncabezadoPantalla** `{ titulo, subtitulo?, accion?: { icono, etiqueta, onPress }, grande? }`: `paddingTop: insets.top + 12`, `paddingHorizontal: screenMargin`, `paddingBottom: 16`, fila alineada abajo. Título title1 (display si `grande`), rol header, 2 líneas máx. Subtítulo callout textSecondary con fecha legible, nunca ISO. Acción: botón icono 44×44, `radii.md`, surfaceElevated con borde, Feather 20.
- **Tarjeta** `{ variante: 'base' | 'plana' | 'destacada', onPress?, children, style? }`: base = surface, borde borderDefault, `radii.lg`, padding 16; plana = sin caja; destacada = borde borderStrong (una por pantalla). Con `onPress`: rol button y fondo surfaceElevated al pulsar.
- **EncabezadoSeccion** `{ etiqueta, accion?: { texto, onPress } }`: fila `minHeight 44`, `marginBottom 8`; etiqueta label textMuted rol header; acción enlace callout 600 con hitSlop, rol link.
- **Metrica** `{ valor, unidad?, etiqueta, tamano: 'XL' | 'L' | 'M', alineacion?, cumplida? }`: etiqueta label arriba, valor + unidad (callout textSecondary) en fila base. Si `cumplida`, check 14 en accent y «Meta cumplida» en caption accent. Un solo nodo accesible.
- **FilaMetricas** `{ items, conDivisores? }`: fila `gap 12`, celdas `flex 1`, divisores de 1 px borderSubtle; con `fontScale > 1.2` envuelve al 50 % sin divisores.
- **Boton** `{ variante: 'primario' | 'secundario' | 'fantasma' | 'peligro', tamano: 'grande' | 'mediano' | 'pequeno', icono?, texto, onPress, deshabilitado?, anchoCompleto? }`: alturas 52/44/36 (+hitSlop), padding 20/16/12, `radii.md`, icono 18/16/16 con gap 8. Primario blanco con texto negro (pulsado `#E5E5E5`); secundario surfaceElevated con borde borderStrong; fantasma transparente; peligro dangerBg con texto danger; deshabilitado accentDisabled + textMuted + `aria-disabled`. Un solo primario por pantalla.
- **Chip** `{ etiqueta, seleccionado, onPress, icono?, rol: 'radio' | 'checkbox' }`: 36 visual + hitSlop, padding 14, `radii.md`, callout 600. Inactivo surfaceElevated, borde borderStrong, texto textSecondary; activo blanco con texto negro. `aria-checked`. Grupo con rol radiogroup.
- **EstadoVacio** `{ icono, frase, boton? }`: sin caja, centrado, `paddingVertical 32`; icono 28 textMuted en círculo 56 surfaceElevated; frase body textSecondary `maxWidth 280`; botón secundario mediano opcional.
- **BannerHistorial** `{ fecha, onVolverHoy }`: fila surfaceElevated con borde, `radii.md`, padding 12, `minHeight 48`; icono `clock`, «Viendo el sábado 22 de noviembre», botón fantasma pequeño «Volver a hoy».
- **BarraProgreso** `{ valor, meta, etiquetaAccesible, altura = 6 }`: pista trackProgress, relleno blanco en curso y accent al llegar a la meta. Rol progressbar con `aria-valuemin/max/now`. El anillo se omite (sin SVG es frágil).
- **TiraSemana** (rediseño de `SelectorSemanal`, mismas props): 7 celdas `flex 1`, gap 4, sin tarjeta; celda de 56 con inicial (label textMuted) y número (headline tabular). Sin «22/11» ni «HOY». Punto de actividad 4×4 textSecondary. Seleccionado blanco con texto negro; hoy sin seleccionar con borde borderStrong. Mantiene radio, `aria-checked` y `etiquetaDiaSelector`.

## 4. Barra de pestañas v2
Anclada a lo ancho (no flotante): absoluta abajo, fondo canvas, borde superior borderDefault, `paddingBottom: max(insets.bottom, 8)`, área útil 56. Pestaña `flex 1`; icono Feather 22 dentro de un indicador 56×32 `radii.pill`; etiqueta 11/16 600 sin mayúsculas, escala compacta. Activa: indicador surfaceInteractive, icono y texto textPrimary 700. Inactiva: textMuted. Badge 16 de alto, blanco con texto negro 11 tabular, borde 2 canvas, «9+» desde 10. Mantiene rol tab, `aria-selected`, tablist y se oculta en Live Mode.

## 5. Layout por pantalla
Patrón común: EncabezadoPantalla, TiraSemana si hay historial, BannerHistorial si el día no es hoy, una Tarjeta resumen, la acción principal y la lista.

- **Inicio:** saludo display «Hola, {nombre}» con fecha y acción Configuración (fuera «En espera» y el eslogan). Tarjeta «Hoy» con tres métricas del mismo periodo y su barra: Entreno (ejercicios o «Descanso»), Calorías (800 / 2800), Estudio (minutos). Botón primario según el estado del día. Tarjeta «Esta semana» (fusiona motivación: días frente a meta, racha, puntos, «Cambiar meta»). Sección del mes con «Ver año» (un solo enlace). Sin perfil: tarjeta «Completa tu perfil» en lugar de datos inventados. Fuera «Acceso rápido».
- **Entrenos:** encabezado con acción buscar, TiraSemana, resumen (ejercicios, series, volumen; semana y racha en una línea), primario «Empezar ejercicio», sección «Hoy» con tarjetas por ejercicio. El cambio kg/lb sale de la cabecera. Vacío: «Aún no hay ejercicios hoy.» sin botón.
- **Live Mode:** cabecera compacta (cerrar, nombre en title2, conversor). Filas de serie amplias con campos en metricL, valor anterior en gris (Spec 036). Barra inferior con descanso y «Terminar ejercicio».
- **Nutrición:** encabezado con acción meta, TiraSemana, resumen con calorías metricXL y barra, macros con barras finas y nota de estimación, chips de tipo, primario «Foto de la comida» y secundarios Galería y Manual (sin clave: Manual pasa a primario y se avisa), lista «Hoy». Fuera «Nutrición Editorial», «Calibrado IA» y la fecha ISO.
- **Físico:** encabezado con acción perfil (único acceso), TiraSemana, tarjeta Peso con valor metricL, rangos y gráfica, primario «Nuevo chequeo con fotos», lista «Hoy» sin contador duplicado.
- **Estudio:** encabezado con acción materias, TiraSemana y chips de materia, resumen (hoy, semana, racha), lista de sesiones, resumen con IA al final y oculto sin sesiones, primario «Nueva sesión» fijo sobre la barra. La paleta propia de las tarjetas de estudio pasa a tokens.
- **Configuración y onboarding:** Configuración como pantalla completa con secciones y filas de 52; onboarding con una pregunta por pantalla y pasos en barras de 4. El mapa de calor anual gana un «Atrás».

## 6. Movimiento
Todo pasa por `usePreferenciaMovimiento`; con movimiento reducido solo quedan cambios de opacidad cortos o nada.
1. Presión: escala 0.97 con resorte crítico sin rebote. Háptico de selección solo en chips, pestañas y tira.
2. Entrada de tarjetas: la primera vez que se monta una pestaña en la sesión, opacidad 0→1 y 8 pt hacia arriba (220 ms), escalonado 40 ms hasta 4 tarjetas.
3. Cambio de pestaña: el indicador pasa de opacidad y escala 0.9 a 1 en 160 ms, sin pastilla deslizante.
4. Meta cumplida: blanco a accent en 300 ms y háptico de éxito una vez por día y meta.

## Impacto
Cambian los snapshots de caracterización (onboarding y cambio físico) y el de humo: se regeneran justificando el diff con este documento. Deben seguir pasando el test de táctiles con nombre y rol y `tamanoTexto.test.js`. Toda acción por gesto conserva su alternativa accesible.
