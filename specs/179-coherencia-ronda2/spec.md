# Spec 179 · Coherencia (ronda 2 de testers)

Origen: /mnt/project-files/ixn-testers-2026-12-02/ronda2/hallazgos.md (Mariana y Luis). Aprobada por diseño y marketing.

## Criterios
- **CA-1 (R1).** La hoja «Registrar» de Inicio no ofrece Comida, Entreno, Peso ni Estudio si su pestaña está oculta (Spec 145). Cambia el CA-5 de la 145, que dejaba entrar a una pestaña oculta desde «Registrar».
- **CA-2 (R3).** La categoría de la materia («Escuela», «Personal») va en frase normal y no se corta: en la tarjeta de sesión la fecha baja de línea si no cabe; en Gestión de materias el nombre usa hasta 2 líneas.
- **CA-3 (F2).** En Entrenos, hoy y sin ningún entreno en el historial, el vacío ofrece «Ver planes en casa» (secundario) que abre la lista de rutinas.
- **CA-4 (F1).** La meta semanal dice «1 de 3 días esta semana» (como en Inicio) y la tarjeta del plan «Empiezo de cero · Semana 1 de 6 del plan»: ya no hay dos «Semana N de M».

## Fuera
- R6 («Sin récords hoy» tras 62,5×6 → ×7): ambos registros eran del mismo día y el récord se compara con días anteriores (Spec 059). Es correcto; se documenta.
