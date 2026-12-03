---
name: ronda-testers
description: >-
  Ciclo completo de rondas con testers simulados para IXN: preparar la versión web, lanzar 3–4 testers con perfiles variados, deduplicar y verificar hallazgos, decidir con el equipo qué se arregla, pasarlo por el flujo de specs de CLAUDE.md, pasar la puerta de calidad y repetir hasta un criterio de parada. Pensada para que una sesión de Claude la haga sola, también de noche. Úsala cuando Ian pida «ronda de testers», «que lo prueben usuarios» o «trabaja de noche probando y arreglando».
---

# Ronda de testers (`ronda-testers`)

Los testers son agentes que usan la app compilada para web como si fueran personas reales, durante varios días simulados. Sirven de **primer filtro barato**, no sustituyen a usuarios reales: son complacientes, exploran todo y casi no expresan frustración. Por eso cada hallazgo se verifica y lo negativo pesa más.

Plantillas en esta carpeta: `brief-tester.md` (brief con marcadores `{{...}}`) y `plantilla-informe.md`.

## Reglas que no se rompen

- **Nunca merge a `main`, nunca release, nunca push a otra rama que no sea la de trabajo** (y push solo si las instrucciones de la sesión lo piden). Nunca `git push --force`, `git reset --hard` sobre commits ajenos ni borrar ramas. La APK release solo la lanza Ian a mano.
- **Ideas nuevas solo se planifican** (cualquier tamaño): todo lo que añade una función o comportamiento que la app no tenía se anota como propuesta y se deja para Ian; no se implementa. Solo se implementan arreglos de bugs y de quejas sobre algo que ya existe.
- **No preguntar a Ian de noche.** Si hay una duda, decidir lo más conservador, anotarla en `PENDIENTE-IAN` del archivo de progreso y seguir.
- **La clave de Gemini** solo vive en la variable de entorno `GEMINI_KEY`; nunca se imprime (`echo`, `env`, `printenv`, `set -x`), nunca sale en capturas, informes, logs, `hallazgos.json` ni commits, y se borra al final (`unset`, y borrar cualquier archivo temporal que la contenga). Al leer `localStorage` se omite siempre la entrada que guarda la clave. Antes de **cada** commit: `git diff --cached | grep -cE 'AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z_-]{20,}'` debe dar `0`, y si `GEMINI_KEY` existe, `git diff --cached | grep -cF "$GEMINI_KEY"` también (usar `-c` o `-l`, nunca mostrar la línea).
- **No repetir lo que ya falló.** Antes de intentar algo, mirar el archivo de progreso y `TROUBLESHOOTING.md`. Si un arreglo falló dos veces, se marca como atascado y se pasa al siguiente.
- Todo el flujo de `CLAUDE.md` sigue vigente (plan → revisión → implementación → revisión de código → commit; disciplina quirúrgica; ahorro de tokens).

## Modo noche: cómo trabajar sin nadie mirando

1. **Rama aparte.** Trabajar en la rama de trabajo actual; si es `main` (o no hay rama de trabajo), crear `claude/ronda-testers-AAAAMMDD` con `git switch -c`. Commits pequeños y descriptivos, uno por spec, para poder revertir solo el paso malo.
2. **Archivo de progreso** `testers/ronda-AAAAMMDD/progreso.md` (fuera de `specs/`). Se escribe tras cada paso: ronda, paso actual, hallazgos y su estado, specs abiertas, commits hechos, errores, intentos fallidos, `PENDIENTE-IAN` y llamadas a la IA gastadas. El estado vive en archivos y en git, nunca en la memoria de la sesión.
3. **Lista de hallazgos en JSON** `testers/ronda-AAAAMMDD/hallazgos.json`: cada hallazgo con `id`, `titulo`, `tipo`, `gravedad`, `confianza`, `estado` (`pendiente`/`verificado`/`descartado`/`no-concluyente`/`planificado`/`en-spec`/`arreglado`/`atascado`), `decision` (una frase) y `spec`. `planificado` = idea nueva dejada para Ian. Al avanzar solo se cambia `estado` y `spec`; no se borran ni se reescriben hallazgos para «parecer terminado».
4. **Arranque fijo de cada sesión o vuelta:** `pwd`, `git status`, `git log --oneline -15`, leer `progreso.md`, `hallazgos.json`, `MEMORY.md` y `TROUBLESHOOTING.md`, y comprobar que la versión servida arranca antes de tocar nada.
5. **Una unidad de trabajo por vuelta** (una ronda de testers o una spec). No dejar varias cosas a medias.
6. **Checkpoint** tras cada paso del ciclo: actualizar `progreso.md` y, si hay código aprobado, commit.
7. **Si te atascas:** anotar el bloqueo y lo intentado, commit de lo que esté aprobado, marcar `atascado` y pasar a lo siguiente. Si no queda nada útil, ir al **paso 9 del Ciclo (Cierre)**.
8. **Límite de uso o de cuota alcanzado:** no improvisar ni bajar la calidad. Guardar el progreso (checkpoint), esperar a que se renueve la cuota (o programar la reanudación con `/loop` o una tarea programada si existe) y al volver empezar por el arranque fijo. Si la hora límite llega antes, ir directo al **paso 9 del Ciclo (Cierre)**.
9. **Permisos:** no saltarse las aprobaciones del sistema de permisos. Lo autónomo se limita a lo que ya está permitido en esta sesión.

## Antes de empezar: fijar topes

Escribir en `progreso.md` al inicio:

- **Hora límite** (por defecto, 08:00 hora local si es de noche, o la que diga Ian).
- **Máximo de rondas** (por defecto 4) y **máximo de specs por ronda** (por defecto 5).
- **Presupuesto de IA:** 8–12 llamadas a Gemini por tester y ronda.
- **Tope de subagentes lanzados** por ronda (por defecto 12) para no disparar el gasto.

Y crear `testers/ronda-AAAAMMDD/` con `progreso.md`, `hallazgos.json` (`[]`) e `informes/`. Con `AAAAMMDD` = fecha local de arranque (`date +%Y%m%d`), la misma toda la noche.

**Herramientas (una vez):** Playwright no es dependencia del repo y no se añade (`package.json` no se toca). Instalarlo fuera del repo: `mkdir -p /tmp/ixn-pw && cd /tmp/ixn-pw && npm init -y && npm i playwright && npx playwright install chromium` (si ya existe, reutilizarlo). Esa carpeta es `{{RUTA_PLAYWRIGHT}}` del brief. Si no se puede instalar (red, permisos), anotarlo y ir al Cierre: sin navegador no hay ronda.

## Ciclo

### 1. Preparar la versión

- `npm run build:web` (es `expo export --platform web`), copiar `dist/` a una carpeta temporal fuera del repo (p. ej. `/tmp/ixn-web`) y servirla en estático en segundo plano en un puerto **fijo** (`python3 -m http.server 8099 --bind 127.0.0.1 --directory /tmp/ixn-web`). Cambiar de puerto deja el localStorage vacío (INC-051): usar siempre el mismo toda la noche.
- Comprobar con `curl -sf http://127.0.0.1:8099/ >/dev/null` que responde. Anotar en `progreso.md` el commit compilado (`git rev-parse --short HEAD`) y el puerto.
- Si la compilación o el servidor fallan dos veces seguidas, anotarlo y ir al Cierre.

### 2. Elegir perfiles

- 3–4 testers con perfiles distintos en edad, objetivo, nivel técnico, constancia y apartados que usa (entreno, comida, estudio, sueño, agua, ánimo, físico).
- **Rotar:** no repetir el mismo trío de la ronda anterior; conservar como mucho uno para comprobar sus quejas («queja anterior → arreglado / sigue / empeoró»).
- **Siempre uno que intenta romper:** datos raros (vacíos, negativos, emojis, textos muy largos, fechas en cambio de mes y año), doble toque, cerrar a medias, sin conexión, recargar a mitad de un guardado.

### 3. Lanzar testers

- Rellenar `brief-tester.md` por tester (todos los `{{...}}`; borrar los comentarios `<!-- -->`) y lanzarlos en paralelo como subagentes de propósito general (con Bash), pasando el brief completo como tarea. `{{DIR_INFORMES}}` = `testers/ronda-AAAAMMDD/informes/r{{RONDA}}` (ruta absoluta); `{{DIR_PERFIL}}` = `/tmp/ixn-perfiles/r{{RONDA}}-{{NOMBRE}}`. Los testers **no compilan, no tocan el repo y no hacen commits**; solo escriben en su carpeta de informes.
- Playwright (Node): perfil persistente por tester (`chromium.launchPersistentContext(dir, {viewport: {width: 412, height: 915}})`), perfil nuevo en cada ronda (como alguien que instala la app). Días simulados: al menos 4–5 días con mañana, tarde y noche. Para cada momento, abrir el contexto persistente, `page.clock.install({ time: new Date(AAAA, MES0, D, H, M) })` (mes desde 0) **antes** del `goto`, usar la app y cerrar el contexto (el mismo `dir` conserva los datos). No usar `setFixedTime` (deja pestañas sordas tras cerrar un modal, INC-042). Los diálogos de la app están en el DOM, no son `window.confirm`. Hacer `click()` en un campo antes de teclear (INC-051).
- **IA real solo si existe `GEMINI_KEY` en el entorno** (comprobar con `test -n "$GEMINI_KEY"`, sin imprimirla). El tester la pega en Ajustes con `page.fill(selector, process.env.GEMINI_KEY)` y jamás la escribe en texto. Si no existe, IA simulada: `await context.route('https://generativelanguage.googleapis.com/**', r => r.abort())` en cada contexto, y decirlo en cada informe y en el informe final: «IA simulada, sin valorar respuestas reales».
- Esperar a todos los testers. Si uno falla o no entrega informe, se anota en `progreso.md` y se sigue con los demás (no se relanza más de una vez).
- Pedir que cada guardado importante se compruebe **leyendo el estado guardado** (localStorage) además de mirar la interfaz.

### 4. Recoger, deduplicar y verificar

- Juntar los informes en `hallazgos.json`. Unir los que describen lo mismo aunque aparezca en varias pantallas.
- Clasificar: `bug`, `ux` (molesto pero esperado), `entorno` (fallo del montaje de prueba, no de la app), `idea` o `no-concluyente`. Dar confianza alta/media/baja.
- **Verificar lo dudoso reproduciéndolo**: un subagente distinto, desde un perfil nuevo, con los pasos del informe. Si no se reproduce, `descartado` (o `no-concluyente` si hay captura clara). Lo solo visual se acepta con captura.
- Desconfiar de los elogios vagos y dar peso a cualquier frustración, confusión o abandono que mencionen.

### 5. Decidir con el equipo

- Decide la sesión principal. Solo si hay hallazgos verificados de tipo `ux`, pasarlos en un único mensaje a `dis-ux` y `dis-critico` (`model: sonnet`), que solo proponen. Los agentes `mkt-*` solo si existen en `.claude/agents/` y el hallazgo toca precio, tienda o mensaje. Sin más consultas: la revisión del corte la hace `revisor-critico` al revisar el plan de cada spec.
- Criterio: **bugs y quejas reales sobre algo que ya existe sí se arreglan** (incluidas correcciones pequeñas de UX con esfuerzo S/M); **cualquier idea nueva solo se planifica** (`planificado`): se añade a `specs/PROPUESTAS-funcionalidades.md` con problema, propuesta y coste, sin código, y va al informe final.
- Anotar la decisión de cada hallazgo en `hallazgos.json` (`estado` y `decision`).

### 6. Agrupar en specs y aplicar el flujo

- Agrupar los hallazgos por zona del código en specs `specs/NNN-slug/` (siguiente número libre: `ls specs | grep -E '^[0-9]{3}-' | sort | tail -1` + 1) con `spec.md` (criterios `CA-n` medibles que citan el id del hallazgo), `plan.md` y `tasks.md`, en prosa clara. Respetar el máximo de specs por ronda; lo que no quepa queda `verificado` para la ronda siguiente.
- Seguir el flujo obligatorio de `CLAUDE.md` para cada spec, una a una: plan escrito por la sesión principal (sin `planificador`) → `revisor-critico` (`model: sonnet`, 1 ronda; re-revisión solo de lo corregido y solo si hubo `BLOQUEANTE`) → `implementador` → `revisor-critico` completo (modelo heredado) → commit en la rama de trabajo. Sin `PLAN_APROBADO` no se implementa; sin `CODIGO_APROBADO` no hay commit. Si el código se rechaza dos veces, revertir los cambios sin commit de esa spec (`git restore`/`git checkout --` solo sobre sus archivos) y marcar el hallazgo `atascado`.
- Archivos de más de 500 líneas: localizar con `grep` y leer solo el rango (regla de `CLAUDE.md`).
- Tras un fallo de test, repetir solo lo que falló.
- Commit con los mensajes y líneas de atribución que pida la sesión, tras la comprobación de la clave de las reglas.

### 7. Puerta de calidad

- `npm run gate` (lint + test + bundle:check) una vez, con todas las specs de la ronda. Si falla, arreglarlo antes de seguir; si no se puede, revertir el commit culpable y marcar su hallazgo `atascado`.

### 8. Volver a probar y repetir

- Recompilar, servir en el mismo puerto y lanzar una ronda nueva (paso 2, con perfiles rotados) que también confirme que lo arreglado está arreglado.
- **Parar cuando se cumpla cualquiera** (comprobable, anotar cuál en `progreso.md`):
  - 2 rondas seguidas sin hallazgos importantes (ningún `bug` verificado de gravedad bloqueante o molesto).
  - Hora límite alcanzada, o no da tiempo a una ronda completa más el paso 9.
  - Máximo de rondas alcanzado.
  - Límite de uso que no se renueva antes de la hora límite.
  - Rendimientos decrecientes: en la última ronda se arreglaron menos de 2 hallazgos o todo lo pendiente está `atascado`.
  - Existe el archivo `testers/ronda-AAAAMMDD/STOP` (parada manual).
  - Fallo de entorno que impide una ronda (Playwright, compilación o servidor fallan dos veces).
- Comprobar estos criterios al terminar cada ronda (paso 7) y al empezar cada vuelta. Si ninguno se cumple, volver al paso 1.

### 9. Cierre

- **Borrar la clave:** antes del `unset`, si `GEMINI_KEY` existe, `grep -rlF "$GEMINI_KEY" . /tmp/ixn-* --exclude-dir=node_modules` debe salir vacío (solo nombres de archivo, nunca contenido); si sale algo, borrar ese archivo o la línea, sin mostrarla. Luego `grep -rlE 'AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z_-]{20,}' testers/` vacío, `unset GEMINI_KEY` y `rm -rf /tmp/ixn-perfiles /tmp/ixn-web` (los perfiles de navegador guardan la clave). Las capturas no se pueden escanear: revisar que ninguna sea de la pantalla de Ajustes con el campo de la clave visible. Parar el servidor estático.
- **Commit final** de `testers/ronda-AAAAMMDD/` (progreso, hallazgos, informes, capturas e `INFORME.md`), `MEMORY.md` y `TROUBLESHOOTING.md`, tras la comprobación de la clave.
- **Informe final para Ian** (`testers/ronda-AAAAMMDD/INFORME.md`, máx. ~40 líneas): rondas hechas y motivo de parada; notas por tester y su evolución; qué se arregló (spec y commit); qué quedó atascado y por qué; ideas solo planificadas; `PENDIENTE-IAN`; si la IA fue real o simulada y cuántas llamadas se gastaron; rama y comandos para revisar (`git log`, `git diff main...`, `npm run gate`). Recordar que no hay merge ni release.
- **Memoria:** actualizar `MEMORY.md` (estado de la rama, specs nuevas, próxima acción) y llevar a `TROUBLESHOOTING.md` solo los fallos nuevos y reutilizables. Ambos en unas 50 líneas.

## Fuentes

- Ralph loop: https://stevekinney.com/writing/the-ralph-loop
- Anthropic, arneses para agentes largos: https://anthropic.com/engineering/effective-harnesses-for-long-running-agents
- OpenAI, tareas largas con Codex: https://developers.openai.com/blog/run-long-horizon-tasks-with-codex
- Criterios de parada: https://blakecrosley.com/en/blog/ralph-agent-architecture y https://dev.to/thebasedcapital/why-your-overnight-ai-agent-fails-and-how-episodic-execution-fixes-it-2g50
- Claude Code de noche: https://dev.to/builtbyzac/running-claude-code-overnight-what-works-and-what-breaks-3bh8
- Tareas programadas: https://code.claude.com/docs/es/scheduled-tasks.md
- Bug bash con agentes y reproducción: https://momentic.ai/docs/guides/explore/bug-bash
- Agente que caza bugs de noche: https://dev.to/debs_obrien/an-agent-that-hunts-bugs-in-my-app-while-i-sleep-2fe0
- Límites de usuarios sintéticos: https://nngroup.com/articles/synthetic-users/ y https://arxiv.org/html/2509.21501v1
- Verificación y falsos positivos: https://ceur-ws.org/Vol-4249/paper4.pdf y https://arxiv.org/html/2507.02306v1
