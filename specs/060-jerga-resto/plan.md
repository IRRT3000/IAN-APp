# Plan — Spec 060

## Archivos
- `src/components/LiveModeModal.jsx:483` (archivo de más de 500 líneas: se edita solo esa línea): `'LIVE MODE'` → `'EN CURSO'`.
- `src/components/ModalAnalisisComida.jsx:56` y `:259`: los dos textos de RF-2.
- `src/components/CambioFisicoView.jsx:63`: la etiqueta de RF-3.
- `src/components/entrenamientos/ModalProgresoEjercicio.jsx`: la línea de ayuda va justo después de `filaFichas`, unas 110–115 líneas.
- Tests:
  - `__tests__/fisicoV2.test.js:40` y `:58`: cambia el nombre del botón.
  - Añadir comprobaciones en `__tests__/progresoEjercicioUI.test.js` (ayuda del 1RM).
  - Para «EN CURSO», usar un test existente de Live Mode (con grep, por ejemplo `entrenosV2` o `liveMode*`).
  - Snapshots: regenerar el de CambioFisico si contiene la etiqueta.

## Cambios tras la revisión del plan (PLAN_APROBADO, Sonnet, sin BLOQUEANTE)
- **RF-4:** ya había una nota al pie sobre el 1RM («fórmula de Epley…»). En lugar de añadir otra línea, se reescribe esa nota: «1RM: el peso que podrías levantar una sola vez, estimado con tus series (hasta 12 repeticiones).» El test comprueba que aparece una sola vez.
- **Test de «EN CURSO»:** va en `entrenosV2.test.js` (`montarLive` sin `registroEditando`).
- **Snapshots:** no hay que regenerar ninguno, porque ningún snapshot contiene esos textos.

## Decisiones
- «EN CURSO» describe el estado de la sesión sin anglicismos y cabe en el badge.

## Riesgos
- Algún test busca «LIVE MODE» por texto. Se busca con grep antes de cambiarlo (ya comprobado: ninguno).
