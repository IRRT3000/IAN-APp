# Plan — Spec 052

## Archivos
- **`src/services/storage.js`** (por rangos): se extrae `normalizarComidaNueva(nuevaComida)` (lo que hoy hace `guardarComida` antes de escribir, incluido el id) y lo usan `guardarComida` y la nueva `guardarVariasComidas(lista)` (carga, normaliza cada una con ids únicos `${Date.now()}-${i}-${aleatorio}`, antepone la lista y escribe una vez; lanza el mismo error si falla).
- **`src/utils/comidasRecientes.js`**: `comidasDelDiaAnterior(comidas, fecha)` con `parsearFechaLocal` + `new Date(año, mes, día − 1)` + `obtenerFechaLocal`.
- **`src/components/NutricionView.jsx`** (por rangos): `useMemo` del día anterior al seleccionado; botón bajo «Recientes» si hay comidas el día anterior y ninguna el día elegido; `copiarDiaAnterior()` con confirmación, guardia contra doble toque, `guardarVariasComidas`, háptico, sonido, anuncio y actualización de la lista (igual que `anadirReciente`).
- **Tests**: `__tests__/comidasRecientes.test.js` (CA-1), `__tests__/guardarVariasComidas.test.js` (CA-2) y `__tests__/copiarComidas.test.js` (CA-3).

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS sin BLOQUEANTE, Sonnet)
- El botón va en su propio contenedor, fuera de la condición de «Recientes» (que puede estar vacía).
- `comidasDelDiaAnterior` no deduplica. Orden de registro: la lista guardada está de más nueva a más antigua, así que se toma la posición invertida (las comidas no tienen `creadoEn`).
- `guardarVariasComidas` carga una vez, normaliza cada comida forzando su `fecha` y su `tipo`, genera ids con índice (`${Date.now()}-${i}-${aleatorio}`), antepone las nuevas en orden inverso para que el día copiado quede en el mismo orden que el original, escribe una vez y, si falla, lanza el mismo error que `guardarComida`.
- `normalizarComidaNueva` conserva el valor por defecto de `fecha` (`obtenerFechaLocal`).
- Textos de día: «ayer» si el día anterior es ayer respecto de hoy; si no, `etiquetaFecha(…, { conAnio: false })`.
- La guardia contra doble toque reutiliza `guardandoRecienteRef`.

## Decisiones
- Solo si el día elegido está vacío: evita duplicar a medias un día que ya se empezó a registrar.
- Sin foto ni detalles: son de la comida original.

## Riesgos
- Extraer la normalización de `guardarComida` no debe cambiar su resultado: los tests existentes de comidas lo vigilan.
