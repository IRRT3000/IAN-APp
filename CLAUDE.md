@AGENTS.md

## Claude Code en este proyecto
- Rol actual: Claude Code es el encargado del ciclo completo de cada spec y bug: plan → revisión del plan → implementación → revisión del código → commit. Usa los agentes `planificador`, `revisor-critico`, `implementador`, `subagente-ui` y `subagente-motion` (están en `.claude/agents/` y apuntan a `.agents/agents/`). Antigravity queda como apoyo opcional cuando el dueño lo pida.
- Ahorro de tokens: el plan lo escribe la sesión principal (sin lanzar `planificador`). Revisión de plan: `revisor-critico` con `model: sonnet`, 1 ronda; re-revisión solo si hubo `BLOQUEANTE`. Revisión de código: `revisor-critico` en el modelo heredado (Opus), completa. Chat en estilo breve; `specs/` siempre en prosa clara.
- Archivos grandes (>500 líneas): prohibido leerlos completos. Localiza primero con `grep` y lee solo el rango relevante con `offset`/`limit`. Hoy lo son, entre otros: `services/storage.js`, `services/gemini.js`, `LiveModeModal`, `PanelConfiguracionLateral`, `NutricionView`, `EntrenamientosView`, `SesionEstudioModal` y `ResumenEstudioCard`. Ante la duda, mide con `wc -l`.
- Las skills del proyecto están en `.agents/skills/<nombre>/SKILL.md`; léelas por ruta cuando apliquen.
