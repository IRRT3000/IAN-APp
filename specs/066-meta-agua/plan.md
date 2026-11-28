# Plan — Spec 066

## Archivos
- **Nuevo `src/services/preferenciaMetaAgua.js`**: `METAS_AGUA_ML`, `META_AGUA_POR_DEFECTO = 2000`, `esMetaAguaValida`, `cargarMetaAgua` y `guardarMetaAgua`. Usa `leerPreferencias` y `CLAVE_PREFERENCIAS` de `./sonidos`. No necesita suscriptores, porque solo la tarjeta usa la meta.
- **`src/components/nutricion/TarjetaAgua.jsx`**:
  - Estado `meta`, que empieza en 2000 y se carga al montar con la guarda `montadoRef`.
  - Estado `eligiendo`.
  - Se sustituye `META_AGUA_ML` por `meta` en `textoAgua`, en `BarraProgreso` y en `cruzaMeta`. `textoAgua(ml, meta)` recibe la meta como parámetro, con 2000 por defecto para no romper los usos ni los tests actuales.
  - Cabecera: título, cifra y «Cambiar meta». Debajo, el selector con `Chip`.
  - El formato de la meta usa el `formatearCantidadAgua` que ya existe (por ejemplo «2,5 L»).
- **Tests**:
  - `__tests__/preferenciaMetaAgua.test.js` (CA-1).
  - Ampliar `__tests__/tarjetaAgua.test.js` (CA-2).
- **Respaldo**: no hay cambios. Las preferencias ya viajan como objeto.

## Riesgos
- La cabecera de la tarjeta a 130 %: el título, la cifra y «Cambiar meta» tienen que caber. Si no caben, la cifra pasa a su propia línea. Se comprueba en el emulador.
