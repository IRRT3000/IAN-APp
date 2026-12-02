# Plan — Spec 158

1. Util pura `utils/tarjetaDelDia.js` con la prioridad y una clave por fecha local para que la elección no cambie en el día.
2. `MenuBienvenida.jsx` (por rangos): renderizar anillos, constancia, siguiente acción y `<TarjetaDelDia>` que delega en las tarjetas existentes.
3. Enlace «Resumen del día» dentro de `TarjetaSiguienteAccion`.
4. Revisar `paddingBottom` (línea ~199 y ~690) con `ALTO_BARRA_REGISTRAR` y la escala de texto.
5. Tests `__tests__/spec158InicioCuatroBloques.test.js` y adaptación de spec116.
6. `npm run gate`, `MEMORY.md` y valorar `TROUBLESHOOTING.md`.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS)
- **Check-in siempre alcanzable:** `irACheckin` (anillos Ánimo/Sueño, acción `checkin` de Siguiente acción/regreso, hoja Registrar con `abrirCheckinPendiente`) fija una anulación de sesión `tarjetaDelDia = 'checkin'` y hace scroll a esa tarjeta, ignorando la prioridad. Al completar el check-in, la tarjeta del día vuelve a la prioridad en la siguiente visita. `yCheckinRef`, `pedirEdicionCheckin` y `ID_TITULO_CHECKIN` siguen apuntando al check-in montado ahí.
- **Motivación (meta semanal) no se pierde:** se fusiona en «Tu constancia» (bloque 2): la tarjeta suma la línea de meta semanal («2 de 3 días esta semana»), «Cambiar meta» y la celebración de meta cumplida; `lineaVentana` y su `testID="linea-ventana-actividad"` pasan a esa tarjeta (adiós al duplicado que señaló la revisión del lote 148–152). Motivación sale de la rotación.
- **Rotación con «Otra»:** la tarjeta del día tiene un enlace pequeño «Otra» que pasa a la siguiente candidata elegible (Regreso, Semana pasada, Consejo, Descubrimientos), solo en la sesión. Así ninguna función queda sin camino.
- **Estabilidad:** la elección se calcula una vez cuando `datosCargados` es verdadero y se congela por fecha local en un `Map` de módulo (como `ultimoValorVisto`); el descarte de Regreso/Semana (`constancia.saltar`, `gracias`) se respeta pasando a la siguiente candidata, sin parpadeo (si los datos no están listos, se muestra la reserva de altura actual).
- **Resumen del día:** el botón (Spec 117 I7, hoy fuera de `TarjetaSiguienteAccion` bajo `motivacion.cargado && datosCargados`) pasa a enlace dentro de la tarjeta; se regeneran y justifican los snapshots afectados (spec117UI).
- **CA-5:** el padding está en `MenuBienvenida.jsx:199` (`huecoRegistrar`, ya con `ALTO_BARRA_REGISTRAR`); la referencia a ~690 era errónea. Como Jest no hace layout, el test comprueba que el `paddingBottom` del contenido ≥ `altoBarraPestanas(insets.bottom) + ALTO_BARRA_REGISTRAR` con escala de texto normal y «Más grande».
- **Tests de Inicio a adaptar** (cada uno conserva lo que protege): spec116UI (ventana/regreso), spec117UI (resumen), spec123Inicio, spec136InicioTextos, inicioV2, inicioConectado, metaDiariaCompleta (meta semanal), registrarYSaltar, registroRapido, consejoInicio, checkinUI, descubrimientos, spec155Esqueleto.
