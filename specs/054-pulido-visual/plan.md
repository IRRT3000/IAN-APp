# Plan — Spec 054

## Archivos
- **`App.js`**: estado `datosCargados`. Pasa a `true` en el `finally` de la carga inicial de entrenos y comidas. Se pasa como prop `cargado` a `EntrenamientosView`, `NutricionView`, `CambioFisicoView` y `MenuBienvenida`.
- **`EntrenamientosView.jsx`** (por rangos):
  - Estado vacío: `null` si `!cargado`; si ha cargado, texto con instrucción.
  - Cápsula de borrar: texto en `textPrimary`.
  - Acciones de la tarjeta con escala de letra limitada.
  - Valores 6 → 8.
  - `paddingBottom` con `+ spacing.xl`.
- **`NutricionView.jsx`** (por rangos):
  - Estado vacío y cápsula: igual que en Entrenos.
  - Bloque de acciones oculto con `tieneClave === null`.
  - `paddingBottom`.
- **`CambioFisicoView.jsx`** y **`EstudioView.jsx`**: texto de vacío con instrucción; `cargado` en Físico.
- **`TarjetaMotivacion.jsx`**:
  - Sin cargar: `View` con la `minHeight` de la tarjeta.
  - `botonMeta`: `minHeight` 20 y `hitSlop` 12.
  - `marginLeft`: 6 → 4.
- **`MenuBienvenida.jsx`**: `encabezadoMes.marginTop` a `spacing.sm`; `paddingBottom`.
- **`cambioFisico/GraficaPeso.jsx`**: `marginBottom` a `cardGap`; chips con el aspecto de `base/Chip`.
- **`cambioFisico/estilosParte1.js`** y **`nutricion/estilosFormulario.js`**: estado deshabilitado como en `Boton` (fondo `accentDisabled` y texto `textMuted`, sin `opacity`).
- **`onboarding/estilosParte2.js`**: `spinnerTouchBtn` con `minWidth: TOKENS.touchTarget.minSize`, `alignSelf: 'stretch'` y `radii.md`.
- **`base/Chip.jsx`**: 14 → 12 y 6 → 8.
- **`base/EncabezadoPantalla.jsx`**: `alignSelf: 'flex-start'` y `paddingTop` con un token.
- **`PanelConfiguracionLateral.jsx`** (por rangos): nombre con `numberOfLines={2}`.
- **`HeatmapView.jsx`**: `paddingBottom`.
- **`theme/tokens.js`**: `escalaComprension.Nada.text` a `#898989` y `accentDisabled` a `#222222`.
- **Tests**:
  - Nuevo `__tests__/pulidoVisual.test.js` (CA-1, CA-2 y CA-4).
  - Ampliar `contrasteTokens` (CA-3).
  - Regenerar snapshots (CA-5) y ajustar los tests que buscan los textos de vacío antiguos.

## Cambios tras la revisión del plan (PLAN_APROBADO, Sonnet, sin BLOQUEANTE)
- **App.js:** no se crea `datosCargados`. `sincronizarDatos` envuelve su `Promise.all` en `try/finally`, y en el `finally` pone `datosEstudioCargados = true`. Ese mismo valor se pasa como `cargado` a Entrenos, Nutrición y Físico. Si la lectura falla, las vistas no se quedan cargando para siempre.
- **MenuBienvenida:** no recibe `cargado`. `TarjetaMotivacion` ya tiene `cargado` (de `useMotivacionEntrenos`). El hueco con `minHeight` solo se muestra mientras `!cargado`; si ya ha cargado y no hay `semana`, sigue devolviendo `null`.
- **Nutrición sin clave conocida (`tieneClave === null`):**
  - El bloque de acciones no se quita: se reserva su altura.
  - «Añadir comida a mano» se ve siempre como acción principal.
  - Foto y Galería se pintan cuando se conoce `tieneClave`.
  - Sigue valiendo el `.catch` de `cargarApiKeyGemini`, que pone `false`.
- **RF-2:**
  - Se usa la prop `boton` de `EstadoVacio` en Físico y Estudio, y en los días pasados de Entrenos y Nutrición.
  - En Entrenos y Nutrición de hoy solo cambia el texto, porque la acción ya está en pantalla.
  - Se ajustan a propósito `entrenosV2.test.js:81`, `nutricionV2.test.js:47` y `estudioV2.test.js:49` si cambian sus textos.
- **CA-1** se prueba pasando `cargado={false}` y luego `true`.
- **GraficaPeso:** solo cambia el aspecto (estilos). Se mantienen `TouchableOpacity` y sus roles, así no se tocan `graficaPesoUI` ni `evolucionPeso`.
- **EncabezadoPantalla:** `paddingTop` pasa de `+ 12` a `+ TOKENS.spacing.ms`.
- **Onboarding +/–:** antes de tocar `spinnerTouchBtn` hay que revisar la fila padre de la fecha, porque la causa del ancho estrecho puede estar en el contenedor.
- **Medibilidad:**
  - RF-6 y CA-7: a 130 %, «Ver progreso», «Editar» y la cápsula caben en una fila, y no hay texto con «…» en el nombre de Configuración.
  - RF-5 se valida revisando el diff y los snapshots.
- **Orden:** se implementa después del commit de la Spec 053, que toca `EntrenamientosView` y `TarjetaMotivacion`, para que el diff y los snapshots no se mezclen.

## Decisiones
- `cargado` es opcional y vale `true` por defecto en las vistas, así los tests que montan vistas sueltas no cambian.
- El contraste se corrige en los tokens, no pantalla a pantalla.

## Riesgos
- Algún test puede buscar los textos de vacío antiguos; se ajusta a propósito.
- `Chip` afecta a todas las pantallas; hay que revisar los snapshots.
