# Tareas Spec 317
- [x] «Con IA» a la cabecera (CA-1, CA-4, CA-5): el bloque pasa de `ListFooterComponent` a `ListHeaderComponent` de `EstudioView.jsx`, después del `BannerHistorial` y antes de `EncabezadoSeccion`. «Estadísticas» se queda en el pie. El `View ref={resumenRef}` no cambia y el desplazamiento de la Spec 308 sigue igual.
- [x] Resumen solo cuando se puede usar (CA-2): la condición pasa a `entradaResumen || (esHoy && hayApuntesHoy(sesionesDelDia))`, con `hayApuntesHoy` importado de `src/utils/resumenEstudio.js`.
- [x] Test spec317 y tests actualizados (CA-6): `__tests__/spec317EstudioIAALaVista.test.js`.

## Tests actualizados a propósito
- `__tests__/estudioV2.test.js` («con una sesión hoy…»): la sesión de hoy no tenía apuntes y, por CA-2, la fila ya no sale. Ahora la sesión lleva apuntes.
- `__tests__/spec291EstudioSinCajas.test.js` (CA-5, «sección Con IA…»): todas las sesiones tenían `apuntes: ''`. Ahora la primera sesión de hoy lleva apuntes, para que la fila siga saliendo.

## Notas
- CA-1, «sin desplazar en 360×740»: Jest no mide pantalla. El test solo comprueba el orden (en el árbol y en el código). La parte visual se verifica a mano o con Playwright.
- Código muerto ajeno (no se borra): en `ResumenEstudioCard.jsx`, `hayDatos` y el motivo «Registra al menos una sesión» (y «Añade apuntes») quedan inalcanzables hoy desde `EstudioView`, porque la vista ya no pinta la fila en esos casos. La tarjeta sigue usándose directa en otros tests.
