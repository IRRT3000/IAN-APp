# Spec 315: pulido de la ronda 5

## Por qué
Ronda 5 de testers (build ad5c59f, IA real). Notas: Valeria 7/6,5, Mateo 7/6,5, Rosa 7,5/7 y Camila 6,5/6,5. Lo de la ronda 4 queda arreglado: el aviso ya no tapa contenido, el check-in se ve y el foco se ve. Se escogen los arreglos pequeños y seguros con más votos:
- Valeria y Mateo: en el modo en vivo de la web, los botones ±2,5 kg / ±1 rep aparecen entre la serie enfocada y la siguiente. Al marcar una serie la lista salta y un toque cae en «−1 rep».
- Valeria, en dos rondas: «Listo» del check-in de ánimo y sueño es texto suelto, sin forma de botón.
- Valeria, en dos rondas: el paso «¿Cuál es tu objetivo?» del alta abre ya desplazado, porque hereda el scroll del paso anterior.
- Valeria, en dos rondas: en la hoja Anotar comida, el aviso de privacidad de la IA queda entre Galería y Manual y parece aplicar también a Manual.
- Android (verificación de la 314): en Físico > Historial, tras borrar un peso, la fila de arriba muestra «2 di» en vez de «2 dic».

## Criterios de aceptación
- **CA-1** `LiveModeModal` (solo web): los `BotonesAjusteSerie` de la serie enfocada se pintan una sola vez, debajo de la lista de series (después del `map`), no entre filas. Encima llevan el rótulo «Serie N», con N = `idxAjuste + 1`, en `typography.caption` y `textSecondary`. Las filas ya no cambian de posición al enfocar otra serie.
- **CA-2** `TarjetaCheckin`: «Listo» es un `Boton` con `variante="secundario"` y `tamano="pequeno"`, alineado a la derecha (`alignSelf: 'flex-end'`). La etiqueta accesible no cambia: «Listo».
- **CA-3** `OnboardingBienvenidaModal`: el `ScrollView` del asistente lleva una ref y vuelve arriba (`scrollTo({ y: 0, animated: false })`) cada vez que cambia `escena`.
- **CA-4** `HojaAnotarComida`: `NotaPrivacidadIA` se pinta después de la fila Manual. Como Manual ya no es la última fila, pierde la prop `ultima`.
- **CA-5** Físico > Historial (`estilosParte3.js`): `diaHistorial` y `mesHistorial` llevan `alignSelf: 'stretch'` y `textAlign: 'center'`. Así el texto toma el ancho de la columna (44) y no un ancho medido que Android puede calcular con otra fuente al volver a montar.
- **CA-6** `__tests__/spec315PulidoRonda5.test.js` cubre CA-1 a CA-5. Los tests que fijaban lo anterior se actualizan a propósito. `npm run gate` en verde.
