# Plan — Spec 129

1. **Estado en App.js** (junto a `navegacion`):
   - `preparadas`: objeto `{ [id]: { gen, fecha, hora, creadaEn } }` con las pestañas visitadas.
   - Helpers en `src/utils/pestanasPreparadas.js` (lógica pura con tests):
     - `marcarVisita(estado, id, ahora)`: si no existe, la crea con gen 0.
     - `renovar(estado, id, ahora)`: gen + 1, con fecha y hora de `ahora`.
     - `necesitaRenovar(entrada, ahora)`: fecha distinta, hora distinta o más de 5 minutos.
   - La hora se toma de `new Date().getHours()` y la fecha de `obtenerFechaLocal()`.
2. **`navegar(vista)`**, en el mismo evento y por lotes:
   - `setNavegacion(navegarA)`.
   - Si `vista !== vistaActiva`: renovar la pestaña que se deja, y marcar o renovar la de destino si `necesitaRenovar`.
   - El `useCallback` de `navegar` pasa a depender de `vistaActiva`, o se lee de un ref para mantenerlo estable, porque la barra usa memo (Spec 128). Se usa un ref.
3. **`registrarDesdeInicio(tipo)`**: igual, pero el destino siempre se renueva (RF-2 d).
4. **Render**:
   - `renderizarVista(id)`: el actual `renderizarVistaActiva` con el id como parámetro. `abrirAlEntrar` es `registroPendiente === ...` y `vistaActiva === id`.
   - Se pinta una `<Activity key={`${id}-${gen}-${versionDatos}`} mode={id === vistaActiva ? 'visible' : 'hidden'}>` por cada id en `preparadas` más la activa.
   - Cada una va dentro de `<ContextoPestanaVisible.Provider value={visible}>`. Todas van dentro de una sola `View` con `flex: 1` y `role="main"` (el test de la Spec 109 exige un único `role="main"` en App); dentro, solo la activa es visible.
   - **`PestanaCongelable`** (añadido en la implementación): un `memo` alrededor del elemento de la vista. Mientras está oculta, o en el render en que se muestra, se salta el render si el tipo y las props son iguales; mientras está visible se renderiza siempre que App se renderiza, como antes. Sin esto, cada render de App volvía a renderizar las pestañas ocultas y mostrar una preparada costaba lo mismo que montarla. Para que las props sean iguales, los «ir a» de App son estables (`irA[vista]`) y `useCronometroEstudio` devuelve el mismo objeto mientras no cambie nada.
   - El `Animated.View` exterior con `key={vistaActiva}` desaparece.
5. **Fundido (RF-3)**:
   - Componente `FundidoPestana` (en `src/components/base/`).
   - El valor compartido arranca en 0, salvo con «reducir movimiento», que arranca en 1, y se mantiene en 0 mientras la pestaña está oculta. Al montarse visible, o al pasar de oculta a visible, un efecto lanza `withTiming(1, { duration: 180 })`. Con «reducir movimiento» queda en 1 sin pasar por 0.
   - Al ocultarse, vuelve a 0 sin animación.
   - Debe dar el mismo resultado que el `FadeIn.duration(180)` de hoy: misma duración y la curva por defecto de `withTiming`, la misma de FadeIn. Con `ReducedMotionConfig` (de `ConfigMovimientoReducido`), Reanimated lo deja en 1 al instante, igual que hoy.
   - En la web hoy funciona el `entering` de App; con `withTiming` también funciona.
5b. **Estudio** no entra en `preparadas` (lista `PESTANAS_PREPARABLES`). **Cronómetro** (RF-7): `setAhoraLocal(Date.now())` al arrancar el efecto de `useAhoraCronometro`.
5c. **Renovación diferida (RF-8)**: la entrada de la pestaña que se deja pasa a `usada: true` y se programa `renovar` a los 350 ms, en un timer de App que se limpia al desmontar. `necesitaRenovar` también da true con `usada`, y `pestanasMontadas` no pinta las entradas usadas (la pestaña que se deja se desmonta en el momento, como antes; un `Modal` nativo no se ocultaría solo con `display: none`). `vistaActivaRef` se actualiza dentro de `navegar`, de forma síncrona.
6. **EntradaSuave (RF-4)**. La marca en `clavesVistas` se hace en un `useLayoutEffect`, solo si está visible. Los bloques que nunca se han visto se remontan al mostrarse, así que no se aprovecha su preparación; es aceptable porque solo pasa la primera vez en la sesión:
   - Lee `useContext(ContextoPestanaVisible)`, que por defecto es `true`.
   - En el inicializador decide si es candidata: clave no vista, no es web y no hay que reducir movimiento. Solo la marca como vista si la pestaña está visible.
   - Si es candidata y la pestaña está oculta, pinta un `View` sin marcar.
   - Al pasar a visible, decide en ese render (estado ajustado en render, sin leer refs) y pinta `Animated.View` con `entering`, que se monta en ese momento y anima. La clave se marca en el `useLayoutEffect`.
7. **Atrás de Android y Live Mode**: no cambian, porque dependen de `vistaActiva` y `enLiveMode`. Comprobar que una pestaña oculta no llama a `onLiveModeChange`: sus efectos no corren mientras está oculta.
8. **Tests** en `__tests__/spec129PestanasPreparadas.test.js`, siguiendo CA-2, y tests puros de `pestanasPreparadas.js`.
9. Gate, medición en Jest, commit, APK y medición. Expo Go y web con el emulador por Remote Control.

10. **Plan B de RAM**: si CA-4 falla, limitar `preparadas` a las 2 o 3 pestañas visitadas más recientes.

## Resultado en Jest (`PERFIL_ESPERA_MS=500`, respaldo de 6 meses, 3 vueltas)
Suma de las vueltas 2 y 3 (pestañas ya visitadas), en ms de render de React. Jest es ruidoso, así que se dan 4 ejecuciones de la Spec 128 y 2 de la 129 (ya con el arreglo de la revisión):
- Pestañas preparables (Entrenos, Nutrición, Físico e Inicio): Spec 128 321, 237, 316 y 239 (media 278); Spec 129 114 y 125 (media 120, −57 %).
- Con Estudio, que no se prepara: Spec 128 media 324; Spec 129 media 158 (−51 %).
- La primera visita cuesta lo mismo que antes. Las pestañas preparadas en segundo plano suman unos 400 ms en todo el recorrido, fuera del cambio de pestaña.

## Revisión del código (1.ª ronda: CODIGO_RECHAZADO)
- `PestanaCongelable` seguía saltándose renders con la pestaña visible, porque `memo` compara con las últimas props renderizadas (que tenían `activa=false`). Ahora el salto solo vale en el render en que se muestra (se guarda ese elemento en estado ajustado en render); después se renderiza con cada render de App, como una pestaña montada en el momento. Test con contador de renders.
- Falta de test de CA-2(f): añadido (Entrenos preparada oculta con datos, «Borrar todo», todo vacío).
- `BarraProgreso`: el valor previo de `cumplida` se toma en el primer efecto, no en el render, para que una pestaña preparada no pulse al mostrarse.
- `FundidoPestana` sin limpieza (una pestaña nunca vuelve a ocultarse; se desmonta), así que cambiar «reducir movimiento» no parpadea.
- Test de la regla de la hora sola (10:59:30 → 11:00:10) y caso de App equivalente.
