# Plan Spec 195
1. `App.js`, `manejarDatosRestaurados`: añadir `recargarCrono();` y `setVersionDatos((v) => v + 1);` antes de `return sincronizarDatos();`. Añadir `recargarCrono` a las dependencias.
2. Test `__tests__/spec195RefrescarRestaurar.test.js`: por fuente (path.resolve + fs). La función `manejarDatosRestaurados` incluye `setVersionDatos` y `recargarCrono`. Montar App entero en un test es demasiado costoso. El comportamiento (remontar con la key) ya existe y lo prueba «Borrar todo».
