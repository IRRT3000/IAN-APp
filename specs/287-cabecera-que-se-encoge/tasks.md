# Tareas de la Spec 287
- [x] `cabeceraEncogible.js` (CA-1) y `BarraCompacta` (CA-2)
- [x] EncabezadoPantalla sin caja en acción y volver (CA-6)
- [x] SelectorSemanal con raya bajo el día (CA-7)
- [x] Las 5 pestañas: cabecera dentro de la lista, onScroll y barra compacta (CA-3, CA-4, CA-5)
- [x] `__tests__/spec287CabeceraEncogible.test.js`
- [x] Tests y snapshots actualizados a propósito (anotar aquí)
- [x] `npm run gate`
- [x] Anotar: el hook `usePantallaBaja` queda sin usos (código muerto ajeno, no se borra)
- Revisión del plan, ronda 1: CA-5 corregido (LiveModeModal usa las constantes, no el hook), Estudio sin `key` de remontaje + `reiniciar`, estado de carga de Estudio explícito.

## Notas de la implementación
- Tests actualizados a propósito:
  - `spec242a245.test.js` (Spec 245, CA-2): ya no exige las ramas `pantallaBaja ? …` en Nutrición y Entrenos; ahora comprueba que no usan `pantallaBaja` y que `cabeceraPantalla` va dentro del `ListHeaderComponent`.
  - `__snapshots__/caracterizacionCambioFisico.test.js.snap` (3 snapshots de `lista-fisico`): el encabezado pasa de ir encima de la lista a ir dentro de su `ListHeaderComponent` (casi todo el diff es sangría) y aparece la `BarraCompacta` oculta. El estilo viejo del botón (`surfaceElevated` con borde) no sale en estos snapshots porque el encabezado queda como elemento sin expandir dentro de la cabecera de la lista.
- `BarraCompacta` lleva `aria-level={2}`: `spec109Grupos` exige `aria-level` en todo encabezado y reserva el 1 para `EncabezadoPantalla`.
- Estudio: quitar `key={claveTransicion}` elimina el fundido al cambiar de día o de materia (cambio visual intencionado: la lista vuelve arriba sin remontarse). Al pasar `datosCargados` de falso a verdadero la cabecera pasa de encima del esqueleto a dentro de la lista y se monta una vez de nuevo (aceptable). En Estudio no se usaba `usePantallaBaja` sino `useVentanaBaja` (`baja`), que sigue para la barra de pestañas y la barra de acción.
- SelectorSemanal: `textoSeleccionado` (ahora `textPrimary`) se sigue aplicando también a la inicial del día elegido: la letra pasa de apagada a `textPrimary` (se acepta como énfasis del día elegido). Se quitaron `celdaSeleccionada` y `celdaHoy`, que quedaron vacíos.
- Código muerto ajeno: `usePantallaBaja` (`src/utils/pantallaBaja.js`) queda sin usos; no se borra.
- LiveModeModal: solo se corrigió el comentario de la línea 127, que decía que Nutrición y Entrenos usaban esas constantes.
