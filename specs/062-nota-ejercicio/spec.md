# Spec 062: Nota fija por ejercicio

> Redactada por Claude Code el 2026-11-28 como extra de la ronda 3 («nuevas funciones que aporten algo»). Las apps de referencia de fuerza (Hevy, Strong) permiten notas por ejercicio.

## 1. Problema
En el gimnasio hay detalles que se repiten en cada sesión de un ejercicio: la altura del asiento, el agarre, el número de la máquina o «cuidar el hombro». Hoy IXN no tiene dónde guardarlos, y hay que recordarlos o apuntarlos en otra app.

## 2. Requerimientos Funcionales
- **RF-1 (Datos).**
  - Nueva clave de AsyncStorage `@fitness_tracker_notas_ejercicio_v1` con un objeto `{ [nombreNormalizado]: { texto, actualizada: 'YYYY-MM-DD' } }`.
  - El nombre se normaliza con `normalizarNombre` de `utils/progresoEjercicio.js`, así la nota es la misma para «Press banca» y «press banca».
  - `texto` se recorta con `trim()` y tiene 200 caracteres como máximo.
  - Funciones en `storage.js`:
    - `cargarNotasEjercicio()`: devuelve `{}` si no hay notas o si los datos están dañados.
    - `guardarNotaEjercicio(nombre, texto)`: es inmutable y devuelve el objeto nuevo. Con texto vacío borra la entrada. Si falla, lanza un error.
- **RF-2 (Respaldo).** La clave viaja en el respaldo. Se valida como un objeto cuyos valores tienen `texto` de tipo cadena (≤ 200) y `actualizada` en formato `YYYY-MM-DD`.
- **RF-3 (Live Mode).** Bajo el nombre del ejercicio, componente nuevo `entrenamientos/NotaEjercicio.jsx`:
  - Con nota: icono `edit-3` y el texto de la nota en `textSecondary`. Es pulsable, con la etiqueta «Nota del ejercicio: {texto}. Editar».
  - Sin nota: botón «Añadir nota» (variante `fantasma`), con la ayuda «Ej.: asiento en 4, agarre ancho».
  - Al editar:
    - aparece un `TextInput` multilínea (`maxLength` 200) con el contador «N/200», más «Guardar» y «Cancelar»;
    - «Guardar» llama a `guardarNotaEjercicio`, anuncia «Nota guardada» y vuelve a la vista de lectura;
    - si falla, muestra `mostrarAlerta` y no pierde el texto.
  - La nota se guarda aparte del ejercicio: no depende de terminar la serie ni de descartar la sesión.
  - En días pasados (Spec 051) y en edición se muestra igual.
- **RF-4 (Accesibilidad y diseño).**
  - Tokens v2.
  - Áreas táctiles ≥ 44.
  - Sin emojis.
  - La nota no tapa la barra inferior (INC-017): va dentro del `ScrollView`, en la cabecera.

## 3. Fuera de alcance
- Notas por sesión o por serie.
- Ver la nota en el modal de progreso o en la tarjeta de la lista.
- Renombrar un ejercicio no migra su nota.

## 4. Criterios de Aceptación
- **CA-1:** Tests de storage:
  - guardar, leer, sobrescribir y borrar con texto vacío;
  - el nombre se normaliza;
  - el texto se recorta y se limita a 200;
  - datos dañados devuelven `{}`;
  - un fallo de escritura lanza un error.
- **CA-2:** Test de respaldo: la clave es permitida, y una forma inválida se rechaza.
- **CA-3:** Test de UI en Live Mode:
  - sin nota sale «Añadir nota»;
  - al escribir y guardar se llama a `guardarNotaEjercicio` con el nombre y el texto, y se ve la nota;
  - con una nota previa, se muestra al abrir.
- **CA-4:** `npm run gate` en verde.
- **CA-5:** En el emulador, a 100 % y 130 %:
  - añadir la nota a un ejercicio, cerrar sin guardar el ejercicio y volver a abrirlo: la nota sigue ahí;
  - después se borra la nota (texto vacío).

  Captura en `specs/037-rediseno-ui/capturas/fase24/`.
