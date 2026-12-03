# Tareas de la Spec 295
## Parte A
- [x] EstadoVacio sin borde punteado (CA-3)
- [x] BannerHistorial con raya (CA-4)
- [x] FranjaDescanso incrustada sin caja (CA-5)
- [x] TarjetaResumenRutina sin Tarjeta (CA-6)
- [x] BotonBorrar de texto rojo (CA-7)
- [x] CifraHeroe con rol de texto en web (CA-8)
- [x] FranjaMetaCumplida sin píldora (CA-9)
- [x] Tests Parte A y gate
## Parte B
- [ ] Secciones de Ajustes en filas (CA-1)
- [ ] Gemini sin cajas anidadas y campo con raya (CA-2)
- [ ] Tests Parte B y gate
## Tests actualizados a propósito
- `spec298HistorialCorto` («sin soloIcono»): afirmaba fondo `dangerBg`; ahora afirma texto en `danger` y sin fondo (CA-7).
- `spec166Vacios` (bloque de `EstadoVacio`): afirmaba borde discontinuo y radio `lg`; ahora afirma que no hay borde, estilo, color de borde ni radio (CA-3).
- `spec293NutricionSinCajas` (cifra sin meta): afirmaba `accessibilityRole` indefinido («no es botón»); ahora es `text` (CA-8) y sigue sin ser botón.
- Snapshots de `caracterizacionCambioFisico` (3) regenerados: `EstadoVacio` con solo `paddingVertical`, `BotonBorrar` sin fondo ni radio con texto en `danger` y `CifraHeroe` con `accessibilityRole="text"`.
## Notas de la Parte A
- `BotonBorrar` desactivado pinta texto e icono en `textMuted` (cambio nuevo del plan, no lo pide CA-7): fijado en `spec295AjustesSinCajas`.
- Contraste de `danger` comprobado en `spec295AjustesSinCajas` sobre `canvas`, `surface`, `surfaceElevated` y `surfaceInteractive`, oscuro y claro (≥ 4,5).
- `FranjaDescanso.franjaIncrustada` queda como estilo vacío (`{}`): la franja incrustada hereda la línea superior de `franja`.
- `spec132y133` no fija borde ni radio de la franja: sin cambios. `FranjaDescanso.boton` ya no lleva `radii.pill`.
- Desvío de CA-8 y del paso 6: en web `CifraHeroe` no pulsable usa `role="img"` con su `aria-label`, no un rol de texto. react-native-web 0.21 descarta `accessibilityRole="text"` (`propsToAriaRole` lo pasa a null) y entonces el lector ignora la etiqueta; `img` es el patrón que ya usan `GraficaEjercicio`, `LeyendaNiveles` y `MapaCalorAnual`. En nativo sigue `accessibilityRole="text"`. El lector dirá «imagen» tras la cifra.
