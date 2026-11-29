# Plan — Spec 095

1. **`utils/validacionAlta.js`** (nuevo, puro, no importa `onboarding/base`)
   - `validarFechaAlta({ dia, mes, anio }, { anioMin, anioMax, hoyISO, nombre })` devuelve `{ errores, mensaje }`.
     - Orden de los avisos: vacío, mes, año y día del mes, este último con `new Date(anio, mes, 0).getDate()` (fecha local).
     - Una fecha futura se rechaza.
     - Los nombres de los meses salen de `NOMBRES_MESES_COMPLETOS` (`utils/dateUtilsLocal.js:11`).
   - `validarMedidasAlta({ estaturaCm, pesoKg, pesoObjetivoKg })`: estatura entera de 120 a 230 cm, peso de 30 a 250 kg y peso objetivo `null` o válido según `esPesoObjetivoValido`.
   - Las fechas se arman con `padStart`. Nunca `toISOString` ni `new Date('YYYY-MM-DD')`.

2. **`components/onboarding/CampoNumeroAlta.jsx`** (nuevo)
   - Guarda el texto en local. Al escribir aplica `limpiarDecimal` y emite `numeroEstricto` (o `null`).
   - Se sincroniza cuando el valor cambia desde fuera y difiere del texto, así que «82,» no se pisa mientras se escribe.
   - Lleva `accessibilityLabel`, `keyboardType` según `decimales`, `aria-invalid` y el placeholder «—».
   - Mantiene los botones +/− con las etiquetas actuales («Aumentar año», «Ajustar peso +0.5 kg»…) y un área táctil de al menos 44 pt.
   - Estilos en `estilosParte3.js` con la escala de 4 pt.

3. **Estado** (`onboarding/useEstadoOnboarding.js`)
   - l. 39-57: sexo, fechas, estatura, peso y objetivo empiezan en `null`. Se añaden `pesoObjetivoKg` y `erroresCampos`.
   - l. 178-240: sin `onboardingCompletado === true` no se carga nada del perfil por defecto (nombre «»). Los datos de metas (l. 242-249) no cambian.
   - l. 406 `transicionarAEscena`: limpia `erroresCampos`.

4. **Derivados** (`onboarding/useDerivadosOnboarding.js`)
   - l. 20-32: la fecha de nacimiento y la edad pasan a `null` si falta un dato, sin recortar el día en silencio.
   - l. 45-56: IMC `null`.
   - l. 72: `minAnioInicioPermitido` usa `anioNac ?? anioActual - 90`.
   - l. 95-134: inicio de entreno y su resumen aceptan `null`.
   - l. 159-163: `datosObjetivoActivo` vale `null` sin objetivo.

5. **Acciones** (`onboarding/useAccionesOnboarding.js`; `saltarOnboarding`, l. 306-314, no se toca porque es de la 093)
   - l. 23-131: los ajustes +/− parten de `valor ?? referencia`. Se añaden `cambiarCampo(clave, valor)` y `setPesoObjetivoKg`.
   - l. 143-174 `validarPasoActual`: usa `validarFechaAlta` o `validarMedidasAlta` según el paso y comprueba el objetivo. Si falla: `setErrorValidacion`, `setErroresCampos` y `anunciarError`.
   - l. 188-214 `guardarPerfilBase`: si hay peso objetivo y estamos en el alta completa, hace `await guardarPesoObjetivo(...)`. Un fallo se ve en `conCandado`.
   - l. 322-323: `pesoInicialKg?.toFixed`.

6. **Renders** (el ctx del modal, `OnboardingBienvenidaModal.jsx:77`, suma `cambiarCampo`, `erroresCampos`, `pesoObjetivoKg`, `setPesoObjetivoKg`, `refTituloPaso` y `mostrarPesoObjetivo`)
   - `renderPasoNacimiento.js:31-110`: tres `CampoNumeroAlta`, y «--/--/----» mientras no hay fecha.
   - `renderPaso2Antropometria.js:23-117`: estatura y peso, más el peso objetivo opcional; muestra «—» cuando el valor es `null`.
   - `renderPaso3Antiguedad.js:63-155`: igual.
   - `renderPaso4Objetivo.js:110-124`: el banner solo aparece si hay objetivo.
   - `renderEscenaHero.js:41-48` y `base.js:24, 97-116`: `textoDuracionAlta()` y el cuarto pilar `moon`, que reusa `heroPilar3AnimStyle`.

7. **Foco** (`onboarding/useFocoTituloPaso.js`, nuevo)
   - Si estaba visible y la escena cambia, en la web enfoca el título del paso, como hace `enfocarDialogo` en `ModalAccesible.jsx:25-33`.
   - Los títulos llevan `ref` y `accessibilityRole="header"`:
     - `renderPasoNombre.js:19`, `renderPasoSexo.js:20`, `renderPasoNacimiento.js:19`;
     - `renderPaso2Antropometria.js:18`, `renderPaso3Antiguedad.js:20`, `renderPaso4Objetivo.js:20`;
     - `renderPasosMeta.js:52`, `renderEscenaHero.js:40`, `renderEscenaCelebracion.js:71`.

8. **Tests**
   - Nuevos:
     - `__tests__/onboardingTecleable.test.js`: CA-1 a CA-4, CA-6 y CA-8 de UI.
     - `__tests__/validacionAlta.test.js`: CA-5.
     - `__tests__/useFocoTituloPaso.test.js`.
   - Ajustes justificados:
     - `onboardingV3.test.js:67-99`;
     - los recorridos de `onboardingMetas.test.js` y `caracterizacionOnboarding.test.js`, con un ayudante `rellenarPerfil()`;
     - `hooksExtraidos.test.js:30-75`;
     - el snapshot de `caracterizacionOnboarding`.

9. **Cierre**
   - `npm run gate`, `tasks.md` y revisión de código.
   - En MEMORY, quitar «confirmar 2010-11-26».
   - En TROUBLESHOOTING, anotar si el foco da problemas en react-native-web.

## Ajustes tras la revisión (v2)
- **B1, valores crudos:** `validarPasoActual` y `guardarPerfilBase` usan los valores crudos (`anioNac`, `mesNac`, `diaNac`, `anioInicio`, `mesInicio`, `diaInicio`). Los `*Seguro` quedan solo para acotar los +/−. `fechaInicioEntrenoEfectiva` y `fechaNacimientoYYYYMMDD` se arman con los crudos y valen `null` si falta alguno.
  - **Regla única del inicio de entreno:**
    - no puede ser futuro;
    - no puede ser anterior a 1950;
    - no puede ser anterior al año de nacimiento + 5, con el mensaje «El inicio de entreno debe ser al menos 5 años después de nacer.».
  - Los +/− usan esos mismos límites.
- **M1, orden de guardado:** primero `guardarPesoObjetivo` (si lo hay) y después `guardarPerfilCompletoUsuario` y `onPerfilActualizado`. Si el peso objetivo falla, sale «No se pudo guardar el peso objetivo. Inténtalo de nuevo o déjalo vacío.» y no se guarda nada.
- **M2, celebración:** `renderEscenaCelebracion.js:21-22` y `handleFinalizarCelebracion` (l. 322-323) toleran `null` (`?.toFixed`, «—»).
- **M3, foco:**
  - Se comprueba en la web exportada que `accessibilityRole="header"` emite `role="heading"`. Si no lo emite, se añade `role="heading"` y `aria-level` explícitos.
  - `useFocoTituloPaso` pone `tabindex="-1"` antes de `focus({ preventScroll: true })`.
  - Llevan `ref` el hero, el nombre, cada escena de metas (el `Encabezado` de `renderPasosMeta.js`, también el del resumen) y la celebración.
- **M4, edad:**
  - El año va del actual − 100 al actual − 10.
  - La edad real se valida aparte, entre 10 y 100, con el mensaje «Debes tener entre 10 y 100 años.». Así quien nació el 31/12 del año actual − 10 recibe el mensaje de edad.
- **M5, referencias de +/− con el campo vacío:** día 1, mes 1, año actual − 30, inicio de entreno hoy, 170 cm y 70 kg. Tests de +/− con valor `null` en los topes.
- **M6, `aria-invalid`:** lo lleva cada campo con error (día, mes, año, estatura, peso, peso objetivo y los tres del inicio). En la web, el foco va al primer campo inválido. El mensaje se anuncia solo con `anunciarError`, sin región viva.
- **M8:** los campos nuevos también entran en los destructurings del hook (`OnboardingBienvenidaModal.jsx:41-46`) y en el ctx (l. 77).
- **M9:** se verifica que `PESO_MINIMO_VALIDO` y `PESO_MAXIMO_VALIDO` (`preferenciaPesoObjetivo.js`) sean 20 y 400. Si no lo son, el rango de RF-4 usa esas constantes.
