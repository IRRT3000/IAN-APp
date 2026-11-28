# Plan — Spec 050

## Escenas
Hoy: 0 bienvenida, 1–4 pasos, 5 celebración (números repartidos por `OnboardingBienvenidaModal.jsx`, `useEstadoOnboarding.js`, `useAccionesOnboarding.js`, `renderCabeceraWizard.js` y los renders).
Nuevo: 0 bienvenida, 1–6 pasos, 7 celebración. Se crean constantes en `onboarding/base.js` — `ESCENA_BIENVENIDA = 0`, `PRIMER_PASO = 1`, `ULTIMO_PASO = 6`, `TOTAL_PASOS = 6`, `ESCENA_CELEBRACION = 7` — y se sustituyen todos los números mágicos de escena por ellas.

## Archivos
- **`renderPaso1Identidad.js`** se parte en tres renders: `renderPasoNombre` (bloque del nombre), `renderPasoSexo` (tarjetas de sexo y banner «PARA TU META DE CALORÍAS») y `renderPasoNacimiento` (selector de fecha y edad en vivo). Cada uno con su `stepKicker`/`stepTitle`/`stepSubtitle` propios (RF-1). Los bloques animados (`bloque1/2/3AnimStyle`) se reutilizan.
- **`renderPaso2Antropometria.js`**, **`renderPaso3Antiguedad.js`**, **`renderPaso4Objetivo.js`**: pasan a las escenas 4, 5 y 6 (sin cambios de contenido).
- **`OnboardingBienvenidaModal.jsx`**: el `switch` de render y `onRequestClose` usan las constantes; el CTA dice «Continuar» hasta el paso 6 y «Guardar perfil»/«Guardar cambios» en el 6; icono `cpu` solo en el 6.
- **`useAccionesOnboarding.js`**: validación del sexo en el paso 2, de la edad en el 3 y de la fecha de inicio en el 5; avanzar 1→6 y guardar en el 6; retroceder igual que hoy con las constantes; nueva acción `saltarOnboarding()` (vibración ligera, `Keyboard.dismiss()`, `onCerrar()`), sin guardar.
- **`useEstadoOnboarding.js`**: progreso de 6 segmentos (añadir `prog5SV`, `prog6SV` o generalizar a un array); la animación de entrada por escena y la celebración con las constantes.
- **`useEstilosAnimadosOnboarding.js`**: `seg5Style`, `seg6Style` si se mantienen los estilos por segmento.
- **`renderCabeceraWizard.js`**: «PASO N / 6» con etiqueta accesible «Paso N de 6»; 6 segmentos; en el alta, a la derecha, el enlace «Saltar» (rol button, etiqueta «Saltar por ahora»).
- **`renderEscenaHero.js`**: enlace «Saltar por ahora» bajo «Empezar» (solo alta).
- **`ctxRender`**: añadir lo nuevo al `Object.assign` (test `contextoRender`).
- **Tests**: `caracterizacionOnboarding.test.js` (recorrido de 6 pasos y snapshots regenerados, el del perfil guardado debe quedar igual), `hooksExtraidos.test.js` (validaciones por escena con los números nuevos) y nuevo `__tests__/onboardingV3.test.js` (CA-2, CA-3).

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS, Sonnet)
- **BLOQUEANTE resuelto:** `useDerivadosOnboarding.js:36` (pulso de la edad, `escena !== 1`) pasa a la escena de nacimiento (3) y `:59` (IMC y métrica, `escena !== 2`) a la de medidas (4).
- Números de escena a sustituir por constantes (lista completa): `OnboardingBienvenidaModal.jsx:48, 62, 66, 70, 83, 96-99, 128, 137`; `useEstadoOnboarding.js:29, 220, 254, 283-287, 291`; `useAccionesOnboarding.js:144, 156, 175-189, 222, 233-246`; `renderCabeceraWizard.js:17, 39` (nuevo formato «PASO N / 6»); `useDerivadosOnboarding.js:36, 59`.
- El banner de `errorValidacion` sigue en el modal (vale para cualquier paso); el `setErrorValidacion('')` al escribir el nombre queda en `renderPasoNombre`.
- Progreso: se añaden `prog5SV`/`prog6SV` y `seg5Style`/`seg6Style` (mismo patrón que los cuatro actuales), actualizando de una vez las dependencias de `useEstilosAnimadosOnboarding` y el `Object.assign(ctxRender)`.
- `hooksExtraidos.test.js`: los casos de validación pasan a 2 (sexo), 3 (edad), 5 (fecha de inicio) y 4 (sin reglas), más un caso para la 1 (nombre, sin reglas).
- Sexo y nacimiento usan `bloque1` (y `bloque2` para el banner o la edad en vivo); el resto de bloques en 0 es inocuo.
- «Saltar» usa el `onCerrar` existente de `App.js` (cierra sin guardar); no hace falta tocar `App.js`.

## Decisiones
- Estatura y peso quedan juntos: es una sola pregunta («tus medidas») y el IMC necesita los dos.
- Saltar no guarda nada ni marca nada: la Spec 049 ya hace que la app trate el perfil por defecto como incompleto.

## Riesgos
- Muchos números de escena repartidos: se buscan todos con `grep -n "escena"` y se sustituyen por constantes; los tests de caracterización y `hooksExtraidos` vigilan el recorrido.
- Los snapshots de escena cambian de estructura (a propósito); el del perfil enviado no debe cambiar.
