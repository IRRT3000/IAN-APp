# Spec 101 — Rutinas: mías y plantillas

Origen: pruebas con 7 perfiles (2026-11-29), hallazgo 10: «Sin plantillas ni rutinas; repetir solo va por ejercicio». El perfil de gym avanzado entrena empuje, tirón y pierna 5 días por semana. Cada día tiene que buscar en el catálogo 4 o 5 ejercicios, unos 3 toques por ejercicio, y pide «guardar el día como plantilla y repetir la sesión». El perfil principiante echa en falta «una rutina para empezar».

Decisión de ian, «Rutinas mías y plantillas»:
- el usuario guarda sus propias rutinas, desde el entreno de un día o eligiendo ejercicios del catálogo;
- las empieza con un toque;
- la app trae plantillas de cuerpo completo, torso/pierna y empuje/tirón/pierna.

## 1. Objetivo
Empezar un entreno conocido con un toque. La app recorre los ejercicios de la rutina en Live Mode, uno tras otro, con las series ya preparadas. «La última vez», «Repetir» y «Usar objetivo» (Specs 036 y 083) siguen funcionando igual. Las rutinas son solo de fuerza.

## 2. Requisitos
- **RF-1. Entrada:** en Entrenos, bajo «Empezar ejercicio» (o «Añadir ejercicio» en un día pasado), hay una fila con dos botones secundarios: «Rutinas» (icono `list`) y el «Registrar cardio» de la 097.
  - El nombre accesible de «Rutinas» es «Abrir rutinas».
  - Abre la pantalla de rutinas para el día seleccionado.
- **RF-2. Pantalla de rutinas** (modal a pantalla completa, título «Rutinas», X «Cerrar rutinas»):
  - **Acciones de arriba:**
    - «Nueva rutina».
    - «Guardar el entreno de hoy como rutina», o «Guardar el entreno del 27 de noviembre como rutina» en un día pasado. Solo aparece si ese día hay al menos un ejercicio de fuerza.
  - **«Mis rutinas»:** el encabezado lleva el conteo «N de 20».
    - Cada tarjeta muestra el nombre, «5 ejercicios» y los primeros nombres en una línea.
    - Botones: «Empezar» (nombre accesible «Empezar rutina <nombre>»), «Editar» («Editar rutina <nombre>») y el `BotonBorrar` de la 094 («Borrar rutina <nombre>»).
    - Sin rutinas, el estado vacío dice «Aún no tienes rutinas. Guarda el entreno de un día o crea una nueva.».
  - **«Plantillas»:** 3 programas, cada uno con título y una línea de ayuda.
    - «Cuerpo completo»: «Todo el cuerpo en cada sesión. Para 2 o 3 días por semana.».
    - «Torso / Pierna»: «Alterna torso y pierna. Para 4 días por semana.».
    - «Empuje / Tirón / Pierna»: «Pecho, hombro y tríceps; espalda y bíceps; pierna. Para 3 o 6 días por semana.».
    - Cada plantilla tiene «Empezar» («Empezar plantilla <nombre>») y «Copiar» («Copiar plantilla <nombre> a mis rutinas»).
    - Las plantillas no se pueden editar ni borrar.
- **RF-3. Plantillas incluidas:** 6 rutinas en 3 programas, todas de 3 series. Cada ejercicio existe en `CATALOGO_EJERCICIOS_BASE` y se resuelve por su `id`.
  - **Cuerpo completo** (programa Cuerpo completo): Sentadilla Goblet con mancuerna 10 · Press de banca plano con mancuernas 10 · Jalón al pecho en polea 10 · Press militar sentado con mancuernas 10 · Peso muerto rumano 10.
  - **Torso** (programa Torso / Pierna): Press de banca plano con barra 8 · Remo con barra pronado 8 · Press militar sentado con mancuernas 10 · Jalón al pecho en polea 10 · Curl de bíceps con barra Z 12 · Extensiones de tríceps en polea alta (Cuerda) 12.
  - **Pierna A** (programa Torso / Pierna): Sentadilla libre con barra 8 · Peso muerto rumano 10 · Prensa de piernas 45° 12 · Curl femoral acostado 12 · Elevación de talones de pie (Gemelos) 15.
  - **Empuje** (programa Empuje / Tirón / Pierna): Press de banca plano con barra 8 · Press inclinado con mancuernas 10 · Press militar de pie con barra (OHP) 8 · Elevaciones laterales con mancuernas 15 · Extensiones de tríceps en polea alta (Cuerda) 12.
  - **Tirón** (programa Empuje / Tirón / Pierna): Dominadas pronadas 8 · Remo con barra pronado 8 · Remo en polea baja (Gironde) 10 · Face pull en polea alta 15 · Curl martillo con mancuernas 12.
  - **Pierna B** (programa Empuje / Tirón / Pierna): Sentadilla libre con barra 8 · Prensa de piernas 45° 12 · Peso muerto rumano 10 · Extensiones de cuádriceps 12 · Elevación de talones de pie (Gemelos) 15.
- **RF-4. Editor** (dentro de la misma pantalla, con el título «Nueva rutina» o «Editar rutina»):
  - **Nombre:** obligatorio, de 1 a 40 caracteres sin contar los espacios de los extremos, con `maxLength` 40. No puede repetir el nombre de otra rutina propia: se comparan con `normalizarNombre`, así que no cuentan mayúsculas, acentos ni espacios dobles.
  - **Lista de ejercicios:** cada fila muestra el nombre y «3 series · 10 reps» (o «3 series» si no tiene reps). Controles:
    - «Quitar una serie de <ej.>» y «Añadir una serie a <ej.>», de 1 a 20 series, con `aria-disabled` en los límites;
    - «Subir <ej.>» y «Bajar <ej.>», desactivados en los extremos;
    - «Quitar <ej.>».
  - **«Añadir ejercicio»:** abre el catálogo de siempre (con «Recientes» y «Crear»). El ejercicio elegido se añade al final con 3 series y sin reps, el catálogo se cierra y se anuncia «<ej.> añadido». Con 12 ejercicios el botón queda desactivado y dice «Máximo 12 ejercicios».
  - **Botones:** «Guardar rutina» (primario) y «Cancelar».
  - **Errores:** van bajo su campo y se anuncian una vez con `anunciarError`. Mientras haya uno, no se escribe nada.
    - «Escribe un nombre para la rutina.»
    - «El nombre admite hasta 40 caracteres.»
    - «Ya tienes una rutina con ese nombre.»
    - «Añade al menos un ejercicio.»
  - **Salir con cambios:** pregunta con `useConfirmarDescarte` (096). Salir vuelve a la lista, no cierra la pantalla.
  - **Al guardar:** `mostrarConfirmacion('Rutina guardada')` (o «Rutina actualizada») y vuelve a la lista. Si falla la escritura: `mostrarAlerta` y el editor sigue abierto.
- **RF-5. Guardar el entreno de un día:** abre el editor en modo crear.
  - **Nombre propuesto:** «Entreno del 29 de noviembre». Si ya existe, se le añade « 2», « 3» y así sucesivamente.
  - **Ejercicios:** los de fuerza de ese día en el orden en que se hicieron (`creadoEn` ascendente). El cardio no entra.
  - **Ejercicio repetido** en el mismo día: va una sola vez, con la suma de sus series (tope 20).
  - **Valores:** `series` es el número de series del día y `repeticiones` son las reps de su primera serie (null si son 0).
  - **Tope:** con más de 12 ejercicios se quedan los 12 primeros y el editor muestra «Se guardan los primeros 12 ejercicios.».
- **RF-6. Copiar una plantilla:** abre el editor en modo crear, con sus ejercicios y su nombre. Si el nombre ya existe entre las propias, lleva « 2» (o el siguiente número libre). La copia es independiente de la plantilla.
- **RF-7. Borrar:** un toque borra la rutina, sin alerta, y llama a `ofrecerDeshacer({ texto: 'Rutina borrada' })`. «Deshacer» la devuelve a su posición. Si mientras tanto ya hay 20, falla con «No se pudo recuperar: ya tienes 20 rutinas.».
- **RF-8. Límites:**
  - 20 rutinas propias. Con 20, «Nueva rutina», «Guardar el entreno…» y «Copiar» quedan desactivados (`aria-disabled`) y aparece «Máximo 20 rutinas».
  - De 1 a 12 ejercicios por rutina.
  - De 1 a 20 series (`MAX_SERIES`) por ejercicio; reps null o de 1 a 200 (`REPS_MAX`).
  - Nombre de ejercicio de 1 a 120 caracteres; grupo e implemento, de 40 como máximo.
- **RF-9. Empezar una rutina:** cierra la pantalla y abre Live Mode con el primer ejercicio, para el día seleccionado (vale un día pasado, con el flujo de la 051).
  - **Línea de rutina:** la tarjeta del ejercicio muestra «<Rutina> · Ejercicio 1 de 5» y, si hay otro detrás, «Después: <siguiente>».
  - **Filas preparadas:** la tabla trae tantas filas vacías como `series` tenga el ejercicio en la rutina.
  - **Con historial:**
    - la tarjeta «La última vez» sigue saliendo con todas las filas vacías;
    - «Repetir» y «Usar objetivo» cargan las series como hoy;
    - el texto gris de cada fila es el de la última vez.
  - **Sin historial:** el texto gris de las reps son las `repeticiones` de la rutina, si las hay.
  - **Valores:** nunca se rellenan valores reales; las filas siempre empiezan vacías.
  - **Descanso:** el temporizador de descanso arranca también al completar una fila preparada por primera vez.
- **RF-10. Avanzar:**
  - **Botón de guardar:** mientras quede algún ejercicio se llama «Guardar y seguir» (nombre accesible «Guardar y seguir: pasar a <siguiente>»). En el último sigue siendo «Terminar y Guardar Ejercicio».
  - **Al guardar con siguiente:** se registra como cualquier ejercicio (récord, celebración y hápticos sin cambios). Live Mode sigue abierto, pasa al siguiente ejercicio con sus filas, sube al principio y anuncia «Ejercicio guardado. Sigue <siguiente>».
  - **Al guardar el último:** Live Mode se cierra como hoy y se anuncia «Ejercicio guardado. Rutina terminada».
  - **Fecha:** todos los ejercicios de la rutina se guardan con la fecha con la que se empezó.
- **RF-11. Saltar y salir:**
  - **Saltar:** solo con rutina, la tarjeta del ejercicio tiene «Saltar ejercicio» (nombre accesible «Saltar <ej.>», 44 pt o más). Pasa al siguiente sin guardar, o cierra si es el último.
    - Si la tabla tiene algo escrito, antes pregunta: «Saltar ejercicio», «Lo que escribiste en este ejercicio no se guardará.», «Seguir aquí» (cancel) y «Saltar» (destructive).
  - **Salir (X o Atrás):** con rutina pregunta «Salir de la rutina», «Este ejercicio no se guardará. Los que ya guardaste se quedan en tu historial.», «Continuar rutina» (cancel) y «Salir» (destructive). «Salir» borra el borrador y cierra.
- **RF-12. Reanudar:** el borrador de Live Mode guarda la rutina en curso. Es una copia que no cambia aunque se edite o se borre la rutina.
  - **Al abrir la app** con un borrador de rutina coherente, Live Mode vuelve al mismo ejercicio y el mismo «Ejercicio N de M».
  - **Si no es coherente** (el índice no existe o el nombre del ejercicio no coincide), se abre como un ejercicio suelto.
- **RF-13. Respaldo:** `@fitness_tracker_rutinas_v1` viaja en el respaldo con un validador estricto. Al exportar, las rutinas dañadas se quitan y las válidas se conservan. La rutina en curso no viaja, porque va en el borrador, que ya está fuera del respaldo y se borra al restaurar.
- **RF-14. Sin rutina no cambia nada:** Live Mode, el borrador y sus textos quedan exactamente como ahora cuando no hay rutina.

## 3. Fuera de alcance
- Programas por semanas o calendario, y progresión automática distinta del objetivo de la 083.
- Supersets y descanso entre ejercicios. Cardio dentro de rutinas.
- Editar las reps en el editor: se heredan de la plantilla o del día, y los ejercicios añadidos desde el catálogo no tienen.
- Reordenar arrastrando y compartir rutinas.
- Estadísticas por rutina y marcar los registros con la rutina de la que salieron.
- Rutinas en Inicio o en «Siguiente acción», y el conteo de rutinas en el resumen del respaldo.
- Si se restaura un respaldo nuevo en una versión anterior, la clave se ignora: se acepta.

## 4. Criterios de Aceptación
- **CA-1 Validación** (`utils/rutinas.js`):
  - `validarNombreRutina('  Empuje  ', [])` es válido con `nombre: 'Empuje'`;
  - «» y «   » dan «Escribe un nombre para la rutina.», y 41 caracteres dan «El nombre admite hasta 40 caracteres.»;
  - «empuje» con otra rutina «Empuje» da «Ya tienes una rutina con ese nombre.», pero con su propio `id` (al editar) es válido;
  - `esRutinaValida` rechaza 0 o 13 ejercicios, `series` 0, 21 o 2.5, `repeticiones` 0 o 201, un ejercicio vacío o de 121 caracteres y un `id` que no sea texto;
  - `esListaRutinasValida` rechaza 21 rutinas, `id` repetidos y algo que no sea un arreglo.
- **CA-2 Desde un día:** con [cardio, Press (2 series, creadoEn 2), Sentadilla (3 series de 8, creadoEn 1), Press (2 series, creadoEn 3)], `rutinaDesdeRegistros` da `[Sentadilla 3 series 8 reps, Press 4 series]`, sin el cardio. Con 14 ejercicios distintos da 12 y `recortados: 2`. Las series sumadas se quedan en 20 como mucho.
- **CA-3 Plantillas:**
  - hay 6 plantillas en 3 programas;
  - cada `idCatalogo` existe en `CATALOGO_EJERCICIOS_BASE` y el nombre, grupo e implemento resueltos son iguales a los del catálogo;
  - todas pasan `esRutinaValida`;
  - sus `id` empiezan por `plantilla-` y no se repiten, y tampoco se repiten sus nombres.
- **CA-4 Almacenamiento:**
  - `guardarRutina` deja la rutina en el índice 0 con `id`, `creadoEn` y `actualizadoEn`;
  - la rutina 21 lanza «Ya tienes 20 rutinas. Borra una para guardar otra.»;
  - un `setItem` que falla lanza (INC-014);
  - `actualizarRutina` conserva `id`, `creadoEn` y la posición, y lanza si la rutina no existe;
  - `eliminarRutina(id, { alBorrar })` entrega el `item` y el `indice`;
  - `restaurarRutina` reinserta en el índice sin duplicar y lanza si ya hay 20;
  - `cargarRutinas`, con [válida, dañada, válida], da las 2 válidas, y con un JSON roto da `[]`.
- **CA-5 Nombres:** `nombreDisponible('Torso', [Torso])` da «Torso 2», y con [Torso, Torso 2] da «Torso 3». Con una base de 40 caracteres el resultado tiene 40 como mucho.
- **CA-6 Respaldo:**
  - un respaldo con rutinas pasa `validarRespaldo` y se restaura idéntico;
  - con 21 rutinas o una dañada dentro del archivo da `ERRORES_RESPALDO.danado`;
  - si lo guardado tiene una rutina dañada, la exportación lleva solo las válidas.
- **CA-7 Pantalla:**
  - «Abrir rutinas» mide 44 pt o más;
  - salen «Mis rutinas» con «0 de 20», el estado vacío, los 3 títulos de programa y las 6 plantillas;
  - cada plantilla tiene «Empezar plantilla X» y «Copiar plantilla X a mis rutinas», pero no «Editar rutina X» ni «Borrar rutina X».
- **CA-8 Crear:**
  - el flujo «Nueva rutina», el nombre «Empuje A», dos ejercicios del catálogo y «Guardar rutina» escribe la clave con esa rutina, llama a `mostrarConfirmacion('Rutina guardada')` y la muestra en la lista;
  - sin nombre o sin ejercicios sale el error, se llama a `anunciarError` y no se llama a `setItem`.
- **CA-9 Guardar el día:**
  - con 2 ejercicios de fuerza y 1 cardio hoy, «Guardar el entreno de hoy como rutina» abre el editor con los 2 en orden y el nombre «Entreno del 29 de noviembre»;
  - en un día pasado, el botón dice «…del 27 de noviembre…»;
  - con solo cardio o con el día vacío, el botón no aparece.
- **CA-10 Editar:**
  - al renombrar, «Bajar» el primero y «Añadir una serie a» uno, se guarda con el mismo `id` y `creadoEn`, el orden nuevo y las series nuevas;
  - con 1 serie, «Quitar una serie de…» tiene `aria-disabled`, y con 20, «Añadir una serie a…» también;
  - con 12 ejercicios, «Añadir ejercicio» tiene `aria-disabled` y se ve «Máximo 12 ejercicios».
- **CA-11 Borrar:** un toque en «Borrar rutina X» la quita sin alerta y llama a `ofrecerDeshacer` con «Rutina borrada». `deshacerPendiente` la devuelve al mismo índice.
- **CA-12 Copiar y límite:**
  - «Copiar plantilla Torso a mis rutinas», con una rutina «Torso» ya guardada, abre el editor con «Torso 2» y 6 ejercicios. Al guardar, el `id` nuevo no empieza por `plantilla-` y las plantillas no cambian;
  - con 20 rutinas, los tres botones de crear tienen `aria-disabled` y se ve «Máximo 20 rutinas».
- **CA-13 Empezar:**
  - «Empezar plantilla Empuje» abre Live Mode con «Press de banca plano con barra», «Empuje · Ejercicio 1 de 5», «Después: Press inclinado con mancuernas» y 3 filas vacías;
  - el borrador guardado lleva `rutina.indice === 0`;
  - con historial se ve «La última vez» y el texto gris de la serie 1 son los valores de entonces;
  - sin historial, el texto gris de las reps es «8».
- **CA-14 Avanzar:**
  - al rellenar y pulsar «Guardar y seguir: pasar a Press inclinado con mancuernas», `guardarEntrenamiento` recibe la fecha elegida, Live Mode muestra «Ejercicio 2 de 5» con 3 filas y el borrador queda con `indice: 1` y `seriesDetalle: []`;
  - en el último, el botón es «Terminar y guardar ejercicio»; al guardarlo, Live Mode se cierra y el borrador se borra;
  - en un día pasado, todos los registros llevan esa fecha.
- **CA-15 Saltar y salir:**
  - «Saltar <ej.>» con la tabla vacía avanza sin alerta y sin llamar a `guardarEntrenamiento`; con algo escrito abre la alerta «Saltar ejercicio»; en el último, cierra;
  - la X abre «Salir de la rutina» y «Salir» cierra, borra el borrador y deja en la lista lo ya guardado.
- **CA-16 Reanudar:** un borrador con `rutina.indice: 1` y el ejercicio 2 abre Live Mode en «Ejercicio 2 de 5». Con el índice fuera de rango o un nombre distinto, se abre sin la línea de rutina.
- **CA-17 Sin rutina:**
  - siguen verdes, sin tocarlos, `entrenosV2`, `editarEjercicioUI`, `objetivoSerie`, `datosSeguros`, `diasPasados` y `notaEjercicioUI`;
  - `guardarSesionActivaDraft` sin rutina no escribe la propiedad `rutina`.
- **CA-18 Estático:**
  - los archivos nuevos no tienen `accessibilityState`, `toISOString` ni `new Date('`;
  - todo lo táctil tiene `accessibilityRole` y `accessibilityLabel`;
  - los nuevos componentes entran en `escala4pt.test.js`.
- **CA-19:** `npm run gate` en verde. Los snapshots que cambien (la fila de botones de Entrenos), justificados.

## 5. Decisiones abiertas (ian dormido; opción elegida)
1. **«3 plantillas»** se entiende como 3 programas con 6 rutinas: Cuerpo completo; Torso y Pierna A; Empuje, Tirón y Pierna B.
2. **Precarga:** filas vacías con el texto gris de la última vez, y la tarjeta «Repetir / Usar objetivo» visible. No se precargan valores reales.
3. **Reps:** no se editan en el editor; solo las series, de 1 a 20.
4. **Límites:** 20 rutinas, 12 ejercicios por rutina y nombre de 40 caracteres.
5. **Nombres únicos** solo entre las rutinas propias.
6. **«Guardar el día»** vive en la pantalla de rutinas.
7. **Rutina en curso** dentro del borrador de Live Mode, sin clave aparte.
8. **Botones** «Rutinas» y «Registrar cardio» en una fila de dos.
