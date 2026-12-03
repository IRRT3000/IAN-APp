# Plan Spec 266

## Pasos

1. `src/services/gemini.js` — prompt de foto (CA-1)
   - Regla 7 de `construirPromptAltaPrecision` (`gemini.js:298`): mantener el texto actual (lo comprueba `spec255.test.js:84`) y añadir al final: «En ese caso pon también "fotoValida": false y explica en "motivoFoto" en una oración qué ves y por qué no sirve. Si es una foto real de comida o bebida, "fotoValida": true y "motivoFoto": "".»
   - En el JSON de ese prompt (`gemini.js:301-309`), añadir `"fotoValida": true,` y `"motivoFoto": "",` antes de `"nombre"`, igual que el prompt de Físico (`gemini.js:495-496`). El prompt de texto no cambia en esto.

2. `src/services/gemini.js` — unidad en los ingredientes (CA-4)
   - `JSON_INGREDIENTES` (`gemini.js:223-225`): añadir `"unidad": "g" | "ml"` después de `"gramos"`.
   - Justo debajo de `${JSON_INGREDIENTES}` no cabe texto (va dentro del JSON). La regla va en la línea de ingredientes de cada prompt: en el de foto, la línea `gemini.js:311` («En "ingredientes" lista como máximo 15 componentes…»), y en el de texto, la línea `gemini.js:363` («… En "ingredientes", como máximo 15 componentes.»). En las dos se añade la misma frase, en una constante `REGLA_UNIDAD` junto a `JSON_INGREDIENTES`: «En cada ingrediente, "gramos" es la cantidad en su "unidad": usa "ml" para bebidas y otros líquidos que se beben (refrescos, jugos, leche, café, caldos) y "g" para lo demás.»

3. `src/services/gemini.js` — comida que no es comida (CA-2)
   - Al inicio de `interpretarComida` (`gemini.js:985`), antes de validar las calorías: si `resultado?.fotoValida === false`, o si el nombre (`resultado?.nombre`) contiene «no se ve comida» (sin distinguir mayúsculas) y `!(Number(resultado?.calorias) > 0)`, lanzar `new GeminiError(mensaje, { status: 'FOTO_NO_VALIDA' })`. El mensaje se arma como en `interpretarCambioFisico` (`gemini.js:1187-1189`): `motivoFoto` recortado y sin punto final; «No vemos comida en esta foto: <motivo>. Cambia la foto o anótala a mano.» o, sin motivo, «No vemos comida en esta foto. Cambia la foto o anótala a mano.».
   - No hace falta tocar `clasificarFallo` (`gemini.js:801`) ni `ejecutarConFailover` (`gemini.js:912`): `FOTO_NO_VALIDA` ya corta los reintentos y relanza el error tal cual.
   - La comida por texto pasa por la misma función, pero su prompt no pide `fotoValida` y su nombre de «no es comida» es «No es una comida», así que no se ve afectada.

4. `src/services/gemini.js` — temperatura del texto (CA-7)
   - `analizarComidaPorTexto`, `construirPeticion` (`gemini.js:1108`): `temperature: 0.1` → `temperature: 0`. Foto (`gemini.js:1081`) sin cambios.

5. `src/utils/ingredientes.js` (CA-5)
   - Función local `unidadMl(v)`: `String(v ?? '').trim().toLowerCase() === 'ml'`.
   - `sanearIngredientes` (`ingredientes.js:24-43`): al hacer `validos.push`, añadir `...(unidadMl(item.unidad) ? { unidad: 'ml' } : {})`.
   - `ingredientesGuardados` (`ingredientes.js:97-115`): lo mismo en su `validos.push`.
   - `escalarIngrediente` (`ingredientes.js:48-50`) ya copia con `...ing`: no cambia.
   - Exportar `unidadDe(ing)` → `'ml'` si `ing?.unidad === 'ml'`, si no `'g'`; y `nombreUnidad(ing)` → `'mililitros'` o `'gramos'`. Las usan la lista y los dos modales (pasos 6 y 7).
   - `storage.js:1258` y `:1394` ya llaman a `ingredientesGuardados`, así que la unidad se guarda sin tocar `storage.js`. El respaldo no valida la forma de los ingredientes (Spec 253, plan paso 7).

6. `src/components/nutricion/ListaIngredientes.jsx` (CA-6)
   - Título (`:21`): `ingredientes.some((ing) => unidadDe(ing) === 'ml') ? 'Ingredientes (ajusta las cantidades)' : 'Ingredientes (ajusta los gramos)'`.
   - Detalle (`:30`): `` `${ing.gramos} ${unidadDe(ing)} · ${kcal} kcal` ``.
   - Etiqueta accesible (`:27`) y de los botones (`:35`, `:41`): cambiar «gramos» por `nombreUnidad(ing)`.

7. Modales (CA-3, CA-6)
   - `src/components/ModalAnalisisComida.jsx`:
     - Estado nuevo `sinComida` (booleano, `false`). En `ejecutarAnalisis` se pone a `false` al empezar; en el `catch` (`:121-129`) se pone a `true` si `error?.status === 'FOTO_NO_VALIDA'` (el resto del `catch` no cambia: muestra `error.message` y vuelve a `'preparacion'`).
     - Borrar el bloque de la Spec 070 (`:91-99`), que queda sin uso porque ahora la regla vive en `interpretarComida`.
     - En el efecto que limpia el error al cambiar de foto (`:63-67`), también `setSinComida(false)`.
     - Pie de `'preparacion'` (`:387-403`): si `sinComida`, en lugar de «Analizar con IA» mostrar un botón «Cerrar» (`accessibilityLabel="Cerrar"`, `onPress={pedirCierre}`) con `styles.botonPrimarioLleno` y `styles.textoBotonPrimario` (los mismos del botón al que sustituye; sin estilos nuevos).
     - Anuncio al cambiar cantidades (`:145`): `${cambiado.gramos} ${nombreUnidad(cambiado)}`.
   - `src/components/ModalComidaManual.jsx` (`:234`): el mismo cambio en el anuncio.

## Tests
- `__tests__/spec266.test.js` (nuevo):
  - CA-1: el prompt de foto contiene `"fotoValida"` y `"motivoFoto"`; la regla 7 los menciona.
  - CA-2: con `fetch` simulado (patrón de `spec255.test.js:37-60`), `analizarComidaConGemini` con `{ fotoValida: false, motivoFoto: 'Es un dibujo.' }` rechaza con `status: 'FOTO_NO_VALIDA'` y el mensaje exacto, y `fetch` se llama 1 vez; con `{ nombre: 'Dibujo de tacos', calorias: 0, fotoValida: false, motivoFoto: '' }` sale el mensaje sin los dos puntos; con `{ nombre: 'No se ve comida en la foto', calorias: 0 }` (sin `fotoValida`) también lanza; motivo de 300 caracteres recortado a 160. Con `{ nombre: 'Agua', calorias: 0, fotoValida: true }` resuelve normal.
  - CA-3: render de `ModalAnalisisComida` con `analizarComidaConGemini` rechazando `new GeminiError(msg, { status: 'FOTO_NO_VALIDA' })`: aparece el aviso, no aparece «Revisa y guarda» ni «Analizar con IA», hay botón «Cerrar» y «Cambiar foto»; al volver a renderizar con otra `fotoUri` vuelve «Analizar con IA». Con «Agua» de 0 kcal resuelto, llega a «Revisa y guarda».
  - CA-4: los dos prompts (foto y texto) contienen `"unidad"` y la frase de `REGLA_UNIDAD`.
  - CA-5: `sanearIngredientes` con `unidad: ' ML '` → `unidad: 'ml'`; con `'g'`, `'litros'` o sin ella → sin clave `unidad`; `escalarIngrediente` la conserva; `ingredientesGuardados` igual; una lista guardada antigua sin unidad sale idéntica a hoy.
  - CA-6: `ListaIngredientes` con Coca-Cola en ml y Arroz sin unidad: textos «355 ml · …» y «200 g · …», botones «Sumar 10 mililitros de Coca-Cola» y «Sumar 10 gramos de Arroz», título «Ingredientes (ajusta las cantidades)»; solo con Arroz, título «Ingredientes (ajusta los gramos)».
  - CA-7: con `fetch` simulado, el cuerpo de `analizarComidaPorTexto` lleva `generationConfig.temperature === 0`, y el de `analizarComidaConGemini` sigue en 0.1.
- `__tests__/analisisFotoYDescripcion.test.js:141-157` («si Gemini no ve comida, no se pasa a la revisión»): hoy simula que `analizarComidaConGemini` resuelve con «No se ve comida en la foto». Cambiarlo a que rechace con `GeminiError('No vemos comida en esta foto. Cambia la foto o anótala a mano.', { status: 'FOTO_NO_VALIDA' })`; las aserciones siguen igual.
- Tests que hoy buscan «Sumar 10 gramos de Arroz» o «Ingredientes (ajusta los gramos)» (`comidaPorTexto.test.js`, `spec253.test.js`, `codigoBarrasUI.test.js`) usan ingredientes sin unidad: deben seguir en verde sin cambios.
- Al final, `npm run gate` una vez.

## Riesgos
- La IA puede seguir devolviendo otro nombre y 0 kcal sin `fotoValida: false`. Entonces se guarda como hoy (no se puede usar «0 kcal» solo, por el agua). El campo booleano, igual que en Físico, es la defensa principal.
- `temperature: 0` reduce la variación del mismo modelo, pero si responde un modelo de respaldo (como en la prueba de 82 s de Andrés) el resultado puede seguir siendo distinto. La guía de Gemini 3 desaconseja temperaturas bajas por posibles bucles; hoy ya va a 0.1 sin quejas, y una respuesta cortada se trata como `CORTADO` y pasa al siguiente modelo. Si aparecen fallos, volver a 0.1.
- La IA puede marcar en ml algo que no es líquido; solo cambia la etiqueta, no las cifras (las kcal vienen de la IA para esa cantidad).
- Comidas guardadas antes de esta spec no tienen `unidad`: salen en g, como pidió Ian.
