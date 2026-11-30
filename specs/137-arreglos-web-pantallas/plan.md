# Plan — Spec 137

1. **W1.** En la plantilla web (`public/index.html` si existe, o el `+html`/estilo global que use el proyecto):
   `[tabindex="-1"]:focus:not(:focus-visible){outline:none}` y `[role="heading"][tabindex="-1"]:focus{outline:none}`.
   Comprobar en el build web que el `<style>` llega.
2. **W2.** En `ModalAccesible.jsx`, recordar el elemento que tenía el foco cuando `visible` pasa de false a true. Se
   hace en un `useLayoutEffect` que corre antes de que el modal monte su trampa de foco, o con el patrón de ajuste en
   render si el lint lo exige. Se pasa a `gestor.abrir(id, opener)`, y `gestorModales.abrir` acepta ese segundo
   parámetro, que tiene prioridad sobre `obtenerActivo()`. Verificar en Playwright.
3. **W3.** En `PanelConfiguracionLateral.jsx` (~199-230), llamar a `finalizarCierre` desde el callback del
   `withTiming` de la opacidad, o poner `pointerEvents="none"` en el contenedor mientras se cierra (estado
   `cerrando`).
4. **W4.** `SelectorSemanal.jsx` ~279: `minWidth` 36 (7 × 36 + 6 × 4 = 276 ≤ 288).
5. **W5.**
   - `base/Boton.jsx`: `maxWidth: '100%'` en la fila y, si hace falta, `numberOfLines={2}` con texto centrado.
   - `base/Chip.jsx`: `paddingVertical: TOKENS.spacing.xs`.
   - `base/Metrica.jsx`: `flexShrink: 1` en el valor, o `adjustsFontSizeToFit` con `minimumFontScale: 0.8`.

   Revisar con snapshots y `escala4pt.test.js`.
6. **Pruebas** en `__tests__/spec137WebPantallas.test.js` y verificación en Playwright (320, 360 y 390 px).

## Ajustes tras la revisión del plan (sonnet, CAMBIOS_REQUERIDOS; resuelto aquí)

### W3
La causa real es que `ModalAccesible visible={montado}` deja `#root` inerte hasta `finalizarCierre`, que espera al
resorte (~850 ms).
- Al cerrar, el deslizamiento pasa a `withTiming(ANCHO_DRAWER, { duration: 200 })` y la opacidad a la misma
  duración. `finalizarCierre` se llama desde el callback del deslizamiento si `finished`, protegido con
  `cerrandoRef`.
- La apertura sigue con su resorte. Con «Quitar animaciones» o movimiento reducido, nada cambia.
- Es un cambio visual pequeño (el cierre dura 200 ms en lugar de asentarse con resorte), aprobado como parte del
  arreglo de Ramón 3.

### W5, componentes reales
- «Perder grasa y ganar músculo»: tarjeta de objetivo del alta y de Físico (`onboarding/estilosParte2.js:371-385`
  y lo que pinte el objetivo en Físico; localizar con grep). Darle `paddingVertical` o quitar el alto fijo para que
  crezca con el texto.
- «Empiezas»: `utils/textosPerfil.js:32`, pintado por la tarjeta de perfil. Localizar el componente y darle
  `flexShrink: 1` o el ajuste mínimo.
- «Escanear código de barras»: en `Boton.jsx`, `numberOfLines` pasa a 2 (texto centrado) solo con la escala de
  texto efectiva > 1,2 (`useEscalaEfectiva`, como en otros sitios). Con letra normal, igual que hoy.

### W1
- CSS solo en títulos: `h1:focus, h2:focus, h3:focus, [role="heading"][tabindex="-1"]:focus { outline: none; }`. No
  se aplica a todo `tabindex=-1`.

### W2
- `useLayoutEffect` en `ModalAccesible` guarda `document.activeElement` al pasar `visible` a true, antes del foco del
  Modal de RNW. `gestor.abrir(id, opener)` lo usa si es enfocable y está conectado; si no, `obtenerActivo()`.
- Comprobar en Playwright que `alOcultar` no lo pisa después.

### W4
- Medir el ancho útil real. Preferir `gap: 2` si con eso cabe, antes que bajar `minWidth` de 40. Probar con el día
  elegido en cada extremo.

### W5, nombres exactos (re-revisión)
- Físico: `cambioFisico/renderCabeceraLista.js:126-135` pinta un `Chip` con `styles.chipObjetivo` (Spec 126). Se
  arregla en `base/Chip.jsx` (relleno vertical para que la segunda línea no se corte) y/o en `chipObjetivo`.
- Alta: `onboarding/renderPaso4Objetivo.js:38-67` con `estilosParte2.js:371-385`. Se comprueba aparte y se arregla
  si también corta.
- «Empiezas»: `base/Metrica.jsx` vía `renderCabeceraLista.js:95-98`.
- W3: comprobar que el gesto de arrastre al cerrar (`PanelConfiguracionLateral.jsx:294`) pasa por `cerrarDrawer`.
- I3 (136): `actividadTotal.primera` no se filtra por áreas. Es aceptable.
