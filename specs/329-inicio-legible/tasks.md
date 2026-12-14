# Verificación

## CA-1 y CA-2

- Pasaron 33 pruebas dirigidas de `spec329MapaInicio`, `anillosInicio`, `inicioConectado` e `inicioV2`. ESLint pasó en los tres componentes del calendario tocados por la revisión.
- En Chromium, Tab desde «Ver año» enfoca el día 15. Las cuatro flechas mueven el foco por días y semanas. Enter en el día 14 abre su registro y Enter en el 16 mantiene el día futuro desactivado. La prueba comprueba también el contorno de foco.
- A 390 px con letra normal, la primera celda coincide con la maqueta en posición vertical y mide 41,16 × 24 px. Las filas y columnas tienen 5 px de separación. Cada fecha responde dentro de su celda, sin `hitSlop` entre fechas. Con letra muy grande hay 44 × 44 px a 390 y 34 × 44 px a 320 para conservar las siete columnas. Las áreas de toque quedaron separadas en todos los tamaños probados.
- El ajuste final mantiene 24 px de alto visual con letra normal a cualquier ancho, incluidos 430 px, y conserva los 44 px con letra ampliada. Se comprobó la condición en código.
- Los días futuros fuera de Inicio vuelven a usar `textMuted` sobre `surface`. Pasó la prueba dirigida de `spec304QueQuepa.test.js:155` con la expectativa existente.

## CA-3

- `capturas/` contiene los cuatro pares de Inicio a 390 × 844 y 390 × 920, y las dos tomas `-scroll-app.png` a 844. Después de desplazar 110 px se ven las cinco muestras y «¿Qué significa?». «Registrar» permanece fijo en ambos temas.
- Las capturas salen de un export web temporal propio y de los HTML 326. En `$env:TEMP/ixn326-capturas.cjs` se ajustó el historial ficticio. Los niveles medidos para los días 1–15 fueron `1, 3, 2, 4, 2, 0, 1, 3, 4, 4, 3, 2, 1, 4, 2` en ambos temas. El script temporal `ixn329-verificar-inicio.cjs` verifica niveles, geometría, teclado y desplazamiento.
- A 844, el pie fijo recorta el calendario en la toma inicial. La maqueta sitúa su pie después del calendario. A 920 también se aprecian diferencias en algunos iconos, la tipografía del título del mes y el formato de miles. En el nivel 3 claro se conserva el ajuste de contraste 4,54:1 de la Spec 326.
