# Plan — Spec 162
1. `base/Esqueleto.jsx`: añadir formas `lista` (3 bloques `b` con alto de tarjeta de sesión ~72 px, separación `sm`) y `comida` (`g`, `f` 90 %, `f` 80 %, `f` 60 %). Si `b` necesita alto distinto, prop opcional en la forma (`alto`).
2. `EstudioView.jsx:~389`: reemplazar el bloque `estadoCargando` por `<Esqueleto forma="lista" testID="esqueleto-estudio" />` + texto oculto accesible «Cargando sesiones» (`accessibilityLiveRegion`/`aria-live` como ya haga la pantalla; si no hay, un `Text` con estilo de solo lector). Quitar `ActivityIndicator` del import si queda sin uso.
3. `ModalAnalisisComida.jsx:~279`: spinner → `<Esqueleto forma="comida" />` debajo de los textos (título primero).
4. `cambioFisico/renderCabeceraLista.js:~268`: spinner → `<Esqueleto forma="analisis" />` debajo de los textos.
5. Tests: un test por pantalla que renderiza el estado cargando y busca el `testID` del esqueleto y no un `ActivityIndicator` grande; correr Jest solo de esos archivos y de `Esqueleto`.

## Correcciones tras la revisión del plan
- Añadir `import { Esqueleto } from '…/base'` (o ruta de `base/Esqueleto`) en `ModalAnalisisComida.jsx` y `renderCabeceraLista.js`; quitar `ActivityIndicator` de sus imports solo si queda sin uso (`renderizarTarjetaCambio.js` es otro archivo y conserva el suyo).
- `Esqueleto`: la pieza `b` acepta `alto` opcional en la forma (`{ t: 'b', alto: 72 }`); no cambiar las formas existentes (tests de la 155).
- Estudio: en lugar del spinner, `<Esqueleto forma="lista" testID="esqueleto-estudio" />` más `<Text accessibilityLiveRegion="polite" style={estilo de solo lector}>Cargando sesiones</Text>`; quitar estilos `estadoCargando`/`textoCargando` y el import de `ActivityIndicator` si quedan sin uso.
- CA-5: test estático (lee los fuentes de `src/`) que falle si aparece `ActivityIndicator` con `size="large"`.
