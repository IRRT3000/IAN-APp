# Plan — Spec 063

## Archivos
- **`src/services/storage.js`** (archivo de más de 500 líneas, trabajar por rangos): `STORAGE_KEY_AGUA`, `MAX_AGUA_ML = 10000`, `esMapaAguaValido` (lo reutiliza `respaldo`), `cargarAgua` y `sumarAgua`.
  - Igual que la Spec 062: una lectura interna que propaga el error. `cargarAgua` se lo traga y devuelve `{}`.
- **`src/services/respaldo.js`**: añadir la clave a `CLAVES_EXACTAS` con su validador.
- **Nuevo `src/components/nutricion/TarjetaAgua.jsx`**:
  - Props: `{ fecha }`.
  - Carga el mapa al montar y cuando cambia `fecha`. Usa una guarda contra carreras, como `NotaEjercicio`.
  - Guarda en una ref las fechas cuya meta ya celebró en la sesión.
  - Formatea los litros con `toFixed(2)`, quita los ceros finales y cambia el punto por coma.
- **`src/components/NutricionView.jsx`** (por rangos): colocar `<TarjetaAgua fecha={fechaSeleccionada} />` justo después de la tarjeta de calorías, dentro de la misma cabecera de la lista, con `EntradaSuave` si las demás tarjetas la usan.
- **Tests**:
  - `__tests__/agua.test.js` (CA-1).
  - Ampliar `__tests__/respaldo.test.js` (CA-2).
  - `__tests__/tarjetaAgua.test.js` (CA-3): monta el componente suelto con storage real (mock de AsyncStorage) y `jest.mock` de haptics y de `anunciar`.
  - Añadir el archivo a `tokensV2` y a `escala4pt`.
  - Si los snapshots de Nutrición (u otros) incluyen la cabecera, regenerarlos y justificar el cambio.

## Cambios tras la revisión del plan (PLAN_APROBADO, Sonnet, sin BLOQUEANTE)
- **Háptico.** Solo lo lanza el botón «+». Suena cuando el total pasa de menos de 2000 a 2000 o más. Abrir Nutrición o cambiar a un día que ya estaba en la meta no lo hace sonar. La ref guarda las fechas ya celebradas y vive mientras el componente está montado. Esa es la «sesión»: al volver a la pantalla puede volver a sonar si se cruza otra vez la meta.
- **Carreras de fecha.** La respuesta de `sumarAgua` no se aplica si `fecha` cambió mientras se guardaba. Hay un test para este caso.
- **Formato.** Por debajo de 1 L se muestra en ml («250 ml de 2 L»). Desde 1 L, en litros con coma («1,25 L de 2 L»). El anuncio y la etiqueta de la barra usan esa misma cadena.
- **Tope.** Con 10000 ml el botón «+» queda desactivado. Con 0, el «−».
- **Validador.** `esMapaAguaValido` rechaza `__proto__` y las claves con fecha inválida. Los valores deben cumplir `Number.isInteger` y estar entre 1 y 10000; el 0 nunca se guarda.
- **Respaldo.** Importar `STORAGE_KEY_AGUA` y el validador desde `storage.js`, como en la Spec 062.
- **Botones.** La prop se llama `deshabilitado`, y `etiqueta` es la etiqueta accesible.

## Decisiones
- La tarjeta guarda y lee directamente de storage, sin pasar por `App.js`: el agua no afecta a ninguna otra vista, así que no hace falta subir el estado.
- La meta fija de 2 L es una referencia común. Hacerla configurable queda para más adelante.

## Riesgos
- Nutrición ya es una pantalla larga. La tarjeta tiene que ser compacta: una fila con la cifra, la barra y los botones.
