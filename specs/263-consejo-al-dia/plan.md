# Plan Spec 263

Archivos que se tocan: `src/utils/consejoDiario.js`, `src/services/consejoDiario.js`, `src/utils/useConsejoDelDia.js`, `src/components/inicio/TarjetaConsejoDelDia.jsx`, `src/components/MenuBienvenida.jsx` (830 líneas: solo por rangos), `src/services/gemini.js` (más de 500 líneas: solo el rango 940-960), `src/utils/siguienteAccion.js` y los tests. No hay llamadas reales a Gemini: todo se prueba con `pedir` o `fetch` simulados.

## 1. `src/utils/consejoDiario.js` (puro): CA-1, CA-5, CA-6, CA-7 y CA-8
- `construirContextoConsejo` (`:98`) recibe dos parámetros nuevos: `comidasHoy` (número; sin él, 0) y `metaCuenta` (por defecto `'entreno'`).
  - `metas.diasEntrenoSemana` (`:205`) pasa a `metaCuenta === 'entreno' ? positivoONull(metas.diasSemana) : null`. Se añaden `metaSemanal: positivoONull(metas.diasSemana)` y `metaCuenta` al objeto que se devuelve.
  - `aguaBaja` (booleano, solo con el área de agua activa): `esperado = meta × min(1, max(0, (hora − 8) / 12))` y baja si `aguaMl < esperado / 2`. Sin meta, baja solo si `aguaMl === 0` y `hora >= 12`. Se calcula con `hora`, `deHoy.aguaMl` y la meta de agua que ya están en la función.
  - `firmaHitos`: texto fijo con el formato `e{0|1}|c{n}|s{0|1}|a{0|1|2}|an{0|1}|su{0|1}`. `e` es `deHoy.ejercicios > 0`; `c` es `Math.round(num(comidasHoy))`; `s` es `deHoy.minutosEstudio > 0`; `a` es 0 sin agua, 1 con algo y 2 con la meta cumplida (`meta > 0 && aguaMl >= meta`); `an` es `animo?.hoy != null`; `su` es `sueno?.hoy != null`. Va en el contexto, que ya llega al servicio y al hook. El prompt no la usa.
  - `deHoy` (`:159`) no cambia, para no romper el `toEqual` de `consejoDiario.test.js:90`.
- `construirPromptConsejo` (`:214`):
  - Ánimo (CA-6): `const palabraAnimo = (n) => ETIQUETAS_ANIMO[Math.round(n) - 1]?.toLowerCase()` (importado de `./textosCheckin`, que no tiene imports). Las líneas `:256` y `:266` pasan a «Ánimo medio: normal (N días con dato)» y «Ánimo de hoy: mal» (o «sin registrar»), sin «(1 a 5)».
  - Meta semanal (CA-7): la línea `:273` queda igual con `metaCuenta === 'entreno'`. Con `'estudio'` es `- Meta semanal: N días con estudio`. Con `'cualquiera'` es `- Meta semanal: N días con algún registro`. Sin meta, «sin meta», como ahora.
  - `reglasExtra` (`:222`) suma estas reglas, en este orden y cada una solo si aplica:
    - CA-5: `"area" debe ser una de: X.`, donde X son las `areasActivas` sin `recientes[0]?.area` y sin `agua` si `aguaBaja` es falso. No se añade si X queda vacía.
    - CA-5: `El agua va al día para la hora: no la propongas como tema principal.`, si el agua está activa y `aguaBaja` es falso.
    - CA-6: con `animo.hoy` 1 o 2, `Su ánimo de hoy es bajo: tenlo en cuenta y propón algo suave y alcanzable.` Siempre que haya ánimo, `No escribas el ánimo como número.`
    - CA-7: con `metaCuenta === 'estudio'`, `Su meta semanal es de estudio: no le pidas que entrene ni que registre un entreno.`
    - CA-8: siempre, `Si el área es descanso, "accion" no puede ser entreno.`
- `ESQUEMA_CONSEJO` y `validarConsejo` no cambian.

## 2. `src/services/consejoDiario.js`: CA-2 y CA-10
- `guardarConsejo(fecha, franja, consejo, firma, renovaciones)` (`:71`) añade `firma` y `renovaciones` al objeto guardado.
- `resolver` (`:86`):
  - Tras la clave, lee la caché con `leerCache()`. Si es de la misma fecha y franja y `validarConsejo(guardado.consejo)` sirve:
    - si `guardado.firma === contexto?.firmaHitos`, devuelve el consejo;
    - si no y `(guardado.renovaciones || 0) >= 1`, devuelve `null`;
    - si no, sigue y pide uno nuevo con `renovaciones = 1`.
    Sin caché válida de esa franja, `renovaciones = 0`. Las comprobaciones de generación (`esGeneracionActual`) se quedan donde están.
  - `fallidos` sigue con la clave `${fechaHoy}|${franja}` (`:101` y `:115`): un fallo de la franja, sea de la primera petición o de la renovación, corta los reintentos.
  - El `catch` de `pedir` (`:109`) guarda el error. Si `error?.status === 'RED'`, devuelve `{ sinConexion: true }` sin añadir a `fallidos` (CA-10). Con cualquier otro fallo, todo sigue como ahora.
  - `leerConsejoGuardado` (`:59`) no cambia: lo usan los tests de la Spec 254.
- `obtenerConsejoDelDia` (`:134`): la clave de `enCurso` pasa a `${fechaHoy}|${franja}|${contexto?.firmaHitos ?? ''}`, para que una petición con otros hitos no reciba la promesa vieja. El JSDoc del retorno añade `{ sinConexion: true }`.

## 3. `src/utils/useConsejoDelDia.js`: CA-3 y CA-10
- El estado guarda también `firma` y `sinConexion`. El efecto depende de `[habilitado, fechaHoy, franja, firma]`, con `firma = contexto?.firmaHitos ?? ''` calculada en el render.
- Al resolver: si la respuesta es `{ sinConexion: true }`, se guarda `consejo: null, sinConexion: true`. Si no, `consejo: respuesta, sinConexion: false`.
- `resuelto` compara fecha, franja y firma. El hook devuelve `{ consejo, cargando, sinConexion, vacio }`, con `vacio = resuelto && !consejo && !sinConexion`. `useConsejoDelDia` sigue devolviendo solo `consejo`.

## 4. `src/components/MenuBienvenida.jsx`: CA-1, CA-4, CA-7 y CA-11
- Contexto (`:514-529`): se pasan `comidasHoy` (prop que ya existe, `:92`) y `metaCuenta: motivacion.cuenta`, y se añaden a las dependencias del `useMemo`.
- Visibilidad (CA-4): `const [consejoVisible, setConsejoVisible] = useState(false)`. Después de `tarjetaHoy` (`:575`), `useEffect(() => setConsejoVisible(tarjetaHoy === 'consejo' && !sinClaveIA), [tarjetaHoy, sinClaveIA])`. El `habilitado` del hook (`:538-540`) añade `&& consejoVisible`. El efecto evita el ciclo: la tarjeta visible depende de si el consejo es candidato, y el hook se llama antes.
- `consejoDisponible` (`:546`) pasa a `Boolean(datosCargados && (sinClaveIA || (claveIA.disponible && !vacioConsejo)))`. El consejo es candidato mientras haya clave y no haya resuelto vacío, aunque todavía no se haya pedido.
- Tarjeta (`:704-715`): se le pasa `sinConexion`.
- `siguienteAccion` (`:417-449`): se le pasa `metaCuenta: motivacion.cuenta`.

## 5. `src/components/inicio/TarjetaConsejoDelDia.jsx`: CA-8 y CA-10
- Prop `sinConexion` (por defecto `false`). Antes de `if (!consejo) return null` (`:51`): con `sinConexion`, se pinta `Tarjeta` con `EncabezadoSeccion` «Consejo del día» y un `Text` con `styles.texto` que dice «Sin conexión: el consejo llegará cuando vuelvas a tener internet». Sin estilos nuevos.
- `:53`: `const accion = consejo.area === 'descanso' && consejo.accion === 'entreno' ? null : ACCIONES_CONSEJO[consejo.accion];`.

## 6. `src/services/gemini.js` (`ejecutarConFailover`, `:952-955`): CA-9
- En los dos `break` del final del `catch`, el de `espera === null` y el del presupuesto, se termina sin pasar de modelo si el fallo fue de red: `if (error?.status === 'RED') terminar();` justo antes de cada `break`. Los reintentos del mismo modelo (`reintentosSaturacion: 2`) no cambian.

## 7. `src/utils/siguienteAccion.js` (`:143`): CA-11
- La condición de `primer-entreno` y `primer-registro` añade `&& d.metaCuenta !== 'estudio'`. Se documenta `d.metaCuenta` en el JSDoc. Sin `metaCuenta`, todo sigue como ahora.

## 8. Tests
- Nuevo `__tests__/spec263.test.js`:
  - CA-1: `firmaHitos` (lo que la cambia y lo que no).
  - CA-2: renovación con `pedir` simulado y `AsyncStorage` (1, 2 y 2 llamadas), y la caché de la Spec 254 sin `firma`.
  - CA-3: `renderHook` del hook con `obtenerConsejoDelDia` espiado: otra firma da `consejo: null` y `cargando: true` y pide de nuevo.
  - CA-5, CA-6 y CA-7: texto del prompt.
  - CA-8: render de la tarjeta con `area: 'descanso'` y `accion: 'entreno'`.
  - CA-9: `fetch` que siempre lanza `TypeError`, con `entorno` falso (`ahora: () => 0`, `esperar` inmediato): 3 llamadas, todas al mismo modelo, y el mensaje de red.
  - CA-10: el servicio con `pedir` que lanza `{ status: 'RED' }` (sin `fallidos`, la segunda llamada vuelve a pedir) y el render de la tarjeta con `sinConexion`.
  - CA-11: `siguienteAccion` con `metaCuenta: 'estudio'`.
- CA-4 en `__tests__/consejoInicio.test.js`: test nuevo con el check-in pendiente, donde nunca llega `habilitado: true`. El test «se habilita solo con los datos cargados» (`:53-59`) guarda antes el check-in de hoy, como ya hace el test de `:61`.
- Ajustes previstos (CA-12): `spec254.test.js:124` y `:126` esperan el ánimo en palabras («Ánimo medio: normal», «Ánimo de hoy: muy bien»).
- Se corren solo esas suites mientras se trabaja y `npm run gate` una vez al final.

## Riesgos
- **Ciclo de render en Inicio:** la tarjeta visible depende de si el consejo es candidato y el hook depende de la tarjeta visible. Se resuelve con el estado `consejoVisible` y un efecto: el consejo se pide un render después de elegirse, y es lo que se busca. Si al revisar el código aparece un parpadeo del esqueleto, no se toca: el esqueleto ya espera 400 ms.
- **Tests de Inicio que contaban con el consejo habilitado detrás de otra tarjeta:** se buscan con `grep -rln "useEstadoConsejoDelDia\|obtenerConsejoDelDia" __tests__` y se ajustan solo los que fallen, anotándolos en `tasks.md`.
- **Cambio global de la IA sin red:** todas las funciones de IA dejan de probar otros modelos con un error de red. Es la decisión tomada. `geminiFailover.test.js:308` solo mira el mensaje y sigue igual.
- **Caché de la Spec 254 al actualizar:** como no tiene `firma`, se renueva una vez en la primera franja. Es una llamada de más, una sola vez.
- **Sin red, una llamada por visita:** como la franja no se marca fallida, cada visita a Inicio sin red vuelve a probar 3 veces (unos 3 s). Es lo que permite que el consejo llegue al volver la red.
- **Hitos que vuelven atrás** (borrar una comida): la firma cambia igual. Con la renovación ya gastada, el consejo deja de verse hasta la franja siguiente. Es aceptable y nunca enseña un consejo contradictorio.

## Correcciones tras la revisión
Esta sección manda sobre lo anterior donde no coincidan.

### Bloqueante: el test de red de `consejoDiario.test.js` (CA-10 y CA-12)
- `__tests__/consejoDiario.test.js:166-176` («si falla la red da null y no reintenta en la sesión») choca con CA-10: con un error de red el servicio devuelve `{ sinConexion: true }` y no marca la franja, así que la segunda llamada vuelve a pedir.
- Se añade como ajuste previsto de CA-12. El test pasa a llamarse «si falla la red da sinConexion y vuelve a intentarlo en la siguiente visita» y espera `{ sinConexion: true }` en las dos llamadas y `pedir` llamado 2 veces. La comprobación de que la clave no sale en la consola se queda igual. Con CA-9, cada llamada a `pedir` hace 3 `fetch` al mismo modelo, así que el test no mira el número de `fetch`.
- Para no perder lo que el test cubría, se añade a su lado «un fallo que no es de red da null y no reintenta en la sesión»: `fetch` responde con un HTTP 400 (su `status` es 400, no `'RED'`, y no hay reintentos ni cambio de modelo), y se espera `null` en las dos llamadas y `pedir` llamado 1 vez.
- `spec.md` (CA-12) añade `consejoDiario.test.js` a la lista de tests que se pueden adaptar, y `tasks.md` lo recoge.

### Menores
- **§1, dónde van los campos nuevos:** `metaSemanal`, `metaCuenta`, `aguaBaja` y `firmaHitos` van en el nivel superior del objeto que devuelve `construirContextoConsejo`, nunca dentro de `metas` ni de `hoy`. Así `consejoDiario.test.js:90-91` (`toEqual` de `c.hoy` y de `c.metas` con sus 4 claves) sigue en verde.
- **§1, normalizar `metaCuenta`:** dentro de la función, `const cuenta = metaCuenta === 'estudio' || metaCuenta === 'cualquiera' ? metaCuenta : 'entreno';`. Cubre `undefined`, `null` (mientras carga `useMotivacionEntrenos`, `:48`) y cualquier valor raro. El contexto guarda `cuenta` como `metaCuenta`.
- **§1, condición de la línea «Meta semanal» (CA-7):** la línea de `:273` deja de depender solo de `activa('entreno')`:
  - con `'entreno'`: `activa('entreno') && '- Días de entreno por semana: …'`, igual que ahora;
  - con `'estudio'`: `activa('estudio') && '- Meta semanal: N días con estudio'`;
  - con `'cualquiera'`: siempre, `'- Meta semanal: N días con algún registro'`, porque cuenta cualquier área.
  Si el área de la meta está apagada, la línea no sale, igual que hoy pasa con entreno. El test de CA-7 usa el área de estudio activa.
- **§2, firma `undefined`:** en el servicio, la caché solo vale si `contexto?.firmaHitos` existe y `guardado.firma === contexto.firmaHitos`. Sin firma en el contexto se trata como firma distinta. El test de «caché Spec 254 sin firma» usa un contexto construido con `construirContextoConsejo`, que siempre trae `firmaHitos`.
- **§4, `react-hooks/set-state-in-effect`:** el `useEffect` que llama a `setConsejoVisible` lleva encima `// eslint-disable-next-line react-hooks/set-state-in-effect -- spec 263: el consejo se pide un render después de elegirse`, como ya hacen `PanelConfiguracionLateral.jsx:257`, `useEstadoCambioFisico.js:134` y `NutricionView.jsx:164`. No se puede derivar sin estado porque `tarjetaHoy` se calcula después de llamar al hook y depende de lo que el hook devuelve.
- **§4 y §8, mocks de Inicio:** en `__tests__/consejoInicio.test.js`, los mocks de `useEstadoConsejoDelDia` que simulan «sin consejo» (`:48` y `:54`) devuelven `{ consejo: null, cargando: false, sinConexion: false, vacio: true }`, para que el test «sin consejo» compruebe de verdad que Inicio elige otra tarjeta y no que la tarjeta del consejo se pinte vacía. Los de `:64` y `:69` añaden `sinConexion: false, vacio: false`. El test nuevo de CA-4 usa la forma completa.
- **Tests que siguen igual:** `consejoDiario.test.js:235-251` (el hook) sigue valiendo: `{ ...CONTEXTO, hora: 20 }` no cambia `firmaHitos`, así que no repite la llamada. `spec262.test.js:66` (RED y luego éxito en el mismo modelo) y `geminiFailover.test.js:308` tampoco cambian.
