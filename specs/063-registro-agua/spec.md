# Spec 063: Registro de agua en Nutrición

> Redactada por Claude Code el 2026-11-28, como extra de la ronda 3 («nuevas funciones que aporten algo»). Registrar el agua es una función básica de las apps de nutrición y IXN no la tiene. `waterGlassEngine.js` no tiene relación: es la puntuación del heatmap.

## 1. Problema
IXN registra comidas, pero no lo que se bebe. Beber suficiente agua importa para el entreno y para el apetito. Hoy no hay dónde anotarlo.

## 2. Requerimientos Funcionales
- **RF-1 (Datos).**
  - Nueva clave de AsyncStorage `@fitness_tracker_agua_v1`. Guarda un objeto `{ 'YYYY-MM-DD': ml }` con enteros entre 0 y 10000.
  - Funciones en `storage.js`:
    - `cargarAgua()`: devuelve `{}` si no hay datos o si están dañados. Descarta las entradas inválidas.
    - `sumarAgua(fecha, deltaMl)`: es inmutable. Limita el valor a 0–10000 y, si queda en 0, borra la entrada. Devuelve el mapa nuevo. Lanza un error si la fecha no es válida, y también si falla la lectura o la escritura, para no pisar otros días (INC-014; es el mismo cuidado que en la Spec 062).
- **RF-2 (Respaldo).** La clave viaja en el respaldo. El validador es estricto: claves con `esFechaValida`, valores enteros de 0 a 10000 y sin `__proto__`.
- **RF-3 (Vista).** En Nutrición, una tarjeta «Agua» justo debajo de la tarjeta de calorías:
  - Muestra la cantidad del día elegido en la tira (`fechaSeleccionada`, también en días pasados). El formato es «250 ml de 2 L» por debajo de 1 L y «1,25 L de 2 L» desde 1 L (coma decimal, como mucho dos decimales).
  - Usa `BarraProgreso` con la meta fija de 2000 ml. Al llegar a la meta, la barra se pone en `accent` (meta cumplida) y suena un háptico de éxito una sola vez por día y sesión, solo al cruzar la meta con «+».
  - Tiene dos botones:
    - «+ 250 ml», variante `secundario`, con la etiqueta «Añadir un vaso de agua, 250 mililitros»;
    - «− 250 ml», variante `fantasma`, desactivado cuando hay 0, con la etiqueta «Quitar un vaso de agua».
  - Cada toque llama a `sumarAgua`, anuncia «Agua: {cantidad}» y actualiza la tarjeta. Mientras guarda, los botones se desactivan para evitar dobles toques.
  - Si falla, aparece `mostrarAlerta` y la cifra no cambia.
- **RF-4 (Accesibilidad y diseño).**
  - Tokens v2, escala de 4 pt y áreas táctiles de 44 o más.
  - Componentes base (`Tarjeta`, `Boton`, `BarraProgreso` y `Texto`), sin emojis.
  - El componente nuevo se añade a `tokensV2` y a `escala4pt`.

## 3. Fuera de alcance
- Meta de agua configurable.
- Otros tamaños de vaso.
- Agua en Inicio o en el heatmap.

## 4. Criterios de Aceptación
- **CA-1:** Tests de storage:
  - sumar y restar;
  - tope en 0 y en 10000, y borrado de la entrada al llegar a 0;
  - fecha inválida;
  - datos dañados devuelven `{}`;
  - un fallo de lectura o de escritura lanza un error y no pisa otros días.
- **CA-2:** Test de respaldo: la clave es permitida y las formas inválidas se rechazan.
- **CA-3:** Test de UI:
  - con 0, «− 250 ml» está desactivado;
  - al tocar «+ 250 ml» se ve «250 ml de 2 L» y se anuncia;
  - un día pasado muestra su propia cantidad;
  - al llegar a 2000 ml el háptico de éxito suena una vez.
- **CA-4:** `npm run gate` en verde.
- **CA-5:** Emulador, a 100 % y 130 %:
  - añadir dos vasos hoy y quitar uno;
  - después dejarlo en 0, para que no quede ningún dato de prueba.

  Captura en `specs/037-rediseno-ui/capturas/fase25/`.
