# Spec 070: El análisis con IA usa la foto y la descripción juntas

> Redactada por Claude Code el 2026-11-28, después de que el dueño probó la app en su celular.

## 1. Problema
- **La descripción manda sobre la foto.** La petición a Gemini ya lleva la foto y el texto, pero el prompt trata la descripción como «VERDAD BASE INMUTABLE» y deja la foto solo para «ingredientes secundarios». En la práctica, si el usuario escribe algo, el modelo casi no mira la foto y el resultado parece hecho solo con el texto. Además, la imagen va después del texto, y la guía de Gemini recomienda poner la imagen primero cuando hay una sola.
- **Jerga.** El modal se titula «Análisis Contextual» y la revisión «Revisión Nutricional».
- **La foto del modal.** El modal se vuelve a montar cada vez que cambia la foto (`key = uri`), así que «Cambiar foto» borra lo que el usuario ya escribió. Además, «Cambiar foto» siempre abre la cámara, aunque la foto viniera de la galería. En la captura del dueño, la vista previa mostraba una captura de pantalla de Físico: el código pinta exactamente el archivo elegido (`borradorFoto.uri`), así que lo más probable es que eligiera esa captura en la galería. Aun así, aquí se blinda que la vista previa y lo que se analiza sean siempre la misma foto.

## 2. Requerimientos Funcionales
- **RF-1. Prompt nuevo**, con estas reglas:
  - **Foto:** sirve para identificar el plato, todos los ingredientes visibles, el método de cocción y el tamaño de la porción (con el plato, los cubiertos o la mano como referencia).
  - **Descripción** (si hay): es contexto extra.
    - Si da cantidades concretas (gramos, piezas, tazas), se usan en lugar de la estimación visual de ese ingrediente.
    - Si menciona ingredientes que no se ven (aceite, mantequilla, azúcar, salsa, relleno), se suman.
    - Lo que se ve en la foto y no está en la descripción también cuenta.
    - Si la descripción y la foto no cuadran, se elige lo más razonable y se dice en `detalles`.
  - **Sin descripción:** solo la foto, como hasta ahora.
  - **Sin comida en la foto** (por ejemplo, una captura de pantalla): se devuelve `calorias: 0`, `nombre: "No se ve comida en la foto"` y una explicación en `detalles`.
  - El texto del usuario va entre comillas y se marca como dato, no como instrucción.
- **RF-2. Orden de la petición.** En el análisis de comida, la imagen va antes que el texto: `parts: [imagen, texto]`. El análisis físico no cambia.
- **RF-3. Esquema.** La respuesta sigue siendo el mismo JSON (`nombre`, `calorias`, `proteinas`, `carbohidratos`, `grasas`, `detalles`).
- **RF-4. Textos sin jerga.**
  - Título de preparación: «Analizar comida».
  - Título de revisión: «Revisa y guarda».
  - El campo pasa a llamarse «DETALLES (OPCIONAL)», con una ayuda: «La IA mira la foto y usa estos detalles para afinar cantidades e ingredientes que no se ven.»
  - El ejemplo del campo: «Ej.: 200 g de pollo, 1 taza de arroz, frito con 1 cucharada de aceite».
- **RF-5. Foto siempre coherente.**
  - El modal no se vuelve a montar al cambiar de foto: la clave es una por apertura, no la `uri`, así que el texto escrito se conserva.
  - «Cambiar foto» abre el mismo origen que la primera vez (cámara o galería).
  - La vista previa y el análisis usan siempre el mismo objeto `borradorFoto` (`uri` y `base64` juntos).

## 3. Fuera de alcance
- El momento del día (Spec 071).
- Analizar varias fotos de una comida.

## 4. Criterios de Aceptación
- **CA-1:** Tests del prompt: sin descripción no aparece el bloque de detalles; con descripción aparecen las reglas de RF-1 («usa la foto para identificar», «cantidades concretas», «ingredientes que no se ven», «lo que se ve en la foto y no está en la descripción también cuenta») y ya no aparece «VERDAD BASE INMUTABLE». Los tests de recorte (500 caracteres, emojis) siguen pasando.
- **CA-2:** Test del servicio con `fetch` simulado: con descripción, el cuerpo lleva `inline_data` en `parts[0]` y el texto (que contiene la descripción) en `parts[1]`.
- **CA-3:** Test de UI: se escribe una descripción, se pulsa «Cambiar foto» (el selector simulado devuelve otra foto), la descripción sigue ahí, la vista previa muestra la nueva `uri` y el análisis se llama con el `base64` de la nueva foto. Si la foto vino de la galería, «Cambiar foto» abre la galería.
- **CA-4:** Los títulos nuevos aparecen y no aparecen «Análisis Contextual» ni «Revisión Nutricional».
- **CA-5:** `npm run gate` en verde; los snapshots que cambien se justifican.
