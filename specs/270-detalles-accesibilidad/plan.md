# Plan Spec 270

Archivos que se tocan: `src/components/inicio/TarjetaConsejoDelDia.jsx`, `src/components/MenuBienvenida.jsx` (830 líneas: solo por rangos y con grep), `src/components/SeccionRespaldo.jsx` y los tests (`__tests__/spec270.test.js` nuevo y `__tests__/seccionRespaldo.test.js`). No se toca `InterruptorFila.jsx`, porque el hallazgo 1 no es un fallo (ver `spec.md`). No hay llamadas a Gemini: el consejo y la siguiente acción se simulan con `jest.spyOn`.

## 1. `TarjetaConsejoDelDia.jsx`: CA-1 y CA-2
- Firma (`:18`): nueva prop `accionVecina` (por defecto `null`). Es el texto del botón de la tarjeta «Siguiente acción» que se ve encima.
- Render del botón (`:67`): la condición pasa de `accion && typeof alPulsar === 'function'` a `accion && accion.texto !== accionVecina && typeof alPulsar === 'function'`. No cambia nada más. La línea `:53` (`const accion = …`) no se toca, porque la Spec 263 la cambia (descanso sin «Empezar ejercicio»). Las dos condiciones se suman sin chocar.
- Actualizar el comentario de cabecera con una línea: «Spec 270: sin botón si repite el de la siguiente acción (`accionVecina`)».

## 2. `MenuBienvenida.jsx`: CA-1 y CA-2
- En la llamada a `TarjetaConsejoDelDia` (`:704-715`) se añade `accionVecina={motivacion.cargado && datosCargados ? sugerencia.accion.texto : null}`. Es la misma condición con la que se pinta `TarjetaSiguienteAccion` (`:629`).
- `sugerencia` ya existe (`:417`) y siempre trae `accion`, según el JSDoc de `siguienteAccion.js:77`. Todos sus `accion.id` tienen manejador en `:633-648` (y `agua` usa `useSumarVaso`), así que, cuando la tarjeta de arriba se pinta, su botón también se ve.
- No se añaden imports, estado ni `useMemo`.

## 3. `SeccionRespaldo.jsx`: CA-3
- Constante exportada junto a `PASOS_PASAR_RESPALDO` (`:20`): `export const TEXTO_SIN_FOTOS = 'Sin fotos: tus fotos de físico y comida no se guardan en el respaldo.';`. Se exporta porque la usa el test.
- Justo después del `</Pressable>` de la casilla (`:185`): `{incluirFotos ? null : <Text style={styles.descripcion}>{TEXTO_SIN_FOTOS}</Text>}`. Reutiliza el estilo `descripcion` (`:281-285`, ya con tokens). No hay estilos nuevos. El `gap: 12` de la tarjeta la separa de la casilla.
- `useState(false)` (`:56`) no cambia: la casilla sigue apagada por defecto. Tampoco cambian el nombre ni la pista accesibles de la casilla, así que `seccionRespaldo.test.js:28` sigue valiendo.

## 4. Tests
- Nuevo `__tests__/spec270.test.js`:
  - CA-1, tarjeta sola: `TarjetaConsejoDelDia` con `consejo.accion: 'agua'` y `accionVecina="+ 250 ml"` → no hay botón «+ 250 ml: sumar un vaso de agua», pero sí el texto del consejo.
  - CA-2, tarjeta sola: con `accionVecina="+ 250 ml"` y `accion: 'comida'` → el botón «Registrar comida» está. Sin `accionVecina` y con `accion: 'agua'` → el botón «+ 250 ml» está.
  - CA-1 y CA-2, en Inicio: el mismo montaje que `consejoInicio.test.js:28-45` (check-in de hoy guardado para que la tarjeta del día sea el consejo, clave falsa con `jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini')`, hook simulado con `jest.spyOn(hook, 'useEstadoConsejoDelDia')`). Además, `jest.spyOn(moduloSiguiente, 'siguienteAccion')` devuelve `{ id: 'agua', texto: 'Te faltan 1 L de agua hoy.', accion: { id: 'agua', texto: '+ 250 ml', icono: 'droplet' } }`.
    - Con el consejo `agua` → `getAllByRole('button', { name: '+ 250 ml: sumar un vaso de agua' })` tiene longitud 1, y se ve el texto del consejo.
    - Con el consejo `comida` → están «+ 250 ml: sumar un vaso de agua» y «Registrar comida».
    - Con `datosCargados={false}` y el consejo `agua` → hay 1 botón «+ 250 ml» (el del consejo), porque la siguiente acción no se pinta. Si con `datosCargados={false}` el hook simulado no llega a pintar el consejo (`habilitado` es `false`, pero el espía devuelve el consejo igual), el caso se cubre solo en el test de la tarjeta, y se anota en `tasks.md`.
- `__tests__/seccionRespaldo.test.js`, test «botones y casilla…» (`:26-34`): se añade que al montar se ve `TEXTO_SIN_FOTOS` y que, tras pulsar la casilla, `queryByText(TEXTO_SIN_FOTOS)` es `null` (CA-3).
- Al final, `npm run gate` una vez (CA-4). Tras un fallo, re-ejecutar solo ese archivo.

## Riesgos
- **Choque con la Spec 263** (sin implementar, toca `TarjetaConsejoDelDia.jsx:51-53` y `MenuBienvenida.jsx:704-715`, donde añade `sinConexion`). Los cambios de esta spec son otras líneas (la condición de `:67` y una prop más en la misma llamada). Si 263 entra antes, se rebasa a mano sin perder `sinConexion` ni la regla del descanso.
- **El texto como clave de igualdad:** si algún día los dos botones con el mismo texto hicieran cosas distintas, se ocultaría uno con otra función. Hoy «Registrar comida» de la siguiente acción abre Nutrición y el del consejo pasa por `onRegistrar('comida')`. Las dos rutas terminan en registrar comida, y dos botones iguales seguidos son justo lo que hay que evitar, así que se acepta.
- **Snapshots:** si alguna instantánea de Inicio o de Configuración incluye la tarjeta de respaldo o el consejo con agua, se regenera y se justifica en `tasks.md`. `SeccionRespaldo` está simulada en casi todos los tests del panel.
- **Archivos grandes:** `MenuBienvenida.jsx` (830 líneas) solo se lee con grep y por rangos.
