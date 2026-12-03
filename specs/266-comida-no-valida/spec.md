# Spec 266: comida por foto que no es comida, bebidas en ml y comida por texto más constante

## Por qué
Ronda de testers v2 del 2026-12-02 (Andrés, Lupita, Mariana), tres fallos de la comida con IA:

1. **Un dibujo se puede guardar como comida.** Andrés (fallo D) y Lupita (fallo 5) subieron un dibujo como foto de comida. La IA lo reconoce («es un dibujo», «ilustración digital y no una fotografía real de comida») y pone 0 kcal, pero la pantalla dice «Análisis listo» y ofrece «Guardar en mi día». En Físico, en cambio, sale un aviso y no deja seguir (Spec 255).
   - Causa: la Spec 070 solo frena la revisión si el nombre que devuelve la IA contiene «No se ve comida» (`ModalAnalisisComida.jsx:92`). La Spec 255 añadió al prompt que un dibujo cuenta como «No se ve comida en la foto» (`gemini.js:298`), pero la IA no siempre usa ese nombre exacto: devuelve otro nombre con 0 kcal y el motivo en «detalles», y la comprobación por texto no lo atrapa. Físico no tiene este problema porque usa un campo booleano (`fotoValida`) y un error propio (`FOTO_NO_VALIDA`, `gemini.js:1186-1192`).
   - No basta con «0 kcal = no es comida»: el agua o un café solo son comidas válidas de 0 kcal.
2. **Bebidas en gramos.** Mariana: «La Coca-Cola sale en "355 g"». El esquema de ingredientes solo tiene `gramos` (`gemini.js:223-225`) y la lista siempre escribe «g» y «gramos» (`ListaIngredientes.jsx:27`, `:30`, `:35`, `:41`).
3. **Mismo texto, dos resultados.** Andrés escribió dos veces lo mismo: 761 kcal (con aceite) y 655 kcal (sin aceite). La comida por texto ya usa `temperature: 0.1` (`gemini.js:1108`). La primera respuesta tardó 82 s, lo que indica que el primer modelo falló o agotó su tiempo y respondió un modelo de respaldo; parte de la diferencia viene de ahí. Decisión de Ian: no cambiar de modelo; solo bajar la temperatura para que el mismo modelo responda igual.

## Qué cambia
- La foto de comida se trata igual que la de Físico: el prompt pide `fotoValida` y `motivoFoto`; si la foto no es comida real, la app muestra un aviso claro con el motivo, no pasa a «Revisa y guarda» y solo ofrece «Cambiar foto» y «Cerrar».
- Cada ingrediente puede traer `unidad` (`"g"` o `"ml"`). El prompt la pide en ml para bebidas y otros líquidos que se beben. La lista, los botones de ±10 y los avisos de accesibilidad usan esa unidad. Las comidas guardadas sin unidad siguen en gramos.
- La comida por texto se pide con `temperature: 0`.

## Criterios de aceptación
- CA-1: el prompt de comida por foto (`construirPromptAltaPrecision`) pide `"fotoValida"` (booleano) y `"motivoFoto"` en su JSON, y su regla 7 dice que una foto sin comida ni bebida, un dibujo, una ilustración, una imagen generada o una captura devuelven `"fotoValida": false` con el motivo en una oración (además de «No se ve comida en la foto» y cifras en 0, como hoy).
- CA-2: `analizarComidaConGemini` lanza un `GeminiError` con `status: 'FOTO_NO_VALIDA'` cuando la respuesta trae `fotoValida: false`, o cuando el nombre contiene «No se ve comida» y las calorías no son mayores que 0. El mensaje es «No vemos comida en esta foto: <motivo>. Cambia la foto o anótala a mano.» (motivo de `motivoFoto` recortado a 160 caracteres, sin punto final; sin motivo, sin los dos puntos). No se prueba otro modelo (`fetch` se llama una sola vez).
- CA-3: con ese error, `ModalAnalisisComida` muestra el aviso, sigue en «Analizar comida» (nunca «Revisa y guarda» ni el anuncio «Análisis listo»), no muestra «Analizar con IA» y muestra un botón «Cerrar»; «Cambiar foto» sigue sobre la foto. Al cambiar de foto vuelve «Analizar con IA». Una comida de 0 kcal válida (agua) sigue llegando a «Revisa y guarda».
- CA-4: el texto común de ingredientes de los dos prompts (foto y texto) incluye `"unidad": "g" | "ml"` y dice que se use `"ml"` para bebidas y otros líquidos que se beben (refrescos, jugos, leche, café, caldos) y `"g"` para lo demás; el número de `"gramos"` es la cantidad en esa unidad.
- CA-5: `sanearIngredientes` e `ingredientesGuardados` conservan `unidad: 'ml'` cuando llega `'ml'` (sin distinguir mayúsculas ni espacios); cualquier otro valor o su ausencia deja el ingrediente sin `unidad` (gramos). `escalarIngrediente` la conserva. Una comida guardada sin `unidad` se lee igual que hoy.
- CA-6: `ListaIngredientes` escribe «355 ml · 140 kcal» para un ingrediente en ml y «200 g · 260 kcal» para uno sin unidad; sus etiquetas accesibles dicen «mililitros» o «gramos» («Sumar 10 mililitros de Coca-Cola», «Coca-Cola: 355 mililitros, 140 kilocalorías»). El título es «Ingredientes (ajusta las cantidades)» si hay algún ingrediente en ml y sigue siendo «Ingredientes (ajusta los gramos)» si no. El anuncio al cambiar una cantidad en los dos modales usa la misma unidad.
- CA-7: `analizarComidaPorTexto` envía `generationConfig.temperature` igual a 0. El modelo, la cadena de respaldo y la temperatura de la comida por foto no cambian.
- CA-8: los tests existentes siguen en verde (con los cambios de test que indica el plan).

## Fuera de alcance
- Cambiar de modelo, la cadena de respaldo o el nivel de razonamiento.
- La comida por texto que no es comida («No es una comida», `ModalComidaManual.jsx:147`): funciona y nadie lo reportó.
- Usar `response_schema` en la comida (hoy no lo usa; el JSON se pide en el prompt y lo valida `interpretarComida`).
- Otros hallazgos de los mismos informes (proteína algo corta, crema alta, consejo del día, plancha, botones «+250 ml» repetidos): van en otras specs.
- Convertir ml a g o al revés, o cambiar los topes de 1 a 2000 y el paso de 10.
