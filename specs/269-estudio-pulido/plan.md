# Plan Spec 269

Archivos de más de 500 líneas (`EstudioView.jsx` 691, `SesionEstudioModal.jsx` 1108) solo por rangos con grep. Tokens de `src/theme/tokens.js`, fechas locales, inmutabilidad. Sin llamadas reales a Gemini: todo con Jest y respuestas simuladas.

## Paso 1. Cronómetro con materia (CA-1, CA-2, CA-3)
1. `src/utils/cronometroEstudio.js`
   - `iniciarCronometro(ahora, materiaId = null)` (línea 18): añade `materiaId` solo si es texto no vacío (`...(materiaId ? { materiaId } : {})`), así el objeto sin materia es idéntico al de hoy.
   - `leerEstadoCronometro` (líneas 104-131): en el objeto que devuelve (línea 125) añade `materiaId` si `obj.materiaId` es texto de 1 a 64 caracteres; si no, no lo pone (no invalida el estado). `pausar`, `reanudar` y `aplicarTope` ya copian el estado con `...estado` (líneas 42-58): no cambian.
   - Nueva función pura `ultimaMateriaUsada(sesiones, materias)`: el `materiaId` de la sesión más reciente (fecha y luego `creadaEn`, mayor primero) que esté en `materias`; si no hay, `materias[0]?.id ?? null`.
2. `src/utils/useCronometroEstudio.js`: `iniciar(materiaId)` (línea 142) pasa el id a `iniciarCronometro(Date.now(), materiaId)` (línea 144); `terminar` (líneas 182-195) devuelve también `materiaId: p.materiaId ?? null`.
3. Nuevo `src/components/estudio/HojaMateriaCronometro.jsx`, copiando la forma de `HojaMetaEstudio.jsx` (sobre `ModalAccesible` con `cerrarConEscape`, título `header`, mismos estilos con tokens): título «¿Qué vas a estudiar?», un `Chip` por materia dentro de un `radiogroup` «Materia» (estado local con la materia inicial; se reinicia al abrir como hace `HojaMetaEstudio` con `visibleVisto`), botones «Cancelar» (fantasma) y «Empezar» (primario, nombre «Empezar el cronómetro»). Props: `visible`, `materias`, `materiaInicial`, `onEmpezar(id)`, `onCerrar`.
4. `src/components/EstudioView.jsx`
   - `iniciarCronometro` (188-191): si `materiasFiltro.length === 0`, igual que hoy; si no, abre la hoja (`useState` nuevo `hojaMateriaVisible`).
   - `onEmpezar(id)`: cierra la hoja, `setEnfocarPausa(true)` e `iniciarCrono(id)`.
   - La hoja se monta junto a `HojaMetaEstudio` (~600) con `materias={materiasFiltro}` y `materiaInicial={ultimaMateriaUsada(sesionesExternas, materiasFiltro)}`.
   - `SesionEstudioModal` (~552-570) recibe `materiaInicial={desdeCronometro?.materiaId ?? null}`.
5. `src/components/SesionEstudioModal.jsx`: prop nueva `materiaInicial = null` (junto a `minutosIniciales`, línea 53) y en el estado inicial (línea 75): si no es edición y `materiaInicial` está en `materiasSelector`, esa; si no, `materiasSelector[0]` como hoy.

## Paso 2. El plan de repaso se queda (CA-4, CA-5)
1. `src/services/planRepaso.js`: nueva `leerUltimoPlanRepaso(hasta)`: `AsyncStorage.getAllKeys()`, filtra las claves con `PREFIJO_PLAN_REPASO` cuya fecha (sufijo `YYYY-MM-DD`, comparada como texto) sea `<= hasta`, las ordena de más nueva a más vieja y devuelve la primera que `leerPlanRepaso(fecha)` dé válida; `null` si ninguna. Nunca lanza (try/catch como `leer` de `guardadoPorDia.js`).
2. `src/components/estudio/TarjetaPlanRepaso.jsx`
   - El efecto de carga (líneas 34-42) usa `leerUltimoPlanRepaso(fechaHoy)`.
   - `entrada` (línea 45) sigue atada a `estado.fecha === fechaHoy` (la fecha de lectura, no la del plan).
   - `esDeOtroDia = entrada && entrada.fecha !== fechaHoy`. Si lo es, una línea `Plan del ${etiquetaFechaConAnioSiOtro(entrada.fecha, fechaHoy, { conDiaSemana: false })}` sobre la lista (estilo `caption`, `textSecondary`).
   - `desactualizado` (línea 47) añade `!esDeOtroDia` (CA-5).
   - `pedir` no cambia: guarda en la clave de hoy y la tarjeta pasa a mostrar el de hoy.

## Paso 3. Prompt, esquema y validación (CA-6, CA-7, CA-8)
En `src/utils/planRepaso.js`:
1. Constantes `MIN_MINUTOS_REPASO = 5` y `MAX_MINUTOS_REPASO = 120`.
2. `ESQUEMA_PLAN_REPASO` (líneas 24-44): `minutos: { type: 'INTEGER' }` en `properties`, en `required` y en `propertyOrdering` (detrás de `cuando`).
3. `construirPromptPlanRepaso` (línea 130): cambia «último repaso hace N días» por `estudiado hoy` / `estudiado ayer` / `estudiado hace N días` (función local `textoUltimaVez(diasDesde)`).
4. Reglas nuevas en el prompt (tras la 4, renumerando): partes del mismo tema (texto de CA-7) y `"minutos": minutos sugeridos para repasar ese tema, entero de 5 a 120`.
5. `validarPlanRepaso` (línea 181): `items.push({ ..., motivo, ...(minutosValidos ? { minutos: item.minutos } : {}) })` con `Number.isInteger` y el rango.
6. `esPlanRepasoValido` (líneas 196-214): cada elemento acepta `minutos === undefined` o entero en rango.
7. `TarjetaPlanRepaso.jsx` (línea 80): el texto de `cuando` pasa a `Hoy · 20 min` si hay `item.minutos` (mismo `Text`, mismo estilo).
`services/gemini.js` (`planRepasoConGemini`, ~1595) no cambia: ya usa el esquema y el validador.

## Paso 4. Horizontal en la web (CA-9, CA-10)
1. `src/utils/barraPestanas.js`
   - `ALTO_VENTANA_BAJA = 500` y `esVentanaBaja({ alto, web = Platform.OS === 'web' })`: `web && alto > 0 && alto < 500`.
   - `useVentanaBaja()`: `esVentanaBaja({ alto: useWindowDimensions().height })`.
   - `altoBarraPestanas(insetsBottom = 0, baja = false)` (línea 9): con `baja`, `TOKENS.touchTarget.minSize` en lugar de `barHeight` (44 + 8 = 52, más el borde de 1 px). Sin el segundo argumento todo queda igual (CA-10).
   - `paddingBarraAccion(baja)`: `TOKENS.spacing.xs` con `baja`, `TOKENS.spacing.md` si no.
2. `src/components/BarraNavegacionInferior.jsx`: `const baja = useVentanaBaja()`; con `baja`, el `paddingBottom` (línea 73) usa `altoBarraPestanas(insets.bottom, true)`, `botonTab` con `minHeight: TOKENS.touchTarget.minSize` y `paddingTop: 0` (estilo extra `botonTabBajo`, líneas 136-143) y la etiqueta (líneas 90-96) no se pinta; `accessibilityLabel` sigue igual.
3. `src/components/EstudioView.jsx`
   - `const baja = useVentanaBaja()`; todas las llamadas a `altoBarraPestanas(insets.bottom)` (488, 491, 503) pasan `baja`; la barra fija (~498-505) añade `{ paddingVertical: paddingBarraAccion(baja) }`.
   - Encabezado, `SelectorSemanal` y filtros (líneas 309-373) pasan a una constante `cabecera`. Sin `baja` se pinta donde está. Con `baja` y datos cargados se pinta al principio del `ListHeaderComponent` de la lista (línea 411); mientras carga (esqueleto), sigue arriba.
4. `src/components/inicio/BotonRegistrar.jsx`: `bottom: altoBarraPestanas(insets.bottom, baja)` y el mismo `paddingVertical` (línea 39), para que no quede hueco sobre las pestañas compactas. El hueco de abajo de Inicio (`MenuBienvenida.jsx:242` y 583) y el de las otras pestañas no cambian: con pestañas compactas sobran unos 12 px de margen, sin tapar nada.

## Paso 5. Tests
Nuevo `__tests__/spec269.test.js`:
- CA-1/CA-2/CA-3 (con `EstudioConCrono` y temporizadores falsos, como `cronometroEstudioUI.test.js`): con dos materias y una sesión reciente de la segunda, «Cronómetro» abre la hoja con la segunda marcada y la clave sigue vacía; «Empezar» escribe `materiaId`; «Cancelar» no escribe; sin materias arranca directo. «Terminar» abre «Nueva sesión» con la materia del cronómetro marcada (y con la primera si la materia se archivó). `ultimaMateriaUsada` y `leerEstadoCronometro` (conserva, descarta un `materiaId` de 65 caracteres o numérico, estado viejo sin campo).
- CA-4/CA-5: con planes guardados del 1 y del 3 de diciembre y hoy 5, la tarjeta muestra el del 3 con «Plan del 3 de diciembre» y sin la nota de desactualizado; `fetch` no se llama al montar; un plan del 6 (futuro) no se elige.
- CA-6/CA-7/CA-8: prompt con «estudiado hoy», «estudiado ayer», «estudiado hace 2 días», sin «hace 0»; contiene la regla de partes; esquema con `minutos` en `required`; validador conserva 20, quita 0, 121 y 2,5; `esPlanRepasoValido` con y sin `minutos`; la tarjeta muestra «Hoy · 20 min».
- CA-9/CA-10: `esVentanaBaja` (web 390 → sí, web 844 → no, nativo 390 → no), `altoBarraPestanas(0, true) === 52` y `altoBarraPestanas(0) === 64`; `BarraNavegacionInferior` con `useVentanaBaja` simulado a `true` no pinta las etiquetas y conserva los nombres de las pestañas.
Tests que cambian:
- `__tests__/cronometroEstudioUI.test.js`: el ayudante `iniciar` (línea 84) toca «Cronómetro» y luego «Empezar el cronómetro» (tiene una materia); la clave esperada en la línea 115 añade `materiaId: 'm1'`.
- `__tests__/spec117Logica.test.js` y `__tests__/spec117UI.test.js` solo si alguna aserción dependía del texto «último repaso hace» (hoy no la hay) o del esquema exacto.
- Re-ejecutar los que tocan las barras: `letraGrande`, `spec108Nombres`, `barraPestanas`, `spec145Pestanas`, `spec128Redibujos`, `registrarYSaltar`.

## Paso 6. Medida en la web
`npx expo export --platform web --output-dir /tmp/claude-0/web269`, `python3 -m http.server` en un puerto libre y un script de Playwright (`/opt/node-tools/node_modules/playwright`, Chrome en `/usr/bin/google-chrome`) a 844×390 y 390×844 con el cronómetro en marcha (clave sembrada en `localStorage`): alto de la barra de pestañas, de `barra-nueva-sesion` y lista visible (`barra-nueva-sesion.top - max(lista-estudio.top, 0)`). Captura y medidas en `tasks.md`. Comprobar también a mano en la web que tras «Empezar» el foco cae en «Pausar» (Spec 108).

## Riesgos
- Foco en la web al cerrar la hoja: `ModalAccesible` devuelve el foco al botón «Cronómetro», que desaparece al arrancar; `enfocarPausa` lo lleva a «Pausar» con un `setTimeout(0)` (`BarraCronometroEstudio.jsx:69-77`). Si el modal gana la carrera, el foco queda en el cuerpo: probar en Playwright y, si falla, arrancar el cronómetro después de cerrar la hoja (en el `onCerrar` con la elección guardada).
- Con `baja`, la cabecera dentro de la lista se vuelve a montar al cambiar de día (la lista va en un `Animated.View` con `key`) y la fila de filtros vuelve a su inicio. Aceptable en esta vista rara; anotarlo si se ve feo.
- La IA puede no agrupar las partes aunque la regla lo pida; el validador no puede comprobarlo. Se ve en la prueba real cuando haya clave.
- Un plan de hasta 30 días atrás puede decir «Hoy» o «Mañana»: la línea «Plan del …» le da contexto.
- La Spec 268 y otras en curso (263–268) pueden tocar `EstudioView` o `planRepaso`: revisar el diff antes de implementar.
