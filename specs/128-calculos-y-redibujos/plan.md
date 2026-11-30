# Plan — Spec 128

1. **Caché de `normalizarNombre`** (`src/utils/progresoEjercicio.js`): un `Map` de módulo de texto de entrada (`String(nombre ?? '')`) a resultado. Si `size` llega a `MAX_CACHE_NOMBRES = 5000`, se vacía con `clear()` antes de añadir. Se exporta `__reiniciarCachesParaTests`.
2. **`indexarHistoriales`**: `const cacheIndices = new WeakMap()`. Si la entrada es un arreglo y está en la caché, se devuelve el índice guardado. Si no, se calcula como hoy y se guarda. Las entradas que no son arreglos no se cachean.
3. **`ejercicioEstancado`** (`src/utils/objetivoSerie.js`): `WeakMap<arreglo, Map<hoy, resultado>>`. Con arreglo y fecha válidos, se usa la caché. El resultado es `{ nombre }` o `null`; para que nadie mute el compartido, se devuelve una copia `{ ...res }`.
4. **Revisar que nadie mute** lo que devuelven `indexarHistoriales` e `historialEjercicio`: buscar con grep `.sort(`, `.reverse(`, `.push(` y `.splice(` sobre esos valores en `src/`. Si algún consumidor muta, se copia en ese consumidor.
5. **App.js**: `useCallback` para `onIrAEstudio` y las otras navegaciones en línea de Inicio (opcional, porque Inicio no usa memo) y, sobre todo, para los callbacks del onboarding: `onPerfilActualizado`, `onMetasGuardadas` y `onCompletado`. El `modo` ya es un texto. `areasActivas` debe ser una referencia estable; comprobar `useAreasActivas`.
6. **`BarraNavegacionInferior`** y **`OnboardingBienvenidaModal`**: `export default React.memo(Componente)` sin función de comparación. El componente sigue siendo el mismo, así que no hay que tocar ningún import. Comprobar los props de la barra: `onCambiarVista={navegar}` ya es estable y los contadores son números.
7. **`EntradaSuave`**: si `entrada` es `undefined`, devolver `<View style={style}>{children}</View>`.
8. **`useEstadoOnboarding`**: en el efecto de `[visible, escena]` que arranca el pulso, añadir una limpieza que llame a `cancelAnimation(heroRingPulse)` cuando se cierra o cambia la escena. Así, al volver a la escena 0, el efecto lo arranca como hoy.
9. Tests nuevos (`__tests__/spec128Optimizacion.test.js`) para CA-1 y CA-3. Para CA-3, se usa un conteo de renders con `jest.doMock`, igual que en `perfilPestanas.gen.js`, en una versión reducida.
10. `npm run gate`, medición en Jest (antes y después), commit, APK por `workflow_dispatch` y medición en el emulador.
