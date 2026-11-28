# Tareas — Spec 048
- [x] T1 Sustituir textos (RF-1)
- [x] T2 Test de caracterización y comprobación de textos antiguos (CA-1)
- [x] T3 Snapshots revisados (CA-2) y `npm run gate` (CA-3)
- [x] T4 Revisión de código (Opus)
- [x] T5 Capturas en web (CA-4)
- [x] T6 `MEMORY.md`

## Resultado (2026-11-28)
- Plan: `CAMBIOS_REQUERIDOS` sin BLOQUEANTE (Sonnet); aplicado (sin «PASO N DE 4» duplicado, textos que faltaban).
- `npm run gate`: 69 suites, 997 tests en verde. Snapshots del onboarding regenerados: el diff revisado solo cambia textos y etiquetas accesibles. El test de caracterización comprueba en todas las escenas que no queda jerga; `hooksExtraidos.test.js` actualiza las clasificaciones de IMC y experiencia.
- Revisión de código (Opus): `CODIGO_APROBADO` y re-revisión `CODIGO_APROBADO` tras quitar la jerga que quedaba (banner de sexo, celebración, objetivos, experiencia, IMC, «Guardando…», error de sexo).
- Emulador: el modo edición del perfil (Físico → Editar perfil) en sus cuatro pasos; capturas en `specs/037-rediseno-ui/capturas/fase11/`. Se salió sin guardar: el perfil no cambió.
- Queda para otra spec: los subtítulos de los objetivos («tejido adiposo», «OPTIMIZACIÓN DUAL») y rehacer el onboarding con una pregunta por pantalla.
