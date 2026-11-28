# Spec 077: Mapa de calor completo (entreno, comida, agua y estudio)

> Redactada por Claude Code el 2026-11-28 a petición del dueño: «que tome en cuenta el agua que tomaste y si estudiaste o no ese día, porque actualmente solo toma ejercicios y comida». Renumeración acordada: el botón «+» pasa a la 078, el consejo diario con IA a la 079 y la pasada por pestaña a la 080 y siguientes.

## 1. Problema
El tono de cada día del mapa (semana y mes de Inicio, «Tu año») solo mide dos cosas:
- **Comidas:** hasta 50 %, a razón de un tercio por comida.
- **Entreno o día de descanso:** 50 %.

El agua y el estudio, que la app ya registra, no cuentan. Un día con 3 L de agua y una hora de estudio se ve igual que uno vacío.

El dato se calcula en `calcularScoreVaso` (`src/utils/waterGlassEngine.js`) y se arma por día en `obtenerResumenAnualHabitos` (`src/services/storage.js`).

## 2. Requerimientos Funcionales
- **RF-1. Cuatro áreas con el mismo peso.** Cada área aporta una fracción entre 0 y 1, y la puntuación del día es la media de las áreas que cuentan:
  - **Entreno:** 1 si hubo al menos un ejercicio o el día está marcado como descanso.
  - **Comida:** la mayor de estas dos fracciones:
    - comidas registradas, a un tercio por comida (tope 1);
    - kilocalorías frente a la meta activa. Llegar al 90 % de la meta ya cuenta como 1.

    Sin meta de kilocalorías solo cuentan las comidas.
  - **Agua:** ml del día frente a la meta de agua, con tope 1. La meta es la propia, o la automática del perfil (Spec 073). Sin perfil completo ni meta propia se usan 2 L.
  - **Estudio:** 1 si ese día hay alguna sesión de estudio de más de 0 minutos.
- **RF-2. Compatibilidad con los días antiguos.** El agua solo cuenta a partir del primer día con agua registrada, y el estudio a partir de la primera sesión. Antes de esas fechas el día se mide como siempre, con entreno y comida a partes iguales. Así:
  - quien nunca registra agua o estudio no ve sus días más apagados;
  - los días previos a empezar a registrar no pierden tono.
- **RF-3. Niveles.** Se mantienen los 5 niveles y sus umbrales: 0, hasta 0,35, hasta 0,65, menos de 1, y 1. Con las 4 áreas, cada área cumplida sube un nivel: una es el nivel 1 y las cuatro, el nivel 4 (blanco).
- **RF-4. Colores.** Las celdas, la leyenda y el resumen del día usan los tonos cálidos de la paleta v3 «Grafito y salvia» (`TOKENS.colors.heatmap`), en lugar de los grises fríos antiguos. La escala sigue yendo de grafito a blanco cálido.
- **RF-5. Resumen del día.** Al tocar un día, el resumen muestra:
  - las 4 áreas, cada una con su icono, su detalle y lo que aporta (por ejemplo, «+25 %»):
    - Entreno: «3 ejercicios» o «Día de descanso»;
    - Comida: «2 de 3 comidas · 1800 kcal»;
    - Agua: «1,5 L de 3 L»;
    - Estudio: «45 min» o «Sin estudio».
  - Un área que todavía no cuenta (RF-2) dice «Aún no cuenta» y no muestra porcentaje.
  - El encabezado pasa de «VASO DE AGUA» a «DÍA COMPLETO», con su porcentaje.
  - Las fotos siguen como insignia opcional.
  - El contenido se desplaza si no cabe: 130 % de letra en 360 dp.
- **RF-6. Leyenda.** Bajo la escala de «Tu año», una línea: «Cada día suma 4 áreas: entreno o descanso, comida, agua y estudio.» El subtítulo de «Tu año» pasa a «Entreno, comida, agua y estudio de cada día». «Días activos» cuenta también los días con solo agua o solo estudio.
- **RF-7. El mapa se actualiza al momento.** Sumar agua (desde Nutrición o desde Inicio), cambiar la meta de agua o la de nutrición, y guardar, editar o borrar una sesión de estudio recalculan el mapa sin reiniciar la app.
- **RF-8. Fechas.** Todo con fechas locales `YYYY-MM-DD`, comparadas como texto. Nunca `toISOString` ni `new Date('YYYY-MM-DD')`.

## 3. Fuera de alcance
- Historial de metas: un día pasado se mide con la meta de hoy.
- Corte estable de RF-2: si se borra el primer día con agua o la primera sesión de estudio, el corte se mueve a la siguiente fecha.
- Meta de estudio configurable: el estudio es sí o no.
- Botón «+» (078), consejo diario con IA (079) y pasada por pestaña (080+).

## 4. Criterios de Aceptación
- **CA-1:** Tests puros del motor (`calcularAreasDia` y `calcularScoreVaso`):
  - un día con las 4 áreas da 1;
  - cada área sola da 0,25;
  - el agua a la mitad de la meta da 0,125;
  - las kilocalorías al 90 % de la meta cuentan como comida completa;
  - sin meta de kilocalorías solo cuentan las comidas;
  - sin agua ni estudio que cuenten, los tests antiguos dan lo mismo que antes (entreno y comida al 50 %);
  - las entradas inválidas valen 0.
- **CA-2:** Test de `obtenerResumenAnualHabitos` con datos en AsyncStorage:
  - un día con solo agua o solo estudio aparece en el mapa;
  - antes de la primera agua y del primer estudio, el día se mide con 2 áreas, y después con 4;
  - se usan la meta de agua y la de kilocalorías que recibe;
  - las fechas de otro año no entran.
- **CA-3:** Test del resumen del día:
  - se ven las 4 áreas con sus textos y porcentajes;
  - un área que aún no cuenta muestra «Aún no cuenta»;
  - aparece «DÍA COMPLETO».
- **CA-4:** Test de la actualización al momento:
  - `sumarAgua` y `guardarMetaAgua` avisan a quien escucha;
  - App recalcula el mapa con el aviso y al cambiar las sesiones de estudio.
- **CA-5:** La paleta del motor (`PALETA_NIVELES_VASO`) sale de `TOKENS.colors.heatmap`.
- **CA-6:** `npm run gate` en verde. En el emulador, al 100 % y al 130 % de letra en 360 dp, con datos de agua y estudio:
  - el mes de Inicio y «Tu año» muestran los tonos nuevos;
  - el resumen de un día con las 4 áreas se lee completo, desplazándose si hace falta.
