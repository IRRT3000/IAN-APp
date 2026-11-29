# Plan — Spec 102

**Requisitos previos:** las Specs 094 (ya en `ca65554`) y 096 integradas. La 096 toca `ModalComidaManual`, `ModalAnalisisComida` y `alertUtils.js`, y la 097 está en curso sin commit, así que las líneas de abajo son de hoy y hay que localizarlas por nombre con grep. En `NutricionView.jsx` (1088 líneas) y `ModalComidaManual.jsx`, leer solo rangos.

**Por qué comprobar la clave al tocar y no solo al montar**
- `tieneClave` se lee una vez al montar (`NutricionView.jsx:137-148`). Configuración es un modal encima de la vista, así que Nutrición no se vuelve a montar al guardar o borrar la clave.
- La clave es temporal (BYOK): puede desaparecer en cualquier momento. La lectura en el toque es la única fuente fiable; el estado solo sirve para ordenar los botones.

1. **App.js**
   - `cerrarConfiguracion` (`App.js:86-89`) además sube un contador `versionConfiguracion` (`useState(0)`).
   - `<NutricionView>` (`App.js:~499-509`) recibe `onAbrirConfiguracion={abrirConfiguracion}` y `versionConfiguracion`.

2. **NutricionView.jsx**
   - El efecto de la clave (`:137-148`) depende de `versionConfiguracion` (RF-2). Mantiene el patrón `activo` y nunca guarda el valor de la clave, solo el booleano.
   - Nueva función `exigirClave()`: `await cargarApiKeyGemini()` dentro de `try/catch` (error = sin clave). Hace `setTieneClave(Boolean(clave))`. Si no hay clave, llama a `mostrarAlerta` con los textos y botones de RF-1 y devuelve `false`.
     - «Registrar a mano» repite el `onPress` de `botonManual` (`:619-623`): `setMomentoSugerido(momentoPorHora())` y `setModalManual({ visible: true, comida: null })`.
     - «Ir a Configuración» llama a `onAbrirConfiguracion?.()`.
   - `tomarFoto` (`:318`) y `seleccionarDeGaleria` (`:341`) llaman a `exigirClave()` lo primero, antes de `solicitarPermisoCamara` y del selector. `cambiarFoto` (`:359`) pasa por las mismas funciones, así que también queda cubierto.
   - Aviso fijo (`:834-838`): el texto nuevo de RF-3 y debajo un `Pulsable` o `Boton variante="fantasma"` «Ir a Configuración», con `accessibilityRole="button"` y 44 pt o más.
   - `handleMetaRevision` (`:568-572`) recibe `(guardada, previa)`. Después de `setMetaGuardada`, llama a `ofrecerDeshacer({ texto: \`Meta cambiada a ${guardada.calorias} kcal\`, onDeshacer })`. `onDeshacer` hace `guardarMetaNutricion(previa)` y luego `setMetaGuardada` con lo que devuelve. Si falla, `mostrarAlerta('No se pudo deshacer', …)`.
   - Lista (`renderItem`, `:906-935`): `const sinCalorias = !(Number(item.calorias) > 0) && !(prot > 0) && !(carb > 0) && !(gras > 0)`.
     - Con `sinCalorias`, la línea de macros dice «Sin calorías» y el bloque de kcal (`:934-937`) no se pinta.
     - La etiqueta pasa a `Editar ${tituloComida}, sin calorías`.
   - Guardado manual (`:549-550`): si la comida nueva tiene `calorias === 0`, la confirmación y el anuncio son «Comida guardada, sin calorías». Al editar se mantiene «Comida actualizada».

3. **`utils/gastoAdaptativo.js`**
   - `estimarGasto` (`:50-83`): los `return { falta: 'peso' }` de las líneas `:54` y `:58` pasan a `{ falta: 'peso', pesos: pesos.length, diasTramo }`. En la primera, `diasTramo` vale 0 si no hay pesos y si no, la distancia entre el primero y el último. El de la fecha inválida (`:51`) da `pesos: 0, diasTramo: 0`.
   - El de comidas (`:69-71`) devuelve `{ falta: 'comidas', diasComida: completos.length, necesarios: Math.max(MIN_DIAS_COMIDA, Math.ceil(PROPORCION_COMIDA * diasTramo)) }`. La condición no cambia.
   - `textoFalta(entrada)` (`:126-130`) acepta el texto antiguo o el objeto. Con el objeto y los números, da las frases de RF-4; sin números, las de hoy, ajustadas. `Math.max(0, …)` en todo lo que reste.
   - `textoDetalleGasto` (`:118-124`): «tu peso de tendencia bajó/subió».
   - Nuevo `textoMotivoPropuesta({ propuesta, metaActual })`: devuelve un arreglo de 2 o 3 frases (RF-5). La del tope sale solo si `Math.abs(propuesta.calorias − metaActual) === TOPE_CAMBIO`.

4. **`nutricion/TarjetaRevisionSemanal.jsx`**
   - Línea `:90`: `textoFalta(estimacion)`.
   - Bajo el botón (`:75-84`) se pintan las frases de `textoMotivoPropuesta` con el estilo `nota`. La nota «Pasará a ser tu meta propia…» se mantiene.
   - `usarPropuesta` (`:49-64`) lee antes `const previa = await cargarMetaNutricion()` y llama a `onMetaGuardada?.(guardada, previa)`. La meta activa de la prop no sirve, porque la automática se calcula y no se guarda.

5. **`nutricion/EscanerCodigo.jsx`**
   - Estilo `input` (`:246-256`): añadir `minWidth: 0` y `flexShrink: 1`.
   - «Buscar» (`:158-164`) va dentro de un `View` con `flexShrink: 0`, porque `Boton` no acepta un estilo de encogimiento fiable en la web.
   - `bloqueCamara` (`:113`): en la web devuelve un `Text` con el mensaje de RF-8 en lugar de `null`.
   - `ModalComidaManual.jsx:232`: con el escáner abierto, la etiqueta es «Cerrar el escáner».

6. **`ModalComidaManual.jsx`**
   - Bajo la rejilla de cifras (`:~309-335`), con `nombreValido` y `!(numeroEstricto(valores.calorias) > 0)` y sin errores de campo, va un `Text` con el estilo `textoAyuda` y la frase de RF-9 (la variante con IA si `conIA`). Sin región viva ni `anunciarError`.
   - `guardar` no cambia.

7. **Tests**
   - `__tests__/nutricionSinClave.test.js`: CA-1 a CA-4, con los mocks de `expo-image-picker` y de `apiKeyStorage` y `mostrarAlerta` espiado. CA-3 con `rerender` subiendo `versionConfiguracion`.
   - `__tests__/gastoAdaptativo.test.js`: CA-5 a CA-7, con `toMatchObject` en los casos de falta.
   - `__tests__/revisionSemanalUI.test.js`: CA-8, deshacer con meta automática y con meta propia. El aviso se comprueba con `suscribirDeshacer` y `deshacerPendiente` de `utils/deshacer.js`. `reiniciarDeshacerParaTests` va en `beforeEach`.
   - `__tests__/codigoBarrasUI.test.js`: CA-9. El test «la X y Volver al formulario» (`:101`) se actualiza a «Cerrar el escáner». Para la web, `Platform.OS = 'web'` en un `describe` aparte que lo restaura después.
   - `__tests__/nutricionManualUI.test.js`: CA-11 y CA-12.
   - CA-10: Playwright sobre la build web (`npx expo export --platform web` y un servidor estático) a 320 y 390 px. Las medidas van en `tasks.md`.

8. **Cierre**
   - `npm run gate`, `tasks.md` con CA-10 y snapshots justificados, y revisión de código.
   - En MEMORY (línea de la Spec 089 o una nueva): «Spec 102: Foto/Galería leen la clave al tocar (`exigirClave`) y ofrecen Configuración o a mano; Nutrición relee la clave con `versionConfiguracion`; `estimarGasto` devuelve cuánto falta; aceptar la revisión semanal tiene Deshacer; comida de 0 kcal = «Sin calorías»».
   - En TROUBLESHOOTING, valorar una entrada corta: «`TextInput` con `flex: 1` en una fila no se encoge en la web sin `minWidth: 0` y empuja el botón fuera (Spec 102)».

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS: 2 bloqueantes y menores)
Todas las rutas son bajo `src/`.

**Bloqueantes**
1. `src/components/nutricion/EscanerCodigo.jsx:32`: `ES_WEB` deja de evaluarse al importar; `Platform.OS === 'web'` se lee dentro del render (`bloqueCamara`). El test web de CA-9 cambia `Platform.OS` con `jest.replaceProperty` (o `jest.isolateModules`) y lo restaura.
2. `src/components/ModalComidaManual.jsx`: importar `numeroEstricto` de `src/utils/entradaNumerica.js`.

**Menores**
- `versionConfiguracion` sube con un `useEffect` cuando `panelConfiguracionVisible` pasa de true a false (cubre `cerrarConfiguracion`, `abrirEdicionPerfil` y `abrirRecalculoMetas`).
- `exigirClave` lleva un ref contra doble toque. En `cambiarFoto` (con `ModalAnalisisComida` abierto) no se exige clave: el análisis ya pasó por la comprobación. «Ir a Configuración» y «Registrar a mano» abren su modal tras un retardo corto (patrón «Defensa 9», `App.js:92`). En web, CA-10 comprueba que el selector de archivos se sigue abriendo con clave.
- Deshacer de la revisión semanal: se quita el `anunciar` de `handleMetaRevision` (el aviso ya anuncia «Meta cambiada… Deshacer disponible»). `ofrecerDeshacer` acepta `textoDeshecho` y la meta usa «Meta anterior recuperada»; por defecto sigue «Recuperado». Se acepta (y se anota) que «Deshacer» pise una edición manual hecha en esos 5 s.
- `textoMotivoPropuesta` con `metaActual` 0 o ausente devuelve solo la frase del gasto estimado, sin «sube/baja».
- CA-7 usa un caso realista: meta 1760 → propuesta 2060 (tope de 300), con su frase.
- El aviso de 0 kcal va justo tras `ListaIngredientes`, junto a `textoAyuda`, y desaparece en cuanto las kcal pasan de 0 (también si las rellenan los ingredientes).
- `tasks.md` lista cada snapshot que cambie con su diff y su CA, y los tests de `Platform`.
- Se implementa después de 096 y 099: la etiqueta «Cerrar el escáner» y los cambios en `App.js` se hacen sobre lo ya integrado, localizando por grep.
