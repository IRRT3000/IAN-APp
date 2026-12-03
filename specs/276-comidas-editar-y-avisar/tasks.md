# Tareas Spec 276

- [x] Línea base en verde con las suites de la sección «Tests» del plan
- [x] `ModalComidaManual.jsx`: base con estado, `ultimaPorcion`, `conPorcion` fijo y porción desde lo corregido (CA-1, CA-2)
- [x] `validacionComida.js`: `macrosImposibles` (CA-3)
- [x] `ModalComidaManual.jsx`: `guardarCon` y pregunta «Las calorías no cuadran» (CA-4)
- [x] `comidasRecientes.js`: opción `contarVeces` (CA-5)
- [x] `buscarPlatos.js`: `MAX_FRECUENTES`, `frecuentesDelHistorial` y rama sin texto (CA-6)
- [x] `HojaBuscarPlato.jsx`: sección «Lo que más comes» y nombre accesible; `NutricionView.jsx`: `contarVeces: true` (CA-7)
- [x] `__tests__/spec276.test.js`
- [ ] Mismas suites otra vez y eslint sobre lo tocado (CA-8); anotar aquí cualquier test ajustado y por qué
- [ ] Revisión del código y commit

## Notas de la implementación
- Línea base: las 17 suites del plan, 247 tests en verde antes de tocar código.
- `spec276.test.js`: 14 tests en verde. eslint limpio sobre los 7 archivos tocados.
- Test ajustado: `spec186EditarPorcion.test.js`, CA-3. Fijaba a propósito el comportamiento viejo (con un macro a mano, «2» escalaba desde lo guardado: 1280 / 60 / 120 / 64). El CA-1 de esta spec lo cambia: ahora escala desde lo que hay en pantalla (320 / 20 / 60 / 32 → 640 / 40 / 120 / 64).
- PENDIENTE DE DECISIÓN (no ajustado): `nutricionManualUI.test.js`, «registro manual sin foto ni API key (CA-1)», falla. Anota «Avena» con 350 kcal y solo proteína 12,5 g. Los macros suman 50 kcal, que es ≤ 350 / 2, así que `macrosImposibles` da 50 y sale la pregunta del CA-4 en vez de guardar. Es lo que dicen el CA-3 y el CA-4, pero choca con el CA-8: con solo la proteína escrita (o macros a medias), la pregunta saldría casi siempre. Opciones: (a) contar como imposible solo el lado «≥ 2 × kcal», (b) exigir los tres macros escritos para el lado «≤ kcal / 2», o (c) aceptarlo y cambiar el test para pulsar «Guardar igual». Resuelto en el cierre de la ronda 3 con (b): `macrosImposibles` solo cuenta «≤ kcal / 2» con los tres macros escritos; el test no se tocó.
