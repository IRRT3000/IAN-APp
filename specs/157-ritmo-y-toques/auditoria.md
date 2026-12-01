# Auditoría — Spec 157 (ritmo y toques)

Búsqueda: `grep -rnE "duration|withSpring|dampingRatio|withRepeat|damping|stiffness" App.js src` (1 dic 2026). Para los resortes, la duración se estima con el tiempo de asentamiento al 2 % (≈ 4 / (ζ·ωn)); con `overshootClamping` el resorte se corta al llegar y dura bastante menos.

## Transiciones de acciones frecuentes (CA-1: ≤ 300 ms)

| Dónde | Qué | Antes | Destino |
|---|---|---|---|
| `App.js` | Cambio de pestaña (`FadeIn`) | 180 ms | Se queda |
| `BarraNavegacionInferior` | Indicador de pestaña | 160 ms | Se queda |
| `Pulsable` (todos los botones) | Presión 0,97 con resorte sin rebote | ~150 ms, `overshootClamping` | Se queda |
| `SelectorSemanal` (días) | Presión de la celda del día: resorte damping 15 / stiffness 250 (ζ ≈ 0,47, rebota, ~540 ms) | ~540 ms | Resorte de `Pulsable` (damping 20 / stiffness 300, sin rebote) |
| `EstudioView` (pastillas de filtro) | Mismo resorte con rebote | ~540 ms | Resorte sin rebote |
| `TarjetaSesionEstudio` | Mismo resorte con rebote | ~540 ms | Resorte sin rebote |
| `PanelConfiguracionLateral` | Apertura: resorte damping 20 / stiffness 140 / masa 0,8 (~320 ms); vuelta tras arrastre igual | ~320 ms | damping 25 / stiffness 220 / masa 0,8 (~260 ms) |
| `PanelConfiguracionLateral` | Cierre y fondo | 200 / 240 / 150 ms | Se quedan |
| `AvisoDeshacer`, `ConfirmacionGuardado` | Entrada `ZoomIn.springify()` damping 18 / stiffness 260 (ζ ≈ 0,56, ~440 ms); salida 150 ms | ~440 ms | damping 28 / stiffness 400 (ζ ≈ 0,7, ~290 ms) |
| `EntradaSuave` | Entrada de bloques | 220 ms | Se queda |
| `ResumenEstudioCard`, `EstudioView` | `FadeIn` | 180–220 ms | Se quedan |
| `AnilloProgreso` | Cambio de valor en el día (Spec 156) | 300 ms | Se queda |
| `TarjetaConstancia` | Celda y cifra (Spec 156) | 250 / 300 ms | Se quedan |
| `BarraProgreso` | Avance de la barra | 300 ms | Se queda |
| Hojas y modales (`animationType` fade/slide) | Animación del sistema | La del sistema (~250–300 ms) | Se quedan; no pasan por Reanimated y «Quitar animaciones» ya las apaga (`ModalAccesible`) |

## Excepciones (más de 300 ms, con motivo)

| Dónde | Duración | Motivo |
|---|---|---|
| `AnilloProgreso` / `AnillosDelDia` | 600 ms | Solo la primera vista del día (Spec 156: `duracion` explícita). Los cambios dentro del día ya van a 300 ms. |
| Onboarding (`useEstadoOnboarding.js`, `useAccionesOnboarding.js`, `useDerivadosOnboarding.js`, `base.js`, `BarraPasos`) | Pulso del anillo 1600 ms en bucle (`withRepeat`), destello 750 ms, entradas escalonadas con resortes | Primer uso y celebración de bienvenida: se ve una vez. |
| `FranjaMetaCumplida` (Spec 154) | Entrada 450 ms, chispas 600 ms, cifra 400 ms, resorte final `dampingRatio` 0,7 | Celebración del récord: rara y buscada. |
| `Esqueleto` (Spec 155) | Brillo 1200 ms en bucle (`withRepeat`) | Espera de la IA; indica carga, no es una transición. |
| `BarraProgreso` | Destello 200 + 200 ms | Solo al cumplir la meta (celebración). |
| `ContadorAnimado` | 400 ms por defecto | Conteo de una cifra (Spec 075/156) que solo corre cuando el valor cambia; no bloquea el toque ni la navegación. |
| `AvisoDeshacer` (5 s / 15 s), `ConfirmacionGuardado` (1,6 s), `RegionAnuncios` (5 s) | — | Tiempos de permanencia en pantalla, no de animación. |

## Live Mode, «Serie N hecha» (CA-3)

La casilla es un `Pulsable` (`LiveModeModal`, `casilla-serie-N`): solo la presión común con `overshootClamping` (sin rebote) y el cambio de estado (círculo relleno + ✓). No hay `entering`, `ZoomIn`, `springify` ni resorte propio en la fila. No se toca.

## Áreas de toque (CA-2)

| Control | Tamaño visible | Antes | Destino |
|---|---|---|---|
| `BotonInfo` (i) | 44 × 44 | Ya cumple | Se queda; cubierto por la guarda |
| `MenuOpcionesRegistro` («…») | mín. 44 × 44 | Ya cumple | Se queda; cubierto por la guarda |
| `SelectorSemanal`, flechas de semana | mín. 44 × 44 | Ya cumplen | Se quedan; cubiertas por la guarda |
| `TarjetaAgua`, «− 250 ml» y «+ 250 ml» | `Boton` mediano, alto 44, texto | Ya cumplen | Se quedan; cubiertos por la guarda |
| `CatalogoEjerciciosModal`, chips de filtro por grupo (`chipFiltro`) | alto 36 | 36 de alto, sin `hitSlop` | `hitSlop` 4 arriba/abajo y `minWidth` 44 → 44 × 44 |
| `CatalogoEjerciciosModal`, chips de grupo e implemento al crear (`chipOpcion`) | alto 36 | 36 de alto, sin `hitSlop` | `hitSlop` 4 arriba/abajo y `minWidth` 44 → 44 × 44 |
| `EstudioView`, pastillas de filtro | alto 36 | `hitSlop` 4 arriba/abajo (44) | Se quedan |
| Báscula (`renderModalBascula`), pasos de peso y flechas de tiempo | 38 / 36 | Ya llevan `hitSlop` 8 | Se quedan |

Fuera de la lista: las celdas de día de `SelectorSemanal` (56 de alto y `flex: 1`; solo bajan a 36 de ancho con letra muy grande a 320 px, Spec 137, y un `hitSlop` lateral pisaría al vecino) y los 23 archivos que ya usan `hitSlop`.
