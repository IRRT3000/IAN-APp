# Informe de la noche 2026-12-02 → 03

Rama `claude/project-thread-apyu20` (sin merge a main, sin release).

## Qué se hizo
- **Ronda 2 arreglada (Specs 263–270):** consejo del día sin repetirse, tildes y recortes de la IA, semana coherente, foto sin comida, proteína sin pesas, ejercicios corporales y por tiempo, Estudio con materia al empezar, interruptores accesibles.
- **Progresión con IA (Specs 271, 272, 273a y 273b):** tarjeta «Próxima sesión» con la decisión de la app (subir, repetir o descargar), la IA solo la redacta, «Usar en mi próxima sesión» y la sugerencia dentro del modo en vivo. Cada spec trae su apartado «Impacto en el resto de la app».
- **Skill `ronda-testers`** (`.agents/skills/ronda-testers/`): perfiles distintos prueban la app, entregan un informe fijo y Claude prioriza, planifica, implementa, revisa y hace commit en un loop con criterios de parada.
- **Ronda 3 (IA simulada):** testers Andres, Diego, Nico y Sofia. 38 hallazgos, 17 arreglados en las Specs 274–278.
- **Ronda 4 (IA real):** testers Mateo, Raul, Sofia y Valeria. 35 hallazgos, 15 arreglados en las Specs 279–283 (más 3 de la ronda 3).

## Notas de los testers
- Ronda 1: 7. Ronda 2: 8. Ronda 3: 7 a 7,5. Ronda 4: Sofia 8, Valeria 7, Mateo 7, Raul 7.

## Pruebas
- `npm run gate` en verde al cerrar: 341 suites, 5322 tests.

## Ideas planificadas (no implementadas, esperan permiso de Ian)
- R3-2 pista visible en los botones de IA sin clave.
- R3-12 aviso si la media semanal de kcal queda muy por debajo de la meta.
- R3-13 progreso de cardio (ritmo, km por semana).
- R3-15 Estudio apagado por defecto o preguntado en el alta.
- R3-33 meta de sueño según la edad.
- R4-12 aviso suave con una meta de peso baja en menores.
- R4-13 aviso con metas de kcal muy bajas en adultos (y su umbral).
- R4-26 «Objetivo de hoy» en ejercicios por tiempo.
- R4-33 calistenia: sin «Kilos movidos 0 kg» y planes de 2 días.
- R4-34 IA incluida sin clave propia (va con el proxy del lanzamiento).

## Decisiones para Ian (PENDIENTE-IAN en `progreso.md`)
- R3-7: ¿proponer más peso a quien ya sube cada sesión?
- R3-31: ¿una caminata cuenta como día de entreno para la meta semanal?
- Spec 283: «Peso de hoy» en «Editar perfil» pasa a ser el peso actual.

## Para la siguiente ronda
- 11 hallazgos de la ronda 4 sin verificar (R4-18 a 20, 22, 23, 25, 28 a 32).
- Se paró en 4 rondas (el máximo de la skill), con la clave borrada al cerrar.
