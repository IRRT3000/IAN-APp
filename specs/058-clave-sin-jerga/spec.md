# Spec 058: La clave de Gemini, sin jerga

> Redactada por Claude Code el 2026-11-28 como extra de la ronda 3. Continúa las Specs 048 y 049 (sin jerga) y la 057.

## 1. Problema
La sección «Clave de Gemini» de Configuración y dos mensajes de error usan jerga técnica en inglés o de laboratorio: «BYOK», «KEYSTORE», «GEMINI API KEY», «API Key», «análisis bromatológico» y «cuota privada». Además, «Probar y Guardar Clave» usa mayúsculas de título, cuando el resto de la app escribe en forma de frase. Quien no es técnico no entiende qué tiene que hacer.

## 2. Requerimientos Funcionales
- **RF-1 (Textos visibles en `PanelConfiguracionLateral.jsx`):**
  - Estado: «NO CONFIGURADA» → «SIN CLAVE». «CLAVE CONECTADA» se mantiene.
  - Badge «BYOK» → «PERSONAL».
  - Badge «KEYSTORE» → «CIFRADA», igual que en la Spec 057.
  - Descripción sin clave → «Añade tu clave de Gemini para analizar comidas por foto y comparar tus fotos de progreso.»
  - Descripción con clave → «Tu clave está guardada en este teléfono. Los análisis por foto usan tu cuota gratuita de Google.»
  - Etiqueta del campo «GEMINI API KEY» → «CLAVE DE GEMINI».
  - Botón «Probar y Guardar Clave» → «Probar y guardar clave».
  - «¿No tienes una API Key?» → «¿No tienes clave?».
  - «Google AI Studio ofrece claves gratuitas para Gemini con cuotas generosas…» → «Google AI Studio da claves gratis para Gemini, con un límite diario de sobra para uso personal.»
  - Aviso al guardar sin clave → «Pega tu clave de Gemini antes de guardar.»
  - Título al eliminar «Eliminar API Key» → «Eliminar clave».
  - Mensaje al eliminar → «¿Eliminar tu clave de Gemini de este teléfono? Para volver a analizar fotos tendrás que pegarla otra vez.»
- **RF-2 (Mensajes de error):**
  - `src/services/gemini.js`, sin clave → «No hay ninguna clave de Gemini guardada. Añádela en Configuración (engranaje de Inicio).»
  - `useAccionesCambioFisico.js:362` → «No se pudo completar el análisis físico con Gemini. Revisa tu conexión o tu clave.»
- **RF-3:** Si alguna etiqueta accesible repite un texto que cambia, se actualiza para que coincida.

## 3. Fuera de alcance
- Los comentarios del código y el prompt de Gemini, que no se ven en pantalla.
- La lógica de la clave.

## 4. Criterios de Aceptación
- **CA-1:** Test: Configuración no contiene «BYOK», «KEYSTORE», «API Key», «API KEY» ni «bromatol». Contiene «SIN CLAVE», «PERSONAL», «CLAVE DE GEMINI» y «Probar y guardar clave».
- **CA-2:** `geminiApiKey.test.js` se ajusta al mensaje nuevo y pasa.
- **CA-3:** `npm run gate` en verde.
- **CA-4:** Emulador a 100 % y 130 %, sección de la clave sin cortes. Capturas en `specs/037-rediseno-ui/capturas/fase20/`.
