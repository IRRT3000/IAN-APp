# Microanimaciones y pequeños detalles para IXN

Fecha: 2026-11-28. Alcance: investigación, sin cambios de código.

## Método y límites

Se hicieron 4 búsquedas web (Apple HIG Motion, Material 3 motion, Reanimated reduce motion, celebraciones de racha de Duolingo). No se abrieron páginas de Whoop, Oura, Strava, Linear, Things 3, Revolut ni Mobbin/Dribbble: no hay datos primarios de esas apps en este dossier. Las recomendaciones de duración, resorte y háptico de la sección 1 son criterio de diseño de quien investiga, basado en guías generales (HIG, M3) y práctica habitual; no son medidas de esas apps. Los valores están pensados para afinarse probando en dispositivo.

## Fuentes consultadas

| Fuente | Enlace | Qué aporta |
|---|---|---|
| Apple HIG, Motion | https://developer.apple.com/design/human-interface-guidelines/motion.md | Movimiento con propósito; minimizar con Reduce Motion; evitar movimiento periférico; permitir cancelar. Cita: «Don't add motion for the sake of adding motion.» |
| Apple, criterios de Reduced Motion (App Store Connect) | https://developer.apple.com/help/app-store-connect/manage-app-accessibility/reduced-motion-evaluation-criteria | Desactivar o cambiar animaciones de multieje, multivelocidad, giros y vórtices; detener movimiento continuo; alternativas: disolvencia, fundido de resaltado, cambio de color |
| Material 3 (resumen de terceros, no la página oficial) | https://camoa.github.io/dev-guides/css/css-craft/motion-design-tokens | Curva emphasized-decelerate cubic-bezier(0.05, 0.7, 0.1, 1), emphasized-accelerate (0.3, 0, 0.8, 0.15) |
| Material 3 en Compose (tercero) | https://skill-wiki.github.io/atom/android-compose/rule-motion-easing-tokens | Duraciones de Short1 (50 ms) a ExtraLong4 (1000 ms); entrar = decelerate, salir = accelerate |
| Reanimated, ReducedMotionConfig | https://docs.swmansion.com/react-native-reanimated/docs/components/ReducedMotionConfig | Modos System/Always/Never; por defecto desactiva animaciones con reduce motion; configuración global |
| Reanimated, useReducedMotion | https://unpkg.com/react-native-reanimated@4.3.0/src/hook/useReducedMotion.ts | Hook booleano para ramificar lógica por componente |
| Duolingo, diseño de hitos de racha | https://blog.duolingo.com/streak-milestone-design-animation | Animación base tras extender la racha y versión mayor en hitos |
| Duolingo, cómo la racha crea hábito | https://blog.duolingo.com/how-duolingo-streak-builds-habit | Contexto del diseño de la racha |
| Análisis de terceros sobre Duolingo | https://duolingo.deconstructoroffun.com/mechanics/streaks | Afirma que lo especial se reserva a hitos (7/30/100/365); es opinión del autor, no de Duolingo |

Nota: los valores de curvas M3 de dos fuentes de terceros discrepan en parte; verificar contra m3.material.io antes de fijarlos.

## 1. Las 18 microinteracciones de mayor impacto percibido

Convención de resorte (Reanimated `withSpring`): «suave» = damping 20, stiffness 200, mass 1 (sin rebote visible); «vivo» = damping 14, stiffness 220 (rebote leve). Duraciones con `withTiming` y `Easing.bezier`. Todo son valores iniciales a afinar.

| # | Microinteracción | Dónde en IXN | Duración / curva / resorte | Háptico | Riesgo de abuso |
|---|---|---|---|---|---|
| 1 | Botón con resorte al pulsar (escala 0.96 y vuelta) | Todos los botones y tarjetas pulsables | Press-in 80 ms lineal-out; release resorte vivo | Ninguno (solo `selection` en acciones clave) | Rebote exagerado en listas largas; mantener escala entre 0.96 y 0.98 |
| 2 | Números que cuentan (count-up) | Kcal/macros del día, peso, volumen total del entreno, racha | 500–700 ms, ease-out (decelerate); solo en la primera aparición o al cambiar el valor | Ninguno | Contar en cada render marea; usar dígitos tabulares para que no salten de ancho |
| 3 | Anillo/arco de progreso que se llena | Metas diarias (agua, kcal, estudio) | 800–1000 ms emphasized-decelerate; al cerrar el anillo, pulso de brillo 300 ms | `success` ligero al cerrar | Reanimar todos los anillos a la vez al abrir; escalonar 60–80 ms |
| 4 | Check de guardado (trazo que se dibuja + fundido) | Guardar serie, comida, peso, agua | 250–350 ms; el botón se transforma en check y vuelve a 1,2 s | `success` (notificación ligera) | Toast además del check: duplicar feedback |
| 5 | Confeti/chispas medidos | Solo hitos: fin de entreno, meta de la semana, récord personal | 800–1200 ms, 20–30 partículas, una vez | `success` fuerte | Celebrar cada acción lo vuelve invisible (argumento de terceros sobre Duolingo) |
| 6 | Celebración de racha semanal | Al cerrar el día que extiende la racha; versión mayor en hitos (4, 8, 12 semanas) | Llama o marca que escala 0.8 a 1 con resorte vivo, 600 ms; hito: 1,5 s | `success` + opcional sonido sutil | Mostrar pantalla completa cada día; bloquear el flujo |
| 7 | Swipe con háptico en el umbral | Borrar/editar serie o comida deslizando | Seguimiento 1:1 al dedo; al cruzar umbral, el icono escala 1,15 con resorte vivo; soltar fuera: vuelve con resorte suave | `selection` o `impactLight` al cruzar el umbral (una vez) | Dispararlo en cada frame; borrar sin deshacer |
| 8 | Skeleton con shimmer | Análisis nutricional con IA, carga de fotos del físico | Shimmer 1200 ms lineal infinito, amplitud baja; reemplazo con fundido 200 ms | Ninguno | Shimmer infinito consume UI thread y viola reduce motion; con reduce motion, bloque estático con opacidad |
| 9 | Pull-to-refresh con resorte | Inicio, historial | Resorte nativo; evitar personalizar mucho | `impactLight` al armar el umbral | Animación propia que pelea con el gesto del sistema |
| 10 | Estados vacíos con vida mínima | Sin entrenos, sin comidas, sin fotos | Entrada escalonada 300 ms; ilustración con flotación de 2–4 px y 3–4 s, o estática | Ninguno | Bucle continuo que distrae; apagar con reduce motion |
| 11 | Transición compartida (tarjeta a detalle) | Tarjeta de comida o ejercicio a su detalle | 300–400 ms emphasized; elemento compartido (foto o título) | Ninguno | Reanimated shared transitions pueden ser inestables; fallback a fundido (el HIG sugiere disolvencia) |
| 12 | Entrada escalonada de listas | Lista de series, comidas | 40–60 ms de retardo por elemento, máximo 6–8 elementos, 250 ms | Ninguno | Escalonar listas largas; animar al volver atrás (ya existe en tarjetas) |
| 13 | Stepper/contador con rodillo | Reps y peso en Live Mode al sumar/restar | Dígito entra desde abajo/arriba 150 ms; mantener pulsado acelera | `selection` por paso (limitar a 1 cada 60 ms) | Háptico continuo al mantener pulsado; fatiga |
| 14 | Temporizador de descanso | Descanso entre series en Live Mode | Anillo que se vacía lineal, número tabular; en los últimos 3 s, pulso suave; al acabar, resorte vivo | `impactMedium` al terminar, `selection` los últimos 3 s | Sonido y háptico a la vez sin opción de silencio |
| 15 | Barra de pestañas con indicador deslizante | Navegación inferior | Indicador con resorte suave 250–300 ms; icono con escala 1,1 | `selection` al cambiar | Rebotar el icono además del indicador |
| 16 | Hoja inferior (bottom sheet) con gesto y resorte | Añadir comida, elegir momento del día, ajustes | Resorte suave, arrastre con fondo que se oscurece en proporción | `impactLight` al llegar a un punto de anclaje | Cierre por gesto sin alternativa visible de botón |
| 17 | Chips/segmentados con fondo deslizante | Selector de momento del día, rango de fechas | Píldora de fondo se desplaza 220 ms resorte suave | `selection` | Animar el texto y el fondo a la vez |
| 18 | Cambio de valor con destello | Peso nuevo, récord, macro que sube | Color de acento al 20 % que se desvanece en 600 ms; flecha de delta | Ninguno | Colores de alerta (rojo/verde) que juzgan al usuario; usar acento neutro |

## 2. Detalles estáticos que elevan la calidad percibida

Estos puntos son criterio de diseño general (sin fuente primaria concreta en esta búsqueda). Se listan en orden de impacto estimado.

1. Números tabulares (`fontVariant: ['tabular-nums']` en React Native) en todo dato que cambie: kcal, peso, reps, temporizador, agua. Evita que el texto «tiemble» durante count-ups y temporizadores.
2. Jerarquía tipográfica con números grandes: cifra héroe de 40–56 pt en peso semibold/bold, unidad pequeña en gris tenue al lado, etiqueta en mayúsculas pequeñas con tracking leve. Pocos tamaños (4–5) y pesos (2–3).
3. Escala de espaciado de 4 pt aplicada sin excepciones; márgenes de pantalla constantes; más aire alrededor de las cifras héroe que alrededor del texto secundario.
4. Superficies en oscuro: en OLED las sombras casi no se ven. Sustituirlas por elevación por luminosidad (cada nivel un poco más claro) y un borde de 1 px con blanco al 6–10 % de opacidad; opcionalmente un degradado muy sutil o un brillo superior de 1 px en tarjetas héroe.
5. Radios consistentes y anidados: radio interior = radio exterior menos el padding. Una sola familia (p. ej. 12/16/24) y reservar el pastilla total para chips y botones.
6. Iconografía de un solo juego (misma grosor de trazo, mismo tamaño de rejilla, mismo estilo relleno o trazo), alineada ópticamente con el texto.
7. Color de acento escaso: un acento principal para progreso y acción primaria, grises neutros para el resto; contraste de texto secundario suficiente (WCAG AA) y no usar blanco puro #FFF para texto largo (mejor 90–92 %).
8. Estados completos: pulsado, deshabilitado, cargando y vacío para cada componente; el estado vacío bien escrito pesa mucho en la sensación de acabado.
9. Coherencia del sonido y háptico con el nivel de importancia (tres niveles: selección, confirmación, hito).

## 3. Reglas

### Presupuesto de movimiento

- Una sola cosa protagonista en movimiento por pantalla en un instante; el resto, en reposo o muy sutil.
- Tres niveles: micro (60–150 ms: pulsaciones y estados), estándar (200–350 ms: entradas, hojas, chips), énfasis (500–1000 ms: anillos, count-up, hitos). Por encima de 1 s solo para hitos.
- Las salidas son más rápidas que las entradas (aprox. 70 %), siguiendo la lógica de M3 (decelerate al entrar, accelerate al salir).
- Frecuencia: lo que ocurre muchas veces al día (guardar serie, sumar agua) debe ser rápido y discreto; lo raro (récord, racha) puede ser grande.
- Celebración grande como máximo 1 por sesión; si hay varios logros, encadenarlos en una sola pantalla.
- Nunca bloquear la entrada del usuario esperando una animación: permitir interrumpirla (el HIG recomienda poder cancelar el movimiento).

### Rendimiento en UI thread (Reanimated 4)

- Animar solo propiedades baratas: `transform` (scale, translate, rotate) y `opacity`; evitar animar `width`, `height`, márgenes o sombras en listas.
- Mantener valores compartidos (`useSharedValue`) y estilos con `useAnimatedStyle`; no leer ni escribir estado de React por frame. Las animaciones por frames no deberían pasar por el hilo JS.
- Count-up: usar `useAnimatedProps` sobre un `TextInput` no editable o `ReText`, no un `setState` por frame.
- Anillos: SVG con `strokeDashoffset` animado por props, o Skia si ya se usa; probar en un teléfono de gama media.
- Shimmer y bucles: pocos a la vez, cancelar al desmontar (`cancelAnimation`) y al salir de pantalla.
- Háptico: lanzarlo desde el hilo JS con `scheduleOnRN` (o `runOnJS` según versión) y solo en cambios de estado, no por frame. Verificar el nombre exacto de la API en la documentación de Reanimated 4/worklets de su versión.
- Listas: animaciones de entrada solo en los primeros elementos visibles; usar `FlatList` virtualizada y no animar elementos fuera de pantalla.
- Medir en dispositivo real y en build de release; el modo desarrollo falsea los fps.

### Accesibilidad (reduce motion)

- Reanimated: `ReducedMotionConfig` (modos System, Always, Never) aplica globalmente y por defecto desactiva animaciones con el ajuste del sistema activo; `useReducedMotion()` permite ramificar por componente. Fuentes arriba.
- Apple pide minimizar o eliminar animaciones con Reduce Motion y propone alternativas: disolvencia, fundido de resaltado o cambio de color. Es decir, no basta con quitar: sustituir por cambio instantáneo o fundido.
- Con reduce motion: sin parallax, sin escalas grandes, sin confeti ni giros, sin bucles; el count-up pasa a valor final; el anillo salta a su valor o hace fundido; el shimmer pasa a opacidad estática.
- Háptico y sonido son canales distintos: mantener un ajuste propio en la app (los hápticos no los cubre Reduce Motion).
- No transmitir información solo con animación o solo con color; el valor siempre debe estar en texto.

### Qué NO hacer

- No animar por animar (HIG, cita arriba).
- No usar rebotes largos ni overshoot grande en elementos pequeños o frecuentes.
- No poner animaciones infinitas visibles en pantallas de uso prolongado (Live Mode con el móvil en el gimnasio: consumen batería).
- No combinar háptico, sonido, confeti y toast para el mismo evento.
- No usar duraciones mayores de 400 ms en acciones repetidas.
- No animar la propiedad de layout de muchos elementos a la vez.
- No celebrar acciones triviales; no usar tonos punitivos al fallar una racha (lenguaje y color amables).

## 4. Diez mejoras priorizadas para IXN (impacto / esfuerzo)

Escala: impacto A/M/B, esfuerzo A/M/B. Se ordena por mejor relación.

| # | Mejora | Impacto | Esfuerzo | Notas |
|---|---|---|---|---|
| 1 | Resorte de pulsación unificado (componente `Pressable` propio con escala 0.97) en todas las tarjetas y botones | A | B | Un único componente; cambia el «tacto» de toda la app |
| 2 | `tabular-nums` global en datos numéricos + jerarquía de cifra héroe | A | B | Prerrequisito del count-up; solo estilo |
| 3 | Count-up de kcal, macros, peso y volumen del entreno (primera aparición y cambios) | A | M | Con `useAnimatedProps`; respeta reduce motion |
| 4 | Check de guardado animado con háptico `success` (serie, comida, agua, peso) | A | M | Sustituye o refuerza el feedback actual; evitar duplicar toast |
| 5 | Superficies Dark Luxury refinadas: borde 1 px blanco 6–10 %, elevación por luminosidad, brillo superior en tarjetas héroe | A | B | Cambio de tokens, cero lógica |
| 6 | Anillos de meta diaria con cierre brillante y escalonado (agua, kcal, estudio) | A | M | Un pulso al cerrar + háptico; escalonar 60–80 ms |
| 7 | Celebración de racha semanal graduada (normal vs. hito) y confeti solo en fin de entreno/récord | A | M | Una celebración por sesión como máximo |
| 8 | Stepper de reps/peso con háptico `selection` limitado y dígito rodante en Live Mode | M | M | Limitar a 1 háptico cada 60 ms |
| 9 | Skeleton para el análisis de IA (foto+descripción) con transición a resultado | M | M | Con reduce motion: bloque estático |
| 10 | Estados vacíos escritos y con entrada escalonada (sin entrenos, sin comidas, sin fotos) | M | B | Copy en español claro y un único CTA |

Siguientes candidatos (no en el top 10): swipe con háptico en el umbral, indicador deslizante en pestañas, chips segmentados con píldora móvil, transición compartida tarjeta a detalle (más riesgo técnico).

## Lagunas e incertidumbre

- No se verificó con fuentes primarias el comportamiento de Whoop, Oura, Apple Fitness, Strava, Linear, Things 3 ni Revolut; las tablas no atribuyen valores a esas apps.
- Los tiempos, resortes y hápticos recomendados son propuestas iniciales, sin medición propia ni estudio que los respalde.
- Las curvas M3 vienen de resúmenes de terceros que discrepan entre sí; falta contrastar con la página oficial.
- Duolingo: de la búsqueda solo se confirma el patrón de animación base más versión mayor en hitos (blog oficial); la tesis de que celebrar todo diluye el efecto es de un análisis de terceros.
- API exacta para llamar a háptico desde un worklet (`runOnJS` frente a `scheduleOnRN`) en Reanimated 4: comprobar en la versión instalada.
- Rendimiento real (fps, batería) sin medir en los dispositivos objetivo.
