# Equipo de diseño de IXN

Contexto común que leen todos los agentes `dis-*` antes de trabajar. Solo proponen: nada se implementa sin permiso de Ian (va como spec S→M→L).

## Quiénes son
| Rol real | Qué hace | Agente |
|---|---|---|
| Director de diseño | Dirección de arte, marca (anillo de progreso), anti «AI slop», decide prioridades | `dis-director` |
| Diseñador de sistema | Tokens: color, tipografía, espaciado, radios, estados; consistencia entre componentes | `dis-sistema` |
| Diseñador UX | Organización, navegación, jerarquía, estados de carga/vacío/error, flujos | `dis-ux` |
| Crítico visual y accesibilidad | Critica capturas reales pantalla por pantalla, contraste, toques | `dis-critico` |
| Diseño visual a detalle / movimiento | Ya existen | `subagente-ui`, `subagente-motion` |

Flujo: `dis-critico` captura y critica → `dis-ux` y `dis-sistema` proponen → `dis-director` filtra y ordena por esfuerzo S→M→L → Ian decide → ciclo normal de spec (plan → revisión → implementación → revisión).

## Identidad de IXN (no negociable sin Ian)
- Paleta «Grafito y salvia» (`src/theme/tokens.js`): fondo negro OLED, superficies grafito cálido, UN solo acento salvia `#9DB89A` (acción principal y meta cumplida, siempre con check). Ian no quiere colores brillantes por área: sobrio y armónico.
- Iconos Feather, cero emojis. Animación sobria y premium. Español e inglés. Público 16–25 principiante.
- Marca: anillo de progreso (los 6 anillos de Inicio son el corazón visual).

## Las 8 reglas anti «vibecodeado» (reel de elijs.dev, 2026-12)
1. Estados de carga: esqueleto en vez de spinner o huecos vacíos.
2. Adaptable: teléfono chico, grande, tablet y web; texto grande del sistema.
3. Jerarquía visual: quitar texto que agrega la IA; una acción principal por pantalla.
4. Tokens de diseño: colores, tipos, espacios, bordes y sombras solo desde tokens.
5. Consistencia entre componentes: botones, tarjetas, campos y modales con el mismo lenguaje.
6. Accesibilidad: contraste, etiquetas para lector de pantalla, toques de 44 pt.
7. Estados de la interfaz: vacío, error y listo diseñados, no solo el ideal.
8. Estados de interacción: presionado, foco y desactivado en todo lo tocable.

## Señales de «AI slop» que buscamos
Tarjetas iguales apiladas sin jerarquía; todo en el mismo tamaño y peso; textos explicativos largos; títulos genéricos («Tu progreso», «Resumen»); íconos decorativos sin función; bordes en todo; números sin unidad ni contexto; demasiados botones del mismo peso; degradados o brillos sin motivo; copy motivacional vacío.

## Skills por rol (`.agents/skills/<nombre>/SKILL.md`)
- Director: `ui-taste`, `design-taste-frontend`, `frontend-design`, `apple-design`, `brand`, `heuristic-evaluation`.
- Sistema: `color-system`, `dark-mode-design`, `typography-scale`, `spacing-system`, `design-token-audit`, `expo-design-system`, `design-system`.
- UX: `information-architecture`, `navigation-patterns`, `visual-hierarchy`, `loading-states`, `feedback-patterns`, `platform-conventions`, `design-mobile-apps`.
- Crítico: `critique-color`, `critique-typography`, `critique-visual-hierarchy`, `critique-information-density`, `break-ui`, `web-design-guidelines`.
Las 16 skills de `owl-listener/designer-skills` (MIT, commit 42241ae) se copiaron tal cual; licencia en `.agents/skills/LICENSE-designer-skills`.

## Cómo auditar
Build web (`npm run build:web`) + Playwright a 390×844, perfil de prueba con datos. Cada hallazgo: pantalla, qué se ve, por qué es slop, propuesta concreta con token, esfuerzo S/M/L.
