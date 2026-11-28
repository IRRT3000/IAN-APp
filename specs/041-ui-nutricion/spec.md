# Spec 041: Rediseño, fase 4 — Nutrición (con comidas recientes)

> Redactada por Claude Code el 2026-11-28. Cuarta fase del rediseño (Spec 037). Contrato visual: `specs/037-rediseno-ui/diseno.md` §5 «Nutrición». Incluye la idea 5 de `investigacion.md` (comidas recientes con un toque) y el estado guiado sin clave de Gemini (idea 6).

## 1. Problema
Nutrición abre con «Nutrición Editorial», «Ojo Nutricional Multimodal con Gemini · Fecha: 2026-11-28» y una franja «Calibrado IA» con 74 kg por defecto; tres botones del mismo peso; la cabecera densa deja poco sitio a la lista. Sin clave de Gemini la cámara falla después de tomar la foto. Repetir un plato habitual obliga a escribirlo entero.

## 2. Requerimientos Funcionales
- **RF-1 (Encabezado).** `EncabezadoPantalla` «Nutrición», subtítulo con la fecha legible, acción `sliders` con etiqueta «Editar meta diaria» (abre el modal de meta). Fuera «Nutrición Editorial», el subtítulo con jerga e ISO y la franja «Calibrado IA».
- **RF-2 (Historial).** Tira semanal y `BannerHistorial` con «Volver a hoy» en días pasados.
- **RF-3 (Resumen).** `Tarjeta` con: calorías del día en `metricXL` con la unidad «kcal», debajo el texto «{consumido} / {meta} kcal», `BarraProgreso` con la etiqueta accesible actual («Calorías: X de Y kilocalorías[, Z sobre la meta]»), el aviso «+Z kcal sobre la meta» si aplica, `FilaMetricas` con Proteínas, Carbohidratos y Grasas (valor «40 g» y debajo «40 / 150 g» con barra fina) y la nota «Meta automática según tu perfil. / Meta propia. Estimación orientativa, no es consejo médico.» en `caption`.
- **RF-4 (Registrar).** Solo hoy:
  - Chips (`Chip`, rol radio) con el tipo de comida y la etiqueta accesible «Tipo de comida: X».
  - Con clave de Gemini: `Boton` primario grande «Foto de la comida» (etiqueta «Escanear comida con la cámara») y una fila con dos secundarios: «Galería» («Elegir foto de comida de la galería») y «Manual» («Registrar comida a mano, sin foto»).
  - Sin clave: «Manual» pasa a primario grande, «Foto» y «Galería» van como secundarios y aparece el texto «Para analizar fotos con IA, añade tu clave de Gemini en Configuración.» La clave se lee al montar con `cargarApiKeyGemini` (nunca se muestra).
- **RF-5 (Recientes).** Solo hoy, si hay comidas de días anteriores: `EncabezadoSeccion` «Recientes» y una fila desplazable de chips con hasta 8 platos distintos (por nombre normalizado, el más reciente primero, de los últimos 30 días, sin contar hoy). Cada chip muestra el nombre y las kcal; al tocarlo se pide confirmación («¿Añadir {nombre} ({kcal} kcal) como {tipo}?») y, al aceptar, se guarda una comida nueva de hoy con el tipo seleccionado, las kcal y los macros del original, sin foto ni detalles. Anuncio «{nombre} añadida a tu día».
- **RF-6 (Lista).** `EncabezadoSeccion` «Hoy · N comidas» (o «{día} · N comidas»). Tarjeta v2 por comida: tipo en `label`, nombre en `headline`, kcal en `metricM` a la derecha, macros en `caption` («P 40 g · C 0 g · G 0 g»), miniatura si hay foto; el cuerpo sigue siendo el botón «Editar {nombre}» solo hoy y la cápsula de borrar no cambia de lógica. «EVALUACIÓN BIOMÉTRICA IA» pasa a «Nota de la IA».
- **RF-7 (Vacío).** `EstadoVacio` icono `pie-chart`: «Aún no hay comidas hoy.» o «Sin comidas este día.».

## 3. Fuera de alcance
Copiar todas las comidas de ayer de golpe, favoritos fijados, cambiar el flujo de análisis con Gemini.

## 4. Criterios de Aceptación
- **CA-1:** Lógica pura `comidasRecientes(comidas, hoy)` con tests: deduplica por nombre normalizado, excluye hoy y lo anterior a 30 días, ordena por fecha descendente, tope de 8, ignora nombres vacíos y kcal no válidas.
- **CA-2:** Test de UI: encabezado «Nutrición», sin «Nutrición Editorial», «Calibrado IA» ni fechas ISO; con clave el primario es «Escanear comida con la cámara»; sin clave el primario es «Registrar comida a mano, sin foto» y se ve el aviso de la clave.
- **CA-3:** Test de UI de recientes: el chip aparece con un plato de ayer; al confirmar se llama a `guardarComida` con fecha de hoy, el tipo seleccionado, las kcal y los macros; sin confirmar no se guarda nada; en un día pasado no hay recientes.
- **CA-4:** Siguen en verde los tests de `nutricionManualUI.test.js` sin cambiar sus consultas.
- **CA-5:** `npm run gate` en verde.
- **CA-6:** Emulador: Nutrición a 1.0 y 130 % en `specs/037-rediseno-ui/capturas/fase4/`, con la comida real del día intacta. Si se añade una comida de prueba con «Recientes», se borra después.
