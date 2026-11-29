# Spec 102 — Nutrición: arreglos pequeños

Origen: pruebas con 7 perfiles (2026-11-29), hallazgos 14, 15 y 16 del resumen, más el de la comida con 0 kcal (principiante H3 y H5, bajar de peso H6, H7, H12 y H13). Son cuatro fallos pequeños de Nutrición que confunden a quien empieza:
- Sin clave de Gemini, «Foto» y «Galería» abren la cámara o el selector, dejan elegir la foto, abren «Analizar comida» y solo al pulsar «Analizar con IA» dicen que falta la clave. No hay botón a Configuración ni salida para registrar a mano.
- La revisión semanal (Spec 089) dice «registra tu peso al menos 4 veces en 2 semanas» a quien ya lo hizo, porque además necesita un tramo de 14 días entre el primer y el último peso y 10 días de comidas completas. Cuando por fin aparece, propone subir 320 kcal sin decir por qué, y aceptar no tiene «Deshacer».
- En el escáner de código de barras (Spec 091) el botón «Buscar» queda fuera de la pantalla a 390 px. En la web no se explica por qué no hay cámara, y la X se llama igual que el enlace «Volver al formulario».
- Una comida solo con nombre se guarda con 0 kcal sin avisar. La tarjeta dice «P 0 g · C 0 g · G 0 g · 0 kcal» y quien no conoce las calorías no sabe que esa comida no suma a su meta.

La clave de Gemini es temporal (BYOK): todo lo de abajo funciona igual si la clave se añade, se borra o cambia con la app abierta.

## 1. Objetivo
Que nadie llegue lejos en un camino que no va a funcionar, que la revisión semanal diga lo que falta y por qué propone una cifra, que el escáner se pueda usar en un teléfono estrecho y que una comida sin calorías se vea como tal.

## 2. Requisitos
- **RF-1. Aviso antes de la foto sin clave:** «Foto» y «Galería» comprueban la clave en el momento del toque, con `cargarApiKeyGemini()`, antes de pedir permiso de cámara o abrir el selector.
  - Si no hay clave, no se abre nada y sale `mostrarAlerta` con:
    - título «Falta activar el análisis con IA»;
    - mensaje «Para que la IA lea la foto necesitas una clave gratuita de Google (Gemini). Puedes activarla en Configuración o registrar la comida a mano.»;
    - botones, en este orden: «Cancelar» (cancel), «Registrar a mano» y «Ir a Configuración».
  - «Registrar a mano» abre `ModalComidaManual` vacío con el momento sugerido, igual que el botón «Manual».
  - «Ir a Configuración» abre el panel de Configuración (la Spec 103 lo abre con la sección de Gemini desplegada).
  - El estado `tieneClave` se actualiza con lo leído, así los botones se reordenan sin recargar.
- **RF-2. Clave al volver de Configuración:** al cerrar Configuración, Nutrición vuelve a leer si hay clave. Quien guardó la clave ve «Foto de la comida» como acción principal sin cambiar de pestaña; quien la borró ve «Manual».
- **RF-3. Aviso fijo con salida:** el texto bajo los botones pasa a «Para analizar fotos con IA necesitas una clave gratuita de Google.» y lleva debajo un botón de texto «Ir a Configuración» (rol `button`, objetivo táctil de 44 pt o más).
- **RF-4. Revisión semanal, qué falta:** cuando aún no hay estimación, el texto dice cuánto lleva la persona y cuánto le falta, en lugar de repetir la regla:
  - Peso con menos de 4 pesos: «Para calcular tu gasto real necesito al menos 4 pesos en 2 semanas. Llevas N.»
  - Peso con 4 o más pesos pero menos de 14 días entre el primero y el último: «Llevas N días de pesos; necesito 14 entre el primero y el último. Te faltan M.»
  - Comidas: «Llevas N de K días con todo lo que comiste registrado (al menos 800 kcal el día). Sigue registrando.» K es el mayor entre 10 y el 70 % de los días del tramo, redondeado hacia arriba: es lo que de verdad pide el cálculo.
  - Datos poco realistas: el texto de hoy se mantiene.
  - Los textos usan coma decimal y nunca muestran un número negativo.
- **RF-5. Revisión semanal, por qué:** con propuesta, debajo del botón sale una frase que la explica:
  - si sube: «Tu gasto real es mayor de lo que calculaba la fórmula, así que puedes comer más y seguir con tu objetivo.»;
  - si baja: «Tu gasto real es menor de lo que calculaba la fórmula; con la meta actual irías más lento de lo que buscas.»;
  - siempre, la nota «El peso sube y baja con el agua; la cifra se afina cada semana.»;
  - si la diferencia quedó en el tope de ±300 kcal: «El cambio se limita a 300 kcal por semana.»
  - El detalle «En N días comiste X kcal de media y tu peso bajó Y kg» pasa a «… y tu peso de tendencia bajó Y kg», para que no choque con la diferencia entre el primer y el último peso que muestra Físico.
- **RF-6. Revisión semanal, deshacer:** al usar la meta propuesta sale el aviso de la Spec 094 «Meta cambiada a N kcal · Deshacer». «Deshacer» vuelve a guardar la meta que había antes, tal cual (automática o propia), y Nutrición la muestra. El `anunciar` y el háptico de hoy se mantienen.
- **RF-7. Escáner, «Buscar» visible:** el campo del código y «Buscar» caben en la misma fila desde 320 px de ancho y con la letra al 140 %. El campo se encoge y el botón nunca.
- **RF-8. Escáner, textos:**
  - En la web, en lugar de la cámara, un texto: «En el navegador no se puede usar la cámara. Escribe los números que hay bajo las barras.»
  - Mientras se escanea, la X del modal se llama «Cerrar el escáner». El enlace de abajo sigue siendo «Volver al formulario». Los dos hacen lo mismo que hoy.
- **RF-9. Comida sin calorías:**
  - Se puede guardar, como hoy (sirve para registrar algo sin saber las calorías).
  - En `ModalComidaManual`, con un nombre válido y las calorías vacías o en 0, bajo las cifras se ve «Sin calorías, esta comida no sumará a tu meta. Puedes añadirlas después tocando la comida.» Con clave, la frase termina en «… o usar «Calcular con IA».» El texto no bloquea ni se anuncia como error.
  - En la lista, una comida con 0 kcal y sin macros muestra «Sin calorías» en lugar de «P 0 g · C 0 g · G 0 g» y del «0 kcal». Su nombre accesible de edición es «Editar <nombre>, sin calorías».
  - La confirmación al guardarla es «Comida guardada, sin calorías» en lugar de la de siempre.

## 3. Fuera de alcance
- Explicar las metas de proteína y agua (es la Spec 104) y cambiar la jerga «P/C/G» (Spec 095 y siguientes).
- Sugerir porciones o calorías sin IA.
- «Copiar comidas de ayer» que no responde (hallazgo aparte, se mirará en la nueva ronda de pruebas).
- Detectar que un teléfono no tiene cámara en nativo. Escanear UPC-E.
- Cambiar las reglas de cálculo de la Spec 089 (días, mínimos, tope). Solo cambian los textos y lo que devuelve `estimarGasto` cuando falta algo.
- Las fotos de Físico sin cámara (bajar de peso H14).

## 4. Criterios de Aceptación
- **CA-1 Foto sin clave:** con `cargarApiKeyGemini` resolviendo `null`, pulsar «Foto» o «Galería»:
  - no llama a `requestCameraPermissionsAsync`, `launchCameraAsync` ni `launchImageLibraryAsync`;
  - llama a `mostrarAlerta` con el título de RF-1 y los tres botones en orden;
  - «Registrar a mano» abre el formulario manual vacío;
  - «Ir a Configuración» llama a `onAbrirConfiguracion` una vez.
- **CA-2 Foto con clave:** con clave, «Galería» abre el selector como hoy y no sale ninguna alerta.
- **CA-3 Clave nueva sin cambiar de pestaña:** se monta Nutrición sin clave («Manual» es la principal). Se cambia el mock para que devuelva una clave y sube `versionConfiguracion`. La acción principal pasa a «Foto de la comida».
- **CA-4 Aviso fijo:** sin clave y viendo hoy, se ve el texto de RF-3 y el botón «Ir a Configuración» llama a `onAbrirConfiguracion`. Con clave o en un día pasado, no aparece.
- **CA-5 `estimarGasto` cuando falta algo** (fecha fija 2026-11-29):
  - con 3 pesos devuelve `{ falta: 'peso', pesos: 3, diasTramo }`;
  - con 7 pesos diarios del 22 al 28 de noviembre devuelve `falta: 'peso'` con `pesos: 7` y `diasTramo: 6`;
  - con pesos del 14 al 28 de noviembre (tramo de 14 días) y 5 días de comidas completas devuelve `{ falta: 'comidas', diasComida: 5, necesarios: 10 }`;
  - con un tramo de 20 días y 12 días completos devuelve `necesarios: 14`;
  - los casos con estimación devuelven lo mismo que antes. En los tests de la Spec 089 solo cambian los `toEqual({ falta })` a `toMatchObject({ falta })`.
- **CA-6 Textos de lo que falta:** `textoFalta` da exactamente las frases de RF-4 para «Llevas 3», «Te faltan 8», «Llevas 5 de 10 días…» y «Llevas 12 de 14 días…». Llamada con solo el texto antiguo (`'peso'`, `'comidas'`), sigue devolviendo una frase válida. Ninguna contiene «undefined», «NaN» ni un número negativo.
- **CA-7 Por qué:** `textoMotivoPropuesta` devuelve la frase de subir con meta 1740 y propuesta 2060, la de bajar con meta 2200 y propuesta 1900, y añade la del tope cuando `|propuesta − meta| === 300`. El detalle dice «peso de tendencia».
- **CA-8 Deshacer la propuesta:** con una meta automática guardada, pulsar «Usar 2060 kcal como meta» guarda la manual y llama a `ofrecerDeshacer` con «Meta cambiada a 2060 kcal». Al deshacer, `guardarMetaNutricion` recibe `{ modo: 'auto' }` y Nutrición vuelve a mostrar la meta automática. Con una meta propia previa, se restaura esa misma.
- **CA-9 Escáner:** el estilo del campo tiene `minWidth: 0` y `flexShrink: 1`, y el botón «Buscar» va en un contenedor con `flexShrink: 0`. En la web se ve el texto de RF-8 y no se monta `CameraView`. Mientras se escanea, la X tiene el nombre «Cerrar el escáner» y «Volver al formulario» existe una sola vez.
- **CA-10 Escáner en pantalla:** en la web a 320×568 y 390×844, «Buscar» se ve entero dentro del modal (comprobado con Playwright y `getBoundingClientRect`, o en el emulador con captura). Se anota en `tasks.md`.
- **CA-11 Formulario sin calorías:** con el nombre «Arroz con pollo» y las calorías vacías se ve el texto de RF-9. Con «0» también. Con «350» no. Guardar llama a `onGuardar` con `calorias: 0` y sale «Comida guardada, sin calorías».
- **CA-12 Lista sin calorías:** una comida de 0 kcal y macros en 0 muestra «Sin calorías» y no muestra «P 0 g». Su botón de edición se llama «Editar Arroz con pollo, sin calorías». Una comida de 0 kcal con 5 g de proteína muestra sus macros como hoy.
- **CA-13:** `npm run gate` en verde. Los snapshots que cambien, justificados en `tasks.md`.

## 5. Decisiones abiertas (tomadas por el planificador; revisables por ian)
1. **La comida con 0 kcal se puede guardar.** Bloquearla obligaría a inventar una cifra. Se avisa antes y se marca en la lista.
2. **«Foto» y «Galería» siguen activos sin clave** (no se desactivan ni llevan candado): al tocarlos explican lo que falta y ofrecen las dos salidas. Un botón desactivado no explica nada a un lector de pantalla.
3. **El aviso usa `mostrarAlerta` con tres botones.** Hasta que la Spec 096 cambie `window.confirm` por `DialogoApp`, en la web solo se verían dos opciones. Por eso esta spec va después de la 096.
4. **Deshacer en la revisión semanal** se añade aquí aunque el hallazgo 15 solo hablaba de textos, porque el probador de bajar de peso lo pidió y el mecanismo ya existe (Spec 094).
5. **Textos nuevos** propuestos por el planificador; ian puede cambiarlos sin tocar la lógica.
