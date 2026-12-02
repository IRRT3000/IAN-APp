# Plan — Spec 155

1. Componente `base/Esqueleto.jsx` (barras con brillo en Reanimated, tokens del tema).
2. `TarjetaAnalisisSesion.jsx`, la tarjeta de «Explicar mi semana» (`TarjetaSemanaPasada`) y `TarjetaConsejoDelDia`: estado de carga → esqueleto; resultado → entrada escalonada.
3. Tests `__tests__/spec155Esqueleto.test.js`.
4. `npm run gate`, `MEMORY.md` y valorar `TROUBLESHOOTING.md`.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS)
- **Textos de accesibilidad por tarjeta** con `anunciar` (Spec 108): sesión «Analizando tu sesión» / «Análisis listo»; semana (`inicio/TarjetaSemanaPasada.jsx`) «Preparando la explicación de tu semana» / «Explicación lista»; consejo (`inicio/TarjetaConsejoDelDia.jsx`) «Preparando tu consejo» / «Consejo listo». Una sola vez cada uno.
- **Ocultar el esqueleto al lector** con `aria-hidden` + `importantForAccessibility="no-hide-descendants"` y el contenedor con `aria-busy` mientras carga (no `accessibilityState`, prohibido por `accesibilidadEstatica`). `base/Esqueleto.jsx` no tiene `onPress`.
- **Bucle del brillo:** no arranca si `reducir` desde el primer render y se cancela con `cancelAnimation` al desmontar.
