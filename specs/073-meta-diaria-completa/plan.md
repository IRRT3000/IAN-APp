# Plan — Spec 073

## Archivos
- **`src/utils/metaAgua.js`**: `resolverMetaAgua(guardada, perfil)`, que devuelve la guardada si está en `METAS_AGUA_ML` o, si no, `calcularMetaAgua(perfil)`. Para no crear un ciclo (`metaNutricional` importa `metaAgua`), la función se define en `metaNutricional.js` y se reexporta desde allí, junto a `calcularMetaAgua`.
- **`src/services/preferenciaMetaAgua.js`**:
  - `cargarMetaAgua()` devuelve el valor válido o `null` (antes devolvía 2000);
  - `guardarMetaAgua(null)` quita la clave (automática);
  - un valor no válido y distinto de `null` lanza error, como antes.
- **`src/components/nutricion/TarjetaAgua.jsx`**:
  - nuevas props `perfil`, `incrustada` (sin `Tarjeta` propia, con un divisor arriba) y `version` (para releer la meta);
  - la meta mostrada es `resolverMetaAgua(guardada, perfil)`;
  - se quitan el selector en línea y `elegirMeta` (el editor de la meta diaria lo sustituye);
  - se mantienen el texto, la barra, los botones, el háptico al cruzar la meta y las defensas de carga.
- **`src/components/NutricionView.jsx`** (grep y lectura por rangos):
  - `TarjetaAgua` pasa dentro de la tarjeta de la meta diaria, entre los macros y la nota, con `incrustada`, `perfil={perfilUsuario}` y `key` con `versionMetas`;
  - se quita su `EntradaSuave` propia;
  - el editor recibe `metaAguaGuardada` y `metaAguaAuto`;
  - `handleGuardarMeta(meta, aguaMl)` guarda las dos cosas y sube un contador local `versionAgua` (o reutiliza `versionMetas` local) para releer la tarjeta.
- **`src/components/ModalMetaNutricion.jsx`**:
  - sección «AGUA» con `Chip` radiogroup («Agua: automática, 3 litros», «Agua: 2,5 litros», etc.) y estado `aguaElegida` (`null` = automática);
  - `onGuardar(meta, aguaMl)`; «Usar meta automática» → `onGuardar({ modo: 'auto' }, null)`.
- **`src/components/MenuBienvenida.jsx`**:
  - nuevo hook `useAguaHoy(perfil, fechaHoy)` (en `utils/useAguaHoy.js`) que lee `cargarAgua()` y `cargarMetaAgua()` al montar y devuelve `{ ml, meta }`;
  - métrica «Agua» con `BarraProgreso`;
  - `FilaMetricas columnas={2}` en el bloque «Hoy».
- **`src/components/onboarding/useAccionesMetas.js`**: `guardarMetaAgua(aguaElegidaMl)`, que es `null` si no se tocó.

## Tests
- `__tests__/metaAguaAuto.test.js` (CA-1, CA-2).
- Se ajustan `tarjetaAgua.test.js` (sin el selector; meta resuelta con un perfil), `preferenciaMetaAgua.test.js` (`null`), `onboardingMetas.test.js` y `caracterizacionOnboarding` (CA-6).
- `__tests__/metaDiariaCompleta.test.js`: CA-3 (Nutrición), CA-4 (editor) y CA-5 (Inicio).
- Snapshots: los de Inicio o Nutrición, si los hay, se justifican.

## Riesgos
- `tarjetaAgua.test.js` y `preferenciaMetaAgua.test.js` prueban el selector y el valor 2000 por defecto: se reescriben esas partes a propósito (RF-2, RF-6).
- Inicio no se vuelve a montar al sumar agua en Nutrición (cada pestaña se monta al entrar), así que se relee al volver.

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS, Sonnet; 1 BLOQUEANTE)
- **El editor no congela la meta automática (BLOQUEANTE).** `onGuardar({ meta, aguaMl })`, donde `meta` es `null` si los 4 campos no se tocaron (las calorías siguen como estaban, automáticas o propias) y `{ modo: 'manual', … }` solo si se editaron. «Usar meta automática» envía `{ meta: { modo: 'auto' }, aguaMl: null }`. Hay test: con meta automática, cambiar solo el agua no llama a `guardarMetaNutricion` con `manual`.
- **La meta de agua se carga en Nutrición.** `NutricionView` lee `cargarMetaAgua()` en un efecto con `[versionMetas, versionAgua]` y guarda `{ metaAguaGuardada, metaAguaCargada }`. `TarjetaAgua` deja de leer la meta: recibe `metaGuardada`, `metaCargada` y `perfil` por props (no se vuelve a montar, así conserva lo sumado y las celebraciones). El editor arranca con la meta ya cargada y su «Guardar» está deshabilitado hasta tenerla.
- **Sin parpadeos ni celebraciones con la meta equivocada.** En `TarjetaAgua`, los botones están deshabilitados hasta tener el agua del día y la meta. Se borran `elegirMeta`, `metaElegidaRef`, `guardandoMetaRef`, el selector y sus imports.
- **Dos escrituras, en orden.** Primero el agua y después las calorías. Si falla la segunda, el editor sigue abierto con una alerta, y al reintentar se repiten las dos (es idempotente). `guardarMetaAgua` conserva el resto de preferencias (ya con desestructuración al borrar).
- **Inicio sin perfil.** `useAguaHoy(perfil, fechaHoy)` resuelve la meta con `useMemo` y, si el perfil no está completo y no hay meta propia, no inventa una: muestra solo los ml, sin barra. Carga con la defensa `activo` y depende de `fechaHoy`. App vuelve a montar la vista al cambiar de pestaña (`key={vistaActiva}` en `App.js`).
- **Recalcular no borra la meta propia de agua.** En el modo metas, `aguaElegidaMl` arranca con la meta propia guardada (si la hay); si es automática, sigue en `null`.
- `resolverMetaAgua` vive en `utils/metaNutricional.js`. Se borran los imports que queden sin uso. Los chips del agua van en un radiogroup «Meta de agua» con rol radio.
