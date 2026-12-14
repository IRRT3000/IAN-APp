# CLAUDE.md — IXN (app fitness)

App móvil local-first en React Native + Expo (SDK actual), también en web. Registro y análisis de entrenamientos, comidas, estudio, agua, ánimo, sueño y físico, con IA (Gemini) en cada apartado.

## Memoria e incidencias
- Al empezar: leer `MEMORY.md` y `TROUBLESHOOTING.md`. Al terminar: actualizar `MEMORY.md`; tras cada spec o falla relevante, evaluar si va en `TROUBLESHOOTING.md`.
- Ambos en ~50 líneas como máximo: resumir o quitar lo obsoleto. Nunca guardar claves, tokens ni datos sensibles.

## Expo y herramientas
- Dependencias SIEMPRE con `npx expo install <paquete>` (prohibido `npm i` para librerías nativas). Ante fallos, `npx expo-doctor`.
- No tocar `ios/` ni `android/` a mano.

## Arquitectura
- `StyleSheet` nativo y tokens de `src/theme/tokens.js` (colores, `fontSize`, `typography`, espacios, radios). Cero hex o tamaños sueltos.
- Persistencia con `@react-native-async-storage/async-storage`.
- Inmutabilidad estricta (`[...prev, nuevo]`, `{...obj}`).
- Fechas locales `YYYY-MM-DD`. Prohibido `toISOString()` y `new Date("YYYY-MM-DD")` (pasan a UTC y desfasan días).
- Respuestas de Gemini siempre en JSON con esquema válido.
- `__tests__/spec296SinCajasNuevas.test.js` vigila las cajas con fondo de superficie, los usos de `<Tarjeta` y los bordes discontinuos. Además de los controles y contenedores existentes, `__tests__/fixtures/cajasPermitidas.json` registra por archivo y estilo las agrupaciones de la maqueta autorizadas en la Spec 328: anillos, calendario, calorías con macros, agua, comidas del día, resumen de entrenos y las cuatro guías de Entrenos, Nutrición, Estudio y Físico. Cada agrupación usa `TOKENS.colors.maqueta.tarjeta` y las medidas de `TOKENS.maqueta.tarjeta`.

## Flujo obligatorio de cada spec y bug
- plan → revisión del plan → implementación → revisión del código → commit. Prohibido aplicar cambios sin plan aprobado y sin revisión final.
- Carpeta `specs/NNN-slug/` con `spec.md` (criterios `CA-n` medibles), `plan.md` y `tasks.md`. `specs/` siempre en prosa clara.
- Ideas NUEVAS solo se planifican y se muestran a Ian; no se implementan sin su permiso.
- Ahorro de tokens: el plan lo escribe la sesión principal (sin `planificador`). Revisión del plan: `revisor-critico` con `model: sonnet`, 1 ronda (re-revisión solo si hubo `BLOQUEANTE`). Revisión del código: `revisor-critico` en el modelo heredado, completa. Chat breve.
- Tests: tras un fallo, re-ejecutar solo lo que falló; la suite completa (`npm run gate`) una vez al final.

## Disciplina de cambios (reglas 2 y 3 de forrestchang/andrej-karpathy-skills, MIT)
- Lo más simple primero: nada que el plan no pida; sin abstracciones de un solo uso ni opciones «por si acaso».
- Cambios quirúrgicos: tocar solo los archivos y líneas del plan; no «mejorar» código, comentarios ni formato vecinos; respetar el estilo existente.
- Borrar solo lo que tus cambios dejaron sin uso. El código muerto ajeno se anota en `tasks.md`, no se borra.
- Cada línea cambiada debe rastrearse a un `CA-n` o a un paso del plan; si no, `revisor-critico` rechaza.

## Archivos grandes
- Más de 500 líneas: prohibido leerlos completos. Localizar con `grep` y leer solo el rango. Hoy, entre otros: `services/storage.js`, `services/gemini.js`, `LiveModeModal`, `PanelConfiguracionLateral`, `NutricionView`, `EntrenamientosView`, `SesionEstudioModal`, `ResumenEstudioCard`. Ante la duda, `wc -l`.

## Agentes (`.claude/agents/`, instrucciones completas en `.agents/agents/`)
- `planificador` (solo lectura): plan paso a paso de una spec.
- `revisor-critico` (solo lectura): `PLAN_APROBADO` / `CAMBIOS_REQUERIDOS` y `CODIGO_APROBADO` / `CODIGO_RECHAZADO` con archivo:línea.
- `implementador`: único que escribe código y corre comandos, siguiendo el plan aprobado; no hace commit ni push.
- `subagente-ui` (diseño visual estático, paleta «Grafito y salvia») y `subagente-motion` (Reanimated, gestos, hápticos en `haptics.js`).
- Equipo de diseño `dis-director`, `dis-sistema`, `dis-ux`, `dis-critico`: contexto común en `.agents/design-team.md`; solo proponen.
- Skills del proyecto en `.agents/skills/<nombre>/SKILL.md`; leerlas por ruta cuando apliquen.
