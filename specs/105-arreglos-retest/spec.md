# Spec 105 — Arreglos del re-test con 7 perfiles

Origen: segunda ronda de pruebas del 2026-11-29 sobre la rama con las Specs 092–104 (`/mnt/project-files/ixn-retest-2026-11-29/`: accesibilidad, adulto-mayor, bajar-peso, estudiante, gym-avanzado, principiante y qa-limites). Esta spec recoge solo **errores, regresiones y fricciones de lo que ya existe**: bloqueos al guardar, validación que se salta o corrige en silencio, teclado y foco, objetivos táctiles pequeños, textos cortados con letra grande y cambios importantes sin forma de deshacer. Las ideas nuevas que pidieron los probadores van en la sección 4 y no se planifican: el dueño prohibió implementarlas sin su permiso.

Lo que más pesó:
- Diego (gym-avanzado) y Sofía (principiante): al empezar una plantilla, las filas vacías que crea la rutina bloquean «Guardar y seguir» con «Serie 3: falta el peso», y las flexiones (peso corporal) piden un peso.
- qa-limites: «12,5» en reps se guarda como 125; restaurar un respaldo editado mete 99 999 kg, 999 999 kcal y proteína −50 g sin avisar.
- Laura (accesibilidad): «Ver año» no se abre con Enter; a 320 px la barra «Registrar» y las pestañas tapan 30 de 47 paradas de foco.
- Marta (bajar-peso): un toque en «Volumen» le sube la meta de 1640 a 2530 kcal sin preguntar ni «Deshacer», y un solo peso alto le dice que tardará «más de 2 años».
- Don Ernesto, Marta, Mateo y qa-limites: la meta semanal es 3 aunque en el alta respondieron 0, 2 o 4 días.
- Con «Más grande»: «Mu…» / «Mu…» en el ánimo, «Nueva ses» en Estudio a 320 px y la sesión en vivo sin ninguna fila visible al abrir.

La spec se divide en siete bloques que se implementan en orden (105a → 105g). Cada bloque tiene sus requisitos (RF) y sus criterios (CA) y se puede revisar por separado.

## 1. Objetivo
Que nadie quede bloqueado al guardar lo que hizo, que ningún dato imposible entre sin avisar (ni tecleado ni desde un respaldo), que todo lo que se ve se pueda usar con teclado y quede a la vista al enfocarlo, que los cambios con mucho efecto se puedan deshacer, que las respuestas del alta se respeten y que la letra grande no corte palabras.

## 2. Requisitos

### 105a — Guardar series sin bloqueos y sin datos imposibles (sesión en vivo)
- **RF-a1. Filas vacías:** al guardar, una fila con peso y reps vacíos no cuenta y se descarta, tanto en una rutina como en un ejercicio suelto. Si todas las filas están vacías, el aviso es «Escribe el peso y las repeticiones de al menos una serie.» (o «Escribe las repeticiones de al menos una serie.» en peso corporal) y no se guarda nada. Una fila a medias (solo peso o solo reps) sigue siendo un error de esa serie. Las series guardadas se renumeran 1…n sin huecos.
- **RF-a2. Peso corporal:** si el implemento del ejercicio es «Corporal», una fila con reps y sin peso se guarda con peso 0. El campo de peso muestra «PC» como texto de ejemplo cuando no hay un valor anterior. En «La última vez» y «Objetivo», una serie sin peso se escribe «PC × 10» en lugar de «× 10».
- **RF-a3. Reps enteras:** en el campo de reps, una coma o un punto ya no se borran en silencio: el campo conserva lo tecleado («12,5», «8,») y la serie da el error «las repeticiones son números enteros.». Nunca se juntan las cifras de antes y después del separador (hoy «12,5» acaba en 125).
- **RF-a4. Peso con signos:** un signo «−» o una letra («-5», «1e5») ya no se quitan en silencio: el campo conserva el texto y la serie da «el peso no es válido.». La coma decimal sigue igual (Spec 092).
- **RF-a5. Todos los errores a la vez:** el aviso nombra todas las series con error y, en cada una, peso y reps si fallan los dos («Serie 2: el peso máximo es 1000 kg y el máximo es 200 repeticiones.»; con más de una serie, una línea por serie). El campo que falla lleva `aria-invalid` y el borde de error; el que está bien, no. El aviso se anuncia una sola vez con `anunciarError`.
- **RF-a6. Valores raros:** antes de guardar, si alguna serie tiene más de 500 kg, más de 100 reps, o más del doble del mejor peso anterior de ese ejercicio (solo si ese mejor peso es de 20 kg o más), sale un diálogo de la app (`mostrarAlerta`): título «¿Seguro que es correcto?», mensaje «999 kg es mucho más que tu máximo en Press de banca (85 kg).» (o «200 repeticiones en una serie es mucho.»), botones «Revisar» (cancelar, no guarda) y «Guardar igual». Los topes duros de la Spec 092 (1000 kg, 200 reps, 20 series) no cambian. Los umbrales son la decisión D3.

### 105b — La sesión en vivo se ve al abrir
- **RF-b1. Tabla primero:** al abrir un ejercicio (suelto o de rutina) las filas de series se ven sin desplazarse a 390 × 844, y a 320 × 568 con «Más grande». Para eso:
  - la tarjeta «La última vez / Objetivo» pasa debajo de la tabla de series (los valores anteriores ya salen en gris dentro de cada fila, Spec 040) — decisión D5;
  - en una rutina, «Empuje · Ejercicio 1 de 5» y «Después: …» van en una sola línea de texto que puede pasar de línea;
  - el aviso de error sigue justo encima de la tabla.
- **RF-b2. Botones del pie que crecen:** «Agregar serie» y «Terminar y guardar ejercicio» usan altura mínima en lugar de altura fija: con letra grande el texto pasa de línea dentro del botón y nunca se sale. El pie mide su alto real y el `paddingBottom` del contenido lo usa, para que la última fila nunca quede detrás del pie (INC-017).

### 105c — Teclado, foco a la vista y objetivos táctiles
- **RF-c1. «Ver año» con teclado:** `EncabezadoSeccion` deja de usar el rol `link` (en react-native-web un `link` sin `href` no reacciona a Enter): usa `button`. Lo mismo en los dos «enlaces» de Configuración (AI Studio y créditos de RepDB), cuyo nombre accesible añade «, se abre en el navegador». Enter y Espacio abren la vista anual.
- **RF-c2. El foco nunca queda tapado (web):** en las cinco pestañas (Inicio, Entrenos, Nutrición, Físico y Estudio) el contenedor que desplaza la pantalla lleva `scrollPaddingBottom` igual al alto de lo que queda fijo abajo (pestañas más la barra «Registrar», «Nueva sesión» u otra barra fija de esa pestaña). Así, al moverse con Tab, el navegador desplaza la página hasta que el elemento enfocado queda por encima de esas barras. En nativo no cambia nada.
- **RF-c3. Interruptores con una sola parada:** «Quitar animaciones», «Sonidos de la interfaz», «Vibraciones» (y «Recordatorio diario» en nativo) pasan a un componente `InterruptorFila`:
  - toda la fila (icono, título y descripción, al menos 44 de alto) es la zona táctil y cambia el valor;
  - en la web hay una sola parada de Tab, la del control con rol `switch`, que cambia con Espacio y con Enter y tiene el nombre del título;
  - en nativo la fila es el elemento accesible (rol `switch`, `aria-checked`, nombre del título) y el `Switch` interior no se anuncia aparte;
  - nunca `accessibilityState`.
- **RF-c4. Objetivos táctiles de 44:** «Cambiar meta» (TarjetaMotivacion) tiene al menos 44 × 44; el `Chip` base tiene `minHeight` 44 (afecta a los chips de objetivo de Físico, «Recientes» de Nutrición, filtros y los demás chips de la app).

### 105d — Datos fiables: respaldo, tendencia y objetivo
- **RF-d1. Respaldo con topes:** al validar un respaldo, los registros fuera de los topes de la app se quitan antes de restaurar:
  - entrenos de fuerza con alguna serie de más de 1000 kg, más de 200 reps, peso o reps negativos o no numéricos, o más de 20 series;
  - cardio con minutos fuera de 1–600 o distancia fuera de 0,1–200 km (si tiene distancia);
  - comidas con kcal fuera de 0–10 000 o algún macro fuera de 0–1000 g;
  - registros físicos con peso fuera de 20–300 kg;
  - sesiones de estudio con minutos fuera de 1–720.
  El diálogo «Restaurar respaldo» añade «N registros fuera de rango no se restaurarán.» cuando N > 0. El resto del respaldo se restaura igual. El filtro solo se aplica al restaurar: exportar guarda todo tal cual, porque el respaldo es la red de seguridad. Los valores se comprueban en crudo (un peso −50 o unas reps «abc» se omiten, no se convierten en 0).
- **RF-d2. Tendencia que no salta con un dato:** para calcular la tendencia, cada peso nuevo cuenta como mucho 1,5 kg × min(días desde el peso anterior, 7) por encima o por debajo de la tendencia previa (el peso real se sigue viendo y guardando tal cual). La fecha estimada de la meta y la frase «más de 2 años» solo aparecen cuando hay al menos 14 días entre el primer y el último peso. La frase «lejos» pasa a «A este ritmo, tu meta de 78 kg aún queda lejos». Decisión D4.
- **RF-d3. Cambiar el objetivo se puede deshacer:** al tocar otro objetivo en Físico, se cambia como hoy y sale el aviso de deshacer de la Spec 094: «Objetivo: Volumen. Tus metas se recalculan» con «Deshacer», que vuelve al objetivo anterior (y a sus metas automáticas). Tocar el objetivo que ya está elegido no hace nada. Decisión D1.
- **RF-d4. Sin perfil, ningún objetivo marcado:** sin perfil real (alta saltada, `perfilReal` falso en Físico, `useEstadoCambioFisico.js:59`) ningún chip de objetivo aparece seleccionado en Físico (hoy sale «Mantenimiento» sin haberlo elegido).

### 105e — El alta respeta lo que respondes
- **RF-e1. Meta semanal desde el alta:** al guardar las metas del alta (y al recalcular desde Configuración), si la persona eligió un número de días en «¿Cuántos días entrenas a la semana?», ese número pasa a ser la meta semanal de Inicio y Entrenos (`guardarMetaSemanal`). Con 0 días la meta queda en 1 (decisión D2). Si saltó la pregunta, la meta semanal no se toca.
- **RF-e2. Actividad y días obligatorios en el primer alta:** sin perfil completo, «¿Cuánto te mueves fuera del gimnasio?» y «¿Cuántos días entrenas a la semana?» empiezan sin nada elegido y «Continuar» avisa «Elige una opción para seguir.» como los pasos 2–6. En edición y en «Recalcular» siguen mostrando lo guardado. «¿Cuánta proteína?» sigue con «Según mi objetivo» marcado, porque esa opción está a la vista y explica qué hace.
- **RF-e3. El aviso se va al corregir:** en los pasos con campos (nacimiento, medidas, inicio), teclear o pulsar ± en un campo quita también el aviso general rojo del paso, no solo el borde del campo.
- **RF-e4. Vista previa de la fecha:** «FECHA ELEGIDA» y la edad solo muestran una fecha válida y dentro del rango del paso; con 15/06/1800, 15/06/2030 o 31/02 muestran «--/--/----» y ninguna edad (hoy salen «26/11/2010 · 16 AÑOS» o «0 AÑOS»).

### 105f — Estudio y búsqueda que no pierden lo escrito
- **RF-f1. Materia escrita sin el check:** en «Nueva sesión», si el bloque «Nueva materia» está abierto con un nombre escrito y no hay otra materia elegida, «Guardar sesión» crea primero la materia (con su categoría) y guarda la sesión con ella. Enter en el campo del nombre también crea la materia. Si crearla falla, se muestra su error y no se guarda la sesión.
- **RF-f2. Texto sin materias:** el error de materia dice «Elige una materia o crea una nueva.» (hoy «Debes seleccionar una materia existente.», que confunde cuando no hay ninguna).
- **RF-f3. Buscar cardio lleva a cardio:** en el catálogo de «Empezar ejercicio», si la búsqueda es una actividad de cardio (caminar, caminata, andar, pasear, correr, trotar, carrera, bici, bicicleta, ciclismo, nadar, natación, sin distinguir acentos ni mayúsculas), aparece arriba de la lista un botón «Registrar «Caminar» como cardio» que cierra el catálogo y abre «Registrar cardio» con esa actividad elegida. «Crear como ejercicio» sigue disponible. Va en el encabezado de lista que ya existe. Decisión D6.
- **RF-f4. Minutos de cardio:** el campo obligatorio «Minutos» muestra «Ej. 30» en lugar de «30», para que no parezca relleno.

### 105g — Letra grande sin cortes
- **RF-g1. Ánimo:** los cinco botones de «¿Cómo estás hoy?» se colocan según el ancho medido (`onLayout`) y la escala efectiva de la Spec 103: en fila si cada botón tiene al menos 64 × escala de ancho; si no, en una columna de cinco filas (número y nombre en la misma fila, al menos 44 de alto). La etiqueta no lleva `numberOfLines`: «Muy mal» y «Muy bien» se leen enteros con cualquier escala.
- **RF-g2. Barra de Estudio:** con escala efectiva mayor que 1 o un ancho que no alcance para los dos botones, «Nueva sesión» y «Cronómetro» se apilan (uno debajo del otro, a todo lo ancho). El hueco inferior de la lista y el `scrollPaddingBottom` usan el alto medido de la barra.
- **RF-g3. Métricas:** `FilaMetricas` decide si envuelve con la escala efectiva (sistema × tamaño de la app, `useEscalaEfectiva`) y no solo con `fontScale` del sistema; así «PROTEÍNA», «EJERCICIOS» y «VOLUMEN» no se cortan con «Más grande».

## 3. Decisiones tomadas en esta spec (sin preguntar)
- Los ajustes tras la revisión del plan (final de `plan.md`) mandan sobre esta spec donde no coincidan.
- Respaldo con registros fuera de rango: se omiten esos registros y se avisa del número; no se rechaza el archivo entero, porque un solo dato malo haría perder todo lo demás.
- La proteína del alta sigue con «Según mi objetivo» preseleccionado (RF-e2).
- El «Deshacer» del objetivo usa el mecanismo único de la Spec 094 (`ofrecerDeshacer`): un aviso nuevo confirma el anterior.

## 4. Fuera de alcance

### Ideas nuevas (no se planifican; necesitan permiso del dueño)
- Recordatorios en la web («tome agua», «salga a caminar») y consejo diario.
- Pasos guiados para pasar el respaldo a otro teléfono; sincronización en la nube.
- Ayuda con calorías sin IA (porciones comunes, búsqueda de alimentos) y análisis sin clave.
- En la sesión en vivo: botones ± de peso y reps, «Siguiente» en el teclado, casilla de serie hecha o confirmar el dato gris con un toque, RPE, calentamiento, dropsets, supersets y tipos de serie, lastre y asistencia.
- Calculadora de libras con botón «Usar», unidades en Configuración y descanso por defecto.
- Gráficas con ejes y valores (peso y progreso).
- Compartir o exportar CSV, widgets.
- Archivar materias, meta de estudio configurable, pastilla del cronómetro en Inicio, aviso de cronómetro olvidado.
- Ocultar el anillo o el área de Estudio, mostrar minutos de cardio en lugar del volumen.
- Plantillas «en casa» o «primer mes» y peso orientativo para principiantes.
- Preguntas del alta sobre estudio, sueño, ánimo o indicaciones del médico; experiencia «solo el año»; contador de pasos fijo.
- Ayuda «?» y «cómo se calcula», racha por semanas cumplidas.
- Confirmar un salto de peso de más de 5 kg en Físico; botón «Ver/editar entreno» en el resumen de un día del mapa.
- Ánimo y sueño dentro de «Registrar»; recorrer el mapa anual con flechas o por meses.

### Errores reales que quedan para otra spec (no priorizados ahora)
- Diálogos sin nombre accesible; Espacio que no marca radios y sin flechas en grupos y pestañas; sin landmark `main`; todos los encabezados de nivel 1.
- El foco vuelve a `body` al entrar a IXN, tras guardar un ejercicio, al abrir «Ver año», tras borrar o deshacer y al iniciar el cronómetro.
- El texto visible no está al principio del nombre accesible («Manual», «Foto», «+ 250 ml», «Empezar ejercicio»).
- Errores sin anunciar en Estudio y en el alta; placeholders «0» en series, comida y peso.
- Punto decimal en Configuración, resumen del alta, campos de serie y Nutrición («82.5», «192.5 g»); hora «10:06 AM».
- «Meta cumplida» junto a «+124 kcal sobre la meta»; textos de la revisión semanal («4 pesos» frente a «14 días», «Te faltan 1»); «Ver 1 series», «materia(s)», «72 kg» sin etiqueta; tres pesos distintos según la pantalla; «Los hábitos pasados son inmutables».
- Escape cierra «Editar perfil» sin preguntar; Atrás del navegador sale de la app; toque fantasma tras doble toque; sesión en vivo en horizontal 844 × 390.
- «Anotar peso» con «-80» guarda 80; rangos de peso distintos (alta 30–250, peso 20–300, objetivo 20–400); «100,25» pasa a 100,2; «45,5» en «Otro» de Estudio deja «45,».
- «Media por semana» de Estudio cuenta semanas sin uso; «Quitar animaciones» apagado cuando el sistema ya reduce; topes distintos de cardio (600) y estudio (720).
- Tras «Borrar todos los datos» la bienvenida solo sale al recargar; cabecera sin año 52 semanas atrás; el día de hoy del mapa casi sin color; «—» del alta parece un botón «menos».
- Pestañas cortadas y tira de días junta con zoom 200 %; mapa anual de 14 × 14 y 333 paradas de Tab.
- «Vas al día» con 0 kcal y sin agua; 165 g de proteína y 3 L de agua para una persona de 68 años sin explicar.

## 5. Criterios de Aceptación

### 105a
- **CA-a1 Filas vacías:** con una rutina de 3 series, filas (85, 8), (85, 7) y ('', ''), «Guardar y seguir» llama a `onTerminarEjercicio` con 2 series numeradas 1 y 2. Con las 3 filas vacías no lo llama y se ve «Escribe el peso y las repeticiones de al menos una serie.». Con una fila (85, '') el error sigue siendo «Serie 1: faltan las repeticiones.».
- **CA-a2 Peso corporal:** con implemento «Corporal», una fila ('', 10) se guarda como `{ serie: 1, peso: 0, repeticiones: 10 }`; el campo de peso vacío tiene `placeholder` «PC» si no hay valor anterior. `resumenSeriesCorto` (TarjetaUltimaSesion) da «PC × 10 · PC × 9» para dos series sin peso, «PC × 10 · 60 × 8 kg» con una de cada, y «60 × 10 kg» como hoy con peso.
- **CA-a3 Reps:** tecleando «1», «2», «,», «5» carácter a carácter en reps, el `value` del campo es «12,5» (o «12.5»), nunca «125», y al guardar sale «Serie 1: las repeticiones son números enteros.» sin llamar a `onTerminarEjercicio`. Con «12» se guarda 12.
- **CA-a4 Peso:** tecleando «-5» el campo muestra «-5» y al guardar sale «Serie 1: el peso no es válido.». «82,5» se sigue guardando como 82,5.
- **CA-a5 Errores juntos:** con la serie 1 (1000,5, 201) y la serie 2 (80, '') el aviso contiene «Serie 1: el peso máximo es 1000 kg y el máximo es 200 repeticiones.» y «Serie 2: faltan las repeticiones.»; el peso y las reps de la serie 1 y las reps de la serie 2 tienen `aria-invalid` true; el peso de la serie 2, false o ausente. `anunciarError` se llama una vez.
- **CA-a6 Valores raros:** con mejor peso anterior 85 kg, una serie de 999 × 8 abre `mostrarAlerta` con «¿Seguro que es correcto?», un mensaje que contiene «999 kg» y «85 kg», y los botones «Revisar» (cancel) y «Guardar igual»; «Revisar» no guarda; «Guardar igual» guarda una vez. Con 150 × 8 (menos del doble y menos de 500) no sale el diálogo. Con 60 × 150 sale (más de 100 reps). Sin historial, 400 × 8 no sale y 501 × 8 sí. Un doble toque en guardar abre un solo diálogo; «Revisar» guarda el borrador (`persistirDraftInmediato`). En edición, el máximo previo no cuenta el registro que se edita. La función pura `motivoValorRaro(series, { pesoMaximoPrevio, nombre })` cubre estos casos en un test de utilidades.

### 105b
- **CA-b1 Orden:** en el árbol de `LiveModeModal` con `ultimaSesion`, la tabla de series (`testID="tabla-series"`) aparece antes que `TarjetaUltimaSesion`. En una rutina, «Empuje · Ejercicio 1 de 5 · Después: Press inclinado» es un solo `Text`.
- **CA-b2 Pie:** `botonPrimarioTerminar` y `botonSecundarioAgregar` no tienen `height` y tienen `minHeight` (≥ 48 y `ctaHeight`). Tras un `layout` del pie de 180 de alto, el `paddingBottom` del contenido es al menos 180.
- **CA-b3 En pantalla (manual, Playwright, web):** a 390 × 844 en la rutina Empuje y a 320 × 568 con «Más grande», al abrir, el borde inferior del primer campo de peso queda por encima del borde superior del pie, y el texto del botón principal queda dentro del botón. Capturas en `tasks.md`.

### 105c
- **CA-c1 Ver año:** `EncabezadoSeccion` con `accion` renderiza un elemento con `accessibilityRole` `button`; ningún archivo de `src/components` usa `accessibilityRole="link"`. En la web (manual), Tab hasta «Ver año» y Enter abre la vista anual; también con Espacio.
- **CA-c2 Foco (web):** con `Platform.OS = 'web'`, el contenedor de scroll de cada una de las cinco pestañas tiene `scrollPaddingBottom` igual a `altoBarraPestanas(insets.bottom)` más el alto de su barra fija (`ALTO_BARRA_REGISTRAR` en Inicio). En nativo no lo tiene. Manual a 320 × 568: recorriendo Inicio con Tab, ninguna de las 47 paradas queda con el centro bajo la barra «Registrar» o las pestañas (`elementFromPoint` sobre el centro del elemento enfocado devuelve el propio elemento o un descendiente).
- **CA-c3 Interruptores:** en la web (test con `Platform.OS = 'web'`), cada `InterruptorFila` tiene un solo elemento con rol `switch` y `aria-checked` igual al valor; pulsar la fila cambia el valor. En nativo, la fila tiene rol `switch`, `aria-checked` y el nombre del título, y la fila mide al menos 44 de alto (`minHeight`). Manual en la web: una sola parada de Tab por interruptor, y Espacio y Enter lo cambian. Un clic sobre el control llama una sola vez a `onCambiar`. Ningún `Switch` de `src/components` recibe `accessibilityRole` en la web.
- **CA-c4 Táctiles:** el estilo de «Cambiar meta» tiene `minHeight` y `minWidth` ≥ 44; el `Chip` base tiene `minHeight` 44.

### 105d
- **CA-d1 Respaldo:** `validarRespaldo` con 3 entrenos (uno con una serie de 99 999 kg), 2 comidas (una de 999 999 kcal y otra con proteína −50), 1 registro físico de 500 kg y 1 sesión de estudio de 800 min devuelve `ok: true`, los datos sin esos 5 registros y `resumen.omitidos` 5; el resto de los registros y su orden no cambian. Un cardio de 601 min y uno con 0,05 km se omiten. Sin registros malos, `resumen.omitidos` es 0 y los datos son idénticos a los de entrada. Un entreno con una serie de peso −50 y otro con reps «abc» se omiten. `describirResumen` (o el mensaje del diálogo) incluye «5 registros fuera de rango no se restaurarán.» solo si `omitidos > 0`. `construirRespaldo` exporta igual un registro fuera de rango (no filtra).
- **CA-d2 Tendencia:** `serieTendencia` con siete pesos de 91 kg (uno por día) y un octavo de 94,5 da un último `tendenciaExacta` igual al de un octavo de 92,5 (salto acotado a 1,5). El `pesoKg` del punto sigue siendo 94,5. Con 90 kg y 87 kg separados 14 días, el último `tendenciaExacta` es el de la media sin tope (≈ 87,69). Con pesos en un rango de 7 días, `GraficaPeso` no muestra ninguna frase de fecha de meta; con 14 días o más, sí. `textoFechaMeta({ estado: 'lejos' }, 78)` es «A este ritmo, tu meta de 78 kg aún queda lejos».
- **CA-d3 Objetivo:** en Físico con objetivo «Definición», pulsar «Objetivo Volumen» guarda «Volumen» y llama a `ofrecerDeshacer` con un texto que contiene «Volumen»; `deshacerPendiente` vuelve a guardar «Definición» y llama a `onPerfilActualizado` con él. Pulsar «Objetivo Definición» estando en «Definición» no guarda ni ofrece deshacer.
- **CA-d4 Sin perfil:** con `perfilReal` falso (onboarding saltado), ningún chip de objetivo tiene `aria-checked` true.

### 105e
- **CA-e1 Meta semanal:** al terminar el alta eligiendo 2 días, `cargarMetaSemanal()` devuelve 2 y Entrenos muestra «Semana 0/2»; eligiendo 0, devuelve 1; saltando la pregunta (modo con «Saltar esta pregunta»), conserva la que había. En «Recalcular» eligiendo 5, devuelve 5.
- **CA-e2 Obligatorios:** en el primer alta, en el paso de actividad sin elegir, «Continuar» no avanza y muestra «Elige una opción para seguir.»; lo mismo en días. Ninguna tarjeta de esos pasos tiene `aria-checked` true al entrar. En el modo edición con `nivelActividad: 'activa'` guardado, «Activa» entra marcada y «Continuar» avanza.
- **CA-e3 Aviso:** en el paso de nacimiento, tras «Continuar» sin fecha (aviso visible), teclear «14» en el día quita el aviso general.
- **CA-e4 Vista previa:** con 15/06/1800, 15/06/2030 y 31/02/2000 la «FECHA ELEGIDA» es «--/--/----» y no hay texto de edad; con 14/03/2000 es «14/03/2000» y la edad aparece.

### 105f
- **CA-f1 Materia:** con «Nueva materia» abierta, «Inglés» escrito, ninguna materia elegida, tema y 30 min, «Guardar sesión» llama a `onCrearMateria({ nombre: 'Inglés', categoria })` y después a `onGuardar` con el `materiaId` de la creada. Si `onCrearMateria` lanza, `onGuardar` no se llama y se ve el error. `onSubmitEditing` del nombre crea la materia.
- **CA-f2 Texto:** `validarSesionEstudio` sin materia da `errores.materiaId` «Elige una materia o crea una nueva.».
- **CA-f3 Cardio:** `actividadCardioDeBusqueda` da 'caminar' para «caminar», «Caminata» y «pasear»; 'correr' para «trotar»; 'bici' para «Ciclismo»; 'nadar' para «natación»; null para «press» y «remo». En el catálogo, buscar «caminar» muestra el botón «Registrar «Caminar» como cardio»; pulsarlo llama a `onRegistrarCardio('caminar')`; en Entrenos eso cierra el catálogo y abre `ModalCardio` con «Caminar» marcado (`actividadInicial`).
- **CA-f4 Minutos:** el campo de minutos de `ModalCardio` tiene `placeholder` «Ej. 30».

### 105g
- **CA-g1 Ánimo:** `disposicionAnimo({ ancho, escala })` da 'fila' con (350, 1) y 'columna' con (288, 1,4); ancho 0 → 'fila' hasta el primer `onLayout`. Tras un `layout` de 288 con escala 1,4, los cinco botones están en una columna (`flexDirection: 'column'` en su contenedor). Ninguna etiqueta de ánimo tiene `numberOfLines`.
- **CA-g2 Estudio:** con `useFactorTexto` en 1,3, la fila de botones de la barra tiene `flexDirection: 'column'`; con 1 y ancho 390, `row`. El `paddingBottom` de la lista suma el alto medido de la barra tras su `layout`.
- **CA-g3 Métricas:** con `fontScale` 1 y factor de app 1,3, `FilaMetricas` aplica `filaEnvuelta` (antes solo con `fontScale` > 1,2). La etiqueta de `Metrica` no tiene `numberOfLines`.
- **CA-g4 En pantalla (manual):** a 320 × 568 con «Más grande»: «Muy mal», «Muy bien», «Nueva sesión», «PROTEÍNA», «EJERCICIOS» y «VOLUMEN» se leen enteros. Capturas en `tasks.md`.

### Comunes
- **CA-z1 Reglas:** ningún archivo tocado usa `accessibilityState`, `toISOString`, `new Date('AAAA-MM-DD')` ni `console.warn`; los estados van con `aria-*`; los diálogos con `mostrarAlerta`; los arreglos y objetos se actualizan con spread. Márgenes y tamaños nuevos con `TOKENS` y en la escala de 4 pt.
- **CA-z2:** `npm run gate` en verde al final de cada bloque; los snapshots que cambien se justifican en `tasks.md` (snapshot → diff → CA).
