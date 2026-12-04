# Plan de la Spec 292

Dos partes con revisión de código entre ellas. `EntrenamientosView.jsx` tiene 1566 líneas: grep y rangos.

## Parte A: cabecera y filas (CA-1 a CA-4, CA-7 en lo tocado)
1. **Cifra de la semana** (`EntrenamientosView.jsx` 1214-1226): misma condición (`esHoy && celebraEntreno && motivacion.cargado && motivacion.semana`). Sustituir la fila `zap` + `textoFilaSemana.visible` por `CifraHeroe testID="hero-entrenos" valor={String(motivacion.semana.diasEntrenados)} unidad={\`de ${motivacion.semana.meta} entrenos esta semana\`} cumplida={motivacion.semana.cumplida} etiquetaAccesible={textoFilaSemana.leido}`. Mover este bloque arriba de `FilaMetricas`. Debajo, el `Text testID="linea-ventana-entrenos"` igual. Quitar estilos que queden sin uso (`filaMotivacion` y similares).
2. **Cifras sin caja** (1194-1246): cambiar `<Tarjeta>` por `<View>` (sin fondo; `marginBottom: layout.cardGap` si hace falta aire). Quitar el import de `Tarjeta` si queda sin uso. `FranjaMetaCumplida` y la franja de récord siguen dentro, igual.
3. **Atajos** (1264-1303): `Boton variante="fantasma" tamano="mediano"` para «Rutinas» (icono `list`), «Cardio» (icono `clock`) y «Catálogo» (icono `search`), con las mismas `etiqueta` y `onPress`. Los tres en `filaSecundarios` (fila con `flexWrap`, columna si `filaApilada`). Quitar el `Chip` y su import si queda sin uso.
4. **Fila de ejercicio** (`TarjetaEntrenamientoItem` 143-249 y estilos 1498-1563):
   - `tarjetaEntrenamiento`: sin `backgroundColor`, `borderRadius`, `borderWidth`, `padding`; `paddingVertical: spacing.md`, `borderBottomWidth: StyleSheet.hairlineWidth`, `borderBottomColor: borderDefault`.
   - El `MenuOpcionesRegistro` pasa a la derecha de la fila de cabecera (a la derecha del bloque de nombre). Su panel de opciones abierto se pinta a lo ancho debajo (como hoy, `width: '100%'`).
   - «Récord»: sin `backgroundColor` ni radio; icono y texto en `accent`; misma etiqueta.
   - Línea de acciones bajo la cabecera, con sangría de la miniatura (`marginLeft` = 40 + `spacing.ms`, usando el token que ya usa `miniaturaTarjeta`; si 40 no es token, alinear con `paddingLeft` desde tokens): «Ver progreso» (`Tocable`, icono `trending-up`, texto `callout` `textSecondary`, sin fondo ni borde, `minHeight: touchTarget.minSize`) y, si hay `seriesDetalle`, el alternador «Ver N series / Ocultar series» con chevron (mismo `Tocable`, nombre y `aria-expanded`). Se quita `seccionDesglose` con su borde superior.
   - Series abiertas: cada una como `Text` en línea («S1» en `textMuted` + texto de la serie), sin `chipSerieDetalle` con fondo; columna con `gap: spacing.xs`.
5. **`MenuOpcionesRegistro.jsx`**: `botonMas` y `botonEditar` sin `backgroundColor`, borde ni radio (siguen 44×44 / 44 de alto); `botonMasAbierto` sin borde (usar color del icono `textPrimary` vs `textSecondary` cerrado). `BotonBorrar` no se toca.
6. **`TarjetaCardio.jsx`**: misma forma de fila (sin fondo/borde/radio, línea fina) y su botón con `surfaceElevated` pasa a texto sin caja; mismas etiquetas.
7. Tests Parte A: nuevo `__tests__/spec292EntrenosSinCajas.test.js` (CA-1 con 3 de 4 y 4 de 4, sin `zap`; CA-2 sin `Tarjeta`; CA-3 etiquetas y variante; CA-4 estilos de fila, menú, series abiertas y cardio; CA-7 estático de los estilos tocados). Actualizar a propósito los que fallen (candidatos: `spec168Encabezado` por el chip, `spec267`, `spec282`, `spec116UI`, `cardioUI`, `escala4pt` por TarjetaCardio, snapshots) y anotarlos en `tasks.md`.
8. `npm run gate`.

## Parte B: IA y plan activo (CA-5, CA-6, CA-7)
9. **`TarjetaAnalisisSesion.jsx`**:
   - Sin análisis (105-129): quitar la `Tarjeta` de carga (dejar `Esqueleto forma="analisis"` dentro de un `View` con el mismo `testID`); `BotonIA` con `forma="fila"` y `detalle="La IA revisa tus series y te dice qué subir"`; resto de props igual (quitar `variante` si `forma="fila"` la ignora).
   - Resultado (154-236): `<Tarjeta>` → `<View>` con mismo `testID` y `marginTop` de bloque; `EncabezadoSeccion` igual; bloque «Próxima vez» (249-256) sin `backgroundColor` ni radio, `borderLeftWidth: borders.widthFocus`, `borderLeftColor: accent`, `paddingLeft: spacing.md`. Las acciones (Cerrar, Compartir, Volver a analizar) no cambian.
10. **`TarjetaPlanActivo.jsx`** (estilos 119-121): quitar `backgroundColor`, `borderRadius`, `borderWidth`, `borderColor` y el `padding` de caja; el contenido no cambia.
11. Tests Parte B: ampliar `spec292EntrenosSinCajas` con CA-5 (fila, detalle, testIDs, sin `Tarjeta`, raya) y CA-6; actualizar a propósito `spec115Apartados` (90, 210-262) y `spec139Rutinas` (386, 400) si fallan, y anotarlos.
12. `npm run gate`.

## Riesgos
- `spec164UnaAccion` cuenta `<Boton` en EntrenamientosView y `entrenamientos/`: los atajos son `fantasma`.
- `spec142SinPesas` fija el orden «Hoy toca» → «Ejercicios: 0» → «Empezar ejercicio»: la cifra va entre el plan y las cifras, sin romperlo.
- `escala4pt` revisa `TarjetaCardio.jsx`: solo tokens de la escala.
