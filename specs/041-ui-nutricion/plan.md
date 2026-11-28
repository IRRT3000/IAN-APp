# Plan — Spec 041

## Archivos
- **Nuevo `src/utils/comidasRecientes.js`**: `comidasRecientes(comidas, hoy, { dias = 30, max = 8 })`, pura. Normaliza con `normalizarNombre` de `progresoEjercicio` (sin acentos ni mayúsculas). Fecha válida con `esFechaValida` y rango con aritmética local (`dateUtilsLocal`). Devuelve `{ nombre, calorias, proteinas, carbohidratos, grasas, fecha }` (macros desde `item.proteinas ?? item.macros?.proteinas ?? 0`).
- **`src/components/NutricionView.jsx`** (≈1250 líneas, por rangos):
  - Render principal (≈405–770): encabezado, tira, banner, resumen, chips, acciones, recientes, lista y vacío según RF-1 a RF-7, con los componentes base.
  - Estado `tieneClave` (`null` mientras carga, luego booleano) con `cargarApiKeyGemini()` en un efecto al montar; mientras carga se trata como «con clave» para no parpadear el aviso.
  - `añadirReciente(plato)`: `mostrarAlerta` con «Cancelar» y «Añadir»; al aceptar llama a `guardarComida` como `handleGuardarManual` (sin foto, fecha de hoy) y anuncia.
  - Estilos: se reescriben los del render tocado y se borran los huérfanos. La cápsula de borrado conserva su lógica y etiquetas.
- **Tests**: `__tests__/comidasRecientes.test.js` (CA-1) y `__tests__/nutricionV2.test.js` (CA-2, CA-3), con `cargarApiKeyGemini` simulado.

## Cambios tras la revisión del plan (PLAN_APROBADO con notas, Sonnet)
- La ventana de 30 días se calcula con `parsearFechaLocal` y `new Date(año, mes, día − 30)` + `obtenerFechaLocal` (aritmética local, sin `toISOString` ni `new Date('YYYY-MM-DD')`).
- El efecto de la clave usa bandera `activo` y `.catch` a `false`; solo se guarda un booleano.
- «Añadir» desde recientes tiene guardia contra doble toque (`useRef`) y sigue el patrón de `handleGuardarManual`.
- Dos platos con el mismo nombre normalizado y kcal distintas se agrupan en el más reciente (cubierto en el test de CA-1).
- Los tests simulan `cargarApiKeyGemini` con un valor ficticio.

## Decisiones
- Añadir desde «Recientes» pide confirmación: un toque accidental crearía un registro.
- Los recientes no copian la foto ni los detalles de la IA (la foto pertenece a otro registro y los detalles describen otro plato concreto).
- La clave se comprueba solo al montar; volver a la pestaña tras configurarla la vuelve a leer (la vista se monta de nuevo).

## Riesgos
- `nutricionManualUI.test.js` depende de textos exactos («500 / 2000 kcal», «40 / 150 g», etiqueta de la barra, «+200 kcal sobre la meta», «Meta automática según tu perfil»): se conservan.
- La cabecera (resumen, acciones, recientes) pasa al `ListHeaderComponent` de la `FlatList` para que todo desplace junto; encabezado y tira quedan fijos arriba.
