# Spec 107: No perder lo escrito y flujos que confunden

Viene del inventario `/mnt/project-files/ixn-noche-2/pendientes-reparar.md`, sección 107. Decisiones de ian del 2026-11-29: aprobó todas las recomendaciones («Todo está perfecto… puedes seguir»).
- **D1. Atrás con un modal abierto:** cierra el modal y pregunta si hay cambios sin guardar. Fuera de los modales, todo sigue como hoy.
- **D2. Orden de los ejercicios del día:** el orden de la sesión, del primero que se hizo al último.
- **D3. «Cámara» en la web:** se oculta y solo queda «Galería».
- **D4. Media semanal de Estudio:** se cuenta desde la semana del primer registro.

## 1. Objetivo
Que nada de lo escrito se pierda por una tecla o un gesto. Que los toques no hagan cosas que nadie pidió. Que lo que se ve coincida con lo que hiciste.

## 2. Requisitos
- **RF-1. Editar perfil y metas piden confirmación.**
  - En el alta en modo edición (`modoEdicion`) o en el modo `metas`, cualquier salida sin guardar pasa por `useConfirmarDescarte`. Son salidas: la X de la cabecera, Escape o Atrás en la escena del primer paso, y el Atrás de Android desde `App.js`.
  - Si hay cambios respecto a lo que había al abrir, se pregunta «¿Descartar los cambios?».
  - Si no hay cambios, se cierra como hoy.
  - En los pasos intermedios, Escape y Atrás siguen retrocediendo un paso.
  - Guardar sigue cerrando sin preguntar.
  - El alta nueva no cambia.
- **RF-2. Atrás del navegador (web y PWA).**
  - Mientras haya al menos un `ModalAccesible` abierto, la app mantiene una entrada propia en `history`.
  - El botón o el gesto Atrás (`popstate`) no sale de la app. Llama al `onRequestClose` del modal de arriba, igual que el Atrás de Android, y vuelve a poner la entrada si el modal sigue abierto.
  - Cuando se cierra el último modal por otra vía (botón o guardar), la entrada sobrante se quita con `history.back()` sin cerrar nada más.
  - Sin modales, Atrás se comporta como hoy.
  - En nativo no cambia nada.
- **RF-3. Sin toques fantasma.** Durante 400 ms después de cerrarse un modal, la barra de pestañas ignora los toques.
- **RF-4. La bienvenida tras «Borrar todos los datos».**
  - Tras borrar, la bienvenida se abre sin recargar la página.
  - Primero se reproduce en la web y se arregla la causa. Si no se reproduce, se deja un test que lo garantiza y se anota.
- **RF-5. El objetivo elegido sin perfil se marca.**
  - Sin alta completa, tocar un objetivo en Físico lo guarda con la marca `objetivoElegido: true` en el perfil.
  - El chip queda marcado y tocarlo otra vez no hace nada.
  - Sin esa marca, ningún chip sale marcado. Esto mantiene RF-d4 de la Spec 105.
- **RF-6. Cámara en la web (D3).** En la web el botón «Cámara» de Físico no se muestra y «Galería» ocupa la fila entera.
- **RF-7. Nombre de la materia.** Los tres campos de nombre de materia (la nueva rápida en la sesión, la nueva en Gestión y la edición) muestran un contador «n/60» debajo. Al llegar a 60, el contador usa el color de aviso y se anuncia «Máximo 60 caracteres».
- **RF-8. Orden del día (D2).** La lista de ejercicios del día en Entrenos va del primero que se guardó al último, por `creadoEn` y, si falta, por el orden inverso del almacén. Editar un ejercicio no lo mueve.
- **RF-9. Media de Estudio (D4).** La media por semana solo cuenta las semanas desde la del primer registro válido. Si esa semana es la actual, cuenta solo esa.

## 3. Fuera de alcance
- La navegación entre pestañas con Atrás.
- El orden de otras listas.
- Accesibilidad de los diálogos (eso es la Spec 108).

## 4. Criterios de aceptación
- **CA-1.** Abrir «Editar perfil», cambiar el nombre y pulsar la X o Escape en el primer paso muestra «¿Descartar los cambios?». Con «Seguir editando» sigue abierto y con «Descartar» se cierra. Sin cambios se cierra sin preguntar. Lo mismo en el modo `metas`. Hay tests en RNTL.
- **CA-2.** Una lógica pura `crearTrampaHistorial` (o equivalente), probada con un `history` falso:
  - abrir el primer modal llama a `pushState` una vez;
  - con `popstate` y modales abiertos se llama al cierre del de arriba;
  - al cerrarse el último por otra vía se llama a `back()` una vez y ese `popstate` se ignora.
  - En Chromium: con «Editar perfil» abierto, `page.goBack()` deja la app en la misma URL y abre la pregunta de descartar.
- **CA-3.** Pulsar una pestaña dentro de los 400 ms después de cerrarse un modal no cambia de pestaña. A los 450 ms sí cambia. Hay test con fake timers.
- **CA-4.** Tras «Borrar todos los datos», la bienvenida está visible sin recargar. Hay test de `App` o de la función de borrado, y se comprueba en Chromium.
- **CA-5.** Sin perfil completo, tocar «Volumen» lo guarda con `objetivoElegido: true` y el chip queda con `aria-checked` verdadero. Un perfil sin la marca no tiene ningún chip marcado.
- **CA-6.** Con `Platform.OS === 'web'` no hay ningún botón «Tomar foto con la cámara». En nativo sí lo hay.
- **CA-7.** Los tres campos muestran «0/60» y, con 60 caracteres, «60/60» con el estilo de aviso.
- **CA-8.** Con dos registros del día guardados en el orden A y luego B, la lista muestra A antes que B.
- **CA-9.** `mediaSemanal` con una sola semana de 120 min, la actual, y siete semanas anteriores sin uso da 120, no 15. Con un registro de hace 3 semanas, divide entre 4.
- **CA-10.** `npm run gate` pasa.
