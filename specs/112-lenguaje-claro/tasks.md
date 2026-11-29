# Tareas: Spec 112, lenguaje claro

Estado: plan APROBADO el 2026-11-29 (re-revisión: PLAN_APROBADO). Revisión: CAMBIOS_REQUERIDOS (1 bloqueante), incorporados en «Ajustes tras la revisión» de plan.md, que manda sobre el resto. Tarea extra obligatoria: el nombre canónico en todos los consumidores (B1). Decisiones D1–D3 de ian. Va después de la 111.

- [x] 1. `etiquetaObjetivo` en todas las pantallas.
- [x] 2. Alta sin jerga, con el IMC neutro.
- [x] 3. CARBOHIDRATOS, `etiquetaMomento`, «Nuevas fotos de progreso», «Peso promedio» y «Mi».
- [x] 4. Catálogo en español con sinónimos y sin romper el historial.
- [x] 5. «Empezar ejercicio» en todas partes.
- [x] 6. Placeholders.
- [x] 7. Tests, gate, snapshots justificados, capturas y video.

## Notas de implementación (2026-11-29)
- **Objetivos (D1):** `utils/textosObjetivo.js` en los chips de Físico, la insignia de Configuración (antes del `toUpperCase()`), la tarjeta de peso, las tarjetas y el banner del alta, la celebración y los textos de Deshacer y del anuncio al cambiar el objetivo. En `CATALOGO_OBJETIVOS` se quitó el `tag` (repetía el título) y los subtítulos se reescribieron para no repetirlo. Los nombres accesibles siguen el patrón «Objetivo <etiqueta>».
- **Alta (D2, I9):** «PESO BASE» del resumen del paso también pasa a «PESO DE HOY». Se quitó la nota «IMC» del pie (ya está en la cabecera de la cifra). La línea neutra va en `textSecondary`, peso 500.
- **CARBOHIDR. (G) (M10):** a 320 px «CARBOHIDRATOS (G)» se partía a media palabra («CARBOHIDRATO / S (G)») en la rejilla de dos columnas; se usa «CARBOHIDR. (G)» en los tres modales (el nombre accesible sigue completo). En la fila de macros de Nutrición queda «Carbos» (etiqueta corta de tres columnas, fuera de CA-3 que pide «CARBOS»).
- **«Mi» (I4):** cabe en una línea en la tira de Inicio y en el mapa a 320 px (27 px de ancho); no hizo falta «X» en ningún sitio.
- **Catálogo (I5, B1):** se sigue la tabla al pie de la letra («Giros rusos», «Escaladores», «Abdominales de bicicleta», «Dominadas con las palmas hacia ti»). Desviación: el nombre viejo completo va en un campo propio, `nombresAnteriores`, y el mapa sale de ahí, no de todos los `sinonimos`: un sinónimo suelto («Pec Deck», que además es de dos ejercicios) renombraría un ejercicio propio del usuario con ese nombre. La búsqueda mira nombre, implemento, `sinonimos` y `nombresAnteriores`.
- **Nombre canónico en:** `normalizarNombre` (historial, récords, «La última vez», objetivo, estancamiento, rutinas, recientes, notas, comidas recientes), imagen, recientes del catálogo, tarjeta de Entrenos, cabecera y siguiente ejercicio de Live Mode, editor y resumen de rutinas, rutina desde un día, tarjeta para compartir y aviso de estancamiento de Inicio. Editar un registro viejo conserva su nombre guardado (no se reescribe).
- **Notas:** se leen con `notaDeEjercicio` (gana la clave nueva); al guardar o borrar una nota se quita también la clave vieja, porque si no, al borrarla reaparecería la vieja.
- **Otras palabras en inglés que quedan en el catálogo (fuera de la tabla, sin cambiar):** Pullover, Smith, Face pull, Step-ups, Hack, Arnold, Scott, Curl, Crunches, Bird Dog.
- **Snapshots:** `caracterizacionCambioFisico` (4): chips y nombres accesibles del objetivo con la etiqueta nueva, «Mi» en la tira de días, «Nuevas fotos de progreso» y «Después de entrenar» en la báscula. `caracterizacionOnboarding` (5 + 4 tras el ajuste de maquetación): textos del paso de estatura y peso, IMC neutro sin la nota «IMC», «dd/mm/aaaa» en las fechas, tarjetas de objetivo sin `tag` con la etiqueta nueva y los subtítulos nuevos, «PESO AL EMPEZAR» y el título del objetivo con `flex: 1`/`flexShrink` para que «Perder grasa y ganar músculo» se parta antes del radio (a 390 px lo tocaba).
- **Tests nuevos:** `spec112LenguajeClaro.test.js` (22) y `spec112LenguajeClaroUI.test.js` (9). Ajustados: textos de objetivo, «Empezar ejercicio», «Peso promedio», «Mi», plantillas y placeholder de Live Mode.
- **Hallazgo previo, sin tocar:** en la web, el campo grande de estatura y peso del alta mide 479 px y se sale de la tarjeta (ya pasaba antes de la 112).

