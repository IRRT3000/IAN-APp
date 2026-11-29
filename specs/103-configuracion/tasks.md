# Tareas — Spec 103 (Configuración)

Estado: implementada el 2026-11-29 (sin commit). Revisión de código: CODIGO_RECHAZADO (1 bloqueante), corregido; `npm run gate` en verde: 160 suites y 2387 pruebas. Falta la re-revisión.

## Hecho
- [x] 1. `src/utils/estadoPantalla.js`: almacén de módulo con `tamanoTexto` (`normal`, `grande`, `muy_grande`) y `quitarAnimaciones`, `FACTORES_TEXTO` (1; 1,15; 1,3), `useFactorTexto`, `useTamanoTexto`, `useQuitarAnimaciones` y `__reiniciarPantallaParaTests` (lo llama `setupComponentes` en cada `beforeEach`).
- [x] 2. `src/utils/escalaTexto.js`: `escalarEstilo` (CA-1), `topeEscala`, `escalaEfectiva(fontScale, factorApp)` = `min(fs × fa, 1,4)` y `useEscalaEfectiva()` (letra del sistema de `useWindowDimensions` × factor de la app). Un `Text` anidado sin `fontSize` no recibe uno; solo se escala su `lineHeight` si lo trae.
- [x] 3. `base/Texto.jsx`: `Text` y `TextInput` pasan `style` y `maxFontSizeMultiplier` de `escalarEstilo`, memoizados con `useMemo`. Con «Normal» llega el mismo objeto de estilo (ningún snapshot cambió por esto).
- [x] 4. `utils/movimiento.jsx`: `usePreferenciaMovimiento()` = `{ reducir: sistema || app, reducirSistema }`. `ModalAccesible`: el hook en la raíz y `animationType="none"` con `reducir`, después de `{...props}`.
- [x] 5. `src/services/preferenciasPantalla.js`: `cargarPreferenciasPantalla`, `guardarTamanoTexto`, `guardarQuitarAnimaciones` (primero en vivo; un fallo de escritura se traga). Carga al arrancar (`App.js`) y tras restaurar (`onRestauradoInterno`).
- [x] 6. Configuración: `configuracion/SeccionPantalla.jsx` (chips en `radiogroup`, ejemplo en `body`, interruptor y frase del sistema), Gemini plegada con cabecera `aria-expanded` y desplazamiento con `seccionInicial="gemini"`, `configuracion/SeccionBorrarDatos.jsx` (doble confirmación y candado), texto «Experiencia: empiezas ahora (desde …)».
- [x] 7. Escape (ver la nota de abajo).
- [x] 8. `src/services/borrarTodo.js`: pasos 1 a 6 de RF-6; devuelve `{ fotosBorradas, claveBorrada }` (`recordatoriosCancelados` se quitó: `desactivarRecordatorio` nunca lanza). `grep` de `setItem`: todas las claves de AsyncStorage de la app empiezan por `@fitness_tracker_` (la de SecureStore va aparte con `eliminarApiKeyGemini`).
- [x] 9. `App.js`: `abrirConfiguracion(seccion)` (solo cuenta un texto; el engranaje pasa un evento), Nutrición abre con `'gemini'`, `manejarDatosBorrados` (vacía el estado, Inicio, sube `versionDatos` en el `key` del árbol de vistas y relee todo 220 ms después, Defensa 9). `versionConfiguracion` de la 102 se respeta.
- [x] 10. Físico: etiqueta «Experiencia» y «Empiezas» con 0 días (`etiquetaPerfil` lo lee «empiezas»).
- [x] 11. Tests nuevos: `escalaTexto`, `preferenciasPantalla`, `configuracionPantalla`, `escapeConfiguracion`, `borrarTodo`; ampliados `respaldo`, `entradaSuave`, `configuracionV2`, `configuracionWeb`, `textosPerfil`, `tarjetaPerfil`.
- [x] Ajustes de la revisión: `MenuBienvenida` `scrollTo({ animated: !reducir })`; `EntradaSuave` sin entrada con `reducir`; validador de preferencias en el respaldo (campos inválidos se quitan, el resto viaja).

## Correcciones de la revisión de código
- [x] Bloqueante: `src/utils/generacionDatos.js` (contador de generación). `borrarTodosLosDatos` la sube y llama a `olvidarConsejoEnCurso()` (`consejoDiario.js`, limpia `enCurso` y `fallidos`) y `olvidarAnalisisEstudioEnCurso()` (`useEstudio.js`) antes de borrar. `resolver` del consejo y el análisis de Estudio guardan la generación al empezar y, si cambió, no escriben ni devuelven ni avisan; el `finally` solo limpia su propia promesa. Test: `borrarTodoEnCurso.test.js`.
- [x] `manejarDatosBorrados` (App): `setDatosEstudioCargados(false)` hasta que `sincronizarDatos` termine; vacía `resumenAnioActual`, `resumenAnual` y `contextoHabitos` y sube `peticionHabitosRef`.
- [x] `SeccionBorrarDatos`: primero `onBorrado` (cierra Configuración) y el anuncio de éxito o la alerta de error salen 300 ms después (`RETARDO_AVISO_BORRADO_MS`).

## CA
- CA-1, CA-2: `escalaTexto.test.js`. CA-3, CA-4, CA-5: `preferenciasPantalla.test.js` (CA-5 con `HojaRegistro` y un modal `fade` como `DialogoApp`). CA-6, CA-7, CA-12 y CA-11 en Jest: `configuracionPantalla.test.js` y `escapeConfiguracion.test.js`. CA-8, CA-9, CA-10: `borrarTodo.test.js`. CA-13: `respaldo.test.js`. CA nuevo 104: `escalaEfectiva(1, 1,3)` con ancho 358 → 2 columnas.
- CA-14: gate en verde. Snapshot cambiado: solo `caracterizacionCambioFisico` (4 casos: «Entrenando» → «Experiencia», etiqueta visible y accesible).

## Escape (CA-11)
- Lectura de RNW 0.21: `ModalContent` cierra con Escape en `keyup` solo si su modal es el último de su pila (`activeModalStack`), que se llena en `onShow`. El panel llama a `cerrarDrawer` igual que la flecha, así que el fallo está en que RNW no lo considera activo (hipótesis 1 del plan). No se pudo reproducir: en esta sesión no se permitió lanzar el navegador (Playwright/Chrome).
- Arreglo: `ModalAccesible` acepta `cerrarConEscape` (solo web). Escucha `keydown` y llama a `onRequestClose` cuando el modal es el superior de la pila propia (`gestorModales`), así que con un `DialogoApp` encima no cierra Configuración. Solo lo usa el panel, porque `cerrarDrawer` tolera dos llamadas (`cerrandoRef`). Además, con `reducir` el cierre no espera al resorte (`finalizarCierre` directo).

## Pendiente
- [x] Evidencia en navegador (29/11, Playwright sobre la build web: Escape cierra Configuración; «Más grande» sin scroll horizontal a 390 px en Configuración y Nutrición; «Borrar todo» deja localStorage vacío, vuelve a la bienvenida y no abre diálogos nativos). Queda en teléfono: Live Mode y «Quitar animaciones» con la hoja «Registrar». Plan original: (CA-11 con Playwright; capturas a 390 px con «Más grande» en Inicio, Nutrición, Live Mode, Gemini y modales con campos; «Quitar animaciones» con la hoja «Registrar»). Nota: con «Más grande» la suma con la letra del sistema nunca pasa de 1,4, que es lo que ya se aguantaba con la letra del sistema al máximo; los campos de alto fijo (44–48 pt, letra 14) caben con 1,4.
- [x] Revisión de código: CODIGO_RECHAZADO (consejo/análisis en curso tras borrar) → corregido con `generacionDatos` → CODIGO_APROBADO en la re-revisión.

## Desviaciones
- El validador del respaldo usa `muy_grande` (RF-4 y CA-2) y no `masGrande` (errata de «Ajustes tras la revisión»).
- `useEscalaEfectiva` lee la letra del sistema con `useWindowDimensions().fontScale` (reactiva) y cae a `PixelRatio.getFontScale()` si no es un número positivo.
- Tras borrar, ningún aviso extra si fallan la clave o las fotos (el resultado lo dice; RF-6 no fija texto). En el error solo se lee la alerta, sin anuncio adicional.
