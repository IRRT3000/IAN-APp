# Plan · Spec 180

1. `EstudioView.jsx`: mover el bloque `BannerHistorial` y la vista `fila-meta-estudio` a un `ListHeaderComponent` de la `FlatList` `lista-estudio`. `filaMeta` gana `marginBottom: TOKENS.spacing.sm` para separarse de la primera tarjeta (CA-1).
2. `EntrenamientosView.jsx`: mover el bloque `TarjetaResumenRutina` al principio del encabezado de la lista, antes de «Hoy toca…» (CA-2).
3. `LiveModeModal.jsx`: calcular `sinColumnaPeso = itemRutina?.plan === true && corporal && ninguna serie asistida`; con él, no pintar el encabezado «Peso (kg)» ni la columna del campo de peso de cada fila (CA-3, CA-4). El guardado ya pone peso 0 a los corporales sin peso (Spec 105a).
4. Tests: `__tests__/spec180PantallasApretadas.test.js` (CA-1, CA-3, CA-4) y un caso nuevo en `spec139Rutinas.test.js` (CA-2). Guardado con peso 0 ya cubierto por `spec126Arreglos`.
