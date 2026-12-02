# Plan · Spec 181 (v2, tras la revisión del plan)

Idea clave: el borrador **no** se aplica al abrir (así no compite con el efecto de reinicio de `useEstadoOnboarding`). Al abrir solo se lee para saber si hay uno; se aplica cuando la persona pulsa «Seguir donde lo dejé».

1. `src/services/borradorAlta.js` (nuevo)
   - `CLAVE_BORRADOR_ALTA = '@fitness_tracker_borrador_alta_v1'` (la cubre «Borrar todos los datos» por prefijo; el respaldo no la exporta porque no está en su lista: se comprueba con un test).
   - Lista cerrada de campos: `escena, nombre, sexo, anioNac, mesNac, diaNac, estaturaCm, pesoInicialKg, pesoObjetivoKg, anioInicio, mesInicio, diaInicio, objetivo, sinEntreno, diasEntrenoSemana, diasElegidos, preferenciaProteina`. Números como números; nada de fechas ISO.
   - `limpiarBorradorAlta(crudo)` (pura): devuelve el objeto saneado o `null` (escena entero 1–6; nombre texto ≤ 40; sexo y objetivo de sus listas válidas o `null`; números finitos o `null`; booleanos estrictos).
   - `cargarBorradorAlta()`, `guardarBorradorAlta(datos)`, `borrarBorradorAlta()`: nunca lanzan y van en una cadena de promesas, para que un guardado en vuelo no reaparezca tras un borrado.
2. `src/utils/reanudarAlta.js` (nuevo, pura): `pasoParaReanudar(b, { anioActual, hoyISO, mostrarPesoObjetivo })` (con `hoyISO` de `obtenerFechaLocal`) devuelve el primer paso entre Sexo y Experiencia que no pase la validación de siempre (`validarFechaAlta`, `validarEdadAlta`, `validarMedidasAlta`, mismos límites que el alta) y, si todos pasan, `b.escena`. Así ningún dato sin validar llega a `guardarPerfilBase`: desde el paso de reanudación se vuelve a avanzar con «Continuar», que valida.
3. `src/components/onboarding/useBorradorAlta.js` (nuevo): recibe `activo`, `escena`, los valores y sus setters.
   - Lee el borrador cada vez que se abre (`activo`) y guarda `hayBorrador` (con flag `cancelado`).
   - Mientras `activo` y `escena` está entre Nombre y Objetivo, guarda con 400 ms de espera. Solo al desmontar se hace el guardado pendiente (no al salir del rango).
   - Tras `borrar()` no se guarda nada (ni pendiente, ni flush al desmontar) hasta la próxima apertura (`activo` pasa a false y vuelve a true).
   - `reanudar()`: carga, aplica los campos con sus setters (con «No entreno»: `sinEntreno`, días 0, sin elegidos, proteína auto) y devuelve el paso de `pasoParaReanudar`, o `null`.
   - `borrar()`: cancela el temporizador, descarta el pendiente, marca `borrado` y llama a `borrarBorradorAlta()`; `hayBorrador` a false.
4. `OnboardingBienvenidaModal.jsx`: `activo = visible && !modoEdicion && modo === 'completo' && perfilInicial?.onboardingCompletado !== true`; pasa `hayBorrador`, `reanudar` y `borrar` a `useAccionesOnboarding` y `hayBorrador` al contexto del hero.
5. `useAccionesOnboarding.js` (cambios de una o dos líneas cada uno):
   - `handleAvanzarPaso` en la Bienvenida: con `hayBorrador`, `await reanudar()` y `irA(paso ?? flujo[0], 1)`. Como `flujo` aún no ve el `sinEntreno` restaurado, el paso de reanudación es siempre 1–6 y está en ambos flujos.
   - Tras `guardarPerfilBase()` con éxito: `borrar()` (imperativo, no depende de `activo`).
   - `saltarOnboarding`: `borrar()` (quien salta no quiere el borrador).
6. `renderEscenaHero.js`: con `hayBorrador`, el texto y la etiqueta dicen «Seguir donde lo dejé».
7. Al restaurar «No entreno», `areasPreviasRef` y `diasPreviosRef` quedan en `null`: deshacer «No entreno» vuelve a todas las áreas y a los días por defecto. Se acepta y se anota en `tasks.md`.
8. Tests `__tests__/spec181BorradorAlta.test.js`: `limpiarBorradorAlta` (válido, roto, fuera de rango); `pasoParaReanudar` (medidas fuera de rango → paso Medidas); servicio en cadena (guardar y borrar seguidos → no queda); respaldo sin la clave; modal: escribir nombre y elegir sexo, desmontar, montar → «Seguir donde lo dejé» lleva a Nacimiento con el nombre; pasar Objetivo y esperar más de 400 ms → clave ausente; «Saltar» y desmontar → clave ausente; «No entreno» → reanudar → sin pasos Días ni Proteína.
