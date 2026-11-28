# Arquitectura de información y layout: dossier para IXN

Fecha de la investigación: 2026-11-28. Alcance: Inicio/dashboard, relación entre secciones, registro rápido, navegación y propuesta para IXN.

## Pregunta y método

Pregunta: cómo organizan las apps de fitness y salud la pantalla de «hoy», cómo relacionan sus secciones, cuánto cuesta registrar y cómo navegan, y qué debería cambiar IXN para sentirse más intuitiva y conectada.

Método: 9 búsquedas web (modo estándar) sobre MacroFactor, Bevel, Whoop, Oura, Hevy, Strong, MyFitnessPal, Lose It, Yazio, Cronometer, Fitbod, Gentler Streak y estados vacíos. No se abrieron las páginas completas con WebFetch; se trabajó con los extractos de los resultados. No se pudo consultar Mobbin (requiere cuenta) ni capturas directas de las apps. No se encontraron fuentes con datos de Apple Fitness/Salud, Streaks, Habitify, Yazio ni Cronometer sobre su pantalla principal; quedan como hueco (ver al final). Casi todo es secundario: blogs, reseñas, notas de versión; poca medición de usabilidad real.

## Hallazgos por fuente

| Fuente | Enlace | Fecha | Dato relevante | Por qué importa |
|---|---|---|---|---|
| MacroFactor 4.0.0, notas de versión | https://macrofactor.com/release-4-0-0/ | 2024-2025 (fecha exacta no confirmada) | Pasó de un dashboard a cinco: uno principal y «dashboards internos» por sección, a los que se llega con «Ver todo» | Resumen arriba y detalle por sección: divulgación progresiva |
| MacroFactor, personalización | https://macrofactor.com/dashboard-customization/ | sin fecha confirmada | Cada tarjeta se activa/desactiva y se reordena (p. ej. tendencia de peso sobre o bajo gasto) | Permite que cada usuario priorice |
| MacroFactor, ayuda: atajos y barra | https://help.macrofactorapp.com/en/articles/112-how-to-configure-your-shortcuts-and-toolbar | sin fecha | Botón «+» abajo al centro; 4 configuraciones de barra (buscar+código, favoritos top 4, etc.) | Patrón de acción rápida central |
| MacroFactor, nuevo registrador | https://macrofactor.com/new-food-logger/ | sin fecha confirmada | «Plate», barra de acciones y hoja de acciones; se puede registrar una comida entera sin salir de la hoja | Registro en una sola capa |
| Whoop, nueva pantalla de inicio | https://www.whoop.com/thelocker/the-all-new-whoop-home-screen | 2023 (nota del Locker) | Tres diales arriba (Sueño, Recuperación, Esfuerzo), cada uno con su página de detalle | Tres métricas núcleo arriba, cada una enlaza a detalle |
| Whoop, análisis crítico | https://the5krunner.com/2023/03/28/new-whoop-home-screen-looks-pretty-but-is-it-as-intuitive/ | 2023-03-28 | Home enlaza a más de 20 pantallas; usuarios nuevos pueden sentirse abrumados | Advertencia: demasiada densidad |
| Whoop, diseño en tres niveles | https://www.925studios.co/blog/whoop-design-breakdown | sin fecha | Tres niveles: puntuaciones, tendencias, gráficos profundos (agencia con interés comercial) | Modelo de capas |
| Whoop, métricas clave | https://www.whoop.com/thelocker/your-key-whoop-metrics-all-in-one-place | sin fecha | Se pueden elegir qué métricas destacar en Inicio | Personalización |
| Oura por Instrument | https://instrument.com/work/oura-app | sin fecha | Base en divulgación progresiva, color semántico unificado; más de 50 métricas diarias | Color como lenguaje común entre áreas |
| Bevel, App Store | https://apps.apple.com/us/app/bevel-all-in-one-health-app/id6456176249 | consultado 2026-11-28 | «Energy Bank» une recuperación, sueño, esfuerzo y estrés; el objetivo de esfuerzo sale de recuperación y sueño | Una métrica que cruza áreas; reseñas dicen que faltan estadísticas accionables |
| Bevel, reseña Yahoo | https://tech.yahoo.com/wearables/articles/bevel-sort-makes-apple-watch-230000160.html | sin fecha | Da objetivo de esfuerzo pero no sugiere entrenos | Cruce sin acción concreta frustra |
| Fitbod, reseñas y blog | https://www.techradar.com/health-fitness/fitbod-app-review | sin fecha | Mapa de recuperación muscular 0-100% en la pestaña Body; alimenta las recomendaciones | Un dato de una sección que cambia lo que se propone en otra |
| Gentler Streak, rediseño | https://bgr.com/tech/gentler-streak-gets-a-major-redesign-focused-on-your-wellbeing/ | 2025-03 | De 4 a 3 pestañas; «Streak» como página principal con la Activity Path; sección «Para ti» personalizable | Menos pestañas, una portada que concentra |
| Strong vs. Hevy | https://repreturn.com/strong-app-vs-hevy/ | 2026 | Strong: «tres toques» por serie según una reseña; Hevy: iniciar en unos 10 s, autocompleta último peso/reps; temporizador de descanso automático | Referencia de coste en toques (cifras de un solo revisor) |
| Hevy, marketing | https://www.hevyapp.com/?p=17943 | sin fecha | Botón «Iniciar entreno vacío» arriba en la pestaña Entreno; cronómetro, volumen y series en cabecera | Entrada directa al registro |
| Lose It / MFP / Yazio, comparativas | https://nutrola.app/en/blog/myfitnesspal-vs-lose-it-vs-yazio-2026 | 2026 | Lose It elogiado por flujo más rápido para comidas repetidas; MFP criticado por UX (fuente de un competidor) | Los «recientes/repetir» son clave |
| MyNetDiary, prueba de toques | https://www.mynetdiary.com/best-free-calorie-tracking-apps.html | sin fecha | Contaron toques en 127 entradas idénticas entre tres apps; los números no aparecieron en el extracto | Existe una medición; hay que leerla entera |
| Empty states, Smashing | https://smashingmagazine.com/2017/02/user-onboarding-empty-states-mobile-apps | 2017-02 | Estado vacío = imagen del estado lleno + una frase + una acción | Guía para los primeros días |

Citas breves de las fuentes (menos de 15 palabras):
- Whoop: «more intuitive experience, easier-to-find shortcuts» (the-all-new-whoop-home-screen).
- Oura/Instrument: «grounded in progressive disclosure» (instrument.com/work/oura-app).
- the5krunner sobre Whoop: «amount of information on the screen daunting».

## 1. Pantalla de «hoy»

Patrón común. Arriba va una lectura de estado en 1 a 3 indicadores grandes (Whoop: tres diales; Bevel: Energy Bank; Gentler Streak: Activity Path). Debajo, tarjetas por área, cada una con un número y un gráfico mínimo, que al tocar abren la pantalla de detalle (MacroFactor «Ver todo»; Whoop con página por dial). Lo demás vive en capas: puntuación, tendencia, gráfico profundo. Varias apps permiten personalizar qué tarjetas se ven y su orden (MacroFactor, Whoop). El riesgo documentado es la densidad: Whoop recibe críticas por más de 20 enlaces desde Inicio.

## 2. Cómo se relacionan las secciones

- Una métrica compuesta que mezcla áreas (Bevel Energy Bank; el objetivo de esfuerzo depende de sueño y recuperación).
- Un dato de una sección que modifica otra (Fitbod: recuperación muscular condiciona qué entreno se recomienda).
- Un lenguaje visual compartido: Oura usa color semántico unificado para que el mismo color signifique lo mismo en todas las pantallas.
- Un mismo objeto en varias pantallas: el indicador aparece en Inicio como resumen y en su sección como detalle (MacroFactor: tendencia de peso y gasto).
- Aviso de Bevel: mostrar el cruce sin decir qué hacer genera reseñas de «sin estadísticas accionables». Un insight debe acabar en una acción o un enlace.

## 3. Registro rápido

- Botón «+» central que abre una hoja de acciones con favoritos (MacroFactor).
- Acción dentro de la tarjeta de la sección (Hevy: iniciar entreno desde la pestaña; MacroFactor: hoja de acciones).
- Recientes/repetir y autocompletar el último valor (Lose It para comidas repetidas; Hevy rellena peso y reps anteriores).
- Temporizador automático tras cada serie (Strong, Hevy).
- Tabla orientativa de coste en toques (estimaciones de reseñas; no hay medición contrastada): serie en Strong, 3 toques una vez dentro del entreno (repreturn); comida repetida en Lose It, la más rápida según varias reseñas, sin cifra; peso: no se encontró cifra en ninguna fuente.

## 4. Navegación, estados vacíos y primeros días

- Menos pestañas con portada fuerte: Gentler Streak bajó de 4 a 3 en 2025-03.
- Detalle por sección con «Ver todo» en lugar de mezclar todo en una pestaña.
- Estados vacíos: imagen del estado lleno, una frase y una sola acción (Smashing, 2017).
- Primeros días: la guía de fitness sugiere que el primer entreno sea el objetivo del onboarding y mostrar pronto los datos propios (blog de proveedor, valorar con cautela).
- No se encontró fuente específica sobre cinco pestañas con acción central; el patrón «+» central de MacroFactor es la mejor referencia.

## 5. Propuesta para IXN

Diagnóstico (inferencia mía a partir de lo descrito del producto, no verificada en el código): IXN tiene cinco pestañas con su contenido propio y poco cruce; Inicio muestra resúmenes pero no dice qué hacer ni conecta áreas.

### Estructura recomendada de Inicio (de arriba abajo)

1. Cabecera de estado del día: un anillo o tira de tres indicadores (Entreno, Calorías/proteína, Estudio) con el mismo color por área en toda la app. Toque en cada uno abre su pestaña.
2. Tarjeta «Siguiente acción»: una sola sugerencia contextual (p. ej. «Te faltan 40 g de proteína» o «Hoy toca pierna»), con botón que lleva a registrar.
3. Meta semanal y racha, compactas, en una fila.
4. Tarjetas por área (Entreno de hoy, Nutrición de hoy, Estudio de hoy) con un dato y un botón de acción dentro de la tarjeta.
5. Un insight cruzado por día, máximo uno o dos (ver cambio 4).
6. Calendario del mes al final, como detalle (divulgación progresiva), o movido a su propia vista accesible con «Ver historial».

### Cambios priorizados por impacto

1. Botón «+» central o flotante en Inicio que abre una hoja con Comida (foto, manual, recientes), Entreno, Peso, Agua y Estudio. Impacto alto: reduce la sensación de «no sé dónde registrar» (patrón MacroFactor). Esfuerzo medio.
2. Un lenguaje de color por área, usado igual en anillos, tarjetas y pestañas (Oura). Impacto alto, esfuerzo bajo.
3. Cabecera de Inicio con tres indicadores tocables y «Siguiente acción» (Whoop, Bevel con acción concreta). Impacto alto, esfuerzo medio.
4. Insights que cruzan datos y terminan en acción: proteína vs. día de entreno; peso vs. calorías de la semana; estudio vs. racha. Empezar con 2 reglas simples sin IA. Impacto alto, esfuerzo medio. Evitar el fallo de Bevel: cada insight con un botón.
5. Cada pestaña con la misma anatomía: resumen del día arriba, acción principal, luego historial. Detalles secundarios (récords, estadísticas, recientes) en «Ver todo» (MacroFactor). Impacto medio, esfuerzo medio.
6. Estados vacíos de primeros días con una frase y una acción, y Inicio que prioriza «Registra tu primera comida/entreno» hasta tener datos. Impacto medio, esfuerzo bajo.
7. Autocompletar y repetir: último peso/reps en Entrenos, «repetir comida de ayer» en Nutrición (Hevy, Lose It). Impacto medio, esfuerzo bajo-medio.
8. Evaluar fusionar o reubicar pestañas si al medir uso hay poco tráfico: p. ej. Estudio como tarjeta en Inicio más sección, o Físico agrupado con Nutrición como «Cuerpo» (Gentler Streak redujo pestañas). Impacto incierto; decidir con datos de uso.

Qué se agrupa y qué se mueve: peso y agua se registran desde la hoja «+»; la evolución del peso se muestra en Inicio y en Físico; las calorías/proteína aparecen en Inicio y Nutrición; el calendario pasa a detalle. Con esto se muestran todos los datos sin saturar: arriba lo de hoy, debajo lo que pide un toque.

## Huecos e incertidumbre

- No hay fuentes sobre Apple Fitness/Salud, Streaks, Habitify, Yazio ni Cronometer en cuanto a su pantalla principal; MyFitnessPal y Lose It solo por comparativas de terceros, varias de competidores (Nutrola, MyNetDiary, Fitia).
- Las cifras de toques son de reseñas individuales, sin medición independiente. La prueba de 127 entradas de MyNetDiary podría dar números reales, pero no se abrió.
- Fechas de varias notas de MacroFactor no confirmadas.
- No se vieron capturas directas (Mobbin sin acceso, App Store no abierto). Las descripciones de layout vienen de texto.
- La sección 5 incluye juicio de diseño mío sobre IXN, basado en la descripción del encargo; conviene validarla con una auditoría de la app real y datos de uso.
- Las afirmaciones de agencias (925 Studios, Instrument) tienen interés comercial.

## Fuentes

- https://macrofactor.com/release-4-0-0/
- https://macrofactor.com/dashboard-customization/
- https://macrofactor.com/new-food-logger/
- https://help.macrofactorapp.com/en/articles/112-how-to-configure-your-shortcuts-and-toolbar
- https://www.whoop.com/thelocker/the-all-new-whoop-home-screen
- https://the5krunner.com/2023/03/28/new-whoop-home-screen-looks-pretty-but-is-it-as-intuitive/
- https://www.925studios.co/blog/whoop-design-breakdown
- https://instrument.com/work/oura-app
- https://apps.apple.com/us/app/bevel-all-in-one-health-app/id6456176249
- https://tech.yahoo.com/wearables/articles/bevel-sort-makes-apple-watch-230000160.html
- https://www.techradar.com/health-fitness/fitbod-app-review
- https://bgr.com/tech/gentler-streak-gets-a-major-redesign-focused-on-your-wellbeing/
- https://repreturn.com/strong-app-vs-hevy/
- https://nutrola.app/en/blog/myfitnesspal-vs-lose-it-vs-yazio-2026
- https://www.mynetdiary.com/best-free-calorie-tracking-apps.html
- https://smashingmagazine.com/2017/02/user-onboarding-empty-states-mobile-apps
