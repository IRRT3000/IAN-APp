# Tareas — Spec 126
- [x] RF-1 Espacio en casillas y radios web (helper `alPulsarEspacio`)
- [x] RF-2 Chip de objetivo en Físico
- [x] RF-3 Tarjetas de récord
- [x] RF-4 «Registrar cardio» a 320 «Más grande»
- [x] RF-5 Medir y, si hace falta, arreglar las fechas con año de la gráfica de peso
- [x] RF-6 Saltar el paso de días tras «No entreno»
- [x] RF-7 Series en segundos guardadas y mostradas como «N s»
- [x] RF-7 consumidores: EntrenamientosView, HojaSesionEjercicio, TarjetaUltimaSesion, tarjetaCompartir, csvMes, ModalProgresoEjercicio/progresoEjercicio, analisisSesion
- [x] Actualizar spec123Onboarding.test.js (conteos)
- [x] Tests, gate, Playwright, video y documentación

## Medición de RF-5 (CA-3)
Chromium de Linux, gráfica de peso de Físico con «Todo» y pesos de dic-2025 a ene-2026 más uno de ayer (cruza de año, 3 fechas con año en el eje). Ancho del texto / ancho de la caja:

| Pantalla | Antes (`conAnio` 48) | Después (`conAnio` 52) |
|---|---|---|
| 320 normal | 51 / 48 px (recortada) | 52 / 52 px |
| 320 «Más grande» | 61 / 58 px (recortada) | 62 / 62 px |
| 390 normal | 51 / 48 px (recortada) | 52 / 52 px |
| 390 «Más grande» | 61 / 58 px (recortada) | 62 / 62 px |

Había recorte en las tres fechas («02/12/25», «05/01/26», «29/11/26») en los cuatro casos. Con `ANCHO_FECHA_EJE.conAnio` en 52 desaparece; las fechas sin año (40) no cambian y los tests de la 110 (`graficaPesoEtiquetas.test.js`) siguen pasando.

## Notas de la implementación
- RF-3: además de con «Más grande», las fichas van una por fila con la ventana por debajo de 360 px: a 320 con letra normal «1RM ESTIMADO» se partía («ESTIMAD O») y «2137,5 kg» no cabía en un tercio.
- RF-1: «Incluir fotos» del respaldo y «Día de descanso» pasan de `TouchableOpacity` a `Pressable` (el de RNW pisa `onKeyDown`), con la misma opacidad al pulsar.
- Playwright: `/tmp/claude-0/impl126/pw/pw126.js` (152 comprobaciones), capturas en `/tmp/claude-0/impl126/` y video en `/tmp/claude-0/impl126/video/spec126-arreglos.webm` (21 s).
