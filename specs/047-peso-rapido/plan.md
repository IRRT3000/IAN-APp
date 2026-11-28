# Plan — Spec 047

## Archivos
- **`src/services/storage.js`** (por rangos): `clonarCambioFisico` añade `soloPeso: registro?.soloPeso === true`.
- **Nuevo `src/components/cambioFisico/ModalAnotarPeso.jsx`**: `ModalAccesible` con tarjeta inferior (patrón de `ModalComidaManual`: `KeyboardAvoidingView` con `height` en Android y `useAlturaTecladoAndroid` si el modal es opaco), `TextInput` de `base/Texto` con `keyboardType="decimal-pad"`, chips de momento (`Chip`, `radiogroup`), error en línea y `Boton` Cancelar/Guardar. Props `{ visible, pesoInicial, onCerrar, onGuardar(pesoKg, momentoDia) }`. Lógica pura exportada: `parsearPeso(texto)` (coma o punto, un decimal, null si no es número) y `momentoPorHora(hora)`.
- **`src/components/cambioFisico/useAccionesCambioFisico.js`**: `guardarPesoRapido(pesoKg, momentoDia)` que llama a `guardarCambioFisico({ soloPeso: true, pesoKg, momentoDia, hora12h, urisFotos: [], cantidadFotos: 0, alturaCm, objetivo… })`, actualiza la lista y el perfil como el flujo de fotos (mismas funciones `setRegistrosInternos`/`onCambioFisicoActualizado`/`onPerfilActualizado`), anuncia y vibra; si falla, `mostrarAlerta`.
- **`src/components/CambioFisicoView.jsx`**: estado `modalPesoVisible` y render de `ModalAnotarPeso`; `ctxRender` suma `abrirModalPeso` (test `contextoRender`).
- **`src/components/cambioFisico/renderCabeceraLista.js`**: botón «Anotar peso».
- **`src/components/cambioFisico/renderizarTarjetaCambio.js`**: rama `item.soloPeso` con tarjeta simple; `registroAnterior` = siguiente registro con `!soloPeso`.
- **Tests**: `__tests__/pesoRapido.test.js` (CA-1 a CA-3) y snapshots de caracterización regenerados por el botón (CA-4).

## Cambios tras la revisión del plan (PLAN_APROBADO con notas, Sonnet)
- `registroAnterior` se busca por `item.id` en `listaRegistros` (no por el `index` de la lista del día, que ya apuntaba mal en días pasados) y se recorre hacia atrás hasta el primero sin `soloPeso`.
- `diasConFoto` (puntos de la tira semanal) sigue contando los días con solo peso: es actividad de Físico y se acepta.
- `historialPesosPrevios` para Gemini incluye los pesos sueltos: es información útil para la IA.
- `guardarPesoRapido` pasa también `fechaNacimiento`, `fechaInicioEntreno`, `alturaCm` y `objetivo` del perfil, como el flujo con fotos.
- Guardar tiene guardia contra doble toque (estado `guardando`).

## Decisiones
- Un registro de peso es un `cambioFisico` más (misma clave de almacenamiento, mismo respaldo, misma gráfica) en lugar de una lista nueva: menos código y la gráfica ya lo entiende.
- El campo se precarga con el último peso: lo normal es una variación pequeña.

## Riesgos
- `renderizarTarjetaCambio` y la comparación asumen fotos: se protege con `soloPeso`.
- Emulador: guardar un peso de prueba fija `pesoKgActual` del perfil; para dejarlo como estaba se anota de nuevo el peso original antes de borrar los registros de prueba.
