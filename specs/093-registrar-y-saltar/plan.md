# Plan — Spec 093
1. **Inicio** (`MenuBienvenida.jsx`, más de 500 líneas: por rangos; `inicio/BotonRegistrar.jsx`)
   - `BotonRegistrar` pasa a ser una barra: `View` absoluta con `left: 0`, `right: 0` y `bottom: altoBarraPestanas(insets.bottom)`, `backgroundColor: C.canvas`, borde superior `borderSubtle`, padding `spacing.md` y `Boton` grande «Registrar» con icono. Se exporta `ALTO_BARRA_REGISTRAR` (`ctaHeight` + 2 × `spacing.md`).
   - `huecoBotonRegistrar` (`MenuBienvenida.jsx:395`) y el import de la l. 15 usan esa constante en vez de `TAMANO_BOTON_REGISTRAR`.
   - Hay que mirar dónde se coloca respecto al padding horizontal de Inicio: si `scrollView` tiene márgenes, la barra va fuera del `ScrollView` igual que hoy.
2. **Estudio** (`EstudioView.jsx`, ~l. 321-335 y 460): la barra con `left/right: 0`, `backgroundColor: C.canvas` y borde superior. Su `bottom` y el padding del listado salen de la misma constante: `padding = bottom de la barra + alto de la barra + spacing.md`.
3. **Perfil** (`services/storage.js`, por rangos, `cargarPerfilUsuario` ~l. 341-401 y su guardado)
   - Se sanea `onboardingSaltado: parsed.onboardingSaltado === true` y se añade a `PERFIL_USUARIO_BASE` con `false`.
   - Nueva función `marcarOnboardingSaltado()`: lee el perfil, guarda `{ ...perfil, onboardingSaltado: true }` y avisa a App.
   - Se revisa que el respaldo valide la clave del perfil sin rechazar el campo nuevo.
4. **Saltar** (`onboarding/useAccionesOnboarding.js:307`)
   - `saltarOnboarding`, dentro de su guarda `if (modoEdicion || !onCerrar) return`, llama a un `onSaltar` opcional (prop nueva del modal) en lugar de `onCerrar`.
   - En App, `onSaltar` es async: hace `marcarOnboardingSaltado()`, luego `setPerfilUsuario(resultado)` y luego `cerrarOnboarding()`. Si el guardado falla, cierra igual y no persiste nada.
   - `marcarOnboardingSaltado` guarda solo `{ onboardingSaltado: true, onboardingCompletado: false, actualizadoEn }` sobre lo que ya hubiera guardado (nunca los valores por defecto) y devuelve `cargarPerfilUsuario()`.
   - `guardarPerfilCompletoUsuario` (`storage.js:493`) y `guardarPerfilFinal` (`useAccionesMetas.js:161`) ponen `onboardingSaltado: false`.
   - En `App.js` (~l. 227) la bienvenida se abre solo si `!onboardingCompletado && !onboardingSaltado`.
   - **«Completar perfil»** es un handler nuevo de App, `abrirAltaCompleta`, que pone `modoEdicionPerfil(false)` y `modoMetas(false)`, abre el onboarding completo y cierra antes el panel de Configuración si está abierto (mismo patrón de 220 ms). Lo reciben `CambioFisicoView` como prop nueva `onCompletarPerfil`, `PanelConfiguracionLateral` con `onCompletarPerfil` y `NutricionView` con `onCompletarPerfil`.
5. **Criterio:** se reusa `perfilCompleto` (`utils/useMetaNutricionActiva.js:15`). No hace falta un archivo nuevo.
6. **Físico**
   - En `cambioFisico/useEstadoCambioFisico.js:55-95`, sin perfil real, edadInfo, tiempoEntrenoInfo, altura y pesoBase son `null`, y `ultimoPesoConocido` solo usa registros reales.
   - `renderCabeceraLista.js:21-36` pinta «—» y el botón «Completar perfil», que llama a `onCompletarPerfil` (punto 4).
   - `useAccionesCambioFisico.js:189-208, 259-278 y 322-327` guarda `null` en esos campos cuando no hay perfil real.
   - `renderizarTarjetaCambio.js:87` oculta el objetivo si es `null`.
   - Hay que proteger a `textoEdadCorto(edadInfo.anios)` y a cualquier acceso a `edadInfo` y `tiempoEntrenoInfo` contra `null`.
7. **Configuración** (`PanelConfiguracionLateral.jsx:384-403 y 495-536`, por rangos): igual que Físico, con «—» y «Completar perfil» (`onCompletarPerfil`, punto 4).
8. **Nutrición** (`NutricionView.jsx:247-250, 813-821 y 1026`)
   - Se usa `resolverMetaParaMostrar(perfilUsuario, metaGuardada)`. Si da `null`, la tarjeta de meta muestra el texto y el botón «Completar perfil» (prop nueva `onCompletarPerfil` desde App), y las barras siguen sin meta.
   - `metaAutomatica` (l. 250) es `null` sin perfil completo. `ModalMetaNutricion` no muestra «Automática según tu perfil: N kcal» si no la recibe; en su lugar dice «Completa tu perfil para la meta automática».
   - Agua: `calcularMetaAgua` y `resolverMetaAgua` (`utils/metaNutricional.js`) **no cambian**, porque el onboarding las usa con el borrador (`useAccionesMetas.js:70`). La condición va en los consumidores de la vista: en `NutricionView.jsx:1026` y en `TarjetaAgua.jsx:40`, sin perfil completo y sin meta propia, la meta es 2000 ml y desaparece «según tu perfil». `useAguaHoy` ya filtra. `metasMapaCalor.js:30` usa la misma regla (2000 ml sin perfil completo y sin meta propia).
9. **Gemini:** sin perfil completo se omite el bloque de perfil en dos sitios: `services/gemini.js:456-487` (Físico) y `construirContextoPerfilComida` (`gemini.js:926-939`, que usan la foto y el texto de la comida).
10. **Tests**: `__tests__/registrarYSaltar.test.js` con CA-1 a CA-6. Se ajustan los tests existentes de `boton-registrar`, `huecoBotonRegistrar` y el perfil por defecto, justificando cada cambio.
11. **Cierre**: `npm run gate`, revisión de código, `tasks.md`, MEMORY y TROUBLESHOOTING si aplica.
