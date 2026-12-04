# Tareas de la Spec 299
## Parte A
- [x] Estudio: sesión, detalle y materias (CA-1)
- [x] Calculadora, progreso, hoja de sesión y cómo se hace (CA-1)
- [x] Tests Parte A y gate (`__tests__/spec299ModalesSinCajas.test.js`)
## Parte B
- [x] Análisis de comida y formulario de comida (CA-1)
- [x] Resumen del día del calendario (CA-1)
- [x] Catálogo de ejercicios (CA-1)
- [x] Tests Parte B y gate
## Tests actualizados a propósito
- `anillosYLeyenda` (Parte A): `bordesDeCampos` acepta también un ancestro con `borderBottomWidth > 0` y entonces lee `borderBottomColor` (el campo «Otro» de minutos pasa a raya inferior); el caso de minutos inválidos ahora habla de «raya» y sigue exigiendo `danger`. El test estático de `borderControl` no cambia.
- Parte B: ningún test existente falló. `anillosYLeyenda` ya leía la raya inferior desde la Parte A: las macros de análisis de foto, comida manual y meta pasan a raya y siguen en `borderControl`; el error de macro de comida manual sigue exigiendo `danger` (ahora en `borderBottomColor`). Su estático de `cajaMacro` (`ModalAnalisisComida` y `estilosFormulario`) sigue pasando porque el bloque conserva `borderControl`. `spec299ModalesSinCajas` se amplió con la Parte B.
- Gate: `diasPasados` (CA-2 del modo en vivo) falló una vez porque la medianoche cayó durante la corrida (`ayer()` cambió de día); re-ejecutado solo, pasa. Ajeno a esta spec.

## Candidatos a actualizar a propósito
- `anillosYLeyenda` (campos con raya inferior en vez de caja). Parte B: el estático de `ModalAnalisisComida.cajaMacro` (`anillosYLeyenda.test.js` ~286) exige `borderControl` en el bloque; la regla del paso 0 lo conserva.

## Notas para la Parte B
- `nutricion/estilosFormulario.js` `textoError` necesita `flex: 1` al pasar `bloqueError` a fila con icono (como en `ModalAnalisisComida`).

## Código ajeno anotado (no se toca)
- `DetalleSesionEstudioModal`: `badgeComprensionDetalle` (insignia con fondo de la escala) y `contenedorTextoApuntes` (fondo `canvas` con borde) no están en el inventario de la spec; quedan igual.
