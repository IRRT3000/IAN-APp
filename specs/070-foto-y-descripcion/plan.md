# Plan — Spec 070

## Archivos
- **`src/services/gemini.js`** (más de 500 líneas: leer por rangos):
  - `construirPromptAltaPrecision`: se reescriben el bloque del usuario y las instrucciones según RF-1. Se mantienen la firma, el recorte por puntos de código a `LIMITE_DESCRIPCION_COMIDA`, el bloque del perfil y el bloque JSON final. Se añade la regla de «sin comida en la foto».
  - `ejecutarLlamadaGemini`: nuevo parámetro `imagenPrimero` (por defecto `false`). Con `true`, `parts = [...partesImagen, { text }]`. `ejecutarConFailover` lo pasa desde `construirPeticion()`; solo `analizarComidaConGemini` lo pone en `true`. Hay que comprobar con grep cómo `ejecutarConFailover` pasa los campos de `construirPeticion` a `ejecutarLlamadaGemini` (si los esparce, basta con devolver el campo).
- **`src/components/ModalAnalisisComida.jsx`**: títulos, etiqueta, ayuda y ejemplo (RF-4). La ayuda va en un `Text` con el estilo de ayuda que exista (o uno nuevo con tokens).
- **`src/components/NutricionView.jsx`**:
  - `borradorFoto` guarda también `origen: 'camara' | 'galeria'`;
  - nueva `cambiarFoto` que llama a `tomarFoto` o `seleccionarDeGaleria` según `borradorFoto.origen` y que, si se cancela, deja la foto anterior;
  - un contador `aperturaAnalisis` que sube cada vez que se abre el modal desde cerrado (no al cambiar de foto) y sirve de `key` del modal. Así, cambiar de foto no lo vuelve a montar y el estado del modal (descripción) se conserva;
  - al reemplazar la foto con el modal abierto, el modal recibe los nuevos `fotoUri` y `fotoBase64` por props (ya lo hace).
- **`ModalAnalisisComida`**: si cambia `fotoUri` estando en `revision`, no pasa nada raro: «Cambiar foto» solo se ve en la preparación.

## Tests
- `geminiNutricion.test.js`: se actualiza a las reglas nuevas (CA-1).
- Nuevo `__tests__/analisisFotoYDescripcion.test.js`:
  - CA-2: `fetch` simulado y `obtenerApiKeyActiva` con la clave de prueba (mismo patrón que los tests de `gemini` que ya existen; buscar con grep `global.fetch`);
  - CA-3 sobre `NutricionView` con `ImagePicker` simulado (patrón de `feedbackResultados`/`anuncios`);
  - CA-4.
- `analisisComidaTextos.test.js` y otros que busquen títulos viejos: se ajustan.

## Riesgos
- `inline_data` antes del texto también cambia el cuerpo que ven los tests del servicio que comparan `parts[0].text`: hay que buscarlos con grep y ajustarlos solo en el contexto de comida.
- El modal con `key` por apertura: si hubiera estado residual de un análisis anterior, se limpia porque la clave cambia en cada apertura.

## Cambios tras la revisión del plan (PLAN_APROBADO con notas, Sonnet)
- **`imagenPrimero` explícito.** `ejecutarConFailover` pasa los campos uno a uno: se añade `imagenPrimero: Boolean(peticion.imagenPrimero)` y se actualiza el JSDoc de `construirPeticion`.
- **Foto sin comida.** Si la respuesta es «No se ve comida en la foto» con 0 kcal, el modal no pasa a la revisión: vuelve a la preparación con el aviso «No vemos comida en esta foto. Cambia la foto o anótala a mano.», así no se puede guardar una comida vacía. Hay test.
- **Clave del modal.** El contador de aperturas se decide con un `ref` que refleja si el modal está abierto (no con el valor capturado por el cierre de la función async). `onCambiarFoto` pasa a `cambiarFoto`. Al cerrar, `borradorFoto` queda en `null` (incluido `origen`).
- **Error viejo.** Al cambiar de foto se borra el error del análisis anterior (efecto sobre `fotoUri` en el modal).
- **Encabezados del prompt** fijados en los tests: «DETALLES ESCRITOS POR EL USUARIO» y «CÓMO COMBINAR LA FOTO Y LOS DETALLES».
- `cambiarFoto` y `origen` no dependen de `tipoSeleccionado` (para la Spec 071).
