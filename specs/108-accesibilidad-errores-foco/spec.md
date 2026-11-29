# Spec 108: Accesibilidad I, errores que se oyen y foco con sentido

Viene del inventario `/mnt/project-files/ixn-noche-2/pendientes-reparar.md`, sección 108. Lo pidió sobre todo Laura, del perfil de accesibilidad, que usa un lector de pantalla. ian aprobó las recomendaciones el 2026-11-29:
- **D1:** tras guardar un ejercicio, el foco va a la tarjeta nueva.
- **D2:** antes de dar la spec por cerrada del todo, se hace una pasada corta con TalkBack en un teléfono real. Esa prueba la hace ian; aquí se deja preparada una lista de comprobación.

**Depende de la Spec 107.** La 107 toca `ModalAccesible.jsx`, así que la 108 se implementa después, sobre ese código.

## 1. Objetivo
Que un lector de pantalla anuncie cada error en el momento en que aparece. Que cada diálogo diga su nombre al abrirse. Que el foco nunca se pierda en la página en blanco. Que lo que se ve coincida con lo que se oye.

## 2. Requisitos
- **RF-1. Errores que se oyen en la web.**
  - Un componente base nuevo, `AvisoError`, pinta un bloque con icono y texto. Lleva `accessibilityRole="alert"` (`role="alert"` en la web), y el texto completo está dentro del elemento que tiene el rol.
  - Se usa en todos los bloques de error que se muestran junto a una llamada a `anunciarError`: la serie (`LiveModeModal`), el alta (`OnboardingBienvenidaModal`), Estudio (`SesionEstudioModal`), cardio (`ModalCardio`) y el resto que salgan del grep de `anunciarError(`, que hay que revisar uno por uno.
  - Si un bloque ya tiene `role="alert"`, se deja como está o se cambia a `AvisoError`.
  - `anunciarError` sigue sin hacer nada en la web.
- **RF-2. Catálogo sin resultados.** «No se encontraron ejercicios» está dentro de una región `aria-live="polite"` (`role="status"`), así que se anuncia cuando aparece.
- **RF-3. Cardio: foco al campo que falla.** Al guardar con errores, el foco va al primer campo con error, en el orden de la pantalla.
- **RF-4. Diálogos con nombre.**
  - En la web, al mostrarse, `ModalAccesible` busca el primer `role="heading"` del diálogo, le da un id si no lo tiene y pone `aria-labelledby` en el elemento `aria-modal`.
  - Si el diálogo no tiene encabezado, usa la prop opcional `etiqueta`, que se convierte en `aria-label`.
  - El catálogo de ejercicios, la sesión en vivo y «Nueva sesión» de Estudio tienen su título con rol de encabezado, así que el foco inicial va al título y no al contenedor.
- **RF-5. El foco nunca cae en `body`.**
  - `gestorModales` recibe un `obtenerRespaldo()`. Si no queda ningún control al que devolver el foco, lo lleva al título de la pantalla activa: el primer `[role="heading"][aria-level="1"]` visible fuera de los modales, con `tabindex="-1"`.
  - Casos que hay que comprobar en Chromium:
    - «Entrar a IXN» al terminar el alta: el foco va al título de Inicio.
    - Guardar un ejercicio (D1): el foco va a la tarjeta del ejercicio guardado.
    - Abrir «Ver año»: el foco va al título del mapa anual.
    - Borrar con aviso de deshacer: el foco va al título de la pantalla.
    - Borrar y pulsar «Deshacer»: el foco va al título de la pantalla, porque la cápsula no recibe el foco (decisión de la Spec 094).
    - Iniciar el cronómetro de Estudio: el foco va a «Pausar».
- **RF-6. El nombre accesible empieza por el texto visible.**
  - «Manual» se lee «Manual: registrar comida a mano, sin foto».
  - «Foto de la comida» se lee «Foto de la comida: escanear con la cámara».
  - «+ 250 ml» se lee «+ 250 ml: sumar 250 mililitros de agua». Para que coincida, hay que comprobar cómo lo pronuncia el lector y, si hace falta, usar «Sumar 250 ml» como texto visible.
  - «Empezar ejercicio» se lee «Empezar ejercicio» y «Añadir ejercicio» se lee «Añadir ejercicio al …».
  - Hay que revisar con un grep de `etiqueta=` y de `accessibilityLabel=` los botones de Inicio, Entrenos, Nutrición, Físico y Estudio: cualquier botón con texto visible cuyo nombre no empiece por ese texto se corrige.

## 3. Fuera de alcance
- El teclado en grupos de radios y en el mapa (Spec 109).
- Los niveles de encabezado y el landmark `main` (Spec 109).
- La prueba con TalkBack, que hará ian (lista en `tasks.md`).

## 4. Criterios de aceptación
- **CA-1.** Un test de RNTL de `AvisoError` comprueba que tiene el rol `alert` y el texto. Cada sitio que llama a `anunciarError` pinta su error con `AvisoError` o con un rol `alert`: hay una lista en `tasks.md` y un test para cada uno de los cuatro sitios principales. En Chromium, al provocar el error de una serie, `getByRole('alert')` contiene el texto.
- **CA-2.** El texto de catálogo vacío está dentro de un elemento con `aria-live="polite"`.
- **CA-3.** En cardio, guardar con los minutos vacíos lleva el foco al campo de minutos. Hay un test con un ref simulado o en Chromium.
- **CA-4.** En Chromium, al abrir el catálogo, la sesión en vivo, «Nueva sesión», Configuración y un `DialogoApp`, cada `[aria-modal="true"]` tiene un `aria-labelledby` que apunta a un texto no vacío, y el foco inicial está en ese título. Hay tests puros de la función que enlaza el título.
- **CA-5.**
  - Un test de `gestorModales` comprueba que, sin candidatos, se llama al foco del respaldo.
  - En Chromium, en cada caso de RF-5, `document.activeElement` no es `body` y es el destino descrito.
- **CA-6.** Un test recorre los botones listados en RF-6 y comprueba que el nombre accesible empieza, sin distinguir mayúsculas, por el texto visible.
- **CA-7.** `npm run gate` pasa.
