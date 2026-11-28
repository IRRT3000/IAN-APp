# Spec 079: Consejo diario con IA

> Redactada por Claude Code el 2026-11-28. Viene de la decisión del dueño en el grill-me (Q5 C): un consejo diario con IA (Gemini, con la clave del usuario). Hace una sola llamada al día, guardada en caché, con salida JSON con esquema. Cruza las áreas (entreno, nutrición, agua, físico y estudio) y trae un botón de acción. Si no hay clave o no hay internet, la tarjeta no aparece y nada falla.

## 1. Problema
Inicio muestra datos de cada área y una «Siguiente acción» calculada con reglas fijas. Nada relaciona las áreas entre sí. Por ejemplo, nada dice «entrenas más los días que duermes… / cuando estudias más bebes menos agua».

## 2. Requerimientos Funcionales
- **RF-1. Tarjeta «Consejo del día».** Va en Inicio, debajo de «Siguiente acción». Muestra:
  - la etiqueta «Consejo del día»;
  - un título corto (hasta 60 caracteres);
  - el consejo (hasta 240 caracteres);
  - un botón de acción.

  Entra con la animación suave de la Spec 075. Mientras carga, o si no hay consejo, no ocupa espacio.
- **RF-2. Una llamada al día.**
  - El consejo se guarda en AsyncStorage con la fecha local de hoy, en la clave `@fitness_tracker_consejo_diario_v1`. Solo se guarda el último. Esa clave no va en el respaldo.
  - Si ya hay un consejo de hoy, se usa sin llamar.
  - Mientras hay una llamada en curso, una segunda petición se une a ella.
  - Si la llamada falla, no se reintenta hasta reabrir la app. Mientras tanto, el fallo se recuerda en memoria.
  - Al cambiar de día se pide uno nuevo.
- **RF-3. Sin clave o sin red, nada.**
  - Sin clave guardada no se llama y la tarjeta no aparece.
  - Si falla la red, se agota el tiempo o la respuesta no es válida, la tarjeta no aparece. No sale ninguna alerta ni ningún error visible.
  - La clave nunca se escribe en logs, en la caché ni en el prompt.
- **RF-4. Datos que se envían.** Solo agregados, sin nombre, sin fotos y sin texto libre del usuario:
  - **Ventana:** los últimos 7 días. Hoy cuenta como «en curso».
  - **Totales de los 7 días:** días con entreno, días de descanso, media de comidas y de kcal, media de agua frente a su meta, días con estudio y minutos de estudio.
  - **Lo de hoy:** ejercicios, kcal, proteína, agua y minutos de estudio.
  - **Metas:** kcal, proteína, agua, días de entreno por semana y objetivo del perfil.
  - **Hora:** la hora local, para que el consejo encaje con el momento del día.
- **RF-5. Respuesta con esquema.** La llamada pide `response_mime_type: application/json` con un `response_schema`:
  - `titulo` (texto);
  - `consejo` (texto);
  - `area`: `entreno`, `comida`, `agua`, `estudio` o `descanso`;
  - `accion`: `entreno`, `comida`, `agua`, `estudio` o `semana`.

  La app valida de nuevo: textos no vacíos y recortados a su largo máximo, y valores de la lista. Si algo falla, se descarta.
- **RF-6. Botón de acción.** El texto lo pone la app, no la IA:
  - entreno → «Empezar entreno» (Entrenos);
  - comida → «Registrar comida» (Nutrición con el formulario abierto, Spec 078);
  - agua → «+ 250 ml» (suma aquí con `useSumarVaso`);
  - estudio → «Registrar estudio» (Estudio con «Nueva sesión» abierta);
  - semana → «Ver tu año».
- **RF-7. Accesibilidad.**
  - La tarjeta es una región con su etiqueta: el título y el consejo se leen juntos.
  - El botón tiene su nombre y mide 44 pt o más.
  - El texto mide 11 px o más.

## 3. Fuera de alcance
- Elegir el tono o desactivar el consejo en Configuración. Hoy, quitar la clave lo desactiva.
- Historial de consejos.
- Reintentar en la misma sesión tras un fallo (por ejemplo, si al abrir no había red): la tarjeta vuelve al reabrir la app. Decisión asumida. Lo mismo si al abrir no había clave o datos y se añaden en la misma sesión: el consejo sale al reabrir la app o al día siguiente.
- Días de otros años en la ventana: del 1 al 6 de enero, la ventana solo ve el año en curso.

## 4. Criterios de Aceptación
- **CA-1:** Tests puros de `construirContextoConsejo` (los agregados de 7 días, que son fechas locales, y lo de hoy) y de `validarConsejo` (enums, recortes, vacíos e inválidos).
- **CA-2:** Tests de `obtenerConsejoDelDia`:
  - con caché de hoy no llama;
  - sin clave no llama y devuelve `null`;
  - con dos llamadas a la vez hay un solo `fetch`;
  - si falla la red devuelve `null` y no reintenta en la misma sesión;
  - una respuesta inválida da `null`;
  - la clave no aparece en la caché ni en `console`.
- **CA-3:** La petición lleva `response_schema` con los enums y `response_mime_type` JSON. El prompt no contiene el nombre del perfil ni la clave.
- **CA-4:** Test de la tarjeta en Inicio:
  - con consejo, se ve y su botón llama al manejador de su acción (el agua suma 250 ml);
  - sin consejo, no aparece.
- **CA-5:** `npm run gate` en verde. En el emulador, que no tiene clave, Inicio se ve sin la tarjeta ni errores al 100 % y al 130 %. La tarjeta con un consejo se prueba en el test. Que ian lo pruebe con su clave queda como pendiente.
