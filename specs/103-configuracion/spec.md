# Spec 103 — Configuración: texto, animaciones, borrar todo y Gemini plegado

Origen: pruebas con 7 perfiles (2026-11-29), hallazgo 17 del resumen (adulto mayor H4 y H6, accesibilidad 12 y 14, QA de límites 15, adulto mayor H7). Configuración solo tiene Perfil, Sonido, Vibraciones, Recordatorios (no en la web), Respaldo y Clave de Gemini:
- No hay tamaño de texto. En Inicio hay 55 textos de 11 px y la app solo sigue la letra del sistema (con tope de 1,4×). En la web no hay forma de agrandarla.
- No hay «Quitar animaciones». Con «reducir movimiento» del sistema, la hoja «Registrar» se desliza igual, porque las hojas usan la animación del `Modal` (`animationType`), que no pasa por Reanimated.
- Para empezar de cero hay que restaurar un respaldo vacío o limpiar el navegador.
- La sección de Gemini ocupa media pantalla aunque no se use la IA.
- Escape no cierra Configuración, y las demás hojas sí.
- Quien eligió «Empecé hoy» en el onboarding ve en Configuración «Experiencia entrenando: Recién iniciado» y en Físico «ENTRENANDO Hoy», aunque nunca entrenó.

Decisión de la noche (plan del 28-29/11, punto 12): tamaño de texto, «Quitar animaciones» y «Borrar todos los datos» con doble confirmación, y la sección de Gemini plegada.

## 1. Objetivo
Que cada persona ajuste la letra y el movimiento a su gusto, que pueda borrarlo todo sin trucos y sin riesgo de hacerlo sin querer, y que Configuración muestre primero lo que usa todo el mundo.

## 2. Requisitos
- **RF-1. Sección «Pantalla»:** va después de «Perfil» y antes de «Sonido». Tiene dos controles.
- **RF-2. Tamaño de texto:**
  - Tres chips de radio en un `radiogroup` con nombre «Tamaño de texto»: «Normal» (marcado por defecto), «Grande» y «Más grande». Usan `aria-checked`.
  - Factores de la app: 1, 1,15 y 1,3.
  - Se aplica en vivo a todo el texto de la app, que ya pasa por `components/base/Texto` (`Text` y `TextInput`), en nativo y en la web. Se escalan `fontSize` y `lineHeight`.
  - **Respeta los topes:** el tope de cada texto es su `maxFontSizeMultiplier`, o `TOKENS.escalaTexto.max` (1,4) si no lo trae. El factor de la app nunca pasa de ese tope. La letra del sistema se limita para que la suma de los dos tampoco lo pase. Un texto con `maxFontSizeMultiplier={1}` (la tarjeta de compartir) no cambia nunca. Un valor que no sea un número positivo se trata como `TOKENS.escalaTexto.max`.
  - Con «Normal», el estilo que llega al componente nativo es idéntico al de hoy, así los snapshots no cambian.
  - Bajo los chips, una línea de ejemplo en tamaño `body` que cambia al elegir: «Así se verá el texto.»
- **RF-3. Quitar animaciones:**
  - Un interruptor «Quitar animaciones» (rol `switch`, `aria-checked`) con la descripción «Sin deslizamientos ni efectos al abrir, guardar o cambiar de pantalla.»
  - Apagado por defecto.
  - Encendido, la app se comporta igual que con «reducir movimiento» del sistema: `usePreferenciaMovimiento()` devuelve `reducir: true`. Así se aplica a todo lo que ya lo usa: `ConfigMovimientoReducido` (todas las animaciones de Reanimated), anillos, barras, contadores, `Pulsable`, la confirmación, el aviso de deshacer, la barra de pestañas y el onboarding.
  - Si el sistema ya pide reducir el movimiento, el interruptor queda como lo dejó la persona, y debajo se lee «Tu teléfono ya pide menos movimiento, así que las animaciones están quitadas.» (en la web, «Tu navegador…»).
  - **Hojas y modales:** con `reducir`, `ModalAccesible` cambia el `animationType` a `'none'`. Esto también arregla que la hoja «Registrar» se deslizara con «reducir movimiento» del sistema.
  - **Hápticos y sonidos** no cambian: tienen sus propios interruptores («Vibraciones» y «Sonidos de la interfaz»).
- **RF-4. Guardado de las dos preferencias:** viven en `@fitness_tracker_preferencias_v1` como `tamanoTexto` (`'normal'`, `'grande'` o `'muy_grande'`; cualquier otro valor es `'normal'`) y `quitarAnimaciones` (booleano; ausente es `false`). Se escriben conservando el resto de preferencias. Se cargan al arrancar la app, junto a sonidos y vibraciones. Viajan en el respaldo sin clave nueva y se vuelven a cargar después de restaurar. Si falla la escritura, el cambio sigue aplicado en la sesión y no se avisa (igual que los sonidos).
- **RF-5. Clave de Gemini plegada:**
  - La sección se cierra por defecto en cada apertura de Configuración.
  - Su cabecera es un botón con `aria-expanded`, título «Clave de Gemini», el resumen «Análisis de fotos y consejos con IA» y el estado «Sin clave» o «Clave guardada». Lleva un chevron que gira.
  - Desplegada, muestra lo mismo que hoy. Plegada, no monta nada de dentro, tampoco el campo de la clave.
  - Si Configuración se abre desde «Ir a Configuración» de Nutrición (Spec 102), la sección empieza desplegada y la lista se desplaza hasta ella.
  - Va después de «Respaldo».
- **RF-6. Borrar todos los datos:**
  - Sección «Datos», la última, con un botón destructivo «Borrar todos los datos» (icono `trash-2`, 44 pt o más).
  - **Primera confirmación** con `mostrarAlerta`:
    - título «¿Borrar todos los datos?»;
    - mensaje «Se borrarán de este teléfono tus entrenos, comidas, pesos y fotos, el estudio, el ánimo y el sueño, tu perfil, tus metas, tus preferencias y la clave de Gemini. Si quieres conservarlos, exporta antes un respaldo.» En la web dice «de este navegador»;
    - botones «Cancelar» (cancel) y «Continuar» (destructive).
  - **Segunda confirmación:** título «¿Seguro?», mensaje «Esto no se puede deshacer.», botones «Cancelar» (cancel) y «Borrar todo» (destructive).
  - **Al confirmar**, `borrarTodosLosDatos()` hace en este orden:
    1. `confirmarPendiente()` de `utils/deshacer.js`, para que un borrado con «Deshacer» abierto quede definitivo y su `onConfirmar` borre sus fotos;
    2. apaga y cancela los recordatorios de IXN;
    3. borra todas las claves de AsyncStorage que empiezan por `@fitness_tracker_` y ninguna otra. Así entran las mensuales de estudio, las miniaturas web, el borrador de Live Mode, las cachés y la clave web de Gemini;
    4. borra la clave de Gemini (SecureStore y copia antigua);
    5. borra la carpeta `Paths.document/fotos/` en nativo, y los respaldos temporales de la caché;
    6. vuelve a cargar en memoria sonidos, vibraciones, meta semanal, tamaño de texto y animaciones, que quedan en sus valores por defecto.
  - Si el paso 3 falla, se lanza el error y no se tocan las fotos (no quedan registros apuntando a fotos borradas). Si fallan los pasos 4 o 5, el resto sigue y el resultado lo dice (`{ fotosBorradas: false }` o `{ claveBorrada: false }`).
  - **Después:** Configuración se cierra, App vuelve a leer todo (`sincronizarDatos`), navega a Inicio y, como ya no hay perfil, se abre la bienvenida. Se anuncia «Todos los datos se borraron».
  - Si falla, sale `mostrarAlerta('No se pudo borrar todo', 'Algunos datos pueden seguir guardados. Vuelve a intentarlo.')` y App vuelve a leer los datos igual.
  - Un candado evita que un doble toque lance dos borrados.
- **RF-7. Escape cierra Configuración** en la web, igual que las demás hojas: llama a `cerrarDrawer` y el foco vuelve al engranaje. Si hay un diálogo de la app encima (Spec 096), Escape cierra primero el diálogo.
- **RF-8. «Recién iniciado»:**
  - En Configuración, si la experiencia es de 0 días, la línea dice «Experiencia: empiezas ahora (desde DD/MM/AAAA)». Si es mayor, sigue «Experiencia entrenando: N … (desde …)».
  - En Físico, la tarjeta pasa de «Entrenando» a «Experiencia», y con 0 días el dato es «Empiezas» en lugar de «Hoy».
  - La celebración del onboarding no cambia.

## 3. Fuera de alcance
- Reorganizar los anillos o dejar que las etiquetas pasen a otra línea con zoom del 200 % (accesibilidad 13; Spec 105 o siguientes). Escalar iconos con el tamaño de texto.
- Recordatorios en la web. Reiniciar solo el onboarding.
- Borrar por partes (solo comidas, solo fotos). Exportar el respaldo de forma automática antes de borrar.
- Cambiar los textos del respaldo (adulto mayor H5).
- Que «Quitar animaciones» apague hápticos o sonidos.
- Cambiar cómo se guarda la clave de Gemini. Es temporal (BYOK) y nada de esta spec depende de que exista.

## 4. Criterios de Aceptación
- **CA-1 Escala pura** (`utils/escalaTexto.js`, función `escalarEstilo(estilo, factorApp, maxFontSizeMultiplier)`):
  - con factor 1 devuelve el mismo objeto de estilo y el mismo `maxFontSizeMultiplier` (comparación por identidad);
  - `{ fontSize: 15, lineHeight: 20 }` con 1,3 y sin tope da `fontSize` 19,5, `lineHeight` 26 y `maxFontSizeMultiplier` ≈ 1,4/1,3;
  - con `maxFontSizeMultiplier` 1,2 y factor 1,3 da un factor efectivo de 1,2 y `maxFontSizeMultiplier` 1;
  - con `maxFontSizeMultiplier` 1 no cambia nada;
  - acepta arreglos de estilos y `undefined`, y nunca devuelve `NaN`.
- **CA-2 Texto en vivo:** se monta un `Text` de `base/Texto` con `fontSize: 15`. `fijarTamanoTexto('muy_grande')` hace que se vuelva a pintar con 19,5. Volver a `'normal'` deja el estilo original.
- **CA-3 Preferencias:** `guardarTamanoTexto('grande')` y `guardarQuitarAnimaciones(true)` conservan `sonidos`, `hapticos` y `descansoSegundos` ya guardados. `cargarPreferenciasPantalla()` con `tamanoTexto: 'gigante'` deja `'normal'`, y con JSON roto deja los valores por defecto sin lanzar.
- **CA-4 Quitar animaciones:** con el sistema sin reducir, `guardarQuitarAnimaciones(true)` hace que `usePreferenciaMovimiento()` devuelva `reducir: true` y que `ConfigMovimientoReducido` pase a `ReduceMotion.Always`. Al apagarlo, vuelve a `Never`. Con el sistema reduciendo, `reducir` es `true` aunque el interruptor esté apagado, y Configuración muestra la frase de RF-3.
- **CA-5 Modales:** con `reducir`, `ModalAccesible` pasa `animationType="none"` al `Modal` aunque reciba `'slide'` o `'fade'`. Sin `reducir`, pasa el que recibe. Se prueba con `HojaRegistro`.
- **CA-6 UI de Pantalla:** los chips tienen `aria-checked` correcto y al tocarlos se guarda. El interruptor llama a `guardarQuitarAnimaciones`. No aparece `accessibilityState` (lo vigila la prueba estática).
- **CA-7 Gemini plegada:** al abrir Configuración no existe el campo «Clave de Gemini» y la cabecera tiene `aria-expanded={false}` y dice «Sin clave». Tocarla muestra el campo con `aria-expanded={true}`. Al cerrar y volver a abrir, está plegada otra vez. Con `seccionInicial="gemini"` empieza desplegada. Los tests de `configuracionV2` y `configuracionWeb` que usan el campo lo despliegan antes.
- **CA-8 Borrar todo (servicio):** con datos en `@fitness_tracker_entrenamientos_v1`, `@fitness_tracker_sesiones_estudio_v1:2026-11`, `@fitness_tracker_foto_v1:123-a`, `@fitness_tracker_preferencias_v1` y `@fitness_tracker_gemini_api_key_web`, y además en `otra_app_clave` y `@otra:dato`:
  - después de `borrarTodosLosDatos()` solo quedan `otra_app_clave` y `@otra:dato`;
  - `confirmarPendiente` se llamó antes que `multiRemove`. Con un pendiente de la Spec 094, su `onConfirmar` se ejecutó;
  - en nativo, se llamó a `eliminarApiKeyGemini` y se borró la carpeta `fotos`;
  - si `multiRemove` lanza, la promesa se rechaza y la carpeta de fotos no se tocó;
  - si borrar la carpeta falla, la promesa se resuelve con `fotosBorradas: false`.
- **CA-9 Borrar todo (UI):** «Borrar todos los datos» llama a `mostrarAlerta` con la primera confirmación. «Cancelar» no borra nada. «Continuar» abre la segunda, y «Borrar todo» llama una sola vez a `borrarTodosLosDatos` (también con doble toque). Después se llaman `onCerrar` y `onDatosBorrados` y se anuncia el texto de RF-6. Si falla, sale la alerta de error y se llama igual a `onDatosBorrados`.
- **CA-10 App tras borrar:** con `onDatosBorrados`, App llama a `sincronizarDatos`, la vista pasa a Inicio y, con `cargarPerfilUsuario` devolviendo el perfil vacío, la bienvenida queda visible.
- **CA-11 Escape:** en la web (Playwright sobre la build), con Configuración abierta, Escape la cierra y el foco vuelve al engranaje. Se anota en `tasks.md` la causa encontrada. En Jest, `onRequestClose` del `Modal` de Configuración lleva a `onCerrar`, también con `quitarAnimaciones` activo (el resorte termina al instante).
- **CA-12 Experiencia:** con `fechaInicioEntreno` igual a hoy, Configuración dice «Experiencia: empiezas ahora (desde …)» y Físico muestra la tarjeta «Experiencia» con «Empiezas». Con 2 meses, los dos textos son los de hoy salvo la etiqueta «Experiencia» de Físico.
- **CA-13 Respaldo:** un respaldo con `tamanoTexto: 'grande'` y `quitarAnimaciones: true`, al restaurarse, aplica las dos preferencias sin reiniciar.
- **CA-14:** `npm run gate` en verde. Snapshots que cambien, justificados (se esperan solo los de Configuración y la tarjeta de Físico).

## 5. Decisiones abiertas (tomadas por el planificador; revisables por ian)
1. **Tres tamaños (1; 1,15; 1,3)** y no un deslizador: es más fácil de entender para un adulto mayor y de probar. Con el tope de 1,4, «Más grande» más la letra del sistema nunca rompe el diseño, aunque eso también quiere decir que quien ya tiene la letra del sistema al máximo no nota el cambio.
2. **«Quitar animaciones» no toca hápticos ni sonidos**, porque ya tienen su interruptor.
3. **«Borrar todos los datos» también borra la clave de Gemini.** Es lo esperable al dejar el teléfono a otra persona, y la clave es temporal. La alternativa sería conservarla (cambiaría solo el paso 4 y el mensaje).
4. **Doble confirmación con dos diálogos**, sin teclear una palabra: es suficiente con el respaldo a mano y funciona igual con o sin la Spec 096.
5. **La sección de Gemini se pliega en cada apertura**, aunque haya clave guardada: el estado se ve en la cabecera.
6. **Orden final:** Perfil, Pantalla, Sonido, Recordatorios, Respaldo, Clave de Gemini y Datos.
7. **Escape:** no se encontró la causa sin ejecutar la app. RNW 0.21 llama a `onRequestClose` con Escape en el modal activo y el panel la tiene puesta (`cerrarDrawer`), así que el fallo está en el cierre animado o en qué modal está activo. Se investiga en el paso 7 del plan.
