# Plan — Spec 034

## Archivos
- **Editar** `src/utils/rachas.js` (RF-1): tercer argumento `{ puentes = [] }`. `actual`: cursor desde hoy (o ayer si hoy no hay actividad ni puente… ver nota); mientras el cursor esté en actividad (suma) o en puentes (no suma), retrocede. `mejor`: recorre día a día desde la primera hasta la última fecha de actividad; un día de actividad suma al tramo, un puente lo mantiene, cualquier otro lo corta.
  - Nota de hoy: si hoy está en actividad, empieza en hoy; si hoy es puente, empieza en hoy (se salta); si no, empieza en ayer.
- **Nuevo** `src/services/preferenciaMetaSemanal.js` (RF-2): `META_POR_DEFECTO = 3`, `cargarMetaSemanal`, `guardarMetaSemanal` (avisa antes de escribir; en fallo deja `metaSesion` y lanza), `recargarMetaSemanal`, `suscribirMetaSemanal` (un `Set` de oyentes a nivel de módulo). Usa `leerPreferencias` y `CLAVE_PREFERENCIAS` de `sonidos.js`.
- **Nuevo** `src/utils/motivacionEntrenos.js` (RF-3), puro.
- **Nuevo** `src/utils/useMotivacionEntrenos.js` (RF-4). `useMemo` para racha y semana; `useEffect` con bandera `vigente` para las cargas.
- **Nuevo** `src/components/TarjetaMotivacion.jsx` (RF-5). Recibe `{ racha, semana, meta, cargado, cambiarMeta }` por props (presentacional, fácil de probar).
- **Editar** `src/components/MenuBienvenida.jsx` (667 líneas; rangos): nueva prop `entrenamientos` y `recargaDescansos`; usa el hook y monta la tarjeta tras `contenedorKpis`.
- **Editar** `src/components/PanelConfiguracionLateral.jsx` (rango ~553): `onRestauradoInterno` llama también a `recargarMetaSemanal()`.
- **Editar** `App.js`: pasa `entrenamientos={entrenamientos}` y `recargaDescansos={diasConActividad}` a `MenuBienvenida`.
- **Editar** `src/components/EntrenamientosView.jsx` (rangos): usa el hook con `diasConActividad` como `recarga` y muestra la línea (RF-6) bajo el contador de ejercicios cuando `esHoy`.
- **Tests**: `__tests__/rachas.test.js` (ampliar, CA-1), `__tests__/preferenciaMetaSemanal.test.js` (CA-2), `__tests__/motivacionEntrenos.test.js` (CA-3), `__tests__/motivacionUI.test.js` (CA-4: tarjeta con props; línea de Entrenos montando `EntrenamientosView` con los mocks de la Spec 030).

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS con 1 BLOQUEANTE)
- BLOQUEANTE: bucle por `diasConActividad = []`. El hook depende de una clave de texto, no de la referencia; test sin la prop.
- Incorporados: suscribir antes de cargar, meta de sesión compartida ante fallo de escritura, `recargarMetaSemanal` tras restaurar, `anunciar` y `aria-expanded`, imagen con hijos ocultos, radios con `flexWrap`, tests medibles con fechas de `obtenerFechaLocal()` y `findBy`, casos extra de puentes y semana.

## Riesgos
- `EntrenamientosView` ya tiene tests (`progresoEjercicioUI`, `editarEjercicioUI`) que no mockean la preferencia: AsyncStorage está simulado, así que cargará 3 por defecto. Hay que confirmar que siguen en verde.
- Oyentes de la meta: darse de baja en el `useEffect` de limpieza para no fugar.
- Emulador: hoy hay 0 entrenos; se registra uno de prueba y se borra. La meta original se lee antes y se restaura.

## Cierre
`npm run gate`, revisión de código (revisor-critico), emulador (CA-6), `MEMORY.md`, commit local.
