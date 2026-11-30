# Spec 127 — Optimización: medición base y plan de la serie

## Objetivo
Dejar medido el rendimiento de IXN tal como está hoy y fijar el plan de las specs de optimización (128 en adelante). La regla de toda la serie, puesta por el dueño, es que **no cambie nada de lo que el usuario ve o hace**: ni textos, ni diseño, ni flujos, ni datos guardados, ni respaldos. Solo cambia cómo funciona la app por dentro.

## Cómo se mide
- **Dispositivo:** emulador `ixn_gama_baja` en el PC del dueño. Imita un Galaxy A06, un Redmi 13C o un Moto G24: 720×1600, 280 dpi, 4 GB de RAM, heap de 256 MB y 2 núcleos. Usa la imagen API 36 porque es la única instalada. Un celular real de ese rango va algo peor, porque el procesador del PC es más rápido por núcleo, así que las metas dejan margen.
- **Build:** la APK de release de `release-apk.yml`, lanzada con `workflow_dispatch` en la rama de trabajo; en una rama solo genera el artefacto, sin release. Expo Go sirve para comprobar el comportamiento, no para medir.
- **Datos:** el respaldo `scripts/datos-prueba/respaldo-6-meses.json` (520 ejercicios, 632 comidas, 26 pesos, 104 sesiones de estudio y agua diaria), restaurado desde Configuración. Se genera con `npx jest --rootDir . --testRegex "scripts/datos-prueba/.*\.gen\.js$"`.
- **Recorrido:** Inicio → Entrenos → Nutrición → Físico → Estudio, tocando cada pestaña con 1,5 s de espera, 3 vueltas. Se repite 3 veces y se da la media.
- **Métricas:** `dumpsys gfxinfo` (frames tardíos, percentiles), `dumpsys meminfo` (PSS y memoria nativa), `top` (CPU) y `am start -W` (arranque en frío). Para la fuga: 10 vueltas seguidas con `meminfo` cada 2.

## Línea base (APK, commit f62a3db, 2026-11-30)
| Métrica | App vacía | Con 6 meses |
|---|---|---|
| Arranque en frío | 334 ms | 308 ms |
| Frames tardíos | 19,1 % | 20,0 % |
| p50 / p90 / p95 / p99 | 18 / 22 / 31 / 48 ms | 19 / 26 / 33 / 45 ms |
| CPU media | 2,9 % | 2,3 % |
| RAM en reposo / tras 9 vueltas | 101 / 167 MB | 127 / 180 MB |
| Memoria nativa en 10 vueltas | +14,7 MB | +18,7 MB (no baja con GC) |

En Expo Go (modo desarrollo), el hilo de JavaScript cae a 0–38 fps al montar Entrenos, Físico y Nutrición, y la RAM pasa de 387 a 507 MB. El historial no es el cuello de botella. Lo son el remontaje de la pestaña en cada cambio y una fuga de memoria de unos 1,9 MB por vuelta.

## Metas de la serie (mismo emulador y mismo recorrido, con 6 meses de datos)
- **M-1:** frames tardíos ≤ 8 % y p95 ≤ 20 ms durante el recorrido.
- **M-2:** memoria nativa tras 10 vueltas ≤ +3 MB.
- **M-3:** RAM tras 9 vueltas ≤ 150 MB.
- **M-4:** el arranque en frío no empeora (≤ 350 ms).

## Plan de la serie
Cada spec sigue el flujo plan → revisión del plan → implementación → revisión del código. Se mide antes y después con la APK y se prueba en Expo Go siempre que la spec lo permita. El orden va de menor a mayor riesgo.
1. **128 — Renders y cálculos sin cambio visible.** Cálculos memorizados por identidad de la lista, `memo` en Configuración, el onboarding y la barra de pestañas, callbacks estables, `EntradaSuave` sin `Animated.View` cuando ya no anima, FlatLists con cabecera e ítems memorizados, y cancelar `heroRingPulse` y el `setTimeout` de Físico.
2. **129 — Modales ocultos.** Que `LiveModeModal`, `CatalogoEjerciciosModal` y los modales de Nutrición no calculen nada mientras están cerrados, conservando lo que hoy persiste entre aperturas.
3. **130 — Fotos e imágenes y la fuga de memoria.** Imágenes decodificadas al tamaño en que se muestran (expo-image o `resizeMethod`), y buscar y cerrar la fuga hasta cumplir M-2.
4. **131 — Pestañas vivas.** Mantener montadas las pestañas visitadas y reproducir a mano todo lo que hoy depende del remontaje (§4 de `flujo-datos.md`): scroll arriba, fecha de hoy, filtros y formularios vacíos, `abrirAlEntrar`, borrador de Live Mode, relecturas al entrar, fundido de 180 ms y «Borrar todo».
5. **132 — Caché de lectura del almacenamiento.** Leer y parsear cada clave una sola vez, con la caché invalidada al guardar, restaurar o borrar.
6. **133 — MMKV.** El dueño la autorizó (2026-11-30). Como la medición muestra que leer no es el cuello de botella, se hace al final y solo si después de la 132 sigue habiendo una mejora medible. La migración conserva la copia de AsyncStorage y deja de funcionar en Expo Go.
7. **React Compiler** se evalúa dentro de la 128 o como spec propia si sus avisos obligan a tocar muchos archivos.

## Criterios de aceptación
- **CA-1:** `flujo-datos.md` describe la carga de datos de App y de cada pestaña, y la lista de comportamientos que dependen del remontaje.
- **CA-2:** la línea base y las metas M-1 a M-4 quedan escritas aquí, y el generador de datos y el respaldo están en `scripts/datos-prueba/`.
- **CA-3:** esta spec no cambia ningún archivo de `src/` ni `App.js`, y `npm run gate` sigue en verde.
