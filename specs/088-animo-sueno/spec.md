# Spec 088: Ánimo y sueño en 2 toques, y Descubrimientos

> Redactada por Claude Code el 2026-11-28. Idea M del documento de ideas: «check-in de ánimo y sueño en 2 toques + Descubrimientos ("los días que entrenas estudias 35 min más")». Decisión provisional (pendiente de que ian confirme en la tarjeta): es un registro aparte, no un área nueva; no cuenta en anillos, mapa de calor ni racha.

## 1. Problema
IXN junta gym, comida, agua y estudio, pero no le dice al usuario cómo se relacionan. Las apps de referencia (Bearable, Exist) enganchan con hallazgos personales. Para eso hacen falta dos datos que hoy no hay: cómo te sentiste y cuánto dormiste.

## 2. Requerimientos
- **RF-1. Datos.** `@fitness_tracker_checkin_v1` = `{ 'AAAA-MM-DD': { animo?: 1–5, suenoHoras?: 0,5–14 en pasos de 0,5 } }`. Servicio `services/checkin.js` (`cargarCheckins`, `guardarCheckin(fecha, cambios)` inmutable, entradas inválidas fuera al leer). Viaja en el respaldo con saneado como el agua.
- **RF-2. Inicio: tarjeta «¿Cómo estás hoy?».** Debajo de «Siguiente acción». Ánimo: 5 botones en fila («1» a «5» con etiquetas «Muy mal», «Mal», «Normal», «Bien», «Muy bien»; radios con `aria-checked`). Sueño: «Dormiste» con «−»/«+» de 0,5 h (por defecto 7 h al primer toque, tope 0,5–14) y el valor «7,5 h». Cada toque guarda al momento y da un háptico ligero. Con ambos datos de hoy, la tarjeta se compacta en una línea («Hoy: Bien · 7,5 h de sueño») con «Cambiar».
- **RF-3. Descubrimientos.** `utils/descubrimientos.js` (puro) recibe los check-ins y el resumen por día (`resumenAnual`: entrenos, minutos de estudio) de los últimos 60 días hasta ayer y calcula, como mucho, estos hallazgos:
  1. Sueño ≥ 7 h frente a < 7 h → ánimo medio («Los días que duermes 7 h o más, tu ánimo es 0,8 puntos más alto»).
  2. Entreno sí/no → ánimo medio («Los días que entrenas, tu ánimo es …»).
  3. Entreno sí/no → minutos de estudio («Los días que entrenas estudias 35 min más»). No necesita check-ins.
  4. Sueño ≥ 7 h frente a < 7 h → porcentaje de días con entreno.
  Cada hallazgo exige al menos 7 días en cada grupo y una diferencia mínima (ánimo ≥ 0,5; estudio ≥ 10 min; entreno ≥ 15 puntos). Se dice «más» o «menos» según el signo. Se ordenan por tamaño relativo y se muestran los 2 primeros.
- **RF-4. Tarjeta «Descubrimientos».** En Inicio, después de la semana, solo si hay alguno. Cada línea es un texto; debajo, «Con tus últimos N días. Es una relación, no una causa: puede ser coincidencia.».

## 3. Fuera de alcance
Ánimo y sueño como áreas (anillos, mapa, racha), historial o gráfica de ánimo, más correlaciones, IA.

## 4. Criterios de Aceptación
- **CA-1:** Tests de `services/checkin.js`: guardar, mezclar, topes, saneado al leer.
- **CA-2:** Tests de `descubrimientos`: cada uno de los 4 con datos sintéticos, mínimo de 7 por grupo, umbrales, signo «más/menos», orden y tope de 2, hoy excluido.
- **CA-3:** Test de UI: elegir ánimo y sumar sueño guarda; con ambos se compacta y «Cambiar» la abre; la tarjeta de descubrimientos aparece con datos y no sin ellos.
- **CA-4:** Respaldo: la clave viaja y una entrada inválida se descarta sin perder las válidas.
- **CA-5:** `npm run gate` en verde; snapshots sin cambios o justificados.
