# Tareas Spec 263
- [x] `utils/consejoDiario.js`: `comidasHoy`, `metaCuenta`, `aguaBaja` y `firmaHitos` en el contexto (CA-1, CA-5, CA-7)
- [x] `utils/consejoDiario.js`: el prompt con el ánimo en palabras, la meta semanal según lo que cuenta, la lista de áreas permitidas, el agua al día y las reglas de ánimo bajo, meta de estudio y descanso (CA-5 a CA-8)
- [x] `services/consejoDiario.js`: firma y renovaciones en la caché, una sola renovación por franja y `{ sinConexion: true }` con error de red sin marcar la franja (CA-2, CA-10)
- [x] `utils/useConsejoDelDia.js`: la firma en el efecto y en `resuelto`; devuelve `sinConexion` y `vacio` (CA-3, CA-10)
- [x] `MenuBienvenida.jsx`: `consejoVisible`, el nuevo `consejoDisponible`, y pasar `comidasHoy`, `metaCuenta` y `sinConexion` (CA-4, CA-7, CA-11)
- [x] `TarjetaConsejoDelDia.jsx`: el texto sin conexión y sin botón «Empezar ejercicio» en un consejo de descanso (CA-8, CA-10)
- [x] `gemini.js` `ejecutarConFailover`: con un error de red no se pasa a otro modelo (CA-9)
- [x] `siguienteAccion.js`: sin `primer-entreno` ni `primer-registro` con meta de estudio (CA-11)
- [x] `__tests__/spec263.test.js` (CA-1 a CA-3 y CA-5 a CA-11) y el test nuevo de CA-4 en `consejoInicio.test.js`
- [x] Ajustar `spec254.test.js` (ánimo en palabras) y `consejoInicio.test.js` (check-in registrado para habilitar el consejo; mocks con `sinConexion` y `vacio`); anotar aquí cualquier otro ajuste
- [x] Ajustar `consejoDiario.test.js:166-176`: con red caída espera `{ sinConexion: true }` y 2 llamadas a `pedir`; test nuevo al lado: un fallo que no es de red da `null` y 1 llamada (CA-10, CA-12)
- [ ] `npm run gate` una vez al final
- [ ] Actualizar `MEMORY.md`; valorar si la falta de red sin failover va en `TROUBLESHOOTING.md`

## Notas
- Idea nueva para proponer a Ian, sin implementar: un botón «Otro consejo» (Lupita) y un contador visible de llamadas a la IA (Andrés).

## Hecho (implementador)
- Todo lo del plan y sus correcciones, sin cambiar el alcance. Los números de línea seguían válidos tras las specs 256 a 262.
- `gemini.js`: `if (error?.status === 'RED') terminar();` antes de los dos `break` del final del `catch` de `ejecutarConFailover`.
- Tests corridos: `spec263.test.js` (20, nuevo), `consejoDiario`, `consejoInicio`, `spec254`, `spec262`, `geminiFailover`, `siguienteAccion` y todas las suites que tocan Inicio, el consejo, `siguienteAccion` o Gemini (89 suites, 1045 tests en verde). ESLint limpio en los archivos tocados. Sin snapshots cambiados.
- Pendiente para la sesión principal: `npm run gate` y `MEMORY.md` / `TROUBLESHOOTING.md`.

## Desviaciones
- Ajuste no previsto (CA-12): `consejoDiario.test.js` «con caché de hoy no llama; con la de ayer sí» guardaba una caché sin `firma`, que por CA-2 ya cuenta como firma distinta y se renueva. Se añade `firma: CONTEXTO.firmaHitos` a esa caché; el test sigue comprobando lo mismo.
- La regla «No escribas el ánimo como número.» sale siempre que el área de ánimo esté activa (`c.animo`), aunque hoy no haya ánimo anotado, porque la media semanal también lo nombra.
- Las reglas nuevas del prompt se arman en una función `reglasSpec263` y la línea de la meta en `lineaMetaSemanal`, para no alargar `construirPromptConsejo`.
- Código muerto ajeno sin tocar: el comentario de cabecera de `services/consejoDiario.js` («Si falla, no se reintenta en esta sesión») ya no vale para la falta de red (CA-10).
