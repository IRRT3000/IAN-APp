# Plan — Spec 058

## Archivos
- **`src/components/PanelConfiguracionLateral.jsx`**: tiene más de 500 líneas, así que se trabaja por rangos. Las líneas aproximadas de cada texto son 222, 271–272, 591, 594, 609, 616–617, 623, 785, 821 y 828. Se buscan las `accessibilityLabel` que repitan esos textos.
- **`src/services/gemini.js:157`** y **`src/components/cambioFisico/useAccionesCambioFisico.js:362`**: los mensajes de RF-2.
- **Tests**:
  - Se amplía `__tests__/configuracionV2.test.js` para CA-1.
  - Se ajusta `__tests__/geminiApiKey.test.js:40` para CA-2. Ahí se espera un fragmento del mensaje.

## Cambios tras la revisión del plan (PLAN_APROBADO, Sonnet, sin BLOQUEANTE)
- **Jerga que faltaba.**
  - El texto del botón «Eliminar Clave» (l. 805) pasa a «Eliminar clave».
  - La `accessibilityLabel="Clave de API de Gemini"` (l. 643) pasa a «Clave de Gemini».
  - En `gemini.js:81` y `:86`, «clave de API» pasa a «clave de Gemini».
  - En `SeccionRespaldo.jsx:122` y `:142`, «API key» pasa a «clave de Gemini».
- **Texto más preciso.**
  - «Los análisis por foto usan tu cuota de Google» (sin «gratuita»).
  - «Google AI Studio da claves gratis para Gemini, con un límite de uso diario.» (sin «de sobra»).
- **RF-4 (verdad en la web).** En la web la clave se guarda en el almacenamiento del navegador sin cifrar (`apiKeyStorage`, rama `Platform.OS === 'web'`). Por eso, con `Platform.OS === 'web'`:
  - los badges «CIFRADA» (Spec 057 y el de la máscara) dicen «EN ESTE NAVEGADOR»;
  - el texto de privacidad dice: «Tu clave se guarda solo en este navegador y no se incluye en copias de seguridad. Solo se envía a Google (Gemini) en cada consulta de IA.»

  - el título pasa de «ALMACENAMIENTO SEGURO LOCAL» a «ALMACENAMIENTO LOCAL»;
  - la confirmación de borrado dice «de este navegador» en vez de «de este teléfono».

  En el móvil no cambia nada.
- **CA-1** también comprueba que no aparece «Clave de API» y que ninguna `accessibilityLabel` contiene «API».

## Decisiones
- Solo cambian los textos. Se mantiene «Gemini» y «Google AI Studio» porque son los nombres que la persona verá al ir a por la clave.

## Riesgos
- Algún test, o el código que muestra el error al usuario, puede comparar el mensaje exacto de `gemini.js`. Se comprueba con grep antes de cambiarlo.
