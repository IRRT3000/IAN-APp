# Plan — Spec 062

## Archivos
- **`src/services/storage.js`** (archivo de más de 500 líneas, se trabaja por rangos):
  - Exportar `STORAGE_KEY_NOTAS_EJERCICIO`.
  - Añadir `cargarNotasEjercicio` y `guardarNotaEjercicio`, siguiendo el patrón de `cargarDiasDescanso` y del resto de las funciones de guardado que lanzan errores (INC-014).
  - Importar `normalizarNombre` desde `../utils/progresoEjercicio` y comprobar que no se crea una importación circular.
- **`src/services/respaldo.js`**: añadir la clave a `CLAVES_EXACTAS` con un validador `esMapaNotas`.
- **Nuevo `src/components/entrenamientos/NotaEjercicio.jsx`**: recibe `{ nombre }`. Carga la nota al montar y cada vez que cambia `nombre`. Tiene un estado de lectura y otro de edición. Usa los componentes base (`Pulsable` y `Boton`) y `Texto`.
- **`src/components/LiveModeModal.jsx`** (archivo de más de 500 líneas, se trabaja por rangos): colocar `<NotaEjercicio nombre={ejercicioActivo.nombre} />` después del nombre y de «Registrando el…», unas 525–531 líneas.
- **Tests**:
  - `__tests__/notasEjercicio.test.js` (CA-1).
  - Ampliar el test de respaldo existente (CA-2).
  - `__tests__/notaEjercicioUI.test.js` (CA-3), que monta `LiveModeModal` como `entrenosV2` (`montarLive`).
  - Añadir `NotaEjercicio.jsx` a `tokensV2` y a `escala4pt` si procede. Los tests de accesibilidad estática ya cubren `Pulsable`.

## Cambios tras la revisión del plan (PLAN_APROBADO, Sonnet, sin BLOQUEANTE)
- **Botón «Añadir nota».** `Boton` no tiene variante terciaria. Se usa `variante="fantasma"`, comprobando que `tamano` da un área de 44 o más.
- **Tests de UI.** `montarLive` no se exporta, así que `notaEjercicioUI.test.js` lo redefine con los mismos `jest.mock` de storage que `entrenosV2` (más `cargarNotasEjercicio` y `guardarNotaEjercicio`) y simula `anunciar` y `mostrarAlerta`.
- **Renombrar.** Si se renombra un ejercicio personalizado, la nota no se migra y queda con el nombre antiguo. Es coherente con el progreso por nombre (Spec 030) y queda fuera de alcance.
- **Nombre vacío.** Si `normalizarNombre` devuelve `''`, `guardarNotaEjercicio` no hace nada y devuelve el mapa sin cambios. `esMapaNotas` rechaza las claves vacías y `__proto__`, recorre `Object.entries` y valida la fecha con `esFechaValida`. Va en CA-1 y CA-2.
- **Texto.** Primero `slice(0, 200)` y después `trim()`. `actualizada` sale de `obtenerFechaLocal()`.
- **Carga asíncrona.** Se descarta la respuesta si `nombre` cambió o el componente se desmontó, y nunca se pisa un texto que se está editando. Si `cargarNotasEjercicio` falla, se muestra «Añadir nota».
- **Borrador.** La nota vive fuera del estado del borrador: guardarla no llama a `guardarSesionActivaDraft` ni reinicia la tabla de series.
- **Accesibilidad.** El `TextInput` tiene la etiqueta «Nota del ejercicio». El contador se ve pero no se anuncia. «Cancelar» descarta el texto sin preguntar (la nota es corta) y vuelve a la nota guardada.

## Decisiones
- La clave es el nombre normalizado y no el id del catálogo, porque los registros antiguos y los ejercicios personalizados no siempre tienen id. Además es lo que ya usa el progreso por ejercicio (Spec 030).
- La nota se guarda al momento, sin esperar a terminar el ejercicio, porque es un dato del ejercicio y no de la sesión.

## Riesgos
- El teclado en Live Mode (INC-016 e INC-017): el campo va arriba, dentro del scroll. Se comprueba en el emulador.
- Importación circular entre `storage` y `progresoEjercicio`: si aparece, se copia la normalización en `storage` y se deja un comentario.
