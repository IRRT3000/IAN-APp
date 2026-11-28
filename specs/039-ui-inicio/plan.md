# Plan — Spec 039

## Archivos
- **Nuevo `src/utils/useMetaNutricionActiva.js`**: `useState` + `useEffect` que llama a `cargarMetaNutricion()` y devuelve `resolverMetaActiva(perfil, guardada)` memorizado. Mientras carga usa `{ modo: 'auto' }`. Si el perfil no permite calcular, `resolverMetaActiva` ya devuelve `null` (se comprueba en el test; si no, se normaliza a `null`).
- **`src/components/MenuBienvenida.jsx`** (≈670 líneas): se reescribe el render y los estilos. Se conservan los props existentes y se suman `minutosEstudioHoy` y `onIrAEstudio`. Se usan `EncabezadoPantalla`, `Tarjeta`, `EncabezadoSeccion`, `FilaMetricas`, `BarraProgreso` y `Boton` de `components/base`. Fuera las animaciones propias del engranaje y los estilos que quedan sin uso. Se mantiene `MonthBlock` y `DaySummaryModal` igual.
  - Perfil válido: `Number(alturaCm) > 0` y `Number(pesoKgActual ?? pesoKgBase) > 0`.
  - Fecha: `etiquetaFecha(fechaHoy, { conAnio: false })` con la primera letra en mayúscula.
  - Mes: `NOMBRES_MESES` ya existente, en formato «Noviembre 2026» (capitalizado).
- **`src/components/TarjetaMotivacion.jsx`**: solo render y estilos; mismas props, mismos textos y etiquetas accesibles. Puntos llenos en `accent` si `semana.cumplida`.
- **`App.js`**: `minutosEstudioHoy` con `useMemo` sobre `sesionesEstudioDeHoy` (suma de `Number(minutos)` válidos), props nuevas a `MenuBienvenida` y `paddingLeft/Right: Math.max(insets.left|right, TOKENS.layout.screenMargin)`.
- **Tests**: nuevo `__tests__/inicioV2.test.js` (CA-1 a CA-3) y `__tests__/useMetaNutricionActiva.test.js` (CA-5).

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS, Sonnet)
- **BLOQUEANTE resuelto:** `resolverMetaActiva` nunca devuelve `null` (cae a 182 cm y 74 kg). La validez vive en funciones puras exportadas por el hook: `perfilCompleto(perfil)` y `resolverMetaParaMostrar(perfil, guardada)`, que devuelve `null` si no hay meta manual y el perfil no es completo. Inicio usa `perfilCompleto` para RF-4 (no la duplica). Una meta manual cuenta aunque falte el perfil.
- **Carga:** el hook devuelve `null` hasta leer la meta guardada (sin salto de la automática a la manual).
- **Fecha con coma:** «Sábado, 28 de noviembre» se arma a partir de `etiquetaFecha` (primera palabra capitalizada y coma).
- **App.js:** se cablean `minutosEstudioHoy` y `onIrAEstudio` (`setVistaActiva('estudio')`) en el render de Inicio y el padding `Math.max(insets.left|right, TOKENS.layout.screenMargin)`. `onIrAEstudio` queda disponible aunque Inicio no tenga aún un botón a Estudio.
- **Plural:** la etiqueta accesible de Entreno dice «1 ejercicio» / «N ejercicios».

## Decisiones
- La métrica de Entreno usa meta 1 para que el verde signifique «hoy entrené», coherente con el acento único de «meta cumplida».
- Sin meta de estudio no se inventa una barra.
- El margen de 20 se aplica en `App.js` para que todas las pestañas lo hereden a la vez; las vistas no tienen margen propio (se comprobó en las capturas de la fase 1).

- **Mes sin tarjeta (desvío de RF-6, revisión de código):** `MonthBlock` calcula sus celdas como `(ancho − 86) / 7` y ya dibuja su propia caja; dentro de una `Tarjeta` se desbordaba unos 3 px a 360 dp y quedaba caja dentro de caja. Va suelto bajo su `EncabezadoSeccion`.
- **Perfil y meta manual:** la tarjeta «Completa tu perfil» solo sale si falta el perfil y tampoco hay meta manual.

## Riesgos
- Snapshots: `humoComponentes` podría montar Inicio; si cambia, se revisa el diff.
- Letra al 130 %: `FilaMetricas` envuelve a dos columnas; el botón principal puede quedar por debajo del pliegue con letra grande, lo que se acepta (CA-7 solo lo exige a 1.0).
