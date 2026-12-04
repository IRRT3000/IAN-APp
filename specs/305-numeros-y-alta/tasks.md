# Tareas de la Spec 305
- [x] CA-1 IMC solo con estatura (redondeada, como se valida) y peso de hoy en rango (`useDerivadosOnboarding`); si no, «—», barra al mínimo y sin nota.
- [x] CA-2 En Android, con el teclado abierto no se pinta «Continuar»; el aviso de error del pie se sigue viendo (`OnboardingBienvenidaModal`). iOS y web sin oyente.
- [x] CA-3 Resumen con «— cm» fuera de rango; `onBlur` opcional en `CampoNumeroAlta` y `validarCampoMedidas` en `useAccionesOnboarding` (solo el campo dejado, solo con texto; los otros dos se validan con las referencias 170 cm y 70 kg para que el mensaje sea el del campo).
- [x] CA-4 Sin cambio de código: con el perfil de Ana (mujer, 165 cm, 2004, mantener, ligera, 3 días) 58 kg da 1940/116/248/54 y 57,6 kg da 1940/115/249/54. Ana anotó 57,6 kg entre las capturas 17 y 42 (scripts s11 y s40), así que el desvío era el peso nuevo, no otra ruta. «Tus metas», el medidor y el diálogo ya leen `metaVisible` (`resolverMetaParaMostrar`), el diálogo no reescala al abrir y solo redondea al guardar. El test lo fija.
- [x] CA-5 Calculadora de peso: el campo y el resultado con coma, placeholder «0,0», fórmula con coma; `normalizarInputPeso` sin tocar.
- [x] CA-6 «Falta» → «Sin anotar» en la fila del sueño (el lector lee el mismo texto).
- [x] CA-7 Línea «Caminar cuenta como medio entreno» (`testID` `linea-medio-entreno`, estilo `textoVentana`) si `diasEntrenados` no es entero.
- [x] CA-8 Contador `ContadorCaracteres` (ya existente, sin caja) desde 64/80 en «Nombre del plato»; el nombre en la lista de Nutrición (`NutricionView`, `descripcionComida`) con `numberOfLines={2}` y `ellipsizeMode="tail"`. Los recortes de `ModalComidaManual.jsx` :79 (nombre inicial) y :164 (nombre de la IA) se quedan: vienen de fuera y `maxLength` no los cubre. El contador del spec decía «38/40» como ejemplo; el límite real es 80.
- [x] Test `__tests__/spec305NumerosYAlta.test.js` y gate.

## Tests actualizados a propósito
- `__tests__/caracterizacionOnboarding.test.js` (snapshot «escena 4 - estatura y peso»): los tres `TextInput` del paso llevan `onBlur` (CA-3).
- `__tests__/spec217a221.test.js` (Spec 220) y `__tests__/spec198Checkin.test.js` (CA-1 y CA-2): `getByText('Falta')`/`queryByText('Falta')` → «Sin anotar» (CA-6).
