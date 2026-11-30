# Spec 129 — Optimización: pestañas preparadas de antemano

## Objetivo
Hoy, cada cambio de pestaña destruye la pestaña anterior y construye la nueva desde cero (App.js, `key={vistaActiva-versionDatos}`). Esto causa el ~20 % de cuadros tardíos medido en la Spec 127. Esta spec hace que la pestaña a la que se va **ya esté construida y lista**, sin cambiar nada de lo que el usuario ve. El dueño decidió (grill-me, 2026-11-30) que al volver a una pestaña esta empiece **igual que hoy**: desde arriba, con la fecha de hoy y los formularios vacíos.

## Idea
Cada pestaña ya visitada en la sesión se mantiene **preparada**: una instancia nueva, montada en segundo plano con `<Activity mode="hidden">` de React 19 (oculta con `display: none`, con los efectos sin ejecutar y renderizada con prioridad baja).
- Al ir a ella, se muestra (`mode="visible"`). En ese momento se ejecutan sus efectos (lecturas, suscripciones, borrador de Live Mode), igual que hoy al montarse.
- Al salir de ella, esa instancia se descarta y se prepara otra nueva en segundo plano. Así, la que se muestre la próxima vez es siempre una instancia sin usar, como la de hoy al montarse.

## Requisitos
- **RF-1 Instancias preparadas.**
  - App mantiene una instancia por pestaña visitada: Inicio, Entrenos, Nutrición, Físico y Mapa de calor.
  - **Estudio no se prepara**: se monta siempre al entrar, como hoy, porque tiene sus propios fundidos de Reanimated (`EstudioView:396`, `ResumenEstudioCard:77/218`) que se dispararían con la pestaña oculta.
  - La primera visita de cada pestaña en la sesión se monta como hoy, sin preparación previa.
  - Al salir de una pestaña, su instancia se sustituye por una nueva oculta, con `key` por generación.
  - `versionDatos` («Borrar todo») sigue rehaciendo todas las pestañas.
- **RF-2 Siempre fresca al mostrarse.** Una instancia preparada se descarta y la pestaña se monta en el momento, como hoy, si al ir a ella:
  - (a) cambió la fecha local desde que se preparó,
  - (b) cambió la hora local (hay textos y sugerencias por hora, como `momentoPorHora` o «Siguiente acción»),
  - (c) pasaron más de 5 minutos, o
  - (d) se llega con un formulario pendiente desde el «+» de Inicio (`abrirAlEntrar`, que se lee en el inicializador de `useState`).
  - Volver a tocar la pestaña en la que ya se está no rehace nada, igual que hoy.
- **RF-3 Fundido igual.** La pestaña que se muestra aparece con el mismo fundido de 180 ms de hoy, que respeta «reducir movimiento» y «Quitar animaciones».
- **RF-4 Entrada suave igual.** Un bloque con `EntradaSuave` que nunca se ha visto anima la primera vez que se **ve**, no cuando se prepara oculto. Mientras su pestaña está oculta, el bloque no se marca como visto ni se anima. Al mostrarse, anima como hoy.
- **RF-5 Nada visible de las ocultas.** Las pestañas ocultas no se ven, no reciben toques ni foco y no las anuncia el lector de pantalla. En la web, sigue habiendo una sola zona `main` visible.
- **RF-7 Cronómetro al día.** `useAhoraCronometro` toma `Date.now()` también al arrancar su efecto, para que una franja preparada no muestre un tiempo viejo al aparecer. Hoy no cambia nada, porque al montarse ya vale ahora.
- **RF-8 Una instancia usada nunca se reutiliza.** La pestaña que se deja queda marcada como usada y se desmonta en el momento, como hoy, para que nada suyo (por ejemplo, un modal nativo abierto) siga vivo oculto. Unos 350 ms después, fuera del fundido, se prepara una instancia nueva oculta. Si se vuelve a ella antes, se monta de nuevo en el momento.
- **RF-6 Comportamiento idéntico** en todo lo que lista el §4 de `specs/127-optimizacion-base/flujo-datos.md`: scroll arriba, fecha de hoy, filtros, búsquedas, modales y hojas cerrados al volver, borrador de Live Mode releído al entrar, relecturas al entrar, Atrás de Android, `onLiveModeChange` y barra oculta en Live Mode.

## Fuera de alcance
No se cambia el interior de las pestañas (más allá de `EntradaSuave`), ni el almacenamiento, ni las fotos.

## Criterios de aceptación
- **CA-1:** `npm run gate` en verde, sin tocar ni saltar tests existentes y con los 21 snapshots iguales.
- **CA-2:** tests nuevos con App y datos:
  - (a) ir a Nutrición, cambiar el día seleccionado, ir a Inicio y volver: vuelve a hoy y arriba;
  - (b) abrir un modal en una pestaña, salir y volver: el modal está cerrado;
  - (c) «+» → Comida abre el formulario manual igual que hoy, y «+» → Peso y «+» → Estudio abren sus formularios;
  - (d) con la fecha simulada, una instancia preparada antes de medianoche no se muestra después: se monta de nuevo, y lo mismo al cambiar la hora;
  - (e) una pestaña oculta no aparece en las búsquedas de RNTL (`queryByText`) ni ejecuta efectos (contador de lecturas a AsyncStorage);
  - (f) «Borrar todo» sigue dejando todas las pestañas vacías;
  - (g) un bloque `EntradaSuave` nuevo que aparece en una pestaña oculta anima cuando esa pestaña se muestra.
- **CA-3:** en `scripts/medicion/perfilPestanas.gen.js`, el tiempo de render de los cambios a pestañas ya visitadas baja al menos un 50 % frente a la Spec 128.
- **CA-4:** APK en `ixn_gama_baja` con 6 meses de datos y el recorrido de la Spec 127: frames tardíos ≤ 10 % y RAM tras 9 vueltas ≤ 190 MB (la línea base es 180 MB; se acepta algo más de RAM por las pestañas preparadas).
- **CA-5:** en Expo Go (Android) y en la web, recorrido por las 6 pestañas, Live Mode, «+» con sus 4 destinos, Atrás de Android y TalkBack o el árbol de accesibilidad. Todo se comporta igual que antes, y hay capturas o un video de 30 s o menos.

## Resultado y decisión (2026-11-30): revertida
Medida en la APK (`ixn_gama_baja`, 6 meses, commit 1084981), media de 3 mediciones:

| Métrica | Línea base | Spec 128 | Spec 129 | Meta |
|---|---|---|---|---|
| Frames tardíos | 20,0 % | 21,2 % | 25,6 % | ≤ 10 % |
| p50 / p90 / p95 / p99 | 19/26/33/45 | 19/26/33/48 | 17/25/32/36 | — |
| Interfaz lenta | 14,0 | 14,7 | 26,0 | — |
| RAM tras 9 vueltas | 180 MB | 170 MB | 218 MB | ≤ 190 MB |
| Memoria nativa en 10 vueltas | +18,7 MB | +19,6 MB | +52,9 MB | — |

El comportamiento fue idéntico (CA-5 en el emulador), pero CA-4 falla: como cada visita usa una instancia nueva, se sigue montando una pestaña por cambio; solo se mueve a 350 ms después, y en Fabric crear las vistas ocultas también cuesta en el hilo de la interfaz. Además, las pestañas ocultas suman unos 40 MB. En Jest mejoraba porque Jest no crea vistas nativas. Se revierte el código (la idea queda en el historial, commit 1084981).

Lecciones para las siguientes specs:
- La métrica que manda es la de la APK; Jest solo sirve para el trabajo de React.
- Lo que cuesta es montar vistas nativas. Para ganar hay que montar menos vistas por visita (contenido fuera de pantalla diferido, listas virtualizadas) o no remontar (pestañas vivas de verdad, con el reinicio a mano de todo el §4 de `flujo-datos.md`).
- La «fuga» de memoria nativa es en dientes de sierra: sube unos 5 MB por vuelta hasta unos 170 MB y el recolector de Hermes la baja a unos 117 MB; en reposo vuelve a 118 MB. No es memoria perdida, sino basura que se limpia tarde.
