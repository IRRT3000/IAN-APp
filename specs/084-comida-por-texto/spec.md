# Spec 084: Comida por texto con IA y ajuste de gramos por ingrediente

> Redactada por Claude Code el 2026-11-28 a partir de la lluvia de ideas aprobada por el dueño (nivel 1, esfuerzo S). Referencias: Lifesum y MyFitnessPal (registro por texto o voz), SnapCalorie y las críticas a Cal AI (la porción es el punto débil de la foto).

## 1. Problema
- Sin foto, la única forma de registrar una comida es escribir a mano las calorías y los macros, que casi nadie sabe.
- Tras el análisis de una foto, si la porción salió mal, el usuario solo puede cambiar los totales a ojo: no ve de qué ingredientes salen ni puede decir «el arroz eran 150 g, no 250».

## 2. Requerimientos Funcionales
- **RF-1. Ingredientes en la respuesta.** Los prompts de comida piden además `"ingredientes": [{ "nombre", "gramos", "calorias", "proteinas", "carbohidratos", "grasas" }]` (máximo 15). `interpretarComida` los sanea con `sanearIngredientes` (nombre de 1 a 60 caracteres, gramos 1–2000, cifras ≥ 0, se descartan los inválidos). Es opcional: sin ingredientes válidos, todo funciona como hoy.
- **RF-2. Análisis por texto.** `analizarComidaPorTexto(texto, tipoComida, opciones)` en `gemini.js`: mismo motor `ejecutarConFailover`, sin imagen, con un prompt propio (texto entrecomillado como datos, no instrucciones; recorte a `LIMITE_DESCRIPCION_COMIDA`; mismas reglas de cantidades y aceites). Si el texto no describe comida, devuelve «No es una comida» con cifras en 0.
- **RF-3. En el registro manual.** Si hay clave de Gemini, `ModalComidaManual` suma, bajo el nombre, el campo «QUÉ COMISTE (OPCIONAL)» (multilínea, mismo límite) y el botón «Calcular con IA» (activo con nombre o descripción). Al terminar:
  - rellena calorías y macros; el nombre solo si estaba vacío;
  - muestra la lista de ingredientes (RF-4);
  - con error, un mensaje legible con rol de alerta y los datos escritos intactos;
  - mientras calcula, el botón dice «Calculando…» y no se puede volver a pulsar; guardar sigue disponible.
  - Funciona también en días pasados (el texto no depende de la hora).
- **RF-4. Ajustar gramos.** Componente `nutricion/ListaIngredientes`: por ingrediente, nombre, gramos y botones «− 10 g» y «+ 10 g» (mínimo 1 g, máximo 2000 g). Cambiar los gramos escala sus cifras en proporción a los gramos originales y recalcula los totales del formulario (calorías enteras, macros con 1 decimal). Se usa en `ModalComidaManual` (RF-3) y en la revisión de `ModalAnalisisComida` cuando la respuesta trae ingredientes.
- **RF-5. Accesibilidad.** Botones con nombre («Quitar 10 gramos de arroz», «Sumar 10 gramos de arroz»); cada cambio anuncia «Arroz: 160 gramos. Total: 520 kilocalorías».

## 3. Fuera de alcance
- Dictado por voz (llega con el sistema del teclado).
- Comidas guardadas o favoritas (las «Recientes» ya cubren repetir).
- Añadir o quitar ingredientes de la lista.

## 4. Criterios de Aceptación
- **CA-1:** Tests de `sanearIngredientes`, `escalarIngrediente` y `sumarIngredientes` (proporción, topes, inválidos fuera, redondeo).
- **CA-2:** Tests de `analizarComidaPorTexto` con `fetch` simulado: envía solo texto (sin `inline_data`), el texto del usuario va entrecomillado y sin comillas dobles, y la respuesta se interpreta con ingredientes; un texto vacío lanza `GeminiError` sin llamar a la red.
- **CA-3:** UI del registro manual: sin clave no aparece «Calcular con IA»; con clave, calcular rellena los campos y la lista; «+ 10 g» cambia los totales; un error deja los datos y muestra el aviso.
- **CA-4:** UI de la revisión de la foto: con ingredientes aparece la lista y ajustarla cambia los totales; sin ingredientes, igual que hoy.
- **CA-5:** `npm run gate` en verde; snapshots justificados.
