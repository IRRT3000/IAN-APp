# Spec 115: botón de IA en cada apartado

**Origen.** Respuesta 2 del grill-me de ian (2026-11-29, 18:43 UTC): «que aparezca siempre, solo que si no tienes clave pues que no lo puedas usar, porque cuando ya la saquemos todos tendrán acceso a la IA». El rumbo de IXN es tener IA en todos los apartados. Esta spec crea la base común y la aplica a todo lo que ya existe. Las specs siguientes la reutilizan: resumen del día (117), platos escritos (122) y gráfica por ejercicio (124).

## Situación actual
Ya hay IA en cuatro sitios, cada uno con su propio manejo de la clave:
- **Nutrición:** foto y galería pasan por `useExigirClave`, que muestra un aviso si falta la clave.
- **Físico:** análisis y comparación de fotos (`useAccionesCambioFisico`).
- **Estudio:** el análisis del día (`useEstudio.js:310`).
- **Inicio:** el consejo del día (`services/consejoDiario.js`).

Entrenos no tiene IA. Cada sitio muestra u oculta la IA de forma distinta cuando no hay clave.

## Requisitos
- **RF-1. Estado único de la clave.** Un hook `useClaveIA()` devuelve `{ disponible, cargando }`. Lee la clave al montarse y se actualiza al momento cuando Configuración la guarda o la borra (evento de módulo). Solo expone el booleano, nunca la clave.
- **RF-2. Componente `BotonIA`.** Es un botón con el icono de IA y un texto propio, por ejemplo «Analizar con IA».
  - **Sin clave:** se sigue viendo, con aspecto desactivado (`aria-disabled`) y la nota «Necesita tu clave de Gemini». Al tocarlo no se llama a la IA: se explica por qué y se ofrece «Ir a Configuración». Se puede enfocar y el lector lo anuncia como desactivado, con el motivo.
  - **Con clave:** ejecuta la acción. Muestra «Analizando…», no admite doble toque y, si falla, da un error claro con `mensajeParaUsuario`.
- **RF-3. Aplicarlo a lo que ya existe.** Los cuatro sitios usan `BotonIA` y `useClaveIA`, con el mismo aspecto y el mismo comportamiento sin clave. En Nutrición, la foto y la galería siguen ofreciendo «Registrar a mano». El consejo del día de Inicio, sin clave, muestra su `BotonIA` desactivado y el consejo local de siempre.
- **RF-4. IA nueva en Entrenos: «Analizar mi sesión».** En el día con entrenos de fuerza aparece un `BotonIA`. Manda a Gemini un resumen local de la sesión: ejercicios, series, peso, reps, comparación con la última vez y récords. Pide un JSON con esquema: `{ resumen: string ≤ 240, puntos: string[] ≤ 3, sugerencia: { ejercicio, texto } | null }`. La respuesta se muestra en una tarjeta que se puede cerrar y se guarda para ese día, así que no se vuelve a pedir al abrir. No inventa datos: si el esquema no valida, se muestra el error genérico.
- **RF-5. Privacidad.** Debajo de cada `BotonIA` con clave, la primera vez, aparece una línea corta: «Se envía a Google Gemini solo lo necesario para este análisis». Sale una sola vez por apartado, con una marca en las preferencias.

## Criterios de aceptación
- **CA-1.** Sin clave, en Inicio, Entrenos (con una sesión), Nutrición, Físico y Estudio hay un `BotonIA` visible con `aria-disabled="true"` y la nota. Al tocarlo sale la explicación con «Ir a Configuración» y no se llama a Gemini (mock con 0 llamadas).
- **CA-2.** Al guardar una clave en Configuración, sin recargar, los botones pasan a activos. Al borrarla, vuelven a desactivados.
- **CA-3.** Con clave y Gemini simulado, «Analizar mi sesión» muestra el resumen, los puntos y la sugerencia. Al reabrir Entrenos se ve la tarjeta guardada sin una nueva llamada. Una respuesta que no cumple el esquema muestra el error y no guarda nada.
- **CA-4.** El doble toque hace una sola llamada.
- **CA-5.** Los flujos actuales de foto de comida, análisis de Físico, análisis de Estudio y consejo del día siguen funcionando con clave. Sus tests siguen pasando, ajustados solo en el aspecto.
- **CA-6.** La nota de privacidad sale la primera vez y no vuelve a salir.
- **CA-7.** El gate pasa en verde. En Chromium se prueba con y sin clave: para «con clave» basta una clave falsa en el almacenamiento y Gemini interceptado, sin red real y sin ninguna clave verdadera.
