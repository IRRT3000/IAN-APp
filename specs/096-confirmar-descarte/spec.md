# Spec 096 — Confirmar antes de descartar cambios y sin avisos del navegador

Origen: pruebas con 7 perfiles (2026-11-29). Cerrar un formulario a medias (X, «Cancelar», Atrás de Android o Escape en la web) borra lo escrito sin avisar; solo la sesión en vivo pregunta. En la web, `mostrarAlerta` usa `window.confirm` y `window.alert`, que tienen tres problemas:
- son avisos del navegador, sin el estilo de la app;
- reducen tres botones a dos;
- ejecutan el `onPress` de un aviso informativo antes de que nadie lo pulse.

Decisión de ian: si un formulario tiene cambios, cerrar pregunta «¿Descartar cambios?», igual que Live Mode, y los avisos del navegador se cambian por los de la app.

## 1. Objetivo
Que nadie pierda lo que escribió por un toque sin querer, y que en la web todos los avisos sean de la app, accesibles y con todos sus botones.

## 2. Requisitos
- **RF-1. Preguntar al cerrar con cambios:** cualquier salida sin guardar (X, «Cancelar» o «Descartar», Atrás y Escape) pregunta si hay cambios. Aplica a estos formularios:
  - `ModalComidaManual`, `ModalAnalisisComida` y `ModalMetaNutricion`;
  - `ModalAnotarPeso` y `ModalPesoObjetivo`;
  - `SesionEstudioModal` y `GestionMateriasModal` (crear y editar);
  - el submodal «Nuevo ejercicio» de `CatalogoEjerciciosModal`;
  - el «Cancelar» de `NotaEjercicio`.

  La pregunta usa los textos de Live Mode al editar: «Descartar cambios», «¿Descartar los cambios?», «Seguir editando» (cancel) y «Descartar» (destructive).
- **RF-2. Sin cambios no se pregunta.** Qué cuenta como cambio en cada formulario:
  - Comida manual: el nombre recortado, el momento, las 4 cifras o la descripción. Con el escáner abierto, cerrar vuelve al formulario sin preguntar.
  - Análisis: si está analizando o en «Revisa y guarda», o si hay una descripción escrita. La foto sola no cuenta.
  - Meta diaria: cualquier cifra distinta, o un agua elegida distinta de la guardada.
  - Peso: el texto del peso o el momento. Meta de peso: el texto.
  - Estudio: materia, tema, comprensión, minutos, apuntes, o el mini-formulario de materia nueva abierto y con un nombre.
  - Materias: el formulario de crear abierto con un nombre, o el de editar distinto de lo guardado. Al descartar se limpian los dos.
  - Nuevo ejercicio: nombre, grupo o implemento distintos de los que traía al abrirse. El nombre sugerido por la búsqueda no cuenta.
  - Nota: el borrador distinto de la nota guardada. Así cambia lo que decidió la Spec 062, a propósito.
- **RF-3. Guardar no pregunta:** no preguntan el cierre tras guardar, «Quitar meta», «Usar meta automática» ni «Recalcular con preguntas».
- **RF-4. Hook:** `useConfirmarDescarte({ hayCambios, onCerrar })` devuelve `pedirCierre()`.
- **RF-5. Diálogo de la app en la web:** `mostrarAlerta` no usa `window.confirm`, `window.alert` ni `window.prompt`. Pasa por `<DialogoApp/>`, montado una vez en `App()`, que:
  - muestra el título, el mensaje y todos los botones en orden;
  - ejecuta el `onPress` solo al pulsar, después de cerrarse;
  - se ve encima de cualquier formulario, también en Live Mode.
- **RF-6. Accesible:**
  - `role="alertdialog"`, `aria-modal`, `aria-labelledby` y `aria-describedby`; el título con `accessibilityRole="header"`;
  - el foco inicial va a cancelar, o al último botón si no hay cancelar; queda atrapado dentro y vuelve a quien lo abrió;
  - Escape: ejecuta cancelar; si hay un único botón, ese; si hay varios sin cancelar, cierra sin ejecutar nada;
  - variantes: destructive → `peligro`, cancel → `secundario`, el resto → `primario`; todos de 44 pt o más, con su nombre accesible;
  - sin región viva.
- **RF-7. Cola:** un aviso nuevo espera a que se cierre el actual. Si se pide antes de montarse el diálogo, se muestra al montarse.
- **RF-8. Móvil sin cambios:** en móvil se sigue usando `Alert.alert` con los mismos argumentos.

## 3. Fuera de alcance
- El onboarding en edición o metas: se hará después de la 095, que reescribe esos archivos.
- Live Mode, que ya pregunta.
- La clave de Gemini, la báscula y las hojas sin datos escritos.
- Los borrados (Spec 094).
- El diálogo propio en el móvil.
- En la web, los avisos informativos ya no ejecutan su `onPress` solos: esperan a que se pulse.

## 4. Criterios de Aceptación
- **CA-1:** Un test con `fs` sobre `src/` y `App.js` no encuentra `window.(confirm|alert|prompt)` ni llamadas `confirm(`, `alert(` o `prompt(` sueltas.
- **CA-2:** En la web, `mostrarAlerta` con Cancelar y Eliminar (destructive):
  - muestra el título, el mensaje y los dos botones, con `role="alertdialog"`;
  - «Eliminar» llama una vez a su `onPress` y cierra;
  - «Cancelar» nunca llama al destructivo.
- **CA-3:** En la web, un aviso de un botón no llama a su `onPress` hasta pulsarlo. Con tres botones se ven los tres, en orden.
- **CA-4:** `requestClose` (Escape) llama a cancelar. Con un único botón, a ese. Con dos sin cancelar, a ninguno.
- **CA-5:** Con dos avisos seguidos, se ve el primero y, al responderlo, el segundo. Un aviso pedido antes de montar el diálogo se ve al montarlo.
- **CA-6:** En Android, `Alert.alert` recibe los mismos argumentos y `<DialogoApp/>` no pinta nada.
- **CA-7:** `indiceBotonInicial` e `indiceBotonEscape` cubren cancel con destructive, un solo botón, tres sin cancelar y la lista vacía. El destructivo usa `danger` y todos tienen `minHeight` de 44 o más.
- **CA-8:** `useConfirmarDescarte`:
  - sin cambios, cierra sin alerta;
  - con cambios, llama a `mostrarAlerta('Descartar cambios', '¿Descartar los cambios?', …)`;
  - «Descartar» cierra una vez y «Seguir editando» no cierra.
- **CA-9:** En los 9 formularios, en móvil y con `Alert.alert` espiado:
  - recién abierto, la X o Cancelar y `requestClose` cierran sin alerta;
  - tras un cambio, la misma salida abre la alerta y no cierra;
  - «Descartar» de la alerta cierra;
  - en la nota, «Descartar» vuelve a la nota guardada sin llamar a `guardarNotaEjercicio`.
- **CA-10:**
  - guardar una sesión válida cierra sin alerta;
  - con el escáner abierto, la X vuelve al formulario sin alerta;
  - en materias, tras «Descartar», los formularios se reabren vacíos.
- **CA-11:** `npm run gate` en verde; los snapshots que cambien, justificados.
