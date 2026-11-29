# Spec 095 — Onboarding más corto y tecleable

Origen: pruebas con usuarios (2026-11-29). La bienvenida promete «seis preguntas» y el alta tiene 11 o 12 pasos. Todo se ajusta con + y −: llegar a 1958 cuesta 52 toques. El alta arranca con los datos de un chico de 16 años (Hombre, 26/11/2010, 182 cm, 74 kg) que nadie ha elegido. No se pregunta el peso objetivo. La bienvenida no menciona estudio, sueño ni ánimo. En la web, el foco vuelve al inicio de la página tras «Empezar» y al acabar. Decisiones de ian: campos tecleables, número real de pasos, peso objetivo opcional y nada elegido por defecto.

## 1. Objetivo
Que el alta diga cuánto dura, se rellene con el teclado y no invente ningún dato. Lo que no se responde no se guarda.

## 2. Requisitos
- **RF-1. Número real de pasos:** la bienvenida dice «Son 11 preguntas, 12 si quieres ganar músculo o perder grasa. Unos 2 minutos, y las de metas puedes saltarlas.».
  - Los números salen de `pasosDelFlujo`, sin objetivo con ritmo y con «Volumen».
  - Desaparece cualquier «seis preguntas» o «6 preguntas».
- **RF-2. Bienvenida completa:** se añade un cuarto pilar, «Estudio, sueño y ánimo», con el texto «Apunta tus hábitos del día y míralos en tu mapa de calor.».
- **RF-3. Campos tecleables:** día, mes y año de nacimiento; día, mes y año de inicio de entreno; estatura; peso; y peso objetivo.
  - Teclado `number-pad` en los enteros y `decimal-pad` en los pesos. El peso acepta coma o punto con `limpiarDecimal` (Spec 092) y 1 decimal.
  - Los botones + y − se quedan como apoyo. Con el campo vacío, el primer toque parte de una referencia: año actual − 30 para el nacimiento, hoy para el inicio de entreno, 170 cm y 70 kg.
  - Escribir no corrige en silencio: lo que esté fuera de rango se avisa al pulsar «Continuar».
- **RF-4. Validación clara:** al pulsar «Continuar» con un dato vacío o fuera de rango no se avanza.
  - El mensaje dice qué campo falla y cuál es su rango, por ejemplo «Abril tiene 30 días.» o «La estatura va de 120 a 230 cm.».
  - Se anuncia una vez con `anunciarError`.
  - El campo culpable lleva `aria-invalid`, que se quita al escribir.
  - Rangos:
    - año de nacimiento: del actual − 100 al actual − 10, y la edad real entre 10 y 100 (se valida aparte);
    - día: según el mes y si el año es bisiesto;
    - mes: de 1 a 12;
    - inicio de entreno: no puede ser futuro, ni anterior a 1950, ni anterior al año de nacimiento + 5;
    - estatura: de 120 a 230 cm, entera;
    - peso: de 30 a 250 kg;
    - peso objetivo: de 20 a 400 kg.
- **RF-5. Sin valores por defecto:** si `perfilInicial?.onboardingCompletado !== true`, el sexo y el objetivo empiezan sin elegir y los campos de RF-3 vacíos.
  - Edad, IMC, línea de tiempo y tarjeta del objetivo muestran «--» o «—».
  - No se avanza sin responder: «Elige tu sexo…» y «Elige tu objetivo para calcular tu meta.».
  - El nombre sigue siendo opcional.
  - Con un perfil completo (edición o «Recalcular»), los valores guardados se cargan como hoy.
  - Esto cubre «Completar perfil» de la Spec 093.
- **RF-6. Peso objetivo opcional:** campo «Peso objetivo (opcional)» en el paso «Estatura y peso», solo en el alta completa.
  - Si es válido, se guarda con `guardarPesoObjetivo` (Spec 081) al guardar el perfil.
  - Si está vacío, no se llama y no se borra una meta anterior.
  - Si el guardado falla, sale el error de guardado del perfil y no se avanza.
- **RF-7. Foco en el título (web):** al cambiar de escena, el foco va al título del paso nuevo. Los títulos llevan `accessibilityRole="header"`. Al abrir el modal, lo enfoca `ModalAccesible`.

## 3. Fuera de alcance
- Fusionar pasos.
- Las preguntas de metas conservan sus valores por defecto (ya se pueden saltar).
- El foco en el móvil: se mantiene el anuncio «Paso N de M».
- Lo que muestra el resto de la app sin perfil (Spec 093).
- Editar el peso objetivo desde la edición del perfil (ya se hace en Físico).

## 4. Criterios de Aceptación
- **CA-1:** La bienvenida muestra «11 preguntas», «12» y «Estudio, sueño y ánimo», y los números salen de `pasosDelFlujo`. Un test con `fs` no encuentra `/seis preguntas|6 preguntas/i` en el onboarding.
- **CA-2:** Sin `perfilInicial` y con `{ ...PERFIL_USUARIO_BASE, onboardingSaltado: true }`:
  - ningún radio de sexo ni de objetivo tiene `aria-checked` en true;
  - los campos de nacimiento, medidas e inicio tienen `value` «»;
  - no aparecen «182», «74», «2010» ni «26/11», y la edad se ve «-- AÑOS».
- **CA-3:** En cada paso (sexo, nacimiento, medidas, experiencia y objetivo), «Continuar» sin responder:
  - muestra su mensaje;
  - sigue en el mismo «PASO N / 11»;
  - llama una vez a `anunciarError`;
  - no guarda el perfil.
  En nacimiento, «Año de nacimiento» queda con `aria-invalid`.
- **CA-4:** Al escribir año «1958», mes «3», día «14», estatura «168» y peso «82,5», se guarda `fechaNacimiento: '1958-03-14'`, `alturaCm: 168` y `pesoKgBase: 82.5`.
  - El año usa `number-pad` y el peso `decimal-pad`.
  - «Aumentar año» con 1958 da 1959. Con el año vacío, da el año actual − 30.
- **CA-5:** Tests unitarios de `utils/validacionAlta.js`:
  - 31/04 y 29/02/2023 dan error; 29/02/2024 vale;
  - año 1900 o año actual − 9 dan error;
  - una fecha de inicio de mañana da error;
  - estatura «300» y peso «29,9» dan error;
  - un campo vacío da «Escribe…»;
  - peso objetivo vacío vale y «500» da error.
  Un test de UI comprueba que `aria-invalid` se quita al escribir.
- **CA-6:** Peso objetivo:
  - «70» llama una vez a `guardarPesoObjetivo(70)`; vacío no la llama;
  - «500» no deja avanzar;
  - si falla, sale el error y no se avanza;
  - en `modoEdicion` el campo no existe.
- **CA-7:** Con un perfil completo en `modoEdicion`, los campos muestran sus valores (165, «60,5», 1995).
- **CA-8:** Todos los títulos se encuentran con `getByRole('header')`. Test de `useFocoTituloPaso`:
  - no enfoca en el primer render;
  - enfoca una vez al cambiar de escena;
  - no enfoca nunca con `esWeb: false`.
- **CA-9:** `npm run gate` en verde; snapshots que cambien, justificados.
