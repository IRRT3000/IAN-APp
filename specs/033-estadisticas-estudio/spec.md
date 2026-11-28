# Spec 033: Estadísticas de Estudio

> Redactada por Claude Code el 2026-11-28, en el trabajo nocturno pedido por el dueño (roadmap: 033 Estudio).

## 1. Problema
La pestaña Estudio enseña las sesiones de un día o de una materia, y un resumen con IA del día. No dice cuánto se estudia por semana, en qué materias se va el tiempo ni si se mantiene el hábito.

## 2. Requerimientos Funcionales
- **RF-1 (Rachas genéricas).** Nueva utilidad pura `src/utils/rachas.js`, reutilizable por la Spec 034:
  - `rachaDias(fechas, hoy)` recibe fechas `YYYY-MM-DD` (con repetidas) y devuelve `{ actual, mejor, ultimaFecha }`.
  - `actual` cuenta días seguidos con actividad que terminan hoy. Si hoy no hay actividad pero ayer sí, la racha sigue viva y cuenta hasta ayer (el día aún no termina). Si tampoco ayer, `actual` = 0.
  - `mejor` es la racha más larga del historial. Se ignoran fechas inválidas y futuras.
  - Fechas locales (sin `toISOString` ni `new Date('YYYY-MM-DD')`).
- **RF-2 (Cálculos de estudio).** Nueva utilidad pura `src/utils/estadisticasEstudio.js`:
  - `inicioSemana(fecha)`: lunes de la semana de esa fecha (la app muestra los calendarios de lunes a domingo).
  - `minutosPorSemana(sesiones, hoy, semanas = 8)`: lista ascendente de `{ inicio, minutos }`; la última es la semana actual, y las semanas sin sesiones valen 0.
  - `minutosPorMateria(sesiones, hoy, dias = 30)`: `{ materiaId, minutos, sesiones }` de los últimos 30 días contando hoy, de mayor a menor minutos.
  - `formatearDuracion(minutos)`: «45 min», «2 h», «2 h 15 min».
  - `formatearDuracionLarga(minutos)` para el lector: «0 minutos», «1 minuto», «45 minutos», «1 hora», «1 hora 20 minutos», «3 horas 20 minutos».
  - `mediaSemanal(semanas)`: `Math.round(suma / número de semanas)`, contando las semanas en 0 y la actual aunque esté incompleta.
  - En un empate de minutos por materia, el orden es por `materiaId` ascendente.
  - `esFechaValida` pasa a `utils/dateUtilsLocal` (la Spec 032 la reexporta), para que `rachas.js` no dependa de un módulo de dominio.
  - Ignora sesiones con fecha inválida o futura, o con minutos no positivos.
- **RF-3 (Tarjeta «Estadísticas»).** Nuevo `src/components/EstadisticasEstudioCard.jsx`, en el pie de la lista de Estudio en modo por día, antes de la tarjeta de resumen con IA. Usa todo el historial: aparece aunque el día elegido esté vacío, y no aparece si el historial no tiene ninguna sesión válida ni al filtrar por materia. Recibe `fechaHoy` (de `useEstudio`) como prop obligatoria y va con `React.memo`. Archivo plano `src/components/EstadisticasEstudioCard.jsx` (no hay carpeta `estudio/`).
  - Tres cifras: «ESTA SEMANA» (duración), «RACHA» («1 día» / «N días», con «Mejor: M» debajo) y «MEDIA» (media semanal de las 8 semanas, con el texto «por semana»). Cada cifra se lee agrupada («Esta semana: 3 horas 20 minutos»).
  - Gráfica de 8 barras con `View` (altura proporcional a los minutos, máximo 96 px, mínimo 4 px si hay minutos y 0 si no), la semana actual resaltada, y bajo cada barra el `DD/MM` del lunes solo en barras alternas empezando por la última. Es una imagen accesible con el resumen «Estudio por semana en las últimas 8 semanas: esta semana 3 horas 20 minutos, la mejor 5 horas», donde «la mejor» es el máximo de las 8 semanas. Las barras y fechas están ocultas al lector (`aria-hidden`, `accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"`).
  - Lista «ÚLTIMOS 30 DÍAS» con como mucho 5 materias: nombre, duración y una barra horizontal relativa a la primera. Cada fila se lee «Matemáticas: 4 horas, 6 sesiones» («1 sesión» en singular). Una sesión cuya materia ya no existe sale como «Sin materia» (lo resuelve `obtenerMateriaPorId`). Si hay más materias, una nota «y N materias más».
  - Texto de `components/base/Texto`, tokens del tema, cero emojis, iconos `Feather`.
- **RF-4 (Reglas).** Inmutable, sin dependencias nuevas, cálculos con `useMemo`.

## 3. Fuera de alcance
- Metas de horas de estudio.
- Estadísticas por materia dentro del filtro de materia.
- Notificaciones de racha.

## 4. Criterios de Aceptación
- **CA-1.** `rachaDias` con pruebas: racha que termina hoy; racha viva que termina ayer; racha rota (anteayer) da 0; `mejor` mayor que `actual`; duplicadas, inválidas y futuras ignoradas; cruza mes, año y 29 de febrero; sin fechas da `{ 0, 0, null }`.
- **CA-2.** `estadisticasEstudio` con pruebas: `inicioSemana` de un domingo, un lunes y un día que cruza de mes/año; `minutosPorSemana` con 8 semanas, ceros y la actual al final; `minutosPorMateria` con el corte de 30 días (incluye −29, excluye −30) y orden; `formatearDuracion` de 0, 45, 60, 135; `formatearDuracionLarga` de 0, 1, 60, 80, 135; `mediaSemanal` con ceros; empates por `materiaId`; minutos como texto, NaN, 0 y negativos ignorados.
- **CA-3.** Test de UI: con sesiones de prueba se ven las tres cifras con sus etiquetas accesibles exactas, la imagen con su resumen y las filas de materias con nombre resuelto (y «Sin materia» si no existe); plurales («1 día», «1 sesión»); con más de 5 materias sale la nota; con el día vacío pero historial, la tarjeta sale; sin sesiones válidas no aparece. El archivo nuevo no usa `accessibilityState`.
- **CA-4.** `npm run gate` pasa sin cambios en snapshots existentes.
- **CA-5.** En el emulador Android: crear 2 sesiones de estudio de hoy en materias distintas muestra la tarjeta con las cifras, la barra de esta semana y las materias; con letra al 130 % ninguna cifra ni nombre de materia queda truncado con «…» (captura); borrar después los datos de prueba.
