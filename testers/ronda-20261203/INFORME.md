# Informe de la noche del 3 al 4 de diciembre: UI con testers

**Rama:** `claude/project-thread-boeojc` (subida, sin PR ni merge a main, sin release).
**Testers:** Sonnet con esfuerzo medio. 5 rondas de 4 perfiles. Desde la ronda 2, con IA real.
**Android:** verificado en el emulador de la PC de Ian con Expo Go. Specs 311–315 OK punto por punto, salvo el aviso de privacidad con clave, que no se probó porque no se puso ninguna clave en el emulador.

## Qué cambió (Specs 302–315)
| Spec | Qué hace |
|---|---|
| 302 | La mezcla: chips tenues en atajos y opciones, la opción elegida en blanco, iconos en «Hoy te falta», macros con barras y Entrenos vacío con «Elegir una rutina» |
| 303 | Botones claros: estado desactivado, agua en chips, alta con chips, interruptores y tema marcado |
| 304 | Que quepa y se lea: sin esqueletos, hoja Registrar, calendario, Tu año y anillos |
| 305 | Números que cuadran: IMC, teclado, estatura, macros, coma decimal, sueño y nombre largo |
| 306 | Formularios, entreno en vivo y gráficas que se entienden |
| 307 | Pulido de Android: chequeo de Físico, texto cortado, tema, ir a la clave y restaurar |
| 308 | Que nada tape ni se corte: avisos, barras fijas, botones del entreno y agua con teclado |
| 309 | Una sola familia de hojas, iconos con sentido y encabezados iguales |
| 310 | Gráficas y mapa del año que se entienden de un vistazo |
| 311 | Android, última milla: anillos, borde del nombre, pestañas con el teclado abierto y bandeja de fotos |
| 312 | Pulido de la ronda 3: sin corte de la última palabra en Android, iconos con texto, «Paso N de M», gráfica de peso con kg y leyenda |
| 313 | La IA no se contradice: el consejo del día se renueva al registrar, sin «primer entreno» falso; plan de repaso sin palabras cortadas; resumen de estudio más corto |
| 314 | Pulido de la ronda 4: el aviso de guardado va sobre las pestañas, anillo de foco de dos tonos, «Editar meta», ejemplos finos en los campos y check-in visible |
| 315 | Pulido de la ronda 5: los ± del modo en vivo van bajo la lista, «Listo» con forma de botón, el alta vuelve arriba en cada paso, el aviso de privacidad va tras Manual y la fecha del historial ya no se corta en Android |

El gate final queda en verde. Ver el último commit de la rama.

## Notas de los testers (general / diseño)
| Ronda | Build | Notas |
|---|---|---|
| 1 | 302 | Media de unos 6,6 |
| 2 | 307 | Unos 7 / 6,5–7 |
| 3 | 310 | 7,5 · 7 · 6,5 · 7 |
| 4 | 312 | 7,5/7 · 7,5/7 · 7,5/7 · 7/6,5 |
| 5 | 314 | 7/6,5 · 7/6,5 · 7,5/7 · 6,5/6,5 |

La nota se estanca en torno a 7. Los testers ya no encuentran fallos graves y casi todo lo que reportan es menor. Lo que baja la nota de diseño son preferencias de fondo, que piden una decisión de Ian (abajo).

## Lo que queda (para que Ian decida)
- **IA larga o repetitiva.** El resumen de estudio y el análisis de entreno aún se sienten largos. La Spec 313 acortó los prompts. Sin embargo, la ronda 5 aún mostraba los bloques fijos de la tarjeta: párrafo, temas, puntos clave, recomendaciones y «Ver análisis detallado». Idea: mostrar solo el párrafo y «Por repasar», y llevar el resto al detalle.
- **Modo en vivo que se reabre solo** al volver a Entrenos con un ejercicio a medias, aunque sea de días anteriores. Hoy es así a propósito (retomar). Idea: abrirlo solo si el borrador es de hoy y, si no, mostrar «Seguir con X».
- **Gráfica de peso «plana».** La escala mínima de 4 kg (Spec 173) evita saltos falsos, pero a Mateo le parece plana y sin valores. Hay que decidir entre escala más ajustada y valores en los puntos.
- **Valores extremos aceptados**: 14 h de sueño, 99 999 repeticiones, peso de serie negativo. Hay que decidir los topes y el aviso.
- **Jerga** (IMC, RPE) para principiantes. Idea: un glosario en línea o palabras más simples.
- **Ajustes largos**, de unas 8 pantallas, con encabezados de tres estilos.
- **Ver año** aún usa tarjetas con caja. Es la pantalla que queda del estilo anterior.
- **Detalle conocido:** en la web, «Listo» del check-in mide 36 px de alto, porque el `hitSlop` no amplía el área en react-native-web. En Android sí llega a 44. Se arregla con `minHeight` en una spec corta.
- **Vistos en Android al final (sin arreglar):**
  - «Agregar serie» arranca el descanso de 90 s sin haber marcado ninguna serie, y al marcar luego la serie 1 no lo reinicia.
  - Con «Más grande», el chip de Recientes de dos líneas se corta.
  - En Expo Go, cambiar el tema pide reabrir la app.
- **Propuesta (solo plan):** guardar fotos de Físico sin IA, en `specs/PROPUESTAS-funcionalidades.md`.

## Hallazgos que no son de la app
- En Playwright, con `page.clock.install`, teclear justo después de `click()` pierde la primera cifra. Es un artefacto del reloj falso, no de la app: hay que esperar unos 150 ms. Está en `ronda-ui.js` y en TROUBLESHOOTING.

## Seguridad
- La clave de prueba de Gemini solo vivió en `/tmp` fuera del repo. Se borró al cerrar junto con los perfiles de Playwright. No está en git, ni en los informes, ni en las capturas. **Recomendado: rotarla.**
