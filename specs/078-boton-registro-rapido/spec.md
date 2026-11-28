# Spec 078: Botón «+» de registro rápido

> Redactada por Claude Code el 2026-11-28. Viene de la decisión del dueño en el grill-me, Q6 A: un «+» que abre una hoja con comida, entreno, peso, agua y estudio, sin quitar los botones de cada pestaña. La investigación (`specs/072-ui-premium/investigacion-distribucion.md` §82) lo sitúa en Inicio, como botón central o flotante. Paleta: Spec 074. Movimiento: Spec 075.

## 1. Problema
Para registrar algo hay que saber en qué pestaña vive y buscar su botón. En Inicio solo hay atajos sueltos: los anillos y la «Siguiente acción».

## 2. Requerimientos Funcionales
- **RF-1. Botón «+».** Un botón redondo y flotante en Inicio, abajo a la derecha y sobre la barra de pestañas.
  - Mide 56 dp. Lleva el acento salvia (`accent`) y un icono `plus` en `onAccent`.
  - Su etiqueta accesible es «Registrar algo» y su rol, botón.
  - Al tocarlo hay un háptico ligero y se abre la hoja.
  - El contenido de Inicio suma hueco abajo para que el botón no tape el mes.
  - **Dónde vive (decisión):** solo en Inicio. Entrenos, Nutrición y Estudio ya tienen un botón principal fijo y a todo lo ancho abajo, y un botón flotante se superpondría. Cada pestaña conserva sus botones.
- **RF-2. Hoja «Registrar».** Sale desde abajo sobre un fondo oscuro. Se cierra al tocar el fondo, con la X o con el botón Atrás. Tiene 5 filas de al menos 56 dp, cada una con icono, título y una línea de ayuda:
  1. **Comida:** «Foto o a mano». Abre Nutrición con el formulario manual ya abierto.
  2. **Entreno:** «Empieza o sigue tu sesión». Abre Entrenos.
  3. **Peso:** «Anota tu peso de hoy». Abre Físico con «Anotar peso» ya abierto.
  4. **Agua:** muestra «1,25 L de 3 L» (o solo los ml si no hay meta) y un botón «+ 250 ml» que suma sin salir de la hoja.
     - Al sumar hay háptico de éxito, la confirmación de la Spec 075 y un anuncio.
     - El anillo de agua de Inicio se actualiza.
     - Mientras guarda, el botón no admite un segundo toque.
     - Si falla, avisa y el agua no cambia.
  5. **Estudio:** «Registra una sesión». Abre Estudio con «Nueva sesión» ya abierta.
- **RF-3. Abrir el formulario al llegar.**
  - App guarda qué formulario abrir y la pestaña lo abre al montarse.
  - Cualquier otra navegación borra esa marca, así que volver más tarde a la pestaña no reabre el formulario.
  - Cerrar el formulario deja la pestaña normal.
- **RF-4. Accesibilidad.**
  - Cada fila es un botón con su nombre, por ejemplo «Comida: foto o a mano. Abrir Nutrición».
  - El botón de agua se llama «Sumar 250 mililitros de agua».
  - La hoja tiene un título con rol de encabezado.
  - Todo el texto mide 11 px o más y escala hasta el 130 % sin cortarse en 360 dp.

## 3. Fuera de alcance
- El «+» en las demás pestañas: haría falta rehacer sus botones fijos.
- Favoritos o recientes dentro de la hoja.
- Consejo diario con IA (079) y pasada por pestaña (080 y siguientes).

## 4. Criterios de Aceptación
- **CA-1:** Test de Inicio:
  - el botón «Registrar algo» abre la hoja con las 5 filas;
  - tocar Comida, Entreno, Peso y Estudio llama a `onRegistrar` con `'comida'`, `'entreno'`, `'peso'` y `'estudio'`, y cierra la hoja.
- **CA-2:** Test del agua en la hoja:
  - «+ 250 ml» suma 250 ml y actualiza el texto y el anillo;
  - si falla, avisa y no cambia.
- **CA-3:** Tests de apertura al llegar:
  - con la marca, `EstudioView`, `NutricionView` y `CambioFisicoView` abren su formulario al montarse;
  - sin la marca no lo abren.
- **CA-4:** Test de la marca en App: una función pura o hook decide qué pestaña abre cada tipo y qué marca deja. La marca se borra al navegar por cualquier otro medio.
- **CA-5:** `npm run gate` en verde. En el emulador, al 100 % y al 130 % en 360 dp:
  - el botón no tapa contenido;
  - la hoja cabe;
  - Comida, Peso y Estudio abren su formulario;
  - el agua suma.
