# Plan — Spec 156

1. `inicio/TarjetaConstancia.jsx`: celda de hoy animada con Reanimated; contador de cifra reutilizable `base/CifraAnimada.jsx` (también lo puede usar la Spec 154).
2. `base/AnilloProgreso.jsx` / `inicio/AnillosDelDia.jsx`: revisar curva y duraciones (CA-3).
3. Último valor mostrado en un `useRef` a nivel de módulo o de la vista (no AsyncStorage).
4. Tests `__tests__/spec156CifrasVivas.test.js`.
5. `npm run gate`, `MEMORY.md` y valorar `TROUBLESHOOTING.md`.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS)
- **Contador:** se reutiliza `base/ContadorAnimado.jsx` extendido en la Spec 154 (`desde`, `duracion`); no se crea `CifraAnimada`. Si la 156 se implementa antes, hace ella la extensión.
- **Último valor visto:** un `Map` a nivel de módulo (`utils/ultimoValorVisto.js`: `leer(clave)`, `guardar(clave, valor)`), no `useRef`, que sobrevive al desmontar Inicio y se pierde al cerrar la app. La clave incluye la fecha local de hoy, así que al cambiar de día no hay valor previo.
- **Primera carga vs. cambio (CA-2/CA-3):** sin valor previo para la clave de hoy = primera vista del día: los anillos animan con 600 ms (comportamiento actual, Spec 075) y el mapa y la cifra NO animan. Con valor previo distinto = cambio: anillos 300 ms y celda + cifra animadas. Con valor previo igual: nada anima. `AnilloProgreso` recibe `duracion` (por defecto 600). Revisar `anillosYLeyenda.test.js` y `movimientoPremium.test.js`.
