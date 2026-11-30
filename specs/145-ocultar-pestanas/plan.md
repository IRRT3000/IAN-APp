# Plan — Spec 145

1. **`services/preferenciaPestanas.js`** (nuevo), calcado de `preferenciaAreas.js`: guarda `pestanasOcultas`
   (array de ids entre `['tracker', 'nutricion', 'fisico', 'estudio']`, sin repetidos, en ese orden) dentro de
   `CLAVE_PREFERENCIAS` con `encolarPreferencias`/`leerPreferencias`. `sanearPestanasOcultas(valor)` (lo inválido →
   `[]`), `cargarPestanasOcultas`, `guardarPestanasOcultas`, `suscribirPestanas`, `recargarPestanas`, con el mismo patrón de
   valor de sesión que `preferenciaAreas.js:23-49` (aviso optimista; si falla la escritura, se queda en la sesión).
   **`utils/usePestanasOcultas.js`**: hook como `useAreasActivas`, que devuelve una referencia ESTABLE (la barra es
   `React.memo` y `spec128Redibujos.test.js` cuenta redibujos): una constante de módulo `SIN_OCULTAS = []` como
   valor vacío y nunca un array nuevo por render. Hasta que carga, se ven las 5 (como las áreas): aceptado.
2. **Respaldo y borrado:** en `sanearPreferencias` (`services/respaldo.js:164-165`) se sanea `pestanasOcultas`
   con el mismo patrón que `areasDelDia`. Se añade `recargarPestanas()` en los dos puntos reales de recarga:
   `PanelConfiguracionLateral.jsx:~803` (`onRestauradoInterno`) y `services/borrarTodo.js:~52`
   (`recargarPreferenciasEnMemoria`), para que la barra se actualice al restaurar y al borrar todo.
3. **`BarraNavegacionInferior.jsx`**: prop `ocultas = []`; `PESTANAS` se filtra (Inicio nunca). El cálculo de
   `pestanasSoloIcono` y `anchoIndicadorPestana` usa la lista filtrada. Con 2 o 3 pestañas, cada una con un ancho máximo
   razonable (p. ej. 120 px) y centradas, para que no se estiren.
4. **`App.js`**: `const pestanasOcultas = usePestanasOcultas()`; se pasa a la barra. Efecto con dependencia solo
   `[pestanasOcultas]` (la vista se lee de un ref): cuando cambia la lista y la vista actual quedó oculta,
   `navegar('bienvenida')`. No depende de `vistaActiva`, así que ir a una pestaña oculta desde Inicio no rebota. Los accesos desde Inicio no se tocan (CA-5; la barra ya resalta
   Inicio cuando la vista no es una pestaña visible: comprobar que `vistaResaltada` usa la lista filtrada).
5. **`configuracion/SeccionPantalla.jsx`**: bajo lo que hay, encabezado «Pestañas visibles», 4 `InterruptorFila`
   (Entrenos, Nutrición, Físico, Estudio) y la nota. Cada cambio guarda con `guardarPestanasOcultas` y anuncia
   «Estudio oculta» / «Estudio visible». Si falla, `mostrarAlerta`. Las etiquetas de los
   interruptores no se llaman como «Quitar animaciones» (`configuracionPantalla.test.js:105-122` busca ese único).
6. **Pruebas** `__tests__/spec145Pestanas.test.js`: saneo y guardado (CA-1, CA-6), respaldo, barra filtrada (CA-2,
   CA-3, CA-7), vuelta a Inicio (CA-4), acceso desde Inicio sin rebote (CA-5: oculta + `navegar('estudio')` → se queda en Estudio y la barra
   resalta Inicio), y «Borrar todo» / restaurar respaldo que actualizan la barra. Grep de pruebas de la barra
   (`BarraNavegacionInferior`, `pestanasSoloIcono`) y de `SeccionPantalla` por si cuentan elementos.
