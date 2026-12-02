# Spec 250: la IA sin clave, en palabras simples

Idea de la ronda 13 (Gaby), aprobada por Ian: «Para usar la IA necesitas una clave gratuita de Google (Gemini)» asusta a quien empieza, porque no sabe qué es una clave ni por qué Google.

## Criterios
- CA-1: el aviso sin clave (`avisarSinClaveIA`) se titula «Activa la IA de IXN» y dice: «La IA de IXN es gratis: solo necesitas una clave de Google, que se consigue en un par de minutos. En Configuración te llevamos paso a paso.»
- CA-2: la nota bajo un botón de IA es «Actívala gratis en Configuración». El final del nombre accesible es «No disponible: activa la IA gratis en Configuración.».
- CA-3: el aviso de la foto (`useExigirClave`) y la nota de Nutrición (`NutricionView` ~1126) usan el mismo lenguaje («actívala gratis en Configuración»).
- CA-4: en Configuración, sin clave, la descripción dice: «Activa la IA gratis: toca "Obtener clave gratis en AI Studio", copia la clave y pégala aquí. Sirve para analizar comidas por foto y comparar tus fotos de progreso.»
- CA-5: ningún texto sin clave (los de CA-1 a CA-3) dice «Gemini» ni «clave gratuita de Google».
- CA-6: los errores técnicos de `gemini.js` (clave no válida, límite) no cambian.
