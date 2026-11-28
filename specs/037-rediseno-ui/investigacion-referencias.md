# Investigación de referencias UI para el rediseño de IXN (Spec 037)

Fecha de consulta: 2026-11-27. Documento de recopilación, sin opinión de diseño salvo la sección final.

## Pregunta

Qué patrones de interfaz usan las apps líderes de fitness, fuerza, nutrición y hábitos en navegación, pantalla de hoy, registro de fuerza, nutrición, gráficos, estados vacíos/onboarding/hápticos y tipografía, para rediseñar IXN (Expo/React Native, local-first, español, oscuro OLED monocromo, 5 secciones: Inicio, Entrenos, Nutrición, Físico, Estudio).

## Método y límites

Se hicieron 7 búsquedas web (modo estándar) y se leyeron los resúmenes devueltos. No se abrieron las páginas completas ni se accedió a Mobbin, Screenlane, Pageflows ni Dribbble (no se intentó por ahorro de créditos). No se vio ninguna captura de pantalla directamente.

Convención de etiquetas en cada patrón:
- **[Fuente]**: dato respaldado por una fuente enlazada, con su fecha cuando se conoce.
- **[Conocimiento general]**: práctica habitual de la industria que NO se pudo verificar en esta sesión. Debe contrastarse con capturas reales antes de decidir.

No se obtuvieron cifras de vistas, likes ni comentarios: no aplican a este tipo de fuentes (páginas de producto, ayuda y artículos).

## Tabla de fuentes consultadas

| Título | Enlace | Fecha | Números/datos | Por qué es relevante |
|---|---|---|---|---|
| Hevy, ayuda: Track Exercises and Performance | https://help.hevyapp.com/hc/en-us/articles/36011896355479 | s/f | Columna PREVIOUS solo en entreno en vivo; vacía si no hay historial | Patrón «anterior en gris» |
| Hevy, Workout Rest Timer | https://www.hevyapp.com/features/workout-rest-timer/ | s/f | Descanso por ejercicio, 5 s a 5 min, pasos de 15 s | Temporizador de descanso |
| Hevy, Live Activity | https://www.hevyapp.com/features/live-activity/ | s/f | Temporizador en pantalla bloqueada tras marcar serie | Descanso fuera de la app |
| Hevy, Workout settings | https://www.hevyapp.com/features/workout-settings/ | s/f | Columna RPE opcional por ajustes | Columnas configurables |
| Reseña Android Authority sobre Hevy | https://cellphoneplans.androidauthority.com/CellPhones/Guides/hevy-app-review | s/f | Repetir serie = 1 toque; editar = 2 | Coste de interacción por serie |
| Strong en App Store (varios países) | https://apps.apple.com/gb/app/id464254577 | s/f | Cuenta atrás de descanso automática; novedad «marcar completa/incompleta» | Registro de series |
| TechRadar, reseña Fitbod | https://www.techradar.com/health-fitness/fitbod-app-review | s/f | Diseño 5/5; pestaña Recovery siempre abajo; marcar serie desde el reloj | Navegación y rapidez |
| Whoop, nueva pantalla de inicio | https://www.whoop.com/us/en/thelocker/the-all-new-whoop-home-screen/ | s/f | Tres diales arriba: Sleep, Recovery, Strain | Jerarquía de Inicio |
| Desglose de diseño Whoop (925 Studios) | https://www.925studios.co/blog/whoop-design-breakdown | s/f | Interfaz casi negra; verde para recuperación; paleta estrecha | Uso de acento sobre negro |
| The5krunner, demanda Whoop vs Bevel | https://the5krunner.com/2026/04/04/whoop-sues-bevel/ | 2026-04-04 | Bevel usa 3 círculos (strain, recovery, sleep); Whoop en oscuro, Bevel claro por defecto | Patrón de 3 anillos; atención a similitud legal |
| TechRadar, Bevel vs Whoop | https://www.techradar.com/health-fitness/fitness-apps/i-tried-the-app-whoop-just-sued-and-itd-be-a-real-shame-if-it-lost-the-battle | 2026 | Apps parecidas a la vista, distintas en uso | Riesgo de copiar demasiado |
| MacroFactor, nuevo registro de comida | https://macrofactor.com/new-food-logger/ | s/f | Declara 1,5x menos pasos que MyFitnessPal (dato del propio fabricante) | Velocidad de registro |
| MacroFactor, Favorite Foods | https://macrofactor.com/favorite-foods/ | s/f | Barra de favoritos sobre resultados de búsqueda; reordenable | Favoritos/recientes |
| MacroFactor, ayuda: cómo registrar comida | https://help.macrofactorapp.com/en/articles/215-how-to-log-food-in-macrofactor | s/f | Quick add: energía, proteína, grasa, carbohidratos, alcohol | Añadir rápido manual |
| Nutrola, tabla comparativa 2026 | https://nutrola.app/en/blog/food-tracking-app-comparison-chart-2026 | 2026 | Quick add en MacroFactor, MFP (premium), Cronometer, Lose It; contradice a MacroFactor en velocidad | Contraste de fuentes con interés comercial |
| BGR, rediseño Gentler Streak | https://bgr.com/tech/gentler-streak-gets-a-major-redesign-focused-on-your-wellbeing/ | 2025 | De 4 a 3 pestañas; «Streak» bajo el «Activity Path» | Reducción de pestañas |
| 9to5Mac, Gentler Streak For You | https://9to5mac.com/2025/03/18/gentler-streak-update-health/ | 2025-03-18 | Pestaña For You une racha y salud | Pantalla de hoy fusionada |
| MacStories, Streaks 6 | https://www.macstories.net/reviews/streaks-6-brings-habit-tracking-to-your-home-screen-with-extensively-customizable-widgets/ | s/f | Widgets como función estrella | Widgets/hábitos |
| MacStories, Streaks 3 | https://www.macstories.net/reviews/streaks-3-review/ | s/f | Premio Apple Design 2016; sencillez como principio | Hábitos minimalistas |
| App Store Streaks | https://apps.apple.com/us/app/streaks/id963034692 | s/f | Hasta 12 tareas diarias | Límite de hábitos visibles |
| Apple HIG, Tab bars | https://developer.apple.com/design/human-interface-guidelines/tab-bars.md | vigente | Mínimo número de pestañas | Norma primaria de navegación |
| Apple HIG, Tab views | https://developer.apple.com/design/human-interface-guidelines/tab-views.md | vigente | Evitar más de 6 pestañas; si son personalizables, 5 o menos por defecto; evitar «More» | Límite de pestañas |
| Apple HIG, Typography | https://developer.apple.com/design/human-interface-guidelines/typography.md | vigente (Dynamic Type movido aquí en 2025-03) | Large Title en tamaño xSmall: 31 pt con interlineado 38 pt | Escala tipográfica de referencia |
| WWDC 2017 sesión 810 | https://developer.apple.com/videos/play/wwdc2017/810 | 2017 | Títulos grandes funcionan en el nivel superior de apps con pestañas | Cabeceras grandes vs compactas |
| Made Good Designs, Fitness App Design | https://madegooddesigns.com/fitness-app-design/ | s/f | Reps, peso y temporizador grandes; legibles a un brazo de distancia | Tamaño de números |
| Inspoai, Fitness App Color Palette | https://www.inspoai.io/blogs/fitness-app-color-palette | s/f | Un acento por métrica sobre base oscura; superficie casi negra y texto blanco roto | Color en oscuro (fuente secundaria) |

## 1. Navegación

**Número de pestañas.**
- Apple pide el mínimo necesario y desaconseja más de 6; con pestañas personalizables, 5 o menos por defecto; y evita la pestaña «More» porque esconde contenido. [Fuente: Apple HIG Tab bars y Tab views, vigente]
- Gentler Streak pasó de 4 a 3 pestañas en su rediseño, concentrando lo principal en una sola página. [Fuente: BGR, 2025]
- Fitbod mantiene una pestaña Recovery siempre accesible abajo. [Fuente: TechRadar, reseña Fitbod]
- Configuración habitual en apps de fuerza (Strong, Hevy): unas 4 a 5 pestañas, con Historial, Entrenar/Ejercicios y Perfil. [Conocimiento general, no verificado aquí]

**Botón central/registro rápido.** No se encontró fuente que describa un botón central en la barra de ninguna app de la lista. Apps como Hevy usan un botón «iniciar entreno» dentro de la pestaña Entrenar, y apps de nutrición suelen usar un «+» por comida. [Conocimiento general, no verificado]

**Cabeceras grandes vs compactas.** Apple indica que el título grande funciona en el primer nivel de una app con pestañas y que puede competir con el contenido si cada pestaña tiene un diseño muy distinto. [Fuente: WWDC 2017 sesión 810; guía antigua, contrastar con HIG vigente]

## 2. Jerarquía de Inicio/hoy

- Whoop abre con tres diales arriba (sueño, recuperación, esfuerzo). [Fuente: Whoop, página oficial]
- Bevel usa tres círculos equivalentes; Whoop lo demandó en 2026, y Bevel alega haberlos publicado en 2023-12-29. [Fuente: The5krunner, 2026-04-04; informe secundario, no los documentos judiciales]
- Gentler Streak fusionó racha y datos de salud en una pestaña «For You». [Fuente: 9to5Mac, 2025-03-18]
- Streaks muestra una cuadrícula de hasta 12 hábitos diarios. [Fuente: App Store de Streaks]
- Orden típico de tarjetas bajo el resumen (entreno de hoy, nutrición, hábitos, peso) y CTA principal único («Empezar entreno» o «Continuar»). [Conocimiento general, no verificado]

## 3. Registro de fuerza

Hevy (fuente más detallada):
- Columna PREVIOUS con el último rendimiento de ese ejercicio, visible solo en entreno en vivo, vacía si no hay historial; qué valores muestra se configura en ajustes. [Fuente: Hevy ayuda]
- Se escribe el peso y las reps y se toca la marca gris de la derecha; marcar la serie lanza el temporizador de descanso. [Fuente: Hevy, resumen de búsqueda de comentario de usuario]
- Repetir una serie con los mismos valores cuesta 1 toque; cambiar o añadir valores, 2. [Fuente: Android Authority]
- Descanso configurable por ejercicio, de 5 s a 5 min, con pasos de 15 s y opción de saltarlo. [Fuente: Hevy Rest Timer]
- Columna RPE opcional activable. [Fuente: Hevy Workout settings]
- El descanso se refleja en Live Activity (pantalla bloqueada) en iOS. [Fuente: Hevy Live Activity]

Strong: cuenta atrás de descanso automática; incorporó una opción «marcar completa/incompleta» en la entrada de serie. [Fuente: App Store de Strong]

Fitbod: marcar serie desde Apple Watch durante superseries. [Fuente: TechRadar]

Otras: Setgraph y Liiift inician el descanso automáticamente al registrar la serie; un temporizador que falla en pantalla bloqueada generó quejas en Strongsplit. [Fuente: App Store de cada una]

Sin verificar: terminar sesión (resumen con récords, botón «Terminar» fijo arriba o abajo). No se encontró fuente concreta. [Conocimiento general]

## 4. Nutrición

- MacroFactor ofrece Quick add con energía, proteína, grasa, carbohidratos y alcohol. [Fuente: ayuda de MacroFactor]
- MacroFactor pone una barra de favoritos sobre la búsqueda, con varios presets por alimento y reordenables. [Fuente: MacroFactor Favorite Foods]
- MyFitnessPal permite añadir desde historial; Cronometer y MyFitnessPal permiten guardar comidas como plantillas. [Fuente: resumen de búsqueda, comparativas]
- Advertencia: las cifras de velocidad (1,5x menos pasos; 10 vs 15 acciones; 3 vs 5 en quick add) vienen del propio MacroFactor. Nutrola, otra fuente comercial, rankea distinto. No hay medición independiente. [Fuentes: MacroFactor y Nutrola]
- Anillo vs barras de macros: no se encontró fuente concreta. Práctica común: anillo de calorías y barras finas para proteína, carbohidratos y grasas. [Conocimiento general, no verificado]

## 5. Gráficos y métricas

- Whoop: interfaz casi negra, datos de alto contraste, verde como señal de recuperación, paleta estrecha. [Fuente: 925 Studios]
- Recomendación de «un acento por métrica» sobre base oscura y de números grandes. [Fuente: Inspoai, Made Good Designs; fuentes secundarias de blog]
- Recomendación de superficie casi negra con texto blanco roto, porque blanco puro sobre #000 fatiga más. [Fuente: Inspoai, afirmación de blog] Nota: IXN usa #0A0A0A y blanco puro; esto es un punto a probar, no una norma.
- Tipo de gráfico por métrica (línea para peso, barras para volumen o estudio semanal, anillo para metas diarias) y cuántos acentos: no se verificó en fuentes. [Conocimiento general]

## 6. Estados vacíos, onboarding y microinteracciones

No se obtuvo fuente fiable sobre onboarding, estados vacíos ni hápticos de las apps listadas (la búsqueda sobre Streaks y Gentler Streak no devolvió nada al respecto). Lo único documentado:
- Hevy: la columna PREVIOUS queda vacía sin historial (estado vacío funcional). [Fuente: Hevy ayuda]
- Descanso visible fuera de la app mediante Live Activity. [Fuente: Hevy]
- Práctica común (háptico al marcar serie, al alcanzar meta o al batir récord; estados vacíos con una frase y un único botón): [Conocimiento general, no verificado]

Recomendación de investigación pendiente: ver Mobbin o Pageflows para Nike Training Club, Ladder y Future.

## 7. Tipografía y espaciado

- Apple Large Title en tamaño base xSmall: 31 pt con interlineado 38 pt; los estilos escalan con Dynamic Type. [Fuente: Apple HIG Typography]
- Números de reps, peso y temporizador deben leerse a un brazo de distancia; para cifras de estadística se recomienda un peso en negrita y condensado. [Fuente: Made Good Designs, blog]
- No se encontró fuente sobre escala de 4 pt ni tamaños concretos de número grande en apps de la lista. Valores habituales en la práctica (título 28-34, número grande 40-64, etiqueta 11-13 en mayúsculas con tracking) son [Conocimiento general, no verificado].

## Gaps / incertidumbre

- No se vieron capturas reales; todo proviene de texto de resúmenes de búsqueda. No se accedió a Mobbin, Screenlane, Pageflows ni Dribbble.
- Sin cobertura documentada: Oura, Apple Fitness/Salud, Cronometer (UI), Ladder, Future, Nike Training Club, MyFitnessPal (UI de anillos) y Gentler Streak (hápticos/onboarding).
- Las cifras de velocidad de MacroFactor son de parte interesada.
- Detalles de la demanda Whoop/Bevel provienen de un blog, no de los documentos judiciales.
- Las guías de blogs (Inspoai, Made Good Designs) no son primarias.
- Las afirmaciones marcadas «Conocimiento general» requieren verificación visual antes de usarlas como evidencia.

## 10 patrones a adoptar en IXN (priorizados)

Esta sección sí interpreta; cada punto indica su respaldo.

1. **Columna «anterior» en gris y marca por serie en Live Mode.** Peso y reps previos como texto atenuado; marcar la serie dispara el descanso. Respaldo: Hevy, Strong. Máxima prioridad, es el núcleo de Entrenos.
2. **Repetir serie en 1 toque.** Valores precargados de la serie previa; editar solo si cambian. Respaldo: Android Authority sobre Hevy.
3. **Descanso automático al marcar serie**, duración por ejercicio, saltar/ajustar en pasos de 15 s, visible aunque se salga de la app (notificación local o equivalente en Expo). Respaldo: Hevy, Setgraph, Liiift. Cuidar que falle con la pantalla bloqueada (queja en Strongsplit).
4. **Máximo 5 pestañas, sin «More».** Las 5 secciones de IXN están en el límite sugerido por Apple. Alternativa a evaluar: 4 pestañas si Estudio se vuelve secundario. Respaldo: Apple HIG, Gentler Streak.
5. **Inicio con un resumen de pocos elementos arriba (hasta 3 anillos o medidores) y un CTA único debajo.** En monocromo, anillos en blanco sobre pista gris #2A2A2A, sin colores por categoría. Respaldo: Whoop (3 diales). Evitar réplica exacta del layout de Whoop/Bevel por el litigio.
6. **Un solo acento de color, reservado a un significado** (por ejemplo «meta cumplida» o «récord»), con el resto en escala de grises. Respaldo: Whoop (verde estrecho), recomendación de un acento por métrica. Probar contraste en OLED.
7. **Nutrición: barra de favoritos/recientes sobre la búsqueda y Quick add manual de calorías y macros.** Foto con IA como vía principal pero con salida rápida a manual. Respaldo: MacroFactor.
8. **Números grandes y legibles en entreno y metas** (reps, peso, temporizador, calorías restantes) con etiquetas pequeñas en mayúsculas. Respaldo: Made Good Designs; tamaños exactos por validar.
9. **Cabecera grande solo en el nivel superior de cada pestaña, compacta en pantallas internas** (Live Mode sin título grande para ganar espacio). Respaldo: WWDC 2017 y HIG.
10. **Estados vacíos funcionales y hápticos sobrios** (una frase + un botón; háptico ligero al marcar serie, más marcado al récord). Respaldo débil (Hevy columna vacía); validar con Mobbin/Pageflows antes de fijar.

Siguiente paso sugerido: abrir 2-3 capturas por patrón en Mobbin/App Store para Hevy, Whoop, MacroFactor y Gentler Streak y confirmar tamaños y jerarquía antes de la spec de diseño.
