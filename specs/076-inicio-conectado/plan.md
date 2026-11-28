# Plan — Spec 076

## Dependencia
- `npx expo install react-native-svg` (el SDK 58 elige la versión compatible con Expo Go). Hay que comprobar que `npm run gate`, `bundle:check` y la web siguen bien. `jest`: el preset de jest-expo ya trae el mock de `react-native-svg`; si no, se añade un mock simple en `setupComponentes`.

## Archivos
- **Nuevo `src/utils/siguienteAccion.js`** (puro): `siguienteAccion({ perfilCompleto, ejerciciosHoy, diasEntrenadosSemana, metaSemanal, proteinas, metaProteinas, aguaMl, metaAgua }, fecha)` → `{ id, texto, accion: { id, texto, icono } }`. Las horas son locales (`getHours`).
- **Nuevo `src/components/base/AnilloProgreso.jsx`**:
  - `Svg` con dos `Circle` (pista y progreso), `strokeDasharray` = circunferencia y `strokeDashoffset` animado con `useAnimatedProps` sobre un `Animated.createAnimatedComponent(Circle)`;
  - `withTiming` de 600 ms con desaceleración; con «reducir movimiento», asignación directa;
  - rotación de −90° (empieza arriba);
  - props: `valor`, `meta`, `color`, `tamano` (64), `grosor` (6) y `children` en el centro (icono);
  - al cumplir, el color es `accent` y aparece un check pequeño.
- **Nuevo `src/components/inicio/AnillosDelDia.jsx`**: 4 `Pulsable` (con `haptico="ligero"`), cada uno con un `AnilloProgreso`, la cifra (`ContadorAnimado` cuando es numérica) y la etiqueta. Fila con `flexWrap`: con `fontScale > 1.3` y ancho < 380, en 2×2.
- **Nuevo `src/components/inicio/TarjetaSiguienteAccion.jsx`**: `Tarjeta` con el texto y un `Boton` (variante primario). La acción `agua` llama a `sumarAgua(fechaHoy, 250)`, actualiza el agua de `useAguaHoy` (con su `recargar`), muestra `mostrarConfirmacion('Agua sumada')` y anuncia.
- **`src/utils/useAguaHoy.js`**: devuelve también `recargar()`.
- **`src/components/MenuBienvenida.jsx`**: nueva estructura (RF-3). Se quitan `metricas`, `FilaMetricas` y `accionPrincipal`. Nuevas props: `proteinasHoy` y `onIrAEstudio` (ya existe).
- **`App.js`**: `proteinasHoy` con `useMemo`, igual que `caloriasHoy`.
- **Tests**:
  - `__tests__/siguienteAccion.test.js` (CA-1);
  - `__tests__/inicioConectado.test.js` (CA-2, CA-3, CA-4);
  - se ajustan `inicioV2.test.js` y `metaDiariaCompleta.test.js` (CA-5 de la 073: el agua de Inicio ahora va en el anillo, con la etiqueta «Agua: 1,25 L de 3 L. Abrir Nutrición»).

## Riesgos
- `react-native-svg` en web: funciona con `react-native-web`; hay que revisar `bundle:check`.
- `useAnimatedProps` con `strokeDashoffset`: en el mock de Jest no anima, así que los tests comprueban props y etiquetas.

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS, Sonnet; 1 BLOQUEANTE)
- **Error al sumar agua (BLOQUEANTE).** La acción «+ 250 ml» de la tarjeta usa un candado contra el doble toque (`ref` y botón deshabilitado mientras guarda) y `try/catch`. Si sale bien: un háptico de éxito, `mostrarConfirmacion` y el anuncio. Si falla: `mostrarAlerta` y `anunciarError`, con el háptico y el sonido de error una sola vez. Hay test del camino de error.
- **Hora, no fecha.** `siguienteAccion(datos, hora)` recibe un número de 0 a 23 (`new Date().getHours()` en el componente). Los tests prueban 11, 12, 14 y 15. La tarjeta no se recalcula sola al dar las 12:00 o las 15:00, solo al volver a pintarse (documentado).
- **Regla 1:** se cumple con `!perfilCompleto && !meta` (como hoy en Inicio). Las reglas 3 y 4 se saltan si no hay meta de proteína o de agua.
- **Tests existentes:** `inicioV2.test.js` (el botón «Empezar entreno» ahora va dentro de la tarjeta y las etiquetas son las de los anillos) y `metaDiariaCompleta.test.js` (con y sin meta: «Agua: 0 ml. Abrir Nutrición»).
- **Dependencia:** `npx expo install react-native-svg` es la primera tarea; después, un render de prueba en Jest (si falla, un mock en `setupComponentes`), `npx expo-doctor` y `bundle:check`.
- **`AnilloProgreso`** se exporta en `base/index.js`. Se justifica no añadir un snapshot: lo cubren los tests de props.
- **`proteinasHoy`** suma `item.proteinas` (gramos, igual que en Nutrición).
- **Una sola instancia de `useAguaHoy`** en `MenuBienvenida`, que pasa `agua` y `recargar` a los anillos y a la tarjeta.
- **Calorías por encima de la meta** cuentan como cumplidas (salvia y check), igual que la barra de la Spec 074.
