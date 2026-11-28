# Spec 065: La nota del ejercicio, también en su progreso

> Redactada por Claude Code el 2026-11-28 como extra de la ronda 3. Es un complemento de la Spec 062, que dejaba esto fuera de alcance.

## 1. Problema
La nota fija de un ejercicio («asiento en 4, agarre ancho») hoy solo aparece en Live Mode. Cuando se mira el progreso de ese ejercicio («Ver progreso»), que es donde se repasa cómo va, la nota no está.

## 2. Requerimientos Funcionales
- **RF-1.** En `ModalProgresoEjercicio`, bajo el título del ejercicio, aparece la nota guardada para ese nombre (se lee con `cargarNotasEjercicio` y se busca por `normalizarNombre`). Lleva el icono `edit-3` y el texto en `textSecondary`, en una línea de solo lectura.
- **RF-2.**
  - La nota se carga al abrir el modal y cuando cambia `nombreEjercicio`. Se protege contra carreras (como en `NotaEjercicio`).
  - Si no hay nota, o si falla la carga, no se pinta nada.
- **RF-3 (Accesibilidad).** La línea se lee como «Nota: {texto}». No es pulsable: la nota se edita desde Live Mode.

## 3. Fuera de alcance
- Editar la nota desde el modal.
- Mostrarla en la tarjeta de la lista.

## 4. Criterios de Aceptación
- **CA-1:** Test:
  - con una nota guardada para «Press banca», el modal de ese ejercicio muestra «Nota: …»;
  - sin nota, no muestra nada;
  - con otro ejercicio, no muestra la nota de «Press banca».
- **CA-2:** `npm run gate` en verde.
- **CA-3:** En el emulador, con una nota de prueba, abrir «Ver progreso» de un ejercicio que tenga historial. Hace falta un registro de prueba, que después se borra junto con la nota. Captura en `specs/037-rediseno-ui/capturas/fase26/`.
