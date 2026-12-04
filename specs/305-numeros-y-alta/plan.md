# Plan de la Spec 305

Una parte. Archivos de más de 500 líneas: grep y rangos.
1. **CA-1** `onboarding/useDerivadosOnboarding.js` (IMC, ~línea 56) y `renderPaso2Antropometria.js` (~177-187): calcular `imcValido` con los mismos rangos que valida el alta (buscar con grep en `useEstadoOnboarding.js` o `validacion*`) y sin `erroresCampos` de estatura ni peso. Si no es válido: valor «—», barra en 0, sin clasificación.
2. **CA-2** `OnboardingBienvenidaModal.jsx` (~134-204, ya usa `Keyboard` y `KeyboardAvoidingView`): escuchar `keyboardDidShow`/`keyboardDidHide` solo en Android y no pintar el pie con «Continuar» mientras el teclado esté abierto. Quitar los listeners al desmontar.
3. **CA-3** `renderPaso2Antropometria.js` y el estado de `estaturaCm`: el resumen usa el formato con un decimal y coma cuando el valor no es entero (`conUnDecimal` o equivalente existente). Validar el rango en `onBlur` del campo con la misma función de `Continuar`.
4. **CA-4** `utils/metaNutricional.js` (`repartoMacros`, ~205) y los tres lugares que leen la meta (grep `Tus metas`, el medidor de `NutricionView` y `ModalMetaNutricion`): que todos usen los gramos redondeados de una sola función; quitar cálculos o redondeos paralelos.
5. **CA-5** `CalculadoraPesoModal.jsx`: mostrar con coma y aceptar coma o punto al teclear (reusar el parser de decimales que ya usa la app; grep `replace(',', '.')`).
6. **CA-6** `inicio/TarjetaCheckin.jsx` (~144-145): «Falta» → «Sin anotar» en el texto visible y el accesible.
7. **CA-7** `EntrenamientosView.jsx` (~1196) y `utils/motivacionEntrenos.js`: si `motivacion.semana.hechos` (o el campo equivalente) no es entero, pintar una línea `textSecondary` con «Caminar cuenta como medio entreno».
8. **CA-8** Campo de nombre en «Anotar comida» manual (grep `maxLength` en `ModalAnalisisComida.jsx`, `HojaBuscarPlato.jsx` y donde se guarda el nombre recortado): `maxLength` en el campo, contador visible desde el 80 % del límite, quitar el recorte silencioso al guardar si ya lo impide el campo; en la lista de comidas `numberOfLines={2}`.
9. Test nuevo y gate.
