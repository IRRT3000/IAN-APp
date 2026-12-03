# Spec 269: Estudio pulido (cronómetro con materia, plan de repaso que se queda y horizontal en la web)

## Por qué
Hallazgos de Mariana en la ronda 2 de testers (`mariana-v2.md`, tabla «Mis quejas de la ronda 1» y apartado 4). Mariana usa sobre todo Estudio, estudia con el teléfono en un soporte y dice que es lo que más la haría pagar. Cuatro cosas siguen fallando:
1. El cronómetro arranca con un toque sin materia y la materia se elige al terminar.
2. El plan de repaso «no se guarda»: al día siguiente hay que volver a generarlo.
3. El plan trata «Krebs 1.ª parte» y «Krebs 2.ª parte» como dos temas, dice «hace 2 días que no lo ves» de Krebs el mismo día que lo estudió y no da minutos.
4. En horizontal, en la web a 844×390, Estudio con el cronómetro deja unos 50 px de contenido.

## Qué encontramos en el código (comprobado antes de planear)
- Hallazgo 1, confirmado. «Cronómetro» llama directo a `crono.iniciar()` (`EstudioView.jsx:188-191`, botón en 535-545). El estado del cronómetro no guarda materia (`cronometroEstudio.js:18-25`) y el formulario que abre «Terminar» preselecciona siempre la primera materia activa (`SesionEstudioModal.jsx:74-75`), no la que se estudió.
- Hallazgo 2, cierto a medias. El plan SÍ se guarda desde la Spec 117: una clave por día `@fitness_tracker_plan_repaso_v1:<fecha>` (30 días como mucho) que ya viaja en el respaldo (`services/planRepaso.js:1-13`, `respaldo.js:202`). Lo que falla es la lectura: la tarjeta solo lee la clave de HOY (`TarjetaPlanRepaso.jsx:36` y 45), así que al día siguiente aparece vacía. No hace falta una clave nueva: basta con leer el plan más reciente.
- Decisión sobre el respaldo: se deja como está (el plan sigue viajando). Es caché de IA, pero ya viaja desde la Spec 117 con su validación (`descartarSiInvalida`); sacarlo cambiaría el formato del respaldo sin que ningún criterio lo pida, y restaurar en otro teléfono el último plan evita gastar una llamada para verlo de nuevo.
- Hallazgo 3, la causa no es el conteo de días. `contextoRepaso` agrupa por (materia, tema) y cuenta la sesión de hoy (`planRepaso.js:93` y 114: `diasDesde` es 0 si se estudió hoy). Lo que pasa: «Krebs 1.ª parte» (hace 2 días) y «Krebs 2.ª parte» (hoy) son dos temas distintos para la app y para la IA, que habla de la 1.ª parte como «Krebs, hace 2 días». Además el prompt escribe «último repaso hace 0 días» (`planRepaso.js:130`), un texto que se presta a confusión. El esquema no tiene minutos (`planRepaso.js:24-44`).
- Hallazgo 4, confirmado y medido. Medido con Playwright sobre la build web actual (Spec 262) a 844×390 con el cronómetro en marcha: arriba quedan fijos el encabezado, la semana y los filtros (hasta y = 254); abajo la barra del cronómetro (85 px, desde y = 241) y las pestañas (65 px). La lista empieza en y = 262, debajo de la barra: se ven 0 px de sesiones. Compactar solo las dos barras (unos 37 px) no llega a la mitad de la pantalla: con alto bajo, el bloque de arriba también tiene que desplazarse con la lista. Android sigue bloqueado en vertical (`app.json`, `orientation: portrait`); esto es solo para la web.

## Criterios de aceptación
- CA-1 (materia antes de arrancar): hoy, con al menos una materia activa, tocar «Cronómetro» no arranca el cronómetro: abre la hoja «¿Qué vas a estudiar?» con una opción por materia activa (radios en un grupo con nombre «Materia») y la materia de la sesión más reciente (fecha y luego `creadaEn`) ya marcada; si ninguna sesión tiene materia activa, la primera activa. Un toque en «Empezar» arranca el cronómetro con esa materia; «Cancelar» o Escape cierran sin arrancar y sin escribir la clave.
- CA-2 (sin materias, como hoy): sin materias activas, tocar «Cronómetro» arranca al momento, sin hoja, igual que ahora.
- CA-3 (la materia viaja hasta el formulario): el estado guardado en `@fitness_tracker_cronometro_estudio_v1` lleva `materiaId` cuando se eligió; sobrevive a pausar, reanudar, tope y volver a abrir la app (`leerEstadoCronometro` lo conserva si es texto de 1 a 64 caracteres y lo quita si no). Al tocar «Terminar», el formulario «Nueva sesión» sale con esa materia marcada; si la materia ya no está activa, con la primera activa como hoy. Un estado viejo sin `materiaId` sigue siendo válido.
- CA-4 (el plan se queda): al abrir Estudio sin plan de hoy, la tarjeta muestra el plan guardado más reciente con fecha anterior o igual a hoy, con la línea «Plan del 3 de diciembre» (fecha legible, sin día de la semana, año solo si es de otro año) y el botón «Volver a armar el plan». Con plan de hoy se ve como ahora (sin esa línea). No se crea ninguna clave nueva y no se hace ninguna llamada a Gemini al abrir.
- CA-5 (aviso de plan viejo): la nota «Registraste sesiones después de este plan.» solo sale en el plan de hoy; en un plan de otro día la fecha ya lo dice.
- CA-6 (días bien contados): en el prompt cada tema dice «estudiado hoy», «estudiado ayer» o «estudiado hace N días» (nunca «hace 0 días»).
- CA-7 (partes del mismo tema): el prompt tiene una regla que pide tratar como un solo tema los temas de la misma materia que son partes del mismo (por ejemplo «Krebs 1.ª parte» y «Krebs 2.ª parte»): un único elemento, con el nombre exacto de la parte más reciente y contando los días desde esa parte.
- CA-8 (minutos sugeridos): el esquema de respuesta pide `minutos` (entero) en cada elemento y el prompt dice de 5 a 120. El validador conserva `minutos` si es entero de 5 a 120 y lo quita si no (el elemento sigue valiendo). `esPlanRepasoValido` acepta planes sin `minutos` (los ya guardados y los de respaldos viejos) y rechaza un `minutos` presente fuera de rango o con decimales. La tarjeta muestra «Hoy · 20 min» cuando hay minutos y solo «Hoy» cuando no.
- CA-9 (horizontal en la web): en la web, con la ventana de menos de 500 px de alto:
  - la barra de pestañas mide como mucho 53 px (pestañas de 44 px solo con icono; el nombre accesible no cambia);
  - la barra fija de Estudio (cronómetro o «Nueva sesión») mide como mucho 62 px, y la de «Registrar» de Inicio queda pegada a las pestañas, sin hueco;
  - en Estudio, el encabezado, la semana y los filtros se desplazan con la lista;
  - medido con Playwright a 844×390, en Estudio con el cronómetro en marcha, la lista visible (de su borde de arriba al de la barra fija) mide al menos 195 px (la mitad del alto).
- CA-10 (vertical sin cambios): a 390×844 en la web y en nativo, las barras miden lo mismo que antes (pestañas 65 px y barra de Estudio 85 px, medidas en la build actual) y el encabezado de Estudio sigue fijo.
- CA-11: los tests existentes siguen en verde (con los cambios del plan) y `npm run gate` pasa.

## Fuera de alcance
- Mostrar la materia en la barra del cronómetro o en la franja de Inicio.
- Preseleccionar la última materia en «Nueva sesión» manual.
- Agrupar las partes de un tema en el código (lo decide la IA con la regla del prompt; la app solo valida que el tema exista).
- Sacar el plan de repaso del respaldo o cambiar su clave o su tope de 30 días.
- Horizontal en Android (bloqueado en vertical) y compactar otras pantallas o modales.
- El resto de hallazgos de los informes (consejo del día, metas, plancha en el editor de rutinas, etc.): van en otras specs.
