# Tareas Spec 272
- [ ] Comprobar que la 271 está implementada y en verde (`spec271`)
- [ ] Correr antes de tocar: `spec256`, `geminiFailover`, `borrarTodo`, `borrarTodoEnCurso` y las suites del modal de progreso
- [ ] `src/utils/progresionIA.js`: clave, firma, contexto, prompt, esquema, validación y forma guardada (CA-1 a CA-4)
- [ ] `gemini.js`: `progresion` en `NIVEL_RAZONAMIENTO` y en `mensajeParaUsuario`; `redactarProgresionConGemini` (CA-5)
- [ ] `src/services/progresionIA.js`: lectura, llamada única, generación, poda a 30 y `olvidarProgresionIAEnCurso` (CA-6, CA-7, CA-10)
- [ ] `borrarTodo.js`: olvidar la llamada en curso (CA-10)
- [ ] `TarjetaProximaSesion.jsx`: botón «Explicar con IA», frase guardada, marca y línea de fallo (CA-8, CA-9, CA-11)
- [ ] `ModalProgresoEjercicio.jsx`: pasar `onIrAConfiguracion` a la tarjeta
- [ ] Tests `__tests__/spec272.test.js`
- [ ] `npm run gate` una vez al final (CA-12)

## Notas
- El bucle FNV de la firma se copia de `firmaPuntos` en vez de cambiar esa función (no tocar la caché de «Explicar mi progreso»).

- [ ] Actualizar MEMORY.md
- [ ] Evaluar TROUBLESHOOTING.md
