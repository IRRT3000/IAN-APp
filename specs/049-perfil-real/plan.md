# Plan — Spec 049

## Archivos
- `src/utils/useMetaNutricionActiva.js`: `perfilCompleto` añade `perfil?.onboardingCompletado === true`. `resolverMetaParaMostrar` ya lo usa.
- `src/components/onboarding/base.js`: etiquetas (`tag`) y `subtitulo` de `CATALOGO_OBJETIVOS` según RF-2.
- Tests: `inicioV2.test.js` (el `PERFIL` de prueba suma `onboardingCompletado: true`; caso nuevo con `PERFIL_USUARIO_BASE`), `caracterizacionOnboarding.test.js` (la regex de jerga suma los textos de RF-2) y snapshots del onboarding.

## Decisiones
- No se toca `cargarPerfilUsuario` (lo usan muchas vistas y cálculos): la distinción vive en `perfilCompleto`, que es lo que decide qué se muestra.
- `onboardingCompletado` ya se guarda en true al terminar el onboarding (`storage.js`, Spec 010) y viaja en el respaldo.

## Riesgos
- Un usuario antiguo con perfil guardado antes de la Spec 010 podría no tener `onboardingCompletado`: en ese caso `App.js` ya le abre el onboarding al arrancar, así que el comportamiento es coherente.
