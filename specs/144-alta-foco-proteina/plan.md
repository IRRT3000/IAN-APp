# Plan — Spec 144

1. **Fecha que salta sola.** `CampoNumeroAlta` hoy limpia a dígitos y llama `onCambiar(número)`: se pierde la
   longitud («03» y «3» llegan como 3). Cambios:
   - `CampoNumeroAlta` gana dos props opcionales: `alCompletar()` (se llama cuando el texto limpio alcanza
     `maxLength` cifras y crece respecto al texto local previo, es decir, al escribir y no al borrar) y
     `alPegarFecha(dia, mes, anio)` con `aceptaFechaCompleta`. Con `aceptaFechaCompleta`, el `TextInput` recibe
     `maxLength` 8 (el prop `maxLength={2}` del paso no cambia, así el snapshot de `caracterizacionOnboarding` no se
     toca salvo lo que salga del `TextInput`; si cambia, se actualiza en este commit y se dice). Si el texto limpio tiene
     8 cifras, se reparte desde el TEXTO (`dd`, `mm`, `aaaa`, con ceros a la izquierda) y se llama `alPegarFecha`; si
     no, se recorta a `maxLength` (2) con `setTexto(recortado)` dentro del componente y se sigue como hoy.
   - `renderPasoNacimiento.js`: el día lleva `aceptaFechaCompleta`, `alPegarFecha` (pone día, mes y año con
     `cambiarCampo` y enfoca el año) y `alCompletar` → `refsCampos.current.mesNac?.focus()`; el mes, `alCompletar` →
     `refsCampos.current.anioNac?.focus()`. Necesita `refsCampos` en el ctx. Fechas imposibles (45/13) no se corrigen:
     las valida «Continuar» como hoy.
2. **Año medio:** `EDAD_REFERENCIA` (`useAccionesOnboarding.js:26`) pasa de 30 a 40. Solo se usa en
   `anioReferenciaNac` (comprobado con grep). Efecto lateral aceptado: con el año vacío y febrero, el «+» del día
   topa en 28 (1986 no es bisiesto) en vez de 29.
3. **Foco** (solo web): nuevo `utils/anilloFocoWeb.js` con `cssAnilloFoco(grosor)` y un hook `useAnilloFocoWeb()`
   llamado una vez en `App.js`. Crea o actualiza `<style id="ixn-anillo-foco">` en `document.head` con
   `:focus-visible { outline: <grosor>px solid <TOKENS.colors.accentWhite>; outline-offset: 2px; }`, con grosor 3
   cuando `useTamanoTexto()` (`utils/estadoPantalla.js`) es `muy_grande` y 2 si no. La regla lleva `!important`,
   porque RNW pone `outline-style: none` en línea en `TextInput` y `Pressable`. En `public/index.html` la regla de los
   títulos pasa a `h1:focus, h1:focus-visible, … { outline: none !important; }` para que siga ganando. El efecto
   limpia el `<style>` al desmontar. En nativo no hace nada. `App.js` está en la raíz del repo.
4. **Proteína** (`utils/metaNutricional.js`):
   - `export const EDAD_PRUDENTE = 60; export const PROTEINA_PRUDENTE_G_KG = 1.2;`
   - `repartoMacros({ …, prudente = false })`: si `prudente` y la preferencia es `'auto'` o falta (perfil viejo, hoy
     2,0 g/kg de legado), usa 1,2 g/kg; una preferencia explícita (`normal`, `alta`, `muy_alta`) se respeta. Cambio
     aceptado: un perfil viejo de 60+ sedentario con meta automática baja a 1,2 g/kg.
   - `proteinaPrudente(perfil, fecha)`: `edad >= 60 && perfil.nivelActividad === 'sedentaria'` (sin
     `nivelActividad`, no). `consultarMedico(perfil, fecha)`: `edad >= 60`, y false si el perfil no tiene
     `fechaNacimiento` válida (no usar la edad por defecto de `PERFIL_USUARIO_BASE`).
   - `detalleMetaNutricional` pasa `prudente` y devuelve también `consultarMedico`.
   - `utils/gastoAdaptativo.js:119` pasa `prudente: proteinaPrudente(perfil, fechaReferencia)` (la que ya recibe).
5. **Nota «Consúltalo con tu médico»** (depende solo de la edad; sale también con meta propia):
   - Alta: `useAccionesMetas.js:~72` expone `consultarMedico` desde `detalleMeta`; en `renderPasosMeta.js:~304-316`,
     junto a la cifra de proteína del resumen, una línea con estilo `metaNota`.
   - Nutrición: `NutricionView.jsx:~870-891` (anillos por macro) y `ModalMetaNutricion.jsx:~210-213` calculan
     `consultarMedico(perfilUsuario)` directamente. En Nutrición va una línea de texto secundario bajo los anillos de
     macros, fuera de la celda accesible de cada macro; en el modal, tras el texto «Automática según tu perfil…».
6. **Pruebas** `__tests__/spec144AltaFocoProteina.test.js`: CA-5 a CA-9 con funciones puras y fecha fija,
   `gastoAdaptativo` con perfil prudente, render del paso de nacimiento (CA-1 a CA-3) y del CSS de foco (CA-4) con
   `Platform.OS = 'web'` y un `document` simulado. CA-8 con fecha fija. Casos: perfil sin
   `nivelActividad`, sin `fechaNacimiento`, sin `preferenciaProteina`. Día/mes con ceros («01031963»), borrar no
   salta. Revisar `spec123Onboarding.test.js:25`, `onboardingTecleable.test.js:240` y `spec123Inicio.test.js:110`
   por si afirman gramos de proteína de un perfil de 60+, y el snapshot `caracterizacionOnboarding`.

**Notas de la re-revisión (aprobado):** `alCompletar` compara con el texto local previo (no con `valor`) y usa la
longitud del prop `maxLength` (2), no el 8 del `TextInput`. CA-4 se verifica con un botón y con un título.
