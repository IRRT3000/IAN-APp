# Tareas Spec 272
- [x] Comprobar que la 271 está implementada y en verde (`spec271`)
- [x] Correr antes de tocar: `spec256`, `geminiFailover`, `borrarTodo`, `borrarTodoEnCurso` y las suites del modal de progreso
- [x] `src/utils/explicacionProgreso.js`: `export` aditivo de `textoSerieProgreso` (corrección BLOQUEANTE de la revisión)
- [x] `src/utils/progresionIA.js`: clave, firma, contexto, prompt, esquema, validación y forma guardada (CA-1 a CA-4)
- [x] `gemini.js`: `progresion` en `NIVEL_RAZONAMIENTO` y en `mensajeParaUsuario`; `redactarProgresionConGemini` (CA-5)
- [x] `src/services/progresionIA.js`: lectura, llamada única, generación, poda a 30 y `olvidarProgresionIAEnCurso` (CA-6, CA-7, CA-10)
- [x] `borrarTodo.js`: olvidar la llamada en curso (CA-10)
- [x] `TarjetaProximaSesion.jsx`: botón «Explicar con IA», frase guardada, marca y línea de fallo (CA-8, CA-9, CA-11)
- [x] `ModalProgresoEjercicio.jsx`: pasar `onIrAConfiguracion` a la tarjeta
- [x] Tests `__tests__/spec272.test.js`
- [ ] `npm run gate` una vez al final (CA-12): pendiente para la sesión principal
- [ ] Actualizar MEMORY.md
- [ ] Evaluar TROUBLESHOOTING.md

## Lo hecho
- Antes de tocar código: 30 suites relacionadas en verde (1163 tests): `spec271`, `spec256`, `geminiFailover`, `borrarTodo`, `borrarTodoEnCurso`, las 10 del modal de progreso, las de `explicacionProgreso` (`spec124IA`, `spec260`, `spec268`, `spec264`, `spec153NumerosCifras`, `spec146FechasIA`), `respaldo`, las guardas de textos (`mensajesHonestos`, `sinRachas`, `spec108Nombres`, `accesibilidadEstatica`) y las 7 que usan `borrarTodo`.
- Después de los cambios: las mismas 30 suites en verde sin tocar ningún test (1167: las guardas estáticas recorren también los archivos nuevos). Ningún snapshot cambió.
- `spec272` en verde (27 tests). `eslint` limpio en todos los archivos tocados.
- Sin clave de Gemini: todo con `fetch` simulado o con `redactarProgresionConGemini` simulado.

## Desviaciones
- La firma se llama `firmaProgresionIA(contexto)` y no `firmaDecision(decision)`: por la corrección de la revisión firma también las series de las 3 sesiones del contexto, así que recibe el contexto.
- El contexto usa la clave `series` para las series sugeridas (CA-1 no fija el nombre).
- El prompt no contiene la palabra «plan»: dice «Llámala siempre «sugerencia»» (lectura estricta de CA-2).
- El validador comprueba las palabras prohibidas y los pesos sobre el texto entero (antes de recortar), y deja los pesos como «N kg» (con «Nkg», «N kilos» o «N kilogramos» de entrada). No cambia el punto decimal a coma.
- `pedir` de la tarjeta copia `ExplicacionProgreso.jsx`, incluido `vibrarExito()` al lograrlo.
- El texto de fallo es una constante local de la tarjeta (no se exporta, para no mezclar exports en un archivo de componente).

## Riesgos anotados
- **«sube/subir» junto a «kg»:** si la decisión no es `subirPeso`, se rechaza toda frase que tenga «sube», «subir», «subes», «subas» o «subamos» y una cifra con «kg». Es ambiguo: en `subirReps` una frase válida como «sube una repetición con 80 kg» también se rechaza y se ve el texto fijo. No mira tiempos pasados («subiste a 80 kg» pasa). Revisar con una clave real si se rechaza a menudo.
- El validador solo admite los pesos del contexto: en `subirPeso` una frase con el incremento («subes 2,5 kg») se rechaza. El prompt pide usar solo los pesos de arriba.
- «medic» también coincide con «medición» (falso positivo aceptado por CA-4).

## Notas
- El bucle FNV de la firma se copia de `firmaPuntos` en vez de cambiar esa función (no tocar la caché de «Explicar mi progreso»).
