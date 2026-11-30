# Spec 128 — Optimización: cálculos y redibujos de más

## Objetivo
Quitar trabajo repetido que no cambia nada de lo que se ve. Hoy, cada vez que se entra a Inicio o a Entrenos, se recalcula desde cero el historial de cada ejercicio sobre todos los registros, y App vuelve a dibujar la barra de pestañas y el onboarding (oculto) en cada cambio de pestaña. Es la primera spec de la serie de la Spec 127. La regla es que **no cambia nada visible ni ningún dato guardado**.

## Datos que la motivan (Jest, respaldo de 6 meses)
- `indexarHistoriales` tarda unos 8 ms y `ejercicioEstancado` unos 9 ms en Node; en Hermes, sobre un Helio G85, se espera varias veces más. `historialEjercicio` reconstruye el índice completo en cada llamada (Live Mode, «Ver progreso», análisis de la sesión).
- En un recorrido de 15 cambios de pestaña, `BarraNavegacionInferior` y `OnboardingBienvenidaModal` se dibujan 15 veces cada uno sin que cambien sus datos.
- Las `EntradaSuave` que ya no animan siguen creando un `Animated.View` en cada montaje.
- `heroRingPulse` (onboarding) repite su animación sin fin en el hilo de UI después de cerrar el onboarding.

## Requisitos
- **RF-1 Cálculos memorizados por identidad.**
  - `indexarHistoriales(lista)` devuelve el mismo índice mientras la lista sea el mismo arreglo, usando una caché `WeakMap` sin fugas.
  - `ejercicioEstancado(lista, hoy)` guarda su resultado por arreglo y fecha.
  - `normalizarNombre` guarda en una caché de texto a texto con tope (por ejemplo, 5 000 entradas; al llenarse se vacía).
  - Los resultados son idénticos a los de hoy para cualquier entrada. Ninguna función que los use modifica el índice ni los historiales devueltos.
- **RF-2 Menos redibujos en App.**
  - `BarraNavegacionInferior` y `OnboardingBienvenidaModal` se envuelven en `React.memo`.
  - App les pasa callbacks estables (`useCallback`) en lugar de funciones creadas en línea, y el resultado de cada callback es el mismo de hoy.
  - Con el onboarding cerrado, un cambio de pestaña no lo vuelve a dibujar. La barra solo se dibuja cuando cambian la pestaña activa o los contadores.
- **RF-3 `EntradaSuave` sin animación usa un `View`.** Cuando no hay entrada (clave ya vista, web, o reducir movimiento), se usa un `View` con el mismo `style` e hijos. Con entrada, sigue igual.
- **RF-4 Pulso del onboarding.** `heroRingPulse` se cancela (`cancelAnimation`) al cerrar el onboarding o al salir de la escena de bienvenida, y vuelve a arrancar como hoy al entrar de nuevo en ella. No cambia nada visible.
  - *Desviación aceptada en la implementación:* solo se cancela al cerrar el onboarding, no al salir de la escena de bienvenida, porque el efecto que lo arranca depende de muchas cosas y cancelarlo ahí podría congelar el anillo a mitad de la transición. Fuera de la escena 0 el anillo no se ve, así que no hay diferencia visible.
- **RF-5 Herramientas de medición.** Se guardan `scripts/medicion/perfilPestanas.gen.js` (Profiler de React sobre la App con 6 meses de datos) y `scripts/medicion/bench.gen.js` (tiempos de las funciones puras). No forman parte de la puerta de calidad.

## Fuera de alcance
No se cambian Configuración (ya no dibuja nada si está cerrada), los modales ocultos (Spec 129), las fotos (130), el montaje de pestañas (131), el almacenamiento (132) ni React Compiler. React Compiler se evaluó: 41 archivos tienen avisos de sus reglas y puede guardar en caché valores de render que hoy se recalculan, como la fecha de hoy, así que no garantiza el «cero cambio».

## Criterios de aceptación
- **CA-1:** tests de RF-1. Dos llamadas con el mismo arreglo devuelven el mismo objeto, y con otro arreglo con los mismos datos el resultado es igual en profundidad. `ejercicioEstancado` con otra fecha recalcula. `normalizarNombre` da lo mismo con y sin caché para una lista de nombres con acentos, espacios y mayúsculas, y la caché se vacía al pasar del tope.
- **CA-2:** en `bench.gen.js`, la segunda llamada a `indexarHistoriales` y a `ejercicioEstancado` con la misma lista tarda menos de 0,1 ms.
- **CA-3:** en `perfilPestanas.gen.js`, `OnboardingBienvenidaModal` se dibuja 0 veces en el recorrido, `BarraNavegacionInferior` como mucho una vez por cambio de pestaña, y la suma de los tiempos de cambio de pestaña baja respecto a la medición previa (se apunta el antes y el después en `tasks.md`).
- **CA-4:** `npm run gate` en verde, con los mismos 21 snapshots sin cambios y sin borrar ni saltar ningún test.
- **CA-5:** en Expo Go (emulador), las 5 pestañas, Live Mode, «Ver progreso», el onboarding (bienvenida y pulso del anillo) y la animación de entrada de Inicio en el primer arranque se ven y se comportan igual que antes.
- **CA-6:** APK de release medida en `ixn_gama_baja` con 6 meses de datos, con el mismo recorrido de la Spec 127; se apuntan los resultados.

## Resultado en la APK (ixn_gama_baja, 6 meses, commit 5aa72d8)
| Métrica | Línea base | Spec 128 |
|---|---|---|
| Arranque en frío | 308 ms | 304 ms |
| Frames tardíos | 20,0 % | 21,2 % |
| p50 / p90 / p95 / p99 | 19 / 26 / 33 / 45 ms | 19 / 26 / 33 / 48 ms |
| CPU media | 2,3 % | 2,9 % |
| RAM en reposo / tras 9 vueltas | 127 / 180 MB | 125 / 170 MB |
| Memoria nativa en 10 vueltas | +18,7 MB | +19,6 MB |

Todo cae dentro del ruido entre repeticiones (los frames tardíos de la línea base iban de 18,7 a 21,8 %). La Spec 128 reduce trabajo de JavaScript, pero no toca el remontaje de la pestaña ni la fuga, que siguen siendo las causas (Specs 129 y 130).
