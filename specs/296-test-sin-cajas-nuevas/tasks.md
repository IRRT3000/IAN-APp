# Tareas de la Spec 296
- [x] Extractor y clasificación (CA-1): recorrido de llaves que salta cadenas y comentarios; solo bloques hoja, ignorando `shadowOffset: {…}` (caso `CalculadoraPesoModal:tarjetaFlotante`); se excluyen carpetas `__tests__` y `__snapshots__` dentro de `src/`.
- [x] Alias de color: se aceptan `TOKENS.colors.`, `colors.` y `C.`; un cuarto test falla si un fondo de superficie usa otro alias (hoy ninguno).
- [x] Nombres de estilo repetidos en un mismo archivo: la segunda aparición lleva `#2` (hoy no hay ninguna).
- [x] Lista de permitidas con motivo (CA-2, CA-5): 154 cajas, 3 archivos con `<Tarjeta`, 4 bordes discontinuos. Las decorativas quedan con motivo «pendiente» (fuera de alcance quitarlas aquí).
- [x] Test en los dos sentidos (CA-3, CA-4, CA-6): comprobado a mano que falla con una caja nueva y con una entrada fantasma.
- [x] Línea en CLAUDE.md (CA-7).
- [x] MEMORY.md actualizado.
- [ ] Revisión final del código (`revisor-critico`).
- [x] Gate: lint 0 errores (387 avisos previos), 359 suites y 5677 tests en verde, bundle:check limpio.
- Tests o snapshots actualizados por el cambio: ninguno (el test es solo de lectura).
## Correcciones tras la revisión de código
- Motivos corregidos: las insignias de `ResumenEstudioCard` (`chipMetricaTiempo`, `chipMateria`, `chipDominado`) pasan a «pendiente» (no son controles); `selectorAnio` es el contenedor del selector de año; `BotonIA:sinClave` es el estado sin clave.
- El test exige motivo no vacío en cada entrada (CA-2) y da un consejo distinto por lista, con concordancia correcta.
- Límites conocidos (no se corrigen aquí): el recorrido de llaves no entiende literales regex ni apóstrofos sueltos en texto JSX antes de los estilos; no ve fondos que llegan por spread ni estilos en línea; `<Tarjeta` se controla por archivo, no por uso.
