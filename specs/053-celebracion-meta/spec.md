# Spec 053: Háptico y microcelebración al cumplir la meta semanal

> Redactada por Claude Code el 2026-11-28 (ronda 3). Cierra el punto 4 de `specs/037-rediseno-ui/diseno.md` §6 («meta cumplida: blanco a verde y háptico de éxito una vez por día y meta») que la Spec 045 dejó como propuesta.

## 1. Problema
Cumplir la meta semanal de entrenos solo cambia unos puntos a verde y un texto. No hay un momento que lo celebre, y el diseño lo pide como único momento de «celebración» de la app.

## 2. Requerimientos Funcionales
- **RF-1 (Cuándo).** La celebración ocurre cuando, estando en Entrenos, la semana pasa de «no cumplida» a «cumplida» por un registro (guardar un ejercicio, incluido un día pasado de esta semana con la Spec 051). Una sola vez por semana (lunes a domingo): se recuerda el lunes de la semana celebrada en AsyncStorage (`@fitness_tracker_celebraciones_v1`, `{ metaSemanal: 'YYYY-MM-DD' }`). Abrir la app con la meta ya cumplida no celebra.
- **RF-2 (Qué).** Háptico de éxito (`vibrarExito`), sonido `exito` (respeta el interruptor de sonidos), anuncio accesible «Meta de la semana cumplida» y una franja en la tarjeta resumen de Entrenos: icono `award` y «¡Meta de la semana cumplida!» en `accent` sobre `accentSubtle`, que aparece con escala 0.9 → 1 y opacidad (resorte suave, 300 ms) y se queda visible el resto del día de esa sesión. Con «reducir movimiento», aparece sin escala.
- **RF-3 (Inicio).** En la tarjeta «Esta semana», el texto de estado cumplido ya va en `accent`; se añade un icono `award` delante. Sin háptico (la celebración es en el momento del registro).

## 3. Fuera de alcance
Celebrar otras metas (calorías, proteína, estudio) y confeti o animaciones grandes.

## 4. Criterios de Aceptación
- **CA-1:** Tests del hook `useCelebracionMetaSemanal({ semana, hoy })`: no celebra al montar con la meta ya cumplida; celebra al pasar de no cumplida a cumplida; no celebra dos veces la misma semana (aunque se desmonte y vuelva a montar); vuelve a celebrar la semana siguiente; guarda el lunes en AsyncStorage.
- **CA-2:** Test de UI: en Entrenos, al recibir una lista nueva que cumple la meta aparece «¡Meta de la semana cumplida!» y se llama a `vibrarExito` y `anunciar`.
- **CA-3:** `npm run gate` en verde.
- **CA-4:** Emulador: con la meta semanal temporalmente en 1 y un ejercicio de prueba, aparece la franja y vibra; después se borra el ejercicio y la meta vuelve a 3 (su valor). Captura en `specs/037-rediseno-ui/capturas/fase15/`.
