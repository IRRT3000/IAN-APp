# Plan de la Spec 304

Una parte. Archivos de más de 500 líneas: grep y rangos.
1. **CA-1** Quitar `vistaPrevia={…}` en los 3 archivos (grep `vistaPrevia=`). Si `EstadoVacio` queda sin ningún uso de la prop, borrar la prop, `filasVistaPrevia`, `MAX_FILAS` y sus estilos, y actualizar a propósito los tests que la fijen (`spec166Vacios` y otros: grep `vistaPrevia` en `__tests__/`).
2. **CA-2** `MenuBienvenida.jsx` y `EstudioView.jsx`: localizar el `contentContainerStyle` de la lista y su `paddingBottom`; usar el alto real del botón o barra fija (como `altoFijoAbajo` de Nutrición, o `onLayout` del botón) + `spacing.xl`.
3. **CA-3** `inicio/HojaRegistro.jsx`: el contenido en `ScrollView` con `maxHeight` relativo a la pantalla (hook de dimensiones ya usado en el proyecto) si no lo tiene; las filas de chips con el mismo estilo de fila (`flexDirection: 'row'`, `flexWrap: 'wrap'`, `gap`, sin sangría distinta); confirmación única (localizar «Sumaste» en `utils/useSumarVaso.js` y en la hoja; quitar el duplicado).
4. **CA-4** `HeatmapDayCell.jsx` / `MonthBlock.jsx`: estilo del día futuro (grep `futuro`); color del número con token de ≥ 4,5:1 y celda con `minWidth`/`minHeight` de `touchTarget` según el ancho disponible.
5. **CA-5** `MapaCalorAnual.jsx`: iniciales y rango de meses.
6. **CA-6** `AnillosDelDia.jsx`: texto de meta con `numberOfLines` y `adjustsFontSizeToFit` o segunda línea; asegurar que la unidad «L» del agua no se pierde (revisar el formateo de la meta).
7. Test nuevo y gate.
