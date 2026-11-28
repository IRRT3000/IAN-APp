# Plan — Spec 069

## 1. Cálculo (`src/utils/metaNutricional.js`, puro)
- Constantes exportadas:
  - `NIVELES_ACTIVIDAD = { sedentaria: 1.2, ligera: 1.3, activa: 1.4, muy_activa: 1.5 }`.
  - `RITMOS_POR_OBJETIVO = { 'Definición': [0.25, 0.5, 0.75], Volumen: [0.25, 0.5] }`.
  - `PROTEINA_G_KG = { normal: 1.6, alta: 2.0, muy_alta: 2.2 }` y `PROTEINA_AUTO_POR_OBJETIVO`.
  - `KCAL_POR_KG = 7700`.
- `esMenorDeEdad(perfil, fecha)` (< 18). `ritmosPermitidos(objetivo, menor)`: lista del objetivo, o solo `[0.25]` si es menor; `[]` para Mantenimiento y Recomposición. `ritmoPorDefecto(objetivo, menor)`.
- `calcularMetaNutricional(perfil, fecha)` sigue devolviendo `{ calorias, proteinas, carbohidratos, grasas, basal, gasto }` y suma `ajuste`, `factor` y `menor`. Compatibilidad **campo a campo**:
  - Sin `nivelActividad` ni `diasEntrenoSemana` → factor 1,55. Con alguno → base de `nivelActividad` (o `ligera`) + 0,05 × días (o 3), limitado a 1,2–1,9.
  - Sin `ritmoKgSemana` → ajuste en % de la Spec 028 (Volumen +10 %, Definición −20 %, Recomposición −10 %). Con ritmo → ±ritmo × 1100.
  - Sin `preferenciaProteina` → 2 g/kg. `auto` → por objetivo.
  - `porcentajeGrasa` válido → Katch-McArdle.
  - Después vienen los límites: adulto (déficit ≤ 25 %, superávit ≤ 15 %, piso basal y 1500/1200) o menor (±10 %, piso 90 % del gasto y basal). Se redondea a 10 y se limita a 800–8000. Con un perfil antiguo de adulto (Volumen +10 %, Definición −20 %, Recomposición −10 %), los topes no cambian nada (−20 % < 25 % y +10 % < 15 %) y el piso basal tampoco con el factor 1,55; por eso la compatibilidad se cumple. El test CA-3 lo comprueba.
  - Grasa = `max(kcal × 0,25, 0,6 × peso × 9)` en kcal; los carbohidratos son el resto. Con el perfil antiguo, el mínimo de 0,6 g/kg solo pesa con calorías muy bajas: se comprueba en CA-3 que no cambia los 3 perfiles de prueba.
- `calcularMetaAgua(perfil)`: fórmula de la spec, redondeada a la opción de `METAS_AGUA_ML` más cercana (importar la lista de `services/preferenciaMetaAgua` arrastra AsyncStorage; para que siga puro, la lista `[1500 … 3500]` se mueve a `utils/metaAgua.js` y `preferenciaMetaAgua.js` la importa de ahí).

## 2. Perfil (`src/services/storage.js`, leer por rangos)
- `PERFIL_USUARIO_BASE` suma los 5 campos en `null`.
- Saneadores: `sanitizarNivelActividad`, `sanitizarDiasEntreno` (entero 0–7), `sanitizarRitmo` (0,25/0,5/0,75), `sanitizarPreferenciaProteina`, `sanitizarPorcentajeGrasa` (5–60, un decimal). Un valor inválido → `null`.
- `cargarPerfilUsuario` los devuelve saneados. `guardarPerfilCompletoUsuario`: si `datosPerfil.x !== undefined`, se sanea; si no, se conserva `perfilActual.x`.

## 3. Onboarding
- **`onboarding/base.js`**: `PASO_ACTIVIDAD = 7`, `PASO_DIAS = 8`, `PASO_RITMO = 9`, `PASO_PROTEINA = 10`, `PASO_GRASA = 11`, `PASO_RESUMEN = 12`, `ULTIMO_PASO = 12`, `ESCENA_CELEBRACION = 13`, `PRIMER_PASO_METAS = PASO_ACTIVIDAD`. Se elimina `TOTAL_PASOS` como número fijo y se crea `pasosDelFlujo({ modo, objetivo })`: lista de escenas (modo `metas` desde 7; sin 9 si el objetivo no tiene ritmos). `esPreguntaDeMeta(escena)` = 7–11. Catálogos con textos: `CATALOGO_ACTIVIDAD` (con ejemplos), `CATALOGO_PROTEINA`.
- **Props** de `OnboardingBienvenidaModal`: suma `modo` (`'completo'` por defecto; `modoEdicion` sigue igual; `'metas'` para recalcular) y `onMetasGuardadas`.
- **`useEstadoOnboarding`**:
  - estados `nivelActividad`, `diasEntrenoSemana`, `ritmoKgSemana`, `preferenciaProteina`, `porcentajeGrasa`, `ajusteKcal` (delta de los +/−, 0 por defecto), `aguaElegidaMl` (`null` = la calculada) y `metaPropiaPrevia`;
  - al abrir, los valores salen del perfil inicial y, si faltan, de los defectos: «ligera»; los días de `cargarMetaSemanal()` (ya existe en `preferenciaMetaSemanal`, se lee en un efecto); `auto`; `null`. La meta propia previa sale de `cargarMetaNutricion()`;
  - la escena inicial en modo metas es `PASO_ACTIVIDAD`;
  - se quitan `prog1SV…prog6SV` y su efecto. `anunciar` usa la posición en `pasosDelFlujo`.
- **Nuevo `onboarding/BarraPasos.jsx`**: N segmentos; cada `SegmentoPaso` tiene su `useSharedValue` y pasa a 1 con `withSpring(SPRING_SNAPPY)` cuando `indice <= actual`. Con «reducir movimiento» se asigna sin resorte (`usePreferenciaMovimiento`). Sustituye a `seg1Style…seg6Style` en `useEstilosAnimadosOnboarding` y en la cabecera.
- **`renderCabeceraWizard`**: `PASO {pos} / {total}` según `pasosDelFlujo`; categoría `TUS METAS` en modo metas. En el primer onboarding, el botón «Saltar» de la cabecera en una pregunta de meta llama a `saltarPregunta` (etiqueta accesible «Saltar esta pregunta»); en las 6 primeras sigue `saltarOnboarding`. En el resumen no hay «Saltar».
- **`useAccionesOnboarding`**:
  - `siguienteEscena` y `anteriorEscena` con la lista del flujo;
  - al cambiar de objetivo, si el ritmo deja de ser válido, se ajusta a `ritmoPorDefecto`;
  - `saltarPregunta` restaura el valor por defecto de esa pregunta y avanza;
  - guardar en `PASO_RESUMEN`:
    1. `guardarPerfilCompletoUsuario` con los campos nuevos (en modo metas, solo los nuevos más `onboardingCompletado: true`);
    2. `guardarMetaAgua(agua)`;
    3. `guardarMetaNutricion(ajusteKcal === 0 ? { modo: 'auto' } : { modo: 'manual', … })`, con los macros reescalados por `reescalarMacros`.

    Si 2 o 3 fallan, el perfil ya quedó guardado y se muestra el error en el banner sin bloquear (se puede reintentar). Después, `onMetasGuardadas?.()`. En modo metas se cierra con `onCompletado(perfil)`, sin la celebración.
  - en modo `completo` y en edición, la escena siguiente es la celebración.
- **Renders nuevos** (patrón de `renderPasoSexo`/`renderPaso4Objetivo`, con `BotonInteractivo` `accessibilityRole="radio"` y `aria-checked`):
  - `renderPasoActividad`, `renderPasoDias` (fila 0–7 de botones radio), `renderPasoRitmo` (con nota para menores), `renderPasoProteina`, `renderPasoGrasa` («No lo sé» o el valor con +/− de 1 %);
  - `renderPasoResumenMetas`: tarjeta con kcal (+/− 50), 3 macros, agua (+/− 500 dentro de 1500–3500), la línea «Gasto estimado … · objetivo …», el aviso para menores y, si hay meta propia previa, «Reemplaza tu meta propia de N kcal»;
  - enlace «Saltar esta pregunta» en las preguntas de meta cuando `modoEdicion` o `modo === 'metas'`.
- Botón principal: «Continuar»; en el resumen, «Guardar perfil» (modo completo), «Guardar cambios» (edición) o «Guardar metas» (modo metas).

## 4. App y pantallas
- **`App.js`**:
  - estado `modoMetas` y `versionMetas`;
  - `abrirRecalculoMetas` (mismo patrón que `abrirEdicionPerfil`, con la transición si el panel está abierto);
  - el onboarding recibe `modo={modoMetas ? 'metas' : 'completo'}` y `onMetasGuardadas={() => setVersionMetas(v => v + 1)}`;
  - `NutricionView` recibe `versionMetas` y `onRecalcularMetas`; `PanelConfiguracionLateral` recibe `onRecalcularMetas`.
- **`NutricionView`**: el efecto que llama a `cargarMetaNutricion` depende de `versionMetas`; `TarjetaAgua` lleva `key={versionMetas}` para releer la meta de agua. Pasa `onRecalcular` a `ModalMetaNutricion`, que cierra el modal y luego llama a `onRecalcularMetas` (como la Defensa 9, para no tener dos `Modal`).
- **`ModalMetaNutricion`**: enlace «Recalcular con preguntas» bajo «Usar meta automática», solo si llega `onRecalcular`.
- **`PanelConfiguracionLateral`** (leer por rangos): botón «Recalcular mis metas» junto a «Editar perfil».
- **Inicio** ya relee la meta al montarse (`useMetaNutricionActiva`).

## 5. Tests
- `__tests__/metaNutricionalV2.test.js`: CA-1, CA-2 (puro) y CA-3 (los 3 perfiles comparados con una copia literal de la fórmula de la Spec 028 dentro del test).
- `__tests__/onboardingMetas.test.js`: CA-4, CA-5, CA-2 (UI) y el modo metas (CA-6), con `guardarMetaAgua`, `guardarMetaNutricion` y `cargarMetaSemanal` simulados.
- `__tests__/perfilCamposMeta.test.js`: saneado al cargar y guardar (RF-6).
- Se ajustan `onboardingV3.test.js` (contador `/ 11`; ahora «Guardar perfil» está en el resumen) y `caracterizacionOnboarding` (nuevas escenas en el snapshot, justificadas). `movimiento.test.js` se revisa por los segmentos.
- Test de `ModalMetaNutricion` y de Configuración: el enlace y el botón llaman a su callback.

## Riesgos
- `OnboardingBienvenidaModal`, `PanelConfiguracionLateral` y `storage.js` son grandes: grep y lectura por rangos.
- `contextoRender.test.js` vigila que los renders lean del `ctx`: cada variable nueva se añade al `Object.assign`.
- Escala de 4 pt: los estilos nuevos del onboarding van en `estilosParte2`/`estilosParte3`, que vigila `escala4pt`.
- Snapshot «perfil enviado»: cambia por los 5 campos nuevos; se justifica.

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS, Sonnet; 1 BLOQUEANTE)
- **Peso actual (BLOQUEANTE).** Todo guardado de las preguntas de meta lleva `actualizarPesoActual: false`, para que `guardarPerfilCompletoUsuario` no ponga `pesoKgActual = pesoKgBase`. Hay un test: el peso actual sigue igual después de recalcular.
- **Cuándo se guarda.** En el primer onboarding, el perfil se sigue guardando al pasar el paso 6 (como hoy, con `onPerfilActualizado`), así que salir en las preguntas 7–11 no pierde nada: queda la meta automática antigua. En el resumen se guardan los campos nuevos, el agua y la meta, y después viene la celebración.
- **Modo edición sin cambios.** «Editar perfil» sigue con sus 6 pasos y guarda en el paso 6, como hoy. Las preguntas nuevas solo están en el primer onboarding y en el modo metas («Recalcular»). Así, editar el nombre no toca las metas. En general, se guarda en el último paso del flujo (`pasosDelFlujo`), no en una constante.
- **Fallo al guardar.** `guardarPerfilCompletoUsuario` no lanza: si devuelve un perfil sin `onboardingCompletado === true`, se trata como error, no se guardan ni el agua ni la meta y no se llama a `onPerfilActualizado`. `guardandoRef` se libera siempre en `finally`. Si fallan el agua o la meta, el modal sigue abierto con el error y al reintentar se repite el guardado completo (es idempotente).
- **Modo metas en App.** Se trata como la edición: el botón atrás de Android lo cierra; `onCerrar` y `onCompletado` ponen `modoMetas` en `false`. En `PRIMER_PASO_METAS`, «Atrás» cierra el asistente.
- **Doble Modal.** «Recalcular con preguntas» cierra el editor y abre el asistente tras 220 ms, con el mismo temporizador con limpieza que `abrirEdicionPerfil`.
- **Compatibilidad (spec).** Se corrige el texto: «Un perfil antiguo da los mismos números, salvo los límites para menores y los pisos de seguridad en casos extremos». Los pisos de calorías solo actúan en un déficit (piso = `min(piso, gasto)`). CA-3 suma un perfil extremo que comprueba que actúa el piso.
- **Resumen.** Se calcula con el estado en memoria (peso, estatura, fecha y objetivo del asistente), no con lo guardado. Los +/− de calorías se limitan a 800–8000 y, para menores, nunca bajan del 90 % del gasto.
- **Objetivo y ritmo.** El ritmo se fija con `ritmoPorDefecto` al entrar en el paso del ritmo si el actual no es válido para el objetivo.
