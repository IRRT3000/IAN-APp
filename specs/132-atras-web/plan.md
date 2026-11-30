# Plan — Spec 132

1. **`src/utils/trampaHistorial.js`.** `registrar(id, obtenerAlVolver, { fondo = false } = {})`. Se guarda en un
   `Set` los ids de fondo. En `alPopstate` se elige así: primero el que `esSuperior(id)`; si no, el último
   registrado que no es de fondo; y si solo quedan de fondo, el último. El resto (una sola entrada, reconciliar
   con retardo e ignorar el `back()` propio) no cambia.
2. **`src/components/ModalAccesible.jsx`.** Exportar `registrarAtrasDePantalla(id, obtenerAlVolver)`, que llama a
   `trampa.registrar(id, obtenerAlVolver, { fondo: true })`. Así se usa la misma trampa (un solo oyente de
   `popstate` y una sola entrada).
3. **`App.js`.** Solo en la web (`Platform.OS === 'web'`), un efecto con dependencia
   `fueraDeInicio = vistaActiva !== 'bienvenida' && !onboardingVisible && !enLiveMode` registra la pantalla con
   `alVolver = () => navegar('bienvenida')` (por un ref, para leer siempre el vigente) y la quita al limpiar. Al
   pasar entre pestañas no-Inicio, la dependencia no cambia, así que no hay altas y bajas.
4. **Pruebas:** `__tests__/spec132AtrasWeb.test.js` con la trampa pura (fondo con modal, solo fondo, una sola
   entrada al cambiar de pestaña) y un render de App en web, si es viable con los mocks actuales.
5. **Verificación:** Playwright sobre el build web con CA-1 a CA-5.
