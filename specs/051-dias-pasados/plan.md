# Plan — Spec 051

## Archivos
- **`src/services/storage.js`** (por rangos): `guardarSesionActivaDraft` conserva `fecha` si `esFechaValida` (si no, la omite); `cargarSesionActivaDraft` la devuelve tal cual.
- **`src/components/EntrenamientosView.jsx`** (por rangos):
  - Estado `fechaRegistro` (la fecha con la que se abrirá/guardará Live Mode). Al elegir ejercicio en el catálogo: `fechaRegistro = fechaSeleccionada`. Al restaurar un borrador: `draft.fecha || hoy`.
  - `manejarTerminarLiveMode` guarda con `fechaRegistro` y deja `fechaSeleccionada = fechaRegistro`.
  - Se quitan los `if (!esHoy) return` de borrar; «Editar» y la cápsula se muestran en cualquier día de la tira; la búsqueda y el botón principal también («Empezar ejercicio» hoy, «Añadir ejercicio» otro día).
  - `BannerHistorial` con el texto nuevo (prop `detalle` nueva en el componente base).
- **`src/components/LiveModeModal.jsx`** (por rangos): prop `fechaRegistro` (opcional); si no es hoy, texto «Registrando el {día}» bajo el nombre del ejercicio y sin la fila de descanso ni la franja; el borrador guarda `fecha: fechaRegistro`.
- **`src/components/NutricionView.jsx`** (por rangos): `handleGuardarManual` y `anadirReciente` usan `fechaSeleccionada` (para comidas nuevas); los `if (!esHoy) return` de borrar desaparecen; el cuerpo de la tarjeta es editable en cualquier día; en días pasados se muestran chips, «Añadir comida a mano» como principal y «Recientes», sin foto ni galería; el mensaje del reciente nombra el día si no es hoy.
- **`src/components/base/BannerHistorial.jsx`**: prop opcional `detalle` (texto secundario bajo «Viendo el …»).
- **Tests**: `__tests__/diasPasados.test.js` (CA-1 a CA-4); se ajustan los tests que daban por hecho el solo lectura (`entrenosV2` CA-2, `editarEjercicioUI` día pasado sin «Editar», `nutricionV2` recientes en día pasado).

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS, Sonnet)
- **BLOQUEANTE resuelto:** en Live Mode con `fechaRegistro` distinta de hoy, `agregarSerie` no arranca ni anuncia el descanso y `mostrarFranja` es falso (además de ocultar la fila de elección). CA-2 lo comprueba al añadir una serie.
- `persistirDraftInmediato` pasa `fecha: fechaRegistro` y `fechaRegistro` entra en las dependencias de su `useCallback`.
- `fechaRegistro` se fija en `manejarSeleccionarEjercicio` y se limpia al descartar, al terminar y en `cerrarEdicion`. Al restaurar un borrador se usa `draft.fecha || hoy` y la vista se coloca en esa fecha.
- `TarjetaEntrenamientoItem` deja de depender de `esHoy` para «Editar» y borrar, y la acción de búsqueda del encabezado se muestra en cualquier día de la tira.
- Tests de solo lectura que cambian a propósito: `entrenosV2.test.js` (CA-2 del día pasado), `editarEjercicioUI.test.js` (día pasado sin «Editar») y `nutricionV2.test.js` (recientes en día pasado). No hay snapshots de Entrenos ni Nutrición.
- Nutrición: chips y «Añadir comida a mano» siempre; foto y galería solo hoy; en día pasado el principal es el manual aunque haya clave. El guardado desde foto sigue usando hoy (a propósito).
- `fechaRegistro` se limpia después de guardar con éxito (no antes). Un borrador restaurado con una fecha fuera de la tira se guarda con esa fecha, pero la vista solo se coloca en ella si está dentro de la tira; si no, se queda en hoy.
- «Recientes» en un día pasado puede ofrecer platos de días posteriores a ese día: aceptado (son platos habituales).

## Decisiones
- Solo la semana de la tira: cubre el olvido real (ayer, anteayer) sin un selector de calendario nuevo.
- La fecha va en el borrador para que un cierre a mitad de registro no lo mande a hoy.
- Foto solo hoy: el análisis con IA y la foto se refieren al momento actual.

## Riesgos
- Tests existentes que comprueban el solo lectura: se actualizan a propósito (el comportamiento cambia).
- `useMotivacionEntrenos` y el mapa de calor: dependen de las listas que `App.js` recarga tras guardar (`manejarEntrenamientosActualizados`, `manejarCambioComidas`).
