# Plan: Spec 111, mensajes honestos

`NutricionView`, `EntrenamientosView`, `MenuBienvenida` y `DaySummaryModal` son archivos largos: usa grep y lee solo los rangos que necesites. No pases prettier sobre archivos completos.

1. **`utils/plural.js`.** Crea `plural` y `conNumero`. `textosPerfil.js:8` importa `plural` de aquí, sin cambiar su comportamiento.
2. **RF-1.**
   - En `utils/metaNutricional.js`, o en un archivo nuevo `utils/textosNutricion.js`, crea `textoExcesoKcal({ kcal, meta, estado })`. Revisa antes cómo devuelven `estadoMeta` (con `'rango'`) y `calcularProgreso` el exceso y la cumplida.
   - En `NutricionView.jsx:768-770`, usa la función. Si el estado es cumplida, aplica el estilo neutro o de éxito, no el de exceso.
   - Ajusta `etiquetaProgreso` (`:666-670`) para que diga lo mismo.
3. **RF-2.**
   - En `siguienteAccion.js`, añade los datos `comidasHoy`, `kcal` y `metaKcal`.
   - Coloca dos reglas nuevas justo después de la de entreno y antes de la de proteína:
     - `comida-pendiente`, con la acción `{ id: 'comida', texto: 'Registrar comida', icono: 'plus' }`. No depende de la hora: sin comida, es lo siguiente.
     - `kcal-alta`, cuando `metaKcal > 0 && kcal > metaKcal * 1.1`, con la acción `{ id: 'nutricion', texto: 'Ver Nutrición', icono: 'pie-chart' }`.
   - Comprueba que `TarjetaSiguienteAccion` y `MenuBienvenida` sepan qué hacer con la acción `nutricion` (navegar a la pestaña). Si no existe, añádela.
   - En `MenuBienvenida.jsx:224`, pasa `comidasHoy` (el número de comidas de hoy), `kcal` (que ya existe ahí) y `metaKcal` (de `meta?.calorias`). Busca dónde se calcula cada uno.
4. **RF-3.** Reescribe `gastoAdaptativo.js:155-168` (el texto de «faltan datos de peso») con una sola regla, `MIN_PESOS` en `MIN_DIAS_TRAMO`, y plurales de `conNumero`. Actualiza los tests que existan de este texto.
5. **RF-4.** Plurales en los cuatro sitios. Después, haz un grep de `(s)` y `(es)` y corrige lo que encuentres.
6. **RF-5.** En `EntrenamientosView.jsx:86`, cambia a `partes.push(\`volumen ${formatearPesoSerie(volumen)} kg\`)`. Mantén el formateador que dejó la 106.
7. **RF-6.** En `DaySummaryModal.jsx:318`, pon el texto nuevo.
8. **RF-7.**
   - En `EntrenamientosView.jsx:760-768`, crea una función pura `textoSemana({ dias, meta })`, en `utils/` junto a la motivación, que devuelva el texto visible y el leído.
   - Busca con grep si Inicio (`TarjetaMotivacion` u otra) muestra «X/Y» de la semana. Si lo muestra, aplica la misma función.
9. **RF-8.** Cambia el texto en `GraficaPeso.jsx:213`.
10. **RF-9.**
    - En `TarjetaAgua.jsx:~125-145`, crea `estadoAgua({ ml, meta, tope })`, que devuelva `'cumplida' | 'neutro' | 'tope' | 'en-curso'`, y úsala para el texto y para el check.
    - Si la tarjeta de Inicio (`TarjetaSiguienteAccion` o `HojaRegistro`) dice «Meta cumplida» con el agua, aplica la misma regla.
11. **RF-10.**
    - En `etiquetasFecha.js`, crea `conAnioSiOtro(fecha, hoy)` o reutiliza `etiquetaFechaConAnioSiOtro`, que ya existe (Spec 098). `fechaEncabezado(fecha, hoy = obtenerFechaLocal())` usa `conAnio` cuando el año no es el actual.
    - Revisa los 20 usos de `conAnio: false`. En los que muestran una fecha que el usuario puede llevar a otro año (subtítulos, «Registrando el…», la tira de semana), usa la regla de «año si es otro año». Los demás, déjalos y anótalos.
12. **Tests y cierre.**
    - Tests de cada CA.
    - `npm run gate`.
    - Capturas en Chromium de Nutrición con exceso dentro del margen, Inicio sin comida, la semana con 4/3, el agua a 4,5 L y una fecha de 2025.
    - Video de 30 s como máximo.

## Ajustes tras la revisión (mandan sobre el resto)
- **B1. `comidasHoy`.**
  - Inicio no recibe este dato. Hay que añadir `comidasHoy={comidasDeHoy.length}` en `App.js:~568`, en el `MenuBienvenida`, y pasarlo a `siguienteAccion`. `App.js` también lo toca la 107, así que se aplica después de esa spec.
  - El contrato es este: `comida-pendiente` solo salta si `Number.isFinite(d.comidasHoy) && d.comidasHoy === 0`. Si el dato falta o no es un número, la regla no salta.
  - `kcal-alta` solo salta con `metaKcal > 0`.
- **I1. Tests que hay que ajustar, uno por uno:**
  - `__tests__/siguienteAccion.test.js`: añadir `comidasHoy: 2, kcal: 2000, metaKcal: 2000` a `BASE`, sin tocar las aserciones.
  - `__tests__/objetivoSerie.test.js:121-138`: el mismo arreglo en su `base`.
  - `__tests__/gastoAdaptativo.test.js:217-221` y `:250`, y `__tests__/revisionSemanalUI.test.js:109`: reescribir con los textos nuevos.
- **I2. Acción `nutricion`.** Añadir `nutricion: onIrANutricion` en los `manejadores` de `MenuBienvenida.jsx:~297-304`. Test: el botón «Ver Nutrición» aparece y navega.
- **I3. `textoExcesoKcal({ kcal, meta, estado })`.**
  - Con `estado === 'cumplida'` y exceso mayor que 0: «Meta cumplida (+X kcal)».
  - Con `estado === 'por-encima'`: «+X kcal sobre la meta».
  - En cualquier otro caso: null.
  - Úsalo también en `etiquetaProgreso`. En CA-1, el caso de +500 lleva `estado: 'por-encima'`.
- **I4. Año en las fechas (RF-10).**
  - `fechaEncabezado(fecha, hoy = obtenerFechaLocal())` reutiliza `etiquetaFechaConAnioSiOtro`, que ya existe (`etiquetasFecha.js:68`). Comprueba que no se crea un ciclo de imports.
  - Los 5 sitios que la llaman pasan su `fechaHoy` explícito: `EntrenamientosView:701`, `CambioFisicoView:77`, `EstudioView:290`, `NutricionView:966` y `MenuBienvenida:108`.
  - **Se cambian** a «año si es otro año»:
    - los 5 de `NutricionView` (:256, :534, :701, :955, :1096);
    - `EntrenamientosView:791,816,827`;
    - `LiveModeModal:824`;
    - `renderCabeceraLista:285`;
    - `ModalCardio:36`;
    - `TarjetaUltimaSesion:39,45`;
    - `BannerHistorial:14`.
  - **No se cambian** (quedan anotados): los 3 de `etiquetasFecha.js` (:33, :41 y :57, etiquetas dentro de una semana o un año ya visibles), `ModalRutinas:40,118` y `renderizarTarjetaCambio:228`. Antes de dejarlos, revisa que de verdad no puedan caer en otro año. Si pueden, cámbialos también y anótalo.
- **M1. `estadoAgua`.** El orden es: tope, luego neutro (200 % o más), luego cumplida, luego en curso. Inicio no muestra «Meta cumplida» del agua, así que no hay que unificar nada allí.
- **M2/M4.** Usa `conNumero` en la etiqueta de la semana, en `siguienteAccion.js:40` y en `TarjetaMotivacion.jsx:17-19`.
- **M3.** El grep de CA-4 se limita a textos entre comillas o backticks que contengan «(s)» o «(es)», para no dar falsos positivos con lambdas `(s) =>`.
- **M5/M6.** El texto de RF-8 es «Un registro {rango.frase}: X kg. …». `gastoAdaptativo` tolera `pesos` y `dias` en null. Con 4 pesos o más y menos de 14 días dice «te falta 1 día» o «te faltan N días».
