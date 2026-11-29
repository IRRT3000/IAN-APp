# Tareas — Spec 102

Implementado sobre `claude/project-thread-rof3r6` (a0b2428, con 094, 096 y 099 integradas). Las líneas del plan se localizaron por nombre.

## Hecho
- [x] **App.js:** `versionConfiguracion` sube con un `useEffect` cuando `panelConfiguracionVisible` pasa de true a false (cubre cerrar, `abrirEdicionPerfil` y `abrirRecalculoMetas`). `NutricionView` recibe `onAbrirConfiguracion` y `versionConfiguracion`.
- [x] **NutricionView.jsx:** el efecto de la clave depende de `versionConfiguracion` (solo guarda el booleano). `tomarFoto` y `seleccionarDeGaleria` llaman antes a `exigirClave()`; `cambiarFoto` usa las funciones internas (`capturarConCamara`, `elegirDeGaleria`) y no la exige. Aviso fijo con el texto de RF-3 y `Boton variante="fantasma"` «Ir a Configuración» (44 pt). `handleMetaRevision(guardada, previa)` ofrece Deshacer y ya no llama a `anunciar`. Lista: `sinCalorias` → «Sin calorías», sin bloque de kcal y etiqueta «Editar X, sin calorías». Guardado manual nuevo sin kcal → «Comida guardada, sin calorías».
- [x] **`nutricion/useExigirClave.js` (nuevo):** lee la clave en el toque (`try/catch`: error = sin clave), candado contra doble toque, alerta con «Cancelar» / «Registrar a mano» / «Ir a Configuración» y apertura del modal tras 220 ms (Defensa 9). Va en un hook aparte porque el lint del compilador de React (`react-hooks/refs`) rechaza refs dentro de las funciones que viajan en los objetos `botonFoto`/`botonGaleria` del render.
- [x] **`utils/gastoAdaptativo.js`:** `estimarGasto` devuelve `{ falta: 'peso', pesos, diasTramo }` y `{ falta: 'comidas', diasComida, necesarios }` (reglas sin cambios). `textoFalta` acepta objeto o texto antiguo, con `Math.max(0, …)`. `textoDetalleGasto` dice «peso de tendencia». Nuevo `textoMotivoPropuesta` (solo la nota si no hay meta actual).
- [x] **`utils/deshacer.js` y `base/AvisoDeshacer.jsx`:** `ofrecerDeshacer` acepta `textoDeshecho` (por defecto «Recuperado»); la meta usa «Meta anterior recuperada». Si restaurar falla, `AvisoDeshacer` ya muestra «No se pudo deshacer».
- [x] **`nutricion/TarjetaRevisionSemanal.jsx`:** `textoFalta(estimacion)`, frases de `textoMotivoPropuesta` bajo el botón y `cargarMetaNutricion()` antes de guardar para pasar `previa`.
- [x] **`nutricion/EscanerCodigo.jsx`:** `ES_WEB` fuera del módulo (se lee en `bloqueCamara`); texto de RF-8 en la web; `input` con `minWidth: 0` y `flexShrink: 1`; «Buscar» en un `View` con `flexShrink: 0`.
- [x] **`ModalComidaManual.jsx`:** importa `numeroEstricto`; X «Cerrar el escáner» mientras se escanea; aviso de 0 kcal tras `ListaIngredientes`, junto a `textoAyuda` (variante con IA), sin anuncio; desaparece cuando las kcal pasan de 0.
- [x] MEMORY (línea de la 089 ampliada y una nueva) y TROUBLESHOOTING (viñeta en INC-018 sobre `minWidth: 0`).

## Tests
- `__tests__/nutricionSinClave.test.js` (nuevo, 13): CA-1 (Foto y Galería, botones en orden, «Registrar a mano», «Ir a Configuración» una vez, doble toque, error al leer), CA-2 (con clave abre el selector; clave borrada con la app abierta), CA-3 (`rerender` subiendo `versionConfiguracion`, en los dos sentidos), CA-4 (con clave y en día pasado no aparece).
- `__tests__/gastoAdaptativo.test.js`: CA-5 a CA-7 (8 nuevos). En los de la 089, `toEqual({ falta })` → `toMatchObject`; además cambian dos textos que la spec reescribe («peso de tendencia» y `/4 veces/` → `/4 pesos/`).
- `__tests__/revisionSemanalUI.test.js`: motivo y tope (CA-7), `previa` al padre, y CA-8 sobre `NutricionView` real (meta automática → «Meta cambiada a N kcal» → deshacer → `guardarMetaNutricion({ modo: 'auto' })` y «Meta automática según tu perfil»; con meta propia se restaura esa misma). Usa `suscribirDeshacer`/`deshacerPendiente` y `reiniciarDeshacerParaTests`.
- `__tests__/codigoBarrasUI.test.js`: el test de la X pasa a «Cerrar el escáner» (cada nombre existe una vez). CA-9: estilos del campo y del contenedor de «Buscar»; en la web, con `jest.replaceProperty(Platform, 'OS', 'web')` y `jest.restoreAllMocks()` después, se ve el texto y no se monta la cámara; un test posterior comprueba que la cámara vuelve.
- `__tests__/nutricionManualUI.test.js`: CA-11 (vacío, «0» y «350»; variante con IA; `onGuardar` con `calorias: 0`; confirmación «Comida guardada, sin calorías») y CA-12 (0 kcal sin macros frente a 0 kcal con 5 g de proteína).
- `__tests__/nutricionV2.test.js`: texto del aviso fijo actualizado.
- `__tests__/movimientoPremium.test.js`: el test de «Comida guardada» ahora escribe 350 kcal (sin calorías la confirmación correcta es la nueva).
- **Snapshots:** ninguno cambió (21 pasan). `npm run gate` en verde: 142 suites, 2114 tests, bundle limpio.

## CA-10 (build web, Chrome headless por CDP)
`npx expo export --platform web`, servidor estático y Chrome headless controlado por DevTools Protocol (Playwright MCP no estaba disponible). Nutrición → Manual → «Escanear código de barras»:

| Ventana | Campo (izq.–der.) | «Buscar» (izq.–der.) | Ancho del modal | Texto web | X «Cerrar el escáner» / «Volver al formulario» |
|---|---|---|---|---|---|
| 320×568 | 33–197,6 | 205,6–287 | 320 | sí | 1 / 1 |
| 390×844 | 33–267,6 | 275,6–357 | 390 | sí | 1 / 1 |
| 320×568 con `zoom: 1.4` en `body` (aprox. letra al 140 %, más estricto porque también escala márgenes) | 45,8–156,9 | 168,1–281,2 | 327 | sí | 1 / 1 |

«Buscar» se ve entero en los tres casos (81 px de ancho, 113 px con zoom). Antes del cambio, a 320 px el campo medía 282 px y «Buscar» quedaba en 323–404 px, fuera del modal.

Selector de archivos en la web con clave: con un clic real (`Input.dispatchMouseEvent`) en «Galería», el `input type=file` recibe su `click` con `navigator.userActivation.isActive === true` tras leer la clave, así que el navegador sigue abriendo el selector; no sale la alerta.

## Menores tras la revisión de código (CODIGO_APROBADO)
- [x] **Candado:** `useExigirClave` devuelve `exigirClave(accion)` y suelta el candado después de la acción (cámara o selector) o de mostrar la alerta: un segundo toque mientras tanto no lanza otra cámara ni otra alerta. Test en `nutricionSinClave.test.js` (cámara y galería).
- [x] **Deshacer con otra instancia de la vista:** `NutricionView` y `useMetaNutricionActiva` (Inicio) se suscriben a `suscribirCambioHabitos` (que `guardarMetaNutricion` ya dispara) y releen la meta. Tests: `revisionSemanalUI.test.js` (aceptar, desmontar, montar otra vista y deshacer → meta automática) y `metaActivaRelectura.test.js`.
- [x] **`topado`:** `metaPropuesta` devuelve `topado` (recortada por ±300 y sin que el piso la mueva después); `textoMotivoPropuesta` usa `propuesta.topado` y no `=== 300`; la tarjeta no guarda `topado`. Tests en `gastoAdaptativo.test.js` (incluido el caso de 300 justos sin tope).
- [x] **«Sin calorías»:** la lista y la confirmación usan la misma regla (`esSinCalorias`: kcal y macros en 0). 0 kcal con proteína confirma «Comida guardada».
- [x] **Texto:** «tu peso de tendencia se mantuvo».
- `npm run gate`: 143 suites, 2120 tests, 21 snapshots sin cambios, bundle limpio.

## Desviaciones y notas
- `exigirClave` vive en `nutricion/useExigirClave.js` (no dentro de `NutricionView`) por el lint de refs; el comportamiento es el del plan.
- El aviso de Deshacer de la meta usa el mismo icono de papelera que los borrados (el componente no admite otro icono; fuera de alcance).
- Aceptado (plan): si se edita la meta a mano durante los 5 s del aviso, «Deshacer» la pisa.
- Pendiente del usuario: probar en el teléfono que «Ir a Configuración» desde la alerta abre el panel sin solaparse y que al guardar la clave la foto pasa a principal.
